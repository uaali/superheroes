import { TARGET } from "@/lib/config";
import { money } from "@/lib/format";

// A wall of 10 rows. Each row holds KSh 500, laid left to right, bottom row first.
// Odd rows start with a half brick so the pattern looks like real brickwork.
const ROWS = 10;
const PER_ROW = TARGET / ROWS;
const PER_UNIT = PER_ROW / 100; // KSh per unit of width
const GAP = 0.7;

type Piece = { x: number; w: number; y: number; start: number; len: number };

function buildPieces(): Piece[] {
  const out: Piece[] = [];
  for (let r = 0; r < ROWS; r++) {
    const edges = r % 2 === 0 ? [0, 20, 40, 60, 80, 100] : [0, 10, 30, 50, 70, 90, 100];
    for (let i = 0; i < edges.length - 1; i++) {
      const a = edges[i];
      const b = edges[i + 1];
      out.push({
        x: a + GAP,
        w: b - a - GAP * 2,
        y: (ROWS - 1 - r) * 10 + GAP,
        start: r * PER_ROW + a * PER_UNIT,
        len: (b - a) * PER_UNIT,
      });
    }
  }
  return out;
}
const PIECES = buildPieces();

export function Wall({ total, tone = "light", className }: { total: number; tone?: "light" | "dark"; className?: string }) {
  const empty = tone === "dark" ? "#2547b5" : "#d3e0f6";
  const filled = "#f5b71c";
  const clamped = Math.min(total, TARGET);
  const fractions = PIECES.map((p) => Math.max(0, Math.min(1, (clamped - p.start) / p.len)));
  const last = fractions.reduce((acc, f, i) => (f > 0 ? i : acc), -1);
  const pct = Math.round((clamped / TARGET) * 100);

  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={`The wall is ${pct} percent built: ${money(clamped)} of ${money(TARGET)}`}
      className={className}
    >
      {PIECES.map((p, i) => {
        const f = fractions[i];
        return (
          <g key={i} className={i === last ? "settle" : undefined}>
            <rect x={p.x} y={p.y} width={p.w} height={8.6} rx={0.9} fill={empty} />
            {f > 0 && <rect x={p.x} y={p.y} width={p.w * f} height={8.6} rx={0.9} fill={filled} />}
          </g>
        );
      })}
    </svg>
  );
}
