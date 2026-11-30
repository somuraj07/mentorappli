import { cn } from "@/lib/cn";

/** One leaf pointing up from its base at (0,0). Scaled and rotated per placement. */
const LEAF = "M0 0C-40-26-50-96-2-152C48-98 42-28 0 0Z";
const RIB = "M0-2Q3-76-1-146";
/** The lighter half of a leaf, for a soft sheen. */
const SHEEN = "M0 0C38-28 44-96-2-152Q3-76 0 0Z";

type Leaf = { x: number; y: number; r: number; s: number; back?: boolean };

const LEAVES: Leaf[] = [
  { x: 146, y: 214, r: -22, s: 0.86, back: true },
  { x: 176, y: 214, r: 20, s: 0.82, back: true },
  { x: 126, y: 222, r: -48, s: 0.92 },
  { x: 196, y: 222, r: 46, s: 0.9 },
  { x: 112, y: 232, r: -76, s: 0.74 },
  { x: 210, y: 232, r: 74, s: 0.78 },
  { x: 161, y: 208, r: -4, s: 1.06 },
];

/**
 * Leafy plant in a cream, wave-ribbed pot. Purely decorative: sits on the right of
 * the hero card and may rise above its top edge.
 */
export function HeroPlant({ className, id = "hp" }: { className?: string; id?: string }) {
  const ref = (name: string) => `${id}-${name}`;
  return (
    <svg viewBox="0 0 320 350" preserveAspectRatio="xMidYMax meet" aria-hidden className={cn("drop-shadow-[0_24px_30px_rgb(10_30_15/0.35)]", className)}>
      <defs>
        <linearGradient id={ref("leaf")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5f9c4c" />
          <stop offset="1" stopColor="#2c6a2f" />
        </linearGradient>
        <linearGradient id={ref("leaf-back")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3f7a3a" />
          <stop offset="1" stopColor="#1d4a24" />
        </linearGradient>
        <linearGradient id={ref("pot")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d9d2c0" />
          <stop offset="0.35" stopColor="#f6f2e8" />
          <stop offset="0.7" stopColor="#ece6d6" />
          <stop offset="1" stopColor="#c9c0aa" />
        </linearGradient>
        <clipPath id={ref("pot-clip")}>
          <path d="M84 236q0-8 8-8h136q8 0 8 8c-3 46-13 78-28 92q-5 6-13 6h-70q-8 0-13-6C97 314 87 282 84 236Z" />
        </clipPath>
      </defs>

      {/* Shadow on the table */}
      <ellipse cx="160" cy="338" rx="96" ry="9" fill="rgb(0 0 0 / 0.22)" />

      {/* Back leaves */}
      {LEAVES.filter((l) => l.back).map((l, i) => (
        <g key={`b${i}`} transform={`translate(${l.x} ${l.y}) rotate(${l.r}) scale(${l.s})`}>
          <path d={LEAF} fill={`url(#${ref("leaf-back")})`} />
          <path d={RIB} fill="none" stroke="rgb(255 255 255 / 0.18)" strokeWidth="2" />
        </g>
      ))}

      {/* Stems */}
      {LEAVES.map((l, i) => (
        <path
          key={`s${i}`}
          d={`M160 236Q${(160 + l.x) / 2} ${l.y + 14} ${l.x} ${l.y}`}
          fill="none"
          stroke="#2f5f2c"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}

      {/* Front leaves */}
      {LEAVES.filter((l) => !l.back).map((l, i) => (
        <g key={`f${i}`} transform={`translate(${l.x} ${l.y}) rotate(${l.r}) scale(${l.s})`}>
          <path d={LEAF} fill={`url(#${ref("leaf")})`} />
          <path d={SHEEN} fill="rgb(255 255 255 / 0.1)" />
          <path d={RIB} fill="none" stroke="rgb(255 255 255 / 0.32)" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}

      {/* Pot */}
      <g clipPath={`url(#${ref("pot-clip")})`}>
        <rect x="70" y="220" width="180" height="130" fill={`url(#${ref("pot")})`} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d={`M50 ${226 + i * 22}c30-18 54 22 86 6s52-26 84-4 44 14 64 2`}
            fill="none"
            stroke="rgb(150 135 105 / 0.28)"
            strokeWidth="7"
          />
        ))}
      </g>
      <rect x="82" y="224" width="156" height="10" rx="5" fill="#f8f5ec" />
      <rect x="82" y="231" width="156" height="3" fill="rgb(120 105 80 / 0.12)" />
    </svg>
  );
}
