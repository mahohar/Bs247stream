import { Download, ExternalLink } from "lucide-react";

export default function ReleaseList({ releases = [] }) {
  if (!releases.length) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No download links available for this release right now.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {releases.map((release, i) => (
        <div key={`${release.title}-${i}`} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
            <Download className="h-3 w-3" /> {release.quality || "Release"}
          </p>
          <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-muted-foreground">{release.title}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(release.mirrors || []).map((m) => (
              <a
                key={m.url}
                href={m.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:border-primary/40 hover:text-primary"
              >
                <ExternalLink className="h-3 w-3" /> {m.label}
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}