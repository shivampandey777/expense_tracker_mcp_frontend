import type { CategorySlice, Overview } from "../api";
import { fmtMoney } from "../format";

const PALETTE = [
  "#0d9488",
  "#f97316",
  "#6366f1",
  "#f59e0b",
  "#ec4899",
  "#14b8a6",
  "#8b5cf6",
  "#ef4444",
  "#0ea5e9",
  "#84cc16",
];

interface Props {
  overview: Overview;
  slice: "expense" | "income";
  onSliceChange: (slice: "expense" | "income") => void;
}

export default function DonutCard({ overview, slice, onSliceChange }: Props) {
  const isExpense = slice === "expense";
  const slices: CategorySlice[] = isExpense ? overview.expense_categories : overview.income_categories;
  const total = isExpense ? overview.summary.expenses_value : overview.summary.income_value;
  const currency = overview.selected_currency;

  const radius = 56;
  const cx = 79;
  const cy = 79;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <article className="card span-4">
      <div className="card-head">
        <div>
          <h2>Breakdown</h2>
          <p className="card-sub">By category</p>
        </div>
        <div className="segmented" role="tablist" aria-label="Breakdown kind">
          <button
            type="button"
            className={`seg-btn ${isExpense ? "active" : ""}`}
            role="tab"
            aria-selected={isExpense}
            onClick={() => onSliceChange("expense")}
          >
            Spending
          </button>
          <button
            type="button"
            className={`seg-btn ${!isExpense ? "active" : ""}`}
            role="tab"
            aria-selected={!isExpense}
            onClick={() => onSliceChange("income")}
          >
            Income
          </button>
        </div>
      </div>
      <div className="donut-layout">
        <div className="donut-wrap">
          <div id="donut-chart" className="donut-chart">
            <svg viewBox="0 0 158 158" role="img" aria-label="Category breakdown">
              <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#eef2f7" strokeWidth="18" />
              {slices.map((item, index) => {
                const fraction = total > 0 ? item.value / total : 0;
                const length = Math.max(0.5, circumference * fraction);
                const color = PALETTE[index % PALETTE.length];
                const dashOffset = -offset;
                offset += length;
                return (
                  <circle
                    key={item.category}
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="none"
                    stroke={color}
                    strokeWidth="18"
                    strokeDasharray={`${length.toFixed(2)} ${(circumference - length).toFixed(2)}`}
                    strokeDashoffset={dashOffset.toFixed(2)}
                    transform={`rotate(-90 ${cx} ${cy})`}
                  >
                    <title>{`${item.label}: ${fmtMoney(item.value, currency)}`}</title>
                  </circle>
                );
              })}
            </svg>
          </div>
          <div className="donut-center">
            <span>{isExpense ? "Spent" : "Earned"}</span>
            <strong>{fmtMoney(total, currency)}</strong>
          </div>
        </div>
        <div id="donut-legend" className="donut-legend">
          {slices.length === 0 ? (
            <p className="empty-note">
              No {isExpense ? "spending" : "income"} recorded for this month yet.
            </p>
          ) : (
            slices.map((item, index) => (
              <div className="legend-row" key={item.category}>
                <span className="swatch" style={{ background: PALETTE[index % PALETTE.length] }} />
                <span className="name">{item.label}</span>
                <span className="pct">{item.share.toFixed(0)}%</span>
                <span className="amt">{fmtMoney(item.value, currency)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </article>
  );
}
