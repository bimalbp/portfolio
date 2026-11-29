import { ActionForm } from "@/components/admin/ActionForm";
import { ImageField } from "@/components/admin/ImageField";
import { getSettings } from "@/lib/db";
import { saveSettings } from "../actions";

export default async function SiteSettingsPage() {
  const s = await getSettings();
  return (
    <ActionForm action={saveSettings}>
      <h2>Home page</h2>
      <div className="grid-2">
        <div>
          <label htmlFor="name">Your name</label>
          <input id="name" name="name" defaultValue={s.name} required />
        </div>
        <div>
          <label htmlFor="location">Badge text (e.g. city)</label>
          <input id="location" name="location" defaultValue={s.location} />
        </div>
      </div>
      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="tagline">Tagline</label>
        <input id="tagline" name="tagline" defaultValue={s.tagline} />
      </div>
      <div className="field">
        <label htmlFor="intro">Intro (Markdown)</label>
        <textarea id="intro" name="intro" defaultValue={s.intro} rows={6} />
      </div>
      <ImageField name="heroImage" label="Photo of you" defaultValue={s.heroImage} />
      <div className="field">
        <label htmlFor="links">Footer links, one per line as “Label | URL”</label>
        <textarea id="links" name="links" defaultValue={s.links.map((l) => `${l.label} | ${l.url}`).join("\n")} rows={4} />
      </div>
    </ActionForm>
  );
}
