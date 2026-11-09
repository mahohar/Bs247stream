import { Link } from "react-router-dom";
import { Play, Star, Download, Info } from "lucide-react";
import { Image } from "@/components/ui/image";
import { downloadPath, titlePath, watchPath } from "@/lib/nxClient";

export default function PlexHero({ hero = [] }) {
  const lead = hero[0];
  if (!lead) return null;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10">
      <Image src={lead.cover} alt={lead.title} className="absolute inset-0 h-full w-full object-cover opacity-35" />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/85 to-background/10" />
      <div className="relative grid gap-5 p-5 sm:p-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div>
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
            <Star className="h-2.5 w-2.5 fill-primary" /> Featured today
          </span>
          <h1 className="text-xl font-semibold leading-tight tracking-tight sm:text-3xl">{lead.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {[lead.year, lead.type === "tv" ? "Series" : "Movie"].filter(Boolean).join(" · ")}
          </p>
          {lead.overview && (
            <p className="mt-3 line-clamp-3 max-w-xl text-[13px] leading-relaxed text-muted-foreground">{lead.overview}</p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              to={watchPath(lead.type, lead.id)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              <Play className="h-4 w-4 fill-current" /> Watch now
            </Link>
            <Link
              to={downloadPath(lead.type, lead.id)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <Download className="h-4 w-4" /> Download
            </Link>
            <Link
              to={titlePath(lead)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <Info className="h-4 w-4" /> Details
            </Link>
          </div>
        </div>

        <div className="hidden gap-2 lg:grid lg:grid-cols-5">
          {hero.slice(1, 6).map((item) => (
            <Link key={`${item.type}-${item.id}`} to={titlePath(item)} className="group">
              <Image
                src={item.cover}
                alt={item.title}
                className="aspect-[2/3] w-full rounded-lg border border-white/10 object-cover opacity-80 transition-all group-hover:border-primary/50 group-hover:opacity-100"
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}