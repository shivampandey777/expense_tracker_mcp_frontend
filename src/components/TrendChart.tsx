import type { TrendPoint } from "../api";
import { fmtCompact, fmtMoney } from "../format";

export default function TrendChart({ trends, currency }: { trends: TrendPoint[]; currency: string }) {
  const maxValue = trends.reduce((max, point) => Math.max(max, point.expenses_value, point.income_value), 0);

  if (!trends.length || maxValue <= 0) {
    return (
      <div className="chart-wrap">
        <div id="trend-chart" className="trend-chart" />
        <div className="empty-overlay">No transactions in this window yet.</div>
      </div>
    );
  }

  const width = 680;
  const height = 270;
  const left = 58;
  const right = 14;
  const top = 18;
  const bottom = 36;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const baseline = top + plotHeight;
  const ticks = 4;
  const band = plotWidth / trends.length;
  const barWidth = Math.max(8, Math.min(22, band / 3.2));

  const gridLines = [];
  for (let tick = 0; tick <= ticks; tick += 1) {
    const value = (maxValue * tick) / ticks;
    const y = baseline - (plotHeight * tick) / ticks;
    gridLines.push(
      <g key={`grid-${tick}`}>
        <line className="grid-line" x1={left} y1={y} x2={width - right} y2={y} />
        <text className="axis-label" x={left - 8} y={y + 4} textAnchor="end">
          {fmtCompact(value, currency)}
        </text>
      </g>,
    );
  }

  return (
    <div className="chart-wrap">
      <div id="trend-chart" className="trend-chart">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Monthly income and expenses bar chart">
          <defs>
            <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#34d399" />
              <stop offset="1" stopColor="#059669" />
            </linearGradient>
            <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fdba74" />
              <stop offset="1" stopColor="#f97316" />
            </linearGradient>
          </defs>
          {gridLines}
          {trends.map((point, index) => {
            const center = left + band * index + band / 2;
            const incomeHeight = maxValue > 0 ? (plotHeight * point.income_value) / maxValue : 0;
            const expenseHeight = maxValue > 0 ? (plotHeight * point.expenses_value) / maxValue : 0;
            return (
              <g key={point.month}>
                {point.income_value > 0 && (
                  <rect
                    className="bar-income"
                    x={center - barWidth - 2}
                    y={baseline - incomeHeight}
                    width={barWidth}
                    height={Math.max(2, incomeHeight)}
                    rx="4"
                  >
                    <title>{`${point.label} income: ${fmtMoney(point.income_value, currency)}`}</title>
                  </rect>
                )}
                {point.expenses_value > 0 && (
                  <rect
                    className="bar-expense"
                    x={center + 2}
                    y={baseline - expenseHeight}
                    width={barWidth}
                    height={Math.max(2, expenseHeight)}
                    rx="4"
                  >
                    <title>{`${point.label} expenses: ${fmtMoney(point.expenses_value, currency)}`}</title>
                  </rect>
                )}
                <text className="axis-label" x={center} y={baseline + 21} textAnchor="middle">
                  {point.label}
                </text>
              </g>
            );
          })}
          <line
            x1={left}
            y1={baseline}
            x2={width - right}
            y2={baseline}
            stroke="#cbd5e1"
            strokeWidth="1"
          />
        </svg>
      </div>
    </div>
  );
}
