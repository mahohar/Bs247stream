import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ChartShell from "./ChartShell";

const tip = {
  contentStyle: { background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 10, fontSize: 11 },
  labelStyle: { color: "hsl(var(--muted-foreground))", fontSize: 10 },
};

function shortDay(day) {
  return String(day || "").slice(5).replace("-", "/");
}

export default function VisitorsChart({ series, subtitle }) {
  return (
    <ChartShell
      title="Daily visitors"
      subtitle={subtitle}
      footer="Each browser is counted once per day, so repeat visits on the same day are not double counted."
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 6, right: 6, bottom: 0, left: -22 }}>
          <defs>
            <linearGradient id="visitorFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
          <XAxis
            dataKey="day"
            tickFormatter={shortDay}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            minTickGap={18}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            width={44}
          />
          <Tooltip {...tip} labelFormatter={(v) => shortDay(v)} />
          <Area
            type="monotone"
            dataKey="visitors"
            name="Visitors"
            stroke="#38bdf8"
            strokeWidth={2}
            fill="url(#visitorFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}