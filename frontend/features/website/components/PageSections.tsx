// UI only — renders a Page body's section array ({type, title, subtitle,
// text}). Unknown section types render as plain text, never crash.
import type { SiteSection } from '../types/website.types';

export function PageSections({ sections }: { sections: SiteSection[] }) {
  if (!Array.isArray(sections) || sections.length === 0) return null;
  return (
    <div className="flex flex-col gap-4">
      {sections.map((s, i) => (
        <section key={i} className="rounded border border-border p-4">
          {s.title && <h2 className="text-lg font-bold">{s.title}</h2>}
          {s.subtitle && <p className="text-muted-foreground">{s.subtitle}</p>}
          {s.text && <p className="mt-1">{s.text}</p>}
        </section>
      ))}
    </div>
  );
}
