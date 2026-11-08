import AnimeCard from "@/components/plex/AnimeCard";

export default function AnimeRow({ title, items = [] }) {
  if (!items.length) return null;
  return (
    <section className="space-y-2.5">
      <h2 className="text-sm font-semibold tracking-tight sm:text-base">{title}</h2>
      <div className="flex gap-2.5 overflow-x-auto pb-2 [scrollbar-width:thin]">
        {items.map((item) => (
          <AnimeCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}