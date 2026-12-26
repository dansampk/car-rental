/**
 * Security and booking rules, checked against the real migrations.
 * Needs `npm run db:local` to be running.
 */
import assert from "node:assert/strict";
import { before, test } from "node:test";
import { createClient } from "@supabase/supabase-js";
import { addDays, todayInKarachi } from "../src/lib/booking.ts";

const URL_ = "http://127.0.0.1:54321";
const connect = () => createClient(URL_, "local", { auth: { persistSession: false } });
const anon = connect();
const visitor = connect();
const admin = connect();
const phone = () => `9230${Math.floor(1e8 + Math.random() * 8e8)}`;
const request = (over: Record<string, unknown> = {}) => ({
  p_vehicle_slug: "toyota-prado", p_category: "", p_customer_name: "Automated Test", p_phone: phone(), p_pickup_location: "Test pickup", p_dropoff_location: "Test drop-off",
  p_pickup_date: addDays(todayInKarachi(), 2), p_return_date: addDays(todayInKarachi(), 5), p_message: "", ...over,
});

before(async () => {
  assert.equal((await visitor.auth.signInWithPassword({ email: "visitor@local.test", password: "local-visitor-pass" })).error, null);
  assert.equal((await admin.auth.signInWithPassword({ email: "admin@local.test", password: "local-admin-pass" })).error, null);
});

test("inventory matches the agreed vehicles and rates", async () => {
  const { data } = await anon.from("vehicles").select("make, model, daily_rate").order("sort_order");
  const got = Object.fromEntries(data!.map((v) => [`${v.make} ${v.model}`.trim(), v.daily_rate]));
  assert.deepEqual(got, {
    "Toyota Land Cruiser LC300": 30000, "Toyota Land Cruiser LC200 V8": 25000, "Toyota Prado": 15000, "Toyota Fortuner": 15000, "Toyota Revo": 10000, "Mercedes-Benz": 30000,
    "Audi A3": 20000, "Audi A4": 25000, "Audi A5": 30000, "Audi A6": 30000, BMW: 40000, "BMW i7": 60000, "Honda Civic RS Turbo": 12000, "Toyota Corolla": 6000, "Suzuki Alto": 4500, "JAC Hunter": 12000,
  });
});

test("the database sets the price of a reservation", async () => {
  const { data, error } = await anon.rpc("create_reservation", request()).single<{ reference: string; days: number; estimated_total: number }>();
  assert.equal(error, null);
  assert.equal(data!.days, 3);
  assert.equal(data!.estimated_total, 45000);
  assert.match(data!.reference, /^SCR-[0-9A-F]{8}$/);
});

test("invalid reservations are refused", async () => {
  const today = todayInKarachi();
  for (const [over, code] of [
    [{ p_pickup_date: addDays(today, -1) }, "INVALID_DATES"],
    [{ p_pickup_date: addDays(today, 5), p_return_date: addDays(today, 4) }, "INVALID_DATES"],
    [{ p_phone: "123" }, "INVALID_PHONE"],
    [{ p_customer_name: " " }, "INVALID_NAME"],
    [{ p_vehicle_slug: "no-such-car" }, "VEHICLE_UNAVAILABLE"],
    [{ p_vehicle_slug: "", p_category: "nope" }, "INVALID_CATEGORY"],
  ] as const) assert.equal((await anon.rpc("create_reservation", request(over))).error?.message, code);
});

test("one phone number can't flood the inbox", async () => {
  const p_phone = phone();
  const results = await Promise.all(Array.from({ length: 8 }, () => anon.rpc("create_reservation", request({ p_phone }))));
  assert.equal(results.filter((r) => !r.error).length, 5);
  assert.equal(results.find((r) => r.error)?.error?.message, "RATE_LIMITED");
});

for (const [who, client] of [["anonymous visitors", anon], ["signed-in non-admins", visitor]] as const) {
  test(`${who} can't read reservations or change anything`, async () => {
    const seen = await client.from("reservations").select("*");
    assert.ok(seen.error || seen.data.length === 0);
    const before = (await anon.from("vehicles").select("daily_rate").eq("slug", "bmw-i7").single()).data!.daily_rate;
    const changed = await client.from("vehicles").update({ daily_rate: 1 }).eq("slug", "bmw-i7").select();
    assert.ok(changed.error || changed.data.length === 0);
    assert.equal((await anon.from("vehicles").select("daily_rate").eq("slug", "bmw-i7").single()).data!.daily_rate, before);
    assert.ok((await client.from("reservations").insert({ reference: "X", customer_name: "x" })).error);
    assert.ok((await client.from("admins").insert({ user_id: "00000000-0000-0000-0000-000000000000" })).error);
    const settings = await client.from("site_settings").update({ phone: "1" }).eq("id", true).select();
    assert.ok(settings.error || settings.data.length === 0);
    assert.ok((await client.storage.from("vehicle-images").upload(`x/${Date.now()}.jpg`, new Uint8Array([1]))).error);
    assert.notEqual((await client.rpc("is_admin")).data, true);
  });
}

test("admins manage vehicles, and hidden vehicles stay hidden", async () => {
  const slug = `test-car-${Date.now()}`;
  const { data, error } = await admin.from("vehicles").insert({ slug, make: "Test", daily_rate: 100, categories: ["suv"], is_published: false }).select("id").single();
  assert.equal(error, null);
  try {
    assert.equal((await anon.from("vehicles").select("id").eq("slug", slug)).data!.length, 0);
    assert.equal((await anon.rpc("create_reservation", request({ p_vehicle_slug: slug }))).error?.message, "VEHICLE_UNAVAILABLE");
    assert.ok((await admin.from("vehicles").update({ categories: ["made-up"] }).eq("id", data!.id)).error);
    assert.ok((await admin.from("categories").delete().eq("slug", "suv")).error, "a category in use can't be deleted");
    assert.ok((await admin.from("reservations").select("id")).data!.length > 0);
    assert.ok((await admin.from("reservations").update({ estimated_total: 1 }).neq("reference", "")).error, "amounts can't be rewritten");
  } finally {
    await admin.from("vehicles").delete().eq("id", data!.id);
  }
});
