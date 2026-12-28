import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ApiError,
  CONNECTOR_URL,
  addTransaction,
  clearToken,
  downloadExport,
  fetchOverview,
  getToken,
  type Overview,
} from "../api";
import DonutCard from "../components/DonutCard";
import { useToast } from "../components/Toast";
import TrendChart from "../components/TrendChart";
import { copyToClipboard, fmtDate, fmtMoney, titleCase } from "../format";

interface InsightItem {
  text: string;
  tone: string;
}

interface QuickFormState {
  amount: string;
  currency: string;
  category: string;
  subcategory: string;
  occurred_on: string;
  note: string;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function buildInsights(data: Overview): InsightItem[] {
  const items: InsightItem[] = [];
  const summary = data.summary;
  const currency = data.selected_currency;
  if (!data.has_data) {
    return [{ text: "Add your first transaction to unlock personalised insights.", tone: "" }];
  }
  if (summary.income_value > 0 && summary.savings_rate !== null) {
    if (summary.net_value >= 0) {
      items.push({
        text: `You kept ${summary.savings_rate.toFixed(1)}% of your income this month (${fmtMoney(summary.net_value, currency)} saved).`,
        tone: summary.savings_rate >= 20 ? "good" : "warn",
      });
    } else {
      items.push({
        text: `Spending exceeded income by ${fmtMoney(Math.abs(summary.net_value), currency)} this month.`,
        tone: "bad",
      });
    }
  } else if (summary.expenses_value > 0) {
    items.push({
      text: "No income recorded this month yet — add income to see your savings rate.",
      tone: "warn",
    });
  }
  if (data.expense_categories.length > 0) {
    const top = data.expense_categories[0];
    items.push({
      text: `${top.label} is your top spending category at ${fmtMoney(top.value, currency)} (${top.share.toFixed(0)}% of spending).`,
      tone: "violet",
    });
  }
  const trends = data.trends;
  if (trends.length >= 2) {
    const current = trends[trends.length - 1];
    const previous = trends[trends.length - 2];
    if (previous.expenses_value > 0) {
      const change = ((current.expenses_value - previous.expenses_value) / previous.expenses_value) * 100;
      const direction = change >= 0 ? "up" : "down";
      items.push({
        text: `Spending is ${direction} ${Math.abs(change).toFixed(1)}% compared with ${previous.label}.`,
        tone: change <= 0 ? "good" : "warn",
      });
    } else if (current.expenses_value > 0) {
      items.push({
        text: `Spending started in ${current.label} at ${fmtMoney(current.expenses_value, currency)}.`,
        tone: "violet",
      });
    }
  }
  const over = data.budgets.filter((budget) => budget.over_budget);
  const near = data.budgets.filter((budget) => !budget.over_budget && budget.percent >= 80);
  if (over.length > 0) {
    items.push({
      text: `Over budget: ${over.map((budget) => budget.label).join(", ")}.`,
      tone: "bad",
    });
  } else if (near.length > 0) {
    items.push({
      text: `Close to the limit: ${near.map((budget) => budget.label).join(", ")}.`,
      tone: "warn",
    });
  } else if (data.budgets.length > 0) {
    items.push({ text: "All budgets are on track for this month.", tone: "good" });
  }
  return items;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const [currency, setCurrency] = useState<string | null>(null);
  const months = 6;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slice, setSlice] = useState<"expense" | "income">("expense");
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [form, setForm] = useState<QuickFormState>({
    amount: "",
    currency: "",
    category: "",
    subcategory: "",
    occurred_on: "",
    note: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(
    async (nextMonth?: string | null, nextCurrency?: string | null) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchOverview(
          nextMonth ?? month ?? null,
          nextCurrency ?? currency ?? null,
          months,
        );
        setOverview(data);
        setMonth(data.month);
        setCurrency(data.selected_currency);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          navigate("/?signin=required", { replace: true });
          return;
        }
        setError(errorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [month, currency, months, navigate],
  );

  useEffect(() => {
    if (getToken()) {
      void load();
    } else {
      setLoading(false);
    }
    // Only on mount; user-triggered changes pass the new month/currency directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!overview) return;
    setForm((previous) => ({
      ...previous,
      currency: previous.currency || overview.selected_currency,
      occurred_on: previous.occurred_on || overview.profile.today,
    }));
  }, [overview]);

  useEffect(() => {
    if (!overview) return;
    const options = overview.categories[kind];
    setForm((previous) => {
      const current = options.find((option) => option.category === previous.category);
      if (current) {
        const validSubcategory =
          kind === "expense" && previous.subcategory && current.subcategories.includes(previous.subcategory)
            ? previous.subcategory
            : "";
        if (previous.category === current.category && previous.subcategory === validSubcategory) {
          return previous;
        }
        return { ...previous, category: current.category, subcategory: validSubcategory };
      }
      return { ...previous, category: options[0]?.category ?? "", subcategory: "" };
    });
  }, [kind, overview]);

  const categoryOptions = overview ? overview.categories[kind] : [];
  const activeCategory = useMemo(
    () => categoryOptions.find((option) => option.category === form.category) ?? categoryOptions[0],
    [categoryOptions, form.category],
  );
  const subcategoryOptions = kind === "expense" ? activeCategory?.subcategories ?? [] : [];
  const insights = useMemo(() => (overview ? buildInsights(overview) : []), [overview]);

  async function copyUrl() {
    try {
      await copyToClipboard(CONNECTOR_URL);
      toast("MCP URL copied — paste it into your assistant");
    } catch {
      toast("Could not copy automatically");
    }
  }

  function logout() {
    clearToken();
    navigate("/?logged_out=1", { replace: true });
  }

  function changeMonth(value: string) {
    setMonth(value);
    void load(value, currency);
  }

  function changeCurrency(value: string) {
    setCurrency(value);
    void load(month, value);
  }

  async function handleExport() {
    if (!overview) return;
    setExporting(true);
    try {
      const filename = await downloadExport(overview.month, overview.selected_currency);
      toast(`Exported ${filename}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate("/?signin=required", { replace: true });
        return;
      }
      toast(errorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  async function submitQuickAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const amount = form.amount.trim();
    const amountNumber = Number(amount);
    if (!amount || !Number.isFinite(amountNumber) || amountNumber <= 0) {
      setFormError("Enter an amount greater than zero.");
      return;
    }
    if (!form.category) {
      setFormError("Choose a category.");
      return;
    }
    setSubmitting(true);
    try {
      await addTransaction({
        kind,
        amount,
        currency: form.currency || overview?.selected_currency || "INR",
        category: form.category,
        subcategory: kind === "expense" && form.subcategory ? form.subcategory : undefined,
        occurred_on: form.occurred_on || undefined,
        note: form.note.trim() || null,
      });
      setForm((previous) => ({ ...previous, amount: "", note: "" }));
      toast(`${kind === "income" ? "Income" : "Expense"} added successfully`);
      await load(month, currency);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate("/?signin=required", { replace: true });
        return;
      }
      setFormError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (!getToken()) {
    return <Navigate to="/?signin=required" replace />;
  }

  const selectedCurrency = overview?.selected_currency ?? "";

  return (
    <div className="dashboard-body">
      <header className="dash-header">
        <div className="dash-container dash-header-row">
          <Link className="brand brand-dark" to="/" aria-label="Expense Tracker MCP home">
            <img src="/logo.svg" alt="" width="36" height="36" />
            <span>
              Expense Tracker <em>MCP</em>
            </span>
          </Link>
          <div className="dash-controls">
            <label className="select-wrap" aria-label="Month">
              <span className="sr-only">Month</span>
              <select
                id="month-select"
                value={overview?.month ?? ""}
                onChange={(event) => changeMonth(event.target.value)}
                disabled={!overview}
              >
                {overview ? (
                  overview.month_options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))
                ) : (
                  <option value="">Loading…</option>
                )}
              </select>
            </label>
            <label className="select-wrap" aria-label="Currency">
              <span className="sr-only">Currency</span>
              <select
                id="currency-select"
                value={overview?.selected_currency ?? ""}
                onChange={(event) => changeCurrency(event.target.value)}
                disabled={!overview}
              >
                {overview ? (
                  overview.currencies.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))
                ) : (
                  <option value="">—</option>
                )}
              </select>
            </label>
            <button className="btn btn-outline btn-sm" type="button" onClick={copyUrl} title="Copy MCP connector URL">
              Copy MCP URL
            </button>
            {overview && (
              <span className="user-chip" title="Signed in with GitHub">
                <span className="avatar">{overview.profile.login.slice(0, 1).toUpperCase()}</span>
                <span>{overview.profile.login}</span>
              </span>
            )}
            <button className="btn btn-ghost-dark btn-sm" type="button" onClick={logout}>
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="dash-container dash-main">
        {error && (
          <div id="error-banner" className="error-banner" role="alert">
            {error}
          </div>
        )}

        {!overview && loading && (
          <div className="loading-card">
            <img src="/logo.svg" alt="" width="48" height="48" />
            <p>Loading your dashboard…</p>
          </div>
        )}

        {!overview && !loading && (
          <div className="loading-card">
            <img src="/logo.svg" alt="" width="48" height="48" />
            <p>Could not load your dashboard.</p>
            <button className="btn btn-primary btn-sm" type="button" onClick={() => void load()}>
              Retry
            </button>
          </div>
        )}

        {overview && (
          <>
            <div className="dash-heading">
              <div>
                <span className="eyebrow light-eyebrow">Your private dashboard</span>
                <h1>
                  Hi, {overview.profile.login} 👋
                </h1>
                <p id="month-subtitle" className="dash-sub">
                  {overview.profile.month_label} · Amounts in {selectedCurrency} · {overview.profile.timezone}
                </p>
              </div>
              <div className="dash-heading-actions">
                <button
                  className="btn btn-outline btn-sm"
                  id="refresh-btn"
                  type="button"
                  onClick={() => void load()}
                  disabled={loading}
                >
                  {loading ? "Refreshing…" : "Refresh"}
                </button>
                <a className="btn btn-primary btn-sm" href="#quick-add">
                  Quick add
                </a>
              </div>
            </div>

            {!overview.has_data && (
              <section id="empty-onboarding" className="card onboarding-card">
                <div className="onboarding-icon" aria-hidden="true">
                  ✨
                </div>
                <div>
                  <h2>Your dashboard is ready</h2>
                  <p>
                    Add your first expense or income from your assistant using the connector below, or use the
                    Quick add form. As soon as there is data, your charts and insights appear here.
                  </p>
                  <div className="onboarding-actions">
                    <button className="btn btn-primary btn-sm" type="button" onClick={copyUrl}>
                      Copy MCP URL
                    </button>
                    <a className="btn btn-outline btn-sm" href="#quick-add">
                      Use Quick add
                    </a>
                  </div>
                </div>
              </section>
            )}

            <section className="stat-grid" aria-label="Monthly summary">
              <article className="stat-card stat-income">
                <div className="stat-top">
                  <span className="stat-label">Income</span>
                  <span className="stat-icon">↓</span>
                </div>
                <div className="stat-value" id="stat-income">
                  {fmtMoney(overview.summary.income_value, selectedCurrency)}
                </div>
                <div className="stat-meta" id="stat-income-meta">
                  {overview.summary.income_count} {overview.summary.income_count === 1 ? "entry" : "entries"} this month
                </div>
              </article>
              <article className="stat-card stat-expense">
                <div className="stat-top">
                  <span className="stat-label">Expenses</span>
                  <span className="stat-icon">↑</span>
                </div>
                <div className="stat-value" id="stat-expenses">
                  {fmtMoney(overview.summary.expenses_value, selectedCurrency)}
                </div>
                <div className="stat-meta" id="stat-expenses-meta">
                  {overview.summary.expense_count} {overview.summary.expense_count === 1 ? "entry" : "entries"} this month
                </div>
              </article>
              <article className="stat-card stat-net">
                <div className="stat-top">
                  <span className="stat-label">Net saved</span>
                  <span className="stat-icon">✦</span>
                </div>
                <div className={`stat-value ${overview.summary.net_value < 0 ? "negative" : ""}`} id="stat-net">
                  {fmtMoney(overview.summary.net_value, selectedCurrency)}
                </div>
                <div className="stat-meta" id="stat-net-meta">
                  {overview.summary.net_value < 0 ? "Spending exceeded income" : "Income minus expenses"}
                </div>
              </article>
              <article className="stat-card stat-rate">
                <div className="stat-top">
                  <span className="stat-label">Savings rate</span>
                  <span className="stat-icon">%</span>
                </div>
                <div className="stat-value" id="stat-rate">
                  {overview.summary.savings_rate === null
                    ? "—"
                    : `${overview.summary.savings_rate.toFixed(1)}%`}
                </div>
                <div className="stat-meta" id="stat-rate-meta">
                  {overview.summary.savings_rate === null ? "Add income to calculate" : "of income kept this month"}
                </div>
              </article>
            </section>

            <section className="dash-grid">
              <article className="card span-8">
                <div className="card-head">
                  <div>
                    <h2>Spending vs earnings</h2>
                    <p className="card-sub">
                      Last <span id="trend-months-label">{overview.months}</span> months in{" "}
                      <span className="ccy-label">{selectedCurrency}</span>
                    </p>
                  </div>
                  <div className="legend">
                    <span>
                      <i className="legend-dot income-bg" />
                      Income
                    </span>
                    <span>
                      <i className="legend-dot expense-bg" />
                      Expenses
                    </span>
                  </div>
                </div>
                <TrendChart trends={overview.trends} currency={selectedCurrency} />
              </article>

              <DonutCard overview={overview} slice={slice} onSliceChange={setSlice} />

              <article className="card span-7">
                <div className="card-head">
                  <div>
                    <h2>Recent transactions</h2>
                    <p className="card-sub">Latest expenses and income</p>
                  </div>
                  <button
                    className="text-link text-link-btn"
                    type="button"
                    onClick={() => void handleExport()}
                    disabled={exporting}
                  >
                    {exporting ? "Exporting…" : "Export CSV"}
                  </button>
                </div>
                <div id="recent-list" className="tx-list">
                  {overview.recent_transactions.length === 0 ? (
                    <p className="empty-note">
                      No transactions in {selectedCurrency} yet. Add one with Quick add or from your assistant.
                    </p>
                  ) : (
                    overview.recent_transactions.map((item) => {
                      const isIncome = item.kind === "income";
                      const title = item.category_label + (item.subcategory ? ` · ${titleCase(item.subcategory)}` : "");
                      const metaParts = [fmtDate(item.occurred_on)];
                      if (item.note) metaParts.push(item.note);
                      const amount = `${isIncome ? "+" : "−"}${fmtMoney(item.value, item.currency)}`;
                      return (
                        <div className="tx-row" key={`${item.kind}-${item.id}`}>
                          <div className={`tx-icon ${isIncome ? "income" : "expense"}`}>{isIncome ? "↓" : "↑"}</div>
                          <div className="tx-main">
                            <div className="tx-title">{title}</div>
                            <div className="tx-meta">{metaParts.join(" · ")}</div>
                          </div>
                          <div className={`tx-amount ${isIncome ? "income" : "expense"}`}>{amount}</div>
                        </div>
                      );
                    })
                  )}
                </div>
              </article>

              <article className="card span-5" id="quick-add">
                <div className="card-head">
                  <div>
                    <h2>Quick add</h2>
                    <p className="card-sub">Save directly into your account</p>
                  </div>
                </div>
                <form id="quick-add-form" className="quick-form" noValidate onSubmit={(event) => void submitQuickAdd(event)}>
                  <div className="segmented segmented-full" role="tablist" aria-label="Transaction kind">
                    <button
                      type="button"
                      className={`seg-btn ${kind === "expense" ? "active" : ""}`}
                      role="tab"
                      aria-selected={kind === "expense"}
                      onClick={() => setKind("expense")}
                    >
                      Expense
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${kind === "income" ? "active" : ""}`}
                      role="tab"
                      aria-selected={kind === "income"}
                      onClick={() => setKind("income")}
                    >
                      Income
                    </button>
                  </div>
                  <div className="form-row">
                    <label>
                      Amount
                      <input
                        id="qa-amount"
                        name="amount"
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="0"
                        placeholder="250"
                        required
                        value={form.amount}
                        onChange={(event) => setForm((previous) => ({ ...previous, amount: event.target.value }))}
                      />
                    </label>
                    <label>
                      Currency
                      <select
                        id="qa-currency"
                        name="currency"
                        value={form.currency}
                        onChange={(event) => setForm((previous) => ({ ...previous, currency: event.target.value }))}
                      >
                        {overview.currencies.map((code) => (
                          <option key={code} value={code}>
                            {code}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="form-row">
                    <label>
                      Category
                      <select
                        id="qa-category"
                        name="category"
                        required
                        value={form.category}
                        onChange={(event) =>
                          setForm((previous) => ({
                            ...previous,
                            category: event.target.value,
                            subcategory: "",
                          }))
                        }
                      >
                        {categoryOptions.map((option) => (
                          <option key={option.category} value={option.category}>
                            {titleCase(option.category)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {kind === "expense" && subcategoryOptions.length > 0 && (
                      <label id="qa-subcategory-wrap">
                        Subcategory
                        <select
                          id="qa-subcategory"
                          name="subcategory"
                          value={form.subcategory}
                          onChange={(event) =>
                            setForm((previous) => ({ ...previous, subcategory: event.target.value }))
                          }
                        >
                          <option value="">Unspecified</option>
                          {subcategoryOptions.map((subcategory) => (
                            <option key={subcategory} value={subcategory}>
                              {titleCase(subcategory)}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                  <div className="form-row">
                    <label>
                      Date
                      <input
                        id="qa-date"
                        name="occurred_on"
                        type="date"
                        required
                        value={form.occurred_on}
                        onChange={(event) =>
                          setForm((previous) => ({ ...previous, occurred_on: event.target.value }))
                        }
                      />
                    </label>
                    <label>
                      Note
                      <input
                        id="qa-note"
                        name="note"
                        type="text"
                        maxLength={500}
                        placeholder="optional"
                        value={form.note}
                        onChange={(event) => setForm((previous) => ({ ...previous, note: event.target.value }))}
                      />
                    </label>
                  </div>
                  {formError && (
                    <p id="qa-error" className="form-error" role="alert">
                      {formError}
                    </p>
                  )}
                  <button className="btn btn-primary btn-block" id="qa-submit" type="submit" disabled={submitting}>
                    {submitting ? "Saving…" : "Add transaction"}
                  </button>
                </form>
              </article>

              <article className="card span-6">
                <div className="card-head">
                  <div>
                    <h2>Budgets</h2>
                    <p className="card-sub">
                      Monthly limits for <span className="ccy-label">{selectedCurrency}</span>
                    </p>
                  </div>
                </div>
                <div id="budget-list" className="budget-list">
                  {overview.budgets.map((budget) => {
                    const percent = Math.max(0, Number(budget.percent) || 0);
                    const width = Math.min(100, percent);
                    const fillClass = budget.over_budget ? "over" : percent >= 80 ? "warn" : "";
                    const badgeClass = budget.over_budget ? "over" : percent >= 80 ? "warn" : "ok";
                    const badgeLabel = budget.over_budget ? "Over budget" : percent >= 80 ? "Close to limit" : "On track";
                    const remainingText = budget.over_budget
                      ? `Over by ${fmtMoney(Math.abs(budget.remaining_value), budget.currency)}`
                      : `${fmtMoney(budget.remaining_value, budget.currency)} left`;
                    return (
                      <div className="budget-row" key={budget.category}>
                        <div className="budget-top">
                          <span className="budget-name">
                            {budget.label} <span className={`badge ${badgeClass}`}>{badgeLabel}</span>
                          </span>
                          <span className="budget-nums">
                            <b>{fmtMoney(budget.spent_value, budget.currency)}</b> /{" "}
                            {fmtMoney(budget.limit_value, budget.currency)}
                          </span>
                        </div>
                        <div
                          className="budget-track"
                          role="progressbar"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.min(100, Math.round(percent))}
                        >
                          <div className={`budget-fill ${fillClass}`} style={{ width: `${width.toFixed(1)}%` }} />
                        </div>
                        <div className="budget-meta">
                          <span>{percent.toFixed(0)}% used</span>
                          <span>{remainingText}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {overview.budgets.length === 0 && (
                  <p className="hint" id="budget-hint">
                    No budgets for this month and currency yet. Ask your assistant: “set a 5000 rupee food
                    budget for this month”.
                  </p>
                )}
              </article>

              <article className="card span-6">
                <div className="card-head">
                  <div>
                    <h2>Smart insights</h2>
                    <p className="card-sub">Automatic observations from your data</p>
                  </div>
                </div>
                <ul id="insights-list" className="insights-list">
                  {insights.map((insight, index) => (
                    <li key={index}>
                      <span className={`insight-dot ${insight.tone}`} />
                      <span>{insight.text}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </section>

            <section className="connect-strip">
              <div>
                <h3>Use this tracker inside your assistant too</h3>
                <p>Copy the MCP URL and add it as a custom connector. Same account, same data.</p>
              </div>
              <div className="connect-url">
                <code id="connector-url">{CONNECTOR_URL}</code>
                <button className="btn btn-primary btn-sm" type="button" onClick={copyUrl}>
                  Copy URL
                </button>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="dash-footer">
        <div className="dash-container footer-row">
          <p>Expense Tracker MCP · Your data is isolated per GitHub account with row-level security.</p>
          <div className="footer-links">
            <Link to="/">Home</Link>
            <a href="https://github.com/shivampandey777/expense_tracker_mcp" target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
