const POINTS = [[120,62],[92,70],[148,70],[72,96],[168,96],[94,112],[146,112],[66,132],[174,132],[108,116],[132,116],[120,140],[108,158],[132,158],[82,160],[158,160],[98,184],[142,184],[120,178],[120,196],[100,210],[140,210],[120,222]] as const;
const LINKS = [[0,1],[0,2],[1,3],[2,4],[1,5],[2,6],[3,7],[4,8],[5,9],[6,10],[9,11],[10,11],[11,12],[11,13],[7,14],[8,15],[14,16],[15,17],[12,18],[13,18],[16,19],[17,19],[16,20],[17,21],[20,22],[21,22],[19,22],[5,7],[6,8],[14,12],[15,13],[3,5],[4,6],[0,9],[0,10]] as const;

export function Scanner({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 280" className={className} aria-hidden fill="none">
      <defs>
        <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#00F0C3" stopOpacity="0" /><stop offset="1" stopColor="#00F0C3" stopOpacity="0.35" /></linearGradient>
        <radialGradient id="halo"><stop offset="0" stopColor="#26DDF0" stopOpacity="0.22" /><stop offset="1" stopColor="#26DDF0" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="120" cy="140" rx="112" ry="134" fill="url(#halo)" />
      <path d="M120 34c46 0 70 34 70 82 0 34-10 58-22 80-12 22-28 44-48 44s-36-22-48-44c-12-22-22-46-22-80 0-48 24-82 70-82Z" stroke="#26DDF0" strokeOpacity="0.45" />
      {LINKS.map(([a, b]) => <line key={`${a}-${b}`} x1={POINTS[a][0]} y1={POINTS[a][1]} x2={POINTS[b][0]} y2={POINTS[b][1]} stroke="#00F0C3" strokeOpacity="0.28" />)}
      {POINTS.map(([x, y]) => <circle key={`${x}-${y}`} className="scan-dot" cx={x} cy={y} r="2.4" fill="#00F0C3" />)}
      {[[18,22,1,1],[222,22,-1,1],[18,258,1,-1],[222,258,-1,-1]].map(([x, y, dx, dy]) => <path key={`${x}-${y}`} d={`M${x} ${y + 24 * dy}V${y}H${x + 24 * dx}`} stroke="#00F0C3" strokeWidth="3" strokeLinecap="round" />)}
      <g className="scan-line"><rect x="24" y="0" width="192" height="24" fill="url(#beam)" /><rect x="24" y="23" width="192" height="2" rx="1" fill="#00F0C3" /></g>
    </svg>
  );
}
