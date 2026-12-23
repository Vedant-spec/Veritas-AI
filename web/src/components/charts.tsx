"use client";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function ActivityChart({ data, label }: { data: { day: string; count: number }[]; label: string }) {
  return (
    <div role="img" aria-label={`${label}: ${data.map((d) => `${d.day} ${d.count}`).join(", ")}`} className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
          <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#00F0C3" stopOpacity={0.45} /><stop offset="1" stopColor="#00F0C3" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke="rgb(145 174 182 / 0.12)" vertical={false} />
          <XAxis dataKey="day" stroke="#91AEB6" fontSize={11} tickLine={false} />
          <YAxis stroke="#91AEB6" fontSize={11} allowDecimals={false} tickLine={false} />
          <Tooltip contentStyle={{ background: "#09232D", border: "1px solid rgb(0 240 195 / 0.3)", borderRadius: 12, color: "#F1FBFC" }} />
          <Area type="monotone" dataKey="count" name={label} stroke="#00F0C3" strokeWidth={2} fill="url(#fill)" />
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
      <svg width="150" height="150" viewBox="0 0 42 42" aria-hidden>
        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="rgb(145 174 182 / 0.15)" strokeWidth="4" />
        {total > 0 && parts.map(([name, n, color]) => { const pct = (n / total) * 100; const el = <circle key={name} cx="21" cy="21" r="15.9155" fill="none" stroke={color} strokeWidth="4" strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={25 - offset} />; offset += pct; return el; })}
        <text x="21" y="23.5" textAnchor="middle" fill="var(--color-ink)" fontSize="7" fontWeight="700">{total}</text>
      </svg>
      <ul className="space-y-2 text-sm">{parts.map(([name, n, color]) => <li key={name} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: color }} />{name}<strong className="ml-auto pl-3">{total ? Math.round((n / total) * 100) : 0}%</strong></li>)}</ul>
    </div>
  );
}
