import { Coins } from "lucide-react";

const TONE = {
  earned: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  pending: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  rejected: "border-rose-400/30 bg-rose-400/10 text-rose-300",
};

const formatDate = (value) => {
  if (!value) return "";
  try {
    return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  } catch (e) {
    return "";
  }
};

export default function EarnHistory({ history }) {
  if (!history || history.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-white/10 py-8 text-center text-xs text-muted-foreground">
        No offer activity yet. Pick an offer above to start earning.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02]">
      {history.map((row) => (
        <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm text-foreground/90">{row.title}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {formatDate(row.date)}
              {row.status === "pending" ? " · waiting for the provider confirm" : ""}
            </p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              TONE[row.status] || TONE.pending
            }`}
          >
            <Coins className="h-3 w-3" />
            {row.status === "earned" ? `+${row.credits}` : row.status === "rejected" ? "0" : "…"}
          </span>
        </li>
      ))}
    </ul>
  );
}