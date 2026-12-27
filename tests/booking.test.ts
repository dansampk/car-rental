import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, bookingMessage, dateError, formatPKR, parseDate, rentalDays, todayInKarachi, whatsappLink, whatsappNumber } from "../src/lib/booking.ts";

test("rental days", () => {
  assert.equal(rentalDays("2027-01-10", "2027-01-13"), 3);
  assert.equal(rentalDays("2027-01-10", "2027-01-10"), 1);
  assert.equal(rentalDays("2027-01-31", "2027-02-01"), 1);
  assert.equal(rentalDays("2027-01-13", "2027-01-10"), null);
  assert.equal(rentalDays("", "2027-01-10"), null);
});

test("dates are validated", () => {
  const today = "2027-01-10";
  assert.equal(dateError("2027-01-10", "2027-01-11", today), null);
  assert.match(dateError("2027-01-09", "2027-01-11", today)!, /past/);
  assert.match(dateError("2027-01-12", "2027-01-11", today)!, /before pickup/);
  assert.match(dateError("2027-01-12", "2029-01-11", today)!, /longer than a year/);
  assert.equal(parseDate("2027-02-30"), null);
  assert.equal(addDays("2027-02-28", 1), "2027-03-01");
});

test("today follows Karachi, not the visitor's clock", () => {
  assert.equal(todayInKarachi(new Date("2027-01-10T18:59:00Z")), "2027-01-10");
  assert.equal(todayInKarachi(new Date("2027-01-10T19:01:00Z")), "2027-01-11");
});

test("WhatsApp numbers", () => {
  assert.equal(whatsappNumber("+92 300 0000000"), "923000000000");
  assert.equal(whatsappNumber("0300-0000000"), "923000000000");
  assert.equal(whatsappNumber("0092 300 0000000"), "923000000000");
  assert.equal(whatsappNumber("12"), null);
  assert.equal(whatsappNumber(undefined), null);
});

test("WhatsApp message holds the booking and is encoded", () => {
  const link = whatsappLink("923000000000", { name: "Ali & Sons", vehicle: "Toyota Prado", pickupDate: "2027-01-10", returnDate: "2027-01-13", days: 3, total: 45000, pickupLocation: "Clifton #5", message: "Need by 9am?\nThanks" });
  assert.ok(link.startsWith("https://wa.me/923000000000?text="));
  assert.ok(!/[ #\n]/.test(link));
  const text = new URL(link).searchParams.get("text")!;
  for (const part of ["Name: Ali & Sons", "Vehicle: Toyota Prado", "Duration: 3 days", "Estimated amount: PKR 45,000", "Pickup location: Clifton #5", "Message: Need by 9am?\nThanks"]) assert.ok(text.includes(part), part);
  assert.ok(!bookingMessage({}).includes("undefined"));
  assert.equal(formatPKR(4500), "PKR 4,500");
});
