"use client";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function ActivityChart({ data, label }: { data: { day: string; count: number }[]; label: string }) {
  return (
    <div role="img" aria-label={`${label}: ${data.map((d) => `${d.day} ${d.count}`).join(", ")}`} className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
          <defs>
            <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#22D8F5" stopOpacity={0.55} /><stop offset="1" stopColor="#A78BFA" stopOpacity={0.04} /></linearGradient>
            <linearGradient id="line" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#00F0C3" /><stop offset="0.55" stopColor="#22D8F5" /><stop offset="1" stopColor="#A78BFA" /></linearGradient>
          </defs>
          <CartesianGrid stroke="rgb(169 196 216 / 0.16)" vertical={false} />
          <XAxis dataKey="day" stroke="#A9C4D8" fontSize={11} tickLine={false} />
          <YAxis stroke="#A9C4D8" fontSize={11} allowDecimals={false} tickLine={false} />
          <Tooltip contentStyle={{ background: "#0F2440", border: "1px solid rgb(125 211 252 / 0.4)", borderRadius: 12, color: "#F5FBFF" }} />
          <Area type="monotone" dataKey="count" name={label} stroke="url(#line)" strokeWidth={3} fill="url(#fill)" dot={{ r: 3, fill: "#22D8F5", strokeWidth: 0 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RiskDonut({ low, review, high }: { low: number; review: number; high: number }) {
  const total = low + review + high;
  const parts = [["Low indication", low, "var(--color-emerald)"], ["Needs review", review, "var(--color-warn)"], ["High indication", high, "var(--color-crit)"]] as const;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <svg width="170" height="170" viewBox="0 0 42 42" aria-hidden>
        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="rgb(169 196 216 / 0.18)" strokeWidth="5" />
        {total > 0 && parts.map(([name, n, color]) => { const pct = (n / total) * 100; const el = <circle key={name} cx="21" cy="21" r="15.9155" fill="none" stroke={color} strokeWidth="5" style={{ filter: `drop-shadow(0 0 1.2px ${color})` }} strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={25 - offset} />; offset += pct; return el; })}
        <text x="21" y="23.5" textAnchor="middle" fill="var(--color-ink)" fontSize="7" fontWeight="700">{total}</text>
      </svg>
      <ul className="space-y-2 text-sm">{parts.map(([name, n, color]) => <li key={name} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: color }} />{name}<strong className="ml-auto pl-3">{total ? Math.round((n / total) * 100) : 0}%</strong></li>)}</ul>
    </div>
  );
}
