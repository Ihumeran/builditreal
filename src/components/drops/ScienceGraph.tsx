import type { ScienceResult } from "@/lib/science";

export function ScienceGraph({ result }: { result: ScienceResult }) {
  const width = 720;
  const height = 300;
  const margin = { left: 62, right: 20, top: 20, bottom: 52 };
  const xs = result.points.map((point) => point.x);
  const ys = result.points.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = result.kind === "titration" ? 0 : Math.min(0, ...ys);
  const maxY = result.kind === "titration" ? 14 : Math.max(...ys, 1);
  const scaleX = (value: number) =>
    margin.left + ((value - minX) / Math.max(maxX - minX, Number.EPSILON)) * (width - margin.left - margin.right);
  const scaleY = (value: number) =>
    height - margin.bottom - ((value - minY) / Math.max(maxY - minY, Number.EPSILON)) * (height - margin.top - margin.bottom);
  const polyline = result.points.map((point) => `${scaleX(point.x)},${scaleY(point.y)}`).join(" ");

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full rounded-md border border-border bg-card" role="img" aria-label={`${result.title} calculated graph`}>
        {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
          const y = margin.top + fraction * (height - margin.top - margin.bottom);
          const value = maxY - fraction * (maxY - minY);
          return (
            <g key={fraction}>
              <line x1={margin.left} x2={width - margin.right} y1={y} y2={y} stroke="var(--border)" />
              <text x={margin.left - 9} y={y + 4} textAnchor="end" fill="var(--muted-foreground)" fontSize="11">
                {value.toFixed(maxY <= 20 ? 1 : 0)}
              </text>
            </g>
          );
        })}
        {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
          const x = margin.left + fraction * (width - margin.left - margin.right);
          const value = minX + fraction * (maxX - minX);
          return (
            <text key={fraction} x={x} y={height - 30} textAnchor="middle" fill="var(--muted-foreground)" fontSize="11">
              {value.toFixed(maxX <= 20 ? 1 : 0)}
            </text>
          );
        })}
        <polyline points={polyline} fill="none" stroke="var(--signal)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        <text x={margin.left} y={height - 8} fill="var(--muted-foreground)" fontSize="12">{result.xLabel}</text>
        <text x="16" y={margin.top + 8} fill="var(--muted-foreground)" fontSize="12">{result.yLabel}</text>
      </svg>
    </div>
  );
}
