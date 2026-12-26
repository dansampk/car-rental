import type { Metadata } from "next";
import { saveSettings } from "@/app/admin/actions";
import { AdminForm } from "@/components/admin/admin-form";
import { requireAdmin } from "@/lib/auth";
import type { SiteSettings } from "@/lib/types";

// Every admin request is checked against the database, so nothing here is prerendered.
export const instant = false;

export const metadata: Metadata = { title: "Settings" };

const FIELDS: { name: keyof SiteSettings; label: string; type?: string; hint?: string }[] = [
  { name: "whatsapp_number", label: "WhatsApp number", type: "tel", hint: "With country code, for example 92 then the number without its first 0. Turns on every WhatsApp button." },
  { name: "phone", label: "Phone number", type: "tel" },
  { name: "email", label: "Email", type: "email" },
  { name: "address", label: "Address" },
  { name: "facebook_url", label: "Facebook link", type: "url" },
  { name: "instagram_url", label: "Instagram link", type: "url" },
  { name: "tiktok_url", label: "TikTok link", type: "url" },
];

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("site_settings").select("*").single();
  if (error) throw new Error(error.message);
  const s = data as SiteSettings;
  return (
    <div className="max-w-xl">
      <h1 className="display-md">Settings</h1>
      <p className="mt-2 mb-8 text-fog">Contact details shown on the website. Anything left blank stays hidden.</p>
      <AdminForm action={saveSettings} submit="Save settings" className="space-y-5">
        {FIELDS.map((f) => (
          <div key={f.name}>
            <label className="label" htmlFor={f.name}>{f.label}</label>
            <input id={f.name} name={f.name} type={f.type ?? "text"} defaultValue={s[f.name] ?? ""} className="field" />
            {f.hint && <p className="mt-1.5 text-sm text-fog">{f.hint}</p>}
          </div>
        ))}
      </AdminForm>
    </div>
  );
}
