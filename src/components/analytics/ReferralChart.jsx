import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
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

export default function ReferralChart({ series, subtitle }) {
  return (
    <ChartShell
      title="Referral performance"
      subtitle={subtitle}
      footer="Invited = friends who opened a referral link; completed = friends who finished their first unlock."
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={series} margin={{ top: 6, right: 4, bottom: 0, left: -22 }}>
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
            yAxisId="left"
            allowDecimals={false}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            domain={[0, 100]}
            unit="%"
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <Tooltip {...tip} labelFormatter={(v) => shortDay(v)} />
          <Bar yAxisId="left" dataKey="invited" name="Invited" fill="#4338ca" radius={[3, 3, 0, 0]} />
          <Bar yAxisId="left" dataKey="completed" name="Completed" fill="#a78bfa" radius={[3, 3, 0, 0]} />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="referral_rate"
            name="Conversion %"
            stroke="#22d3ee"
            strokeWidth={2}
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}