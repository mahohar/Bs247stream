const SOURCES = [
  { key: "recommended", label: "Checked picks" },
  { key: "telegram", label: "Telegram channels" },
  { key: "free-tv", label: "Free-TV worldwide" },
  { key: "education", label: "Education" },
  { key: "science", label: "Science" },
  { key: "culture", label: "Culture" },
  { key: "in", label: "India" },
  { key: "world", label: "Worldwide" },
  { key: "us", label: "USA" },
  { key: "gb", label: "UK" },
  { key: "pk", label: "Pakistan" },
  { key: "bd", label: "Bangladesh" },
  { key: "np", label: "Nepal" },
  { key: "ae", label: "UAE" },
  { key: "sa", label: "Saudi" },
  { key: "qa", label: "Qatar" },
  { key: "ca", label: "Canada" },
  { key: "au", label: "Australia" },
  { key: "id", label: "Indonesia" },
  { key: "my", label: "Malaysia" },
  { key: "ph", label: "Philippines" },
  { key: "tr", label: "Turkey" },
  { key: "de", label: "Germany" },
  { key: "fr", label: "France" },
  { key: "it", label: "Italy" },
  { key: "es", label: "Spain" },
  { key: "br", label: "Brazil" },
  { key: "ru", label: "Russia" },
  { key: "ng", label: "Nigeria" },
  { key: "za", label: "South Africa" },
];

export default function TvSourcePicker({ source, onChange }) {
  return (
    <div aria-label="Channel sources and countries" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
      {SOURCES.map((item) => (
        <button key={item.key} type="button" aria-pressed={source === item.key} onClick={() => onChange(item.key)}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${source === item.key ? "bg-gradient-to-r from-primary to-accent text-primary-foreground" : "border border-border bg-card text-foreground/75 hover:border-primary/35 hover:text-primary"}`}>
          {item.label}
        </button>
      ))}
    </div>
  );
}