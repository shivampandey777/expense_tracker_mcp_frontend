import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CONNECTOR_URL, getToken, loginUrl } from "../api";
import { useToast } from "../components/Toast";
import { copyToClipboard } from "../format";

function AuthCta({ className }: { className: string }) {
  const hasToken = Boolean(getToken());
  if (hasToken) {
    return (
      <Link className={className} to="/dashboard">
        Open dashboard
      </Link>
    );
  }
  return (
    <a className={className} href={loginUrl()}>
      Sign in with GitHub
    </a>
  );
}

const previewBars = [
  { income: 82, expense: 38 },
  { income: 74, expense: 52 },
  { income: 88, expense: 44 },
  { income: 78, expense: 30 },
  { income: 92, expense: 58 },
  { income: 86, expense: 36 },
];

const features = [
  {
    icon: "💬",
    title: "Natural-language tracking",
    body: "“spent 300 on petrol yesterday”, “received 50000 salary on the 1st”. Your assistant records it with the right category, currency, and date.",
  },
  {
    icon: "📊",
    title: "Spend & earnings visuals",
    body: "Income, expenses, net saved, savings rate, category donut, and a month-by-month income-vs-spend chart — built for quick decisions.",
  },
  {
    icon: "🎯",
    title: "Budgets that speak up",
    body: "Set monthly category budgets in chat. The dashboard shows progress bars and flags categories that are close to or over the limit.",
  },
  {
    icon: "🏷️",
    title: "Consistent categories",
    body: "Canonical categories and subcategories with alias mapping — “Food & Dining”, “petrol”, and “wifi” all land in the right place.",
  },
  {
    icon: "🔁",
    title: "Recurring & searchable",
    body: "Monthly rent and subscriptions can be posted on demand. Search notes, categories, and subcategories with plain words.",
  },
  {
    icon: "🔒",
    title: "Private by design",
    body: "GitHub OAuth sign-in and Postgres row-level security keep every user's data isolated. No ads, no tracking scripts, no data resale.",
  },
];

const prompts = [
  { text: "spent 250 on lunch today", tag: "Food · Restaurants" },
  { text: "received 50000 salary today", tag: "Income · Salary" },
  { text: "spent 300 on petrol yesterday", tag: "Transport · Fuel" },
  { text: "how much did I spend this month?", tag: "Summary" },
  { text: "how much did I earn this month?", tag: "Income summary" },
  { text: "show my monthly spending trend for the last 6 months", tag: "Trends" },
  { text: "set a 5000 rupee food budget for this month", tag: "Budget" },
  { text: "find my coffee expenses", tag: "Search" },
];

const REPO_URL = "https://github.com/shivampandey777/expense_tracker_mcp";

export default function Landing() {
  const toast = useToast();
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

  const params = new URLSearchParams(location.search);
  let notice = "";
  if (params.get("signin") === "required") {
    notice = "Sign in with GitHub to open your dashboard — first login creates your account automatically.";
  } else if (params.get("logged_out") === "1") {
    notice = "You have been logged out. See you again soon!";
  }

  async function copyUrl() {
    try {
      await copyToClipboard(CONNECTOR_URL);
      toast("MCP URL copied — paste it into your assistant");
    } catch {
      toast("Could not copy automatically — copy the URL box manually");
    }
  }

  async function copyPrompt(text: string) {
    try {
      await copyToClipboard(text);
      toast("Prompt copied — paste it into your assistant");
    } catch {
      toast("Could not copy prompt");
    }
  }

  return (
    <>
      {notice && <div className="notice-bar">{notice}</div>}

      <header className="site-header">
        <div className="container nav-row">
          <Link className="brand" to="/" aria-label="Expense Tracker MCP home">
            <img src="/logo.svg" alt="" width="38" height="38" />
            <span>
              Expense Tracker <em>MCP</em>
            </span>
          </Link>
          <nav className={`nav-links ${navOpen ? "open" : ""}`} id="nav-links" aria-label="Main navigation">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#dashboard">Dashboard</a>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <AuthCta className="nav-mobile-cta" />
          </nav>
          <div className="nav-actions">
            <AuthCta className="btn btn-primary btn-sm" />
            <button
              className="nav-toggle"
              type="button"
              aria-label="Toggle menu"
              aria-expanded={navOpen}
              aria-controls="nav-links"
              onClick={() => setNavOpen((open) => !open)}
            >
              ☰
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <span className="eyebrow">
                <span className="dot" /> Free remote MCP server · GitHub sign-in
              </span>
              <h1>
                Track every rupee.
                <br />
                <span className="grad-text">Just say it.</span>
              </h1>
              <p className="lead">
                Add expenses and income by chatting with your AI assistant — then open a private dashboard
                that turns your words into clear spending, earnings, and savings visuals.
              </p>
              <div className="url-box" role="group" aria-label="MCP connector URL">
                <div className="url-label">Your MCP connector URL</div>
                <div className="url-row">
                  <code id="connector-url">{CONNECTOR_URL}</code>
                  <button className="btn btn-copy" type="button" onClick={copyUrl}>
                    Copy URL
                  </button>
                </div>
              </div>
              <div className="hero-ctas">
                <AuthCta className="btn btn-primary btn-lg" />
                <a className="btn btn-ghost btn-lg" href="#how-it-works">
                  How to connect
                </a>
              </div>
              <p className="micro-copy">
                One connector slot is all it needs — no card, no server setup, no paid add-ons.
              </p>
            </div>

            <div className="hero-preview" aria-hidden="true">
              <div className="preview-card">
                <div className="preview-top">
                  <div>
                    <div className="preview-kicker">This month</div>
                    <div className="preview-title">Money at a glance</div>
                  </div>
                  <span className="preview-pill">Preview</span>
                </div>
                <div className="preview-stats">
                  <div className="preview-stat">
                    <span>Income</span>
                    <strong>₹50,000</strong>
                  </div>
                  <div className="preview-stat">
                    <span>Spent</span>
                    <strong>₹18,240</strong>
                  </div>
                  <div className="preview-stat preview-stat-good">
                    <span>Saved</span>
                    <strong>₹31,760</strong>
                  </div>
                </div>
                <div className="preview-chart">
                  <div className="preview-bars">
                    {previewBars.map((bar, index) => (
                      <div className="pbar-group" key={index}>
                        <div className="pbar income" style={{ height: `${bar.income}%` }} />
                        <div className="pbar expense" style={{ height: `${bar.expense}%` }} />
                      </div>
                    ))}
                  </div>
                  <div className="preview-donut">
                    <div className="donut-mock" />
                    <div className="donut-center">
                      <span>Spent</span>
                      <strong>₹18.2k</strong>
                    </div>
                  </div>
                </div>
                <div className="preview-list">
                  <div className="preview-row">
                    <span className="pill-dot income-dot" />
                    <span>Salary</span>
                    <em>+₹50,000</em>
                  </div>
                  <div className="preview-row">
                    <span className="pill-dot expense-dot" />
                    <span>Food · Restaurants</span>
                    <em>−₹1,250</em>
                  </div>
                  <div className="preview-row">
                    <span className="pill-dot expense-dot" />
                    <span>Transport · Cab</span>
                    <em>−₹320</em>
                  </div>
                </div>
              </div>
              <div className="floating-chip chip-one">
                “spent 250 on lunch today” → <b>Food</b>
              </div>
              <div className="floating-chip chip-two">
                “received 50000 salary” → <b>Income</b>
              </div>
            </div>
          </div>
        </section>

        <section className="section light" id="features">
          <div className="container">
            <div className="section-head">
              <span className="eyebrow light-eyebrow">Everything in one place</span>
              <h2>Talk naturally. See clearly.</h2>
              <p>One connector gives you a full personal finance loop — capture by chat, understand in your dashboard.</p>
            </div>
            <div className="feature-grid">
              {features.map((feature) => (
                <article className="feature-card" key={feature.title}>
                  <div className="feature-icon" aria-hidden="true">
                    {feature.icon}
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section white" id="how-it-works">
          <div className="container">
            <div className="section-head">
              <span className="eyebrow light-eyebrow">Two minutes to set up</span>
              <h2>Connect once. Use everywhere.</h2>
              <p>
                Add the connector on web or desktop; it syncs to your phone app when you use the same account.
              </p>
            </div>
            <div className="steps-grid">
              <article className="step-card">
                <div className="step-num">1</div>
                <h3>Copy the MCP URL</h3>
                <p>
                  Tap the copy button above to copy <code>{CONNECTOR_URL}</code>.
                </p>
                <button className="btn btn-outline btn-sm" type="button" onClick={copyUrl}>
                  Copy connector URL
                </button>
              </article>
              <article className="step-card">
                <div className="step-num">2</div>
                <h3>Add it in your assistant</h3>
                <p>
                  Open <b>Customize → Connectors → Add → Custom → Web</b>, name it <b>Expense Tracker</b>, paste
                  the URL, and keep the recommended OAuth option.
                </p>
                <a className="text-link" href={REPO_URL} target="_blank" rel="noopener noreferrer">
                  Full web, desktop &amp; phone steps →
                </a>
              </article>
              <article className="step-card">
                <div className="step-num">3</div>
                <h3>Sign in &amp; chat</h3>
                <p>
                  Approve consent and sign in with GitHub. Then say things like “spent 250 on lunch today” or
                  “received 50000 salary”.
                </p>
                <AuthCta className="btn btn-primary btn-sm" />
              </article>
            </div>
          </div>
        </section>

        <section className="section light" id="dashboard">
          <div className="container dashboard-cta-grid">
            <div>
              <span className="eyebrow light-eyebrow">Your visual dashboard</span>
              <h2>Your month, at a glance.</h2>
              <p className="section-lead">
                Sign in with GitHub to open your spending and earnings dashboard. First login creates your
                account automatically — same data your connector uses.
              </p>
              <ul className="check-list">
                <li>Income vs expenses and net savings for the selected month</li>
                <li>Category breakdown donut with spending/income tabs</li>
                <li>6-month trend chart and month-over-month insights</li>
                <li>Budget progress bars with over-budget alerts</li>
                <li>Quick-add expense or income right from the dashboard</li>
                <li>One-click CSV export of the month</li>
              </ul>
              <div className="hero-ctas">
                <AuthCta className="btn btn-primary btn-lg" />
                <a className="btn btn-ghost-dark btn-lg" href={REPO_URL} target="_blank" rel="noopener noreferrer">
                  View source
                </a>
              </div>
            </div>
            <div className="mini-dash" aria-hidden="true">
              <div className="mini-card mini-main">
                <div className="mini-head">
                  <span>Monthly trend</span>
                  <span className="mini-tag">Last 6 months</span>
                </div>
                <div className="mini-chart">
                  {[
                    [55, 25],
                    [70, 42],
                    [64, 34],
                    [82, 48],
                    [76, 38],
                    [90, 52],
                  ].map(([income, expense], index) => (
                    <div className="mini-col" key={index}>
                      <i style={{ height: `${income}%` }} />
                      <b style={{ height: `${expense}%` }} />
                    </div>
                  ))}
                </div>
                <div className="mini-legend">
                  <span>
                    <i className="key income-key" />
                    Income
                  </span>
                  <span>
                    <i className="key expense-key" />
                    Expenses
                  </span>
                </div>
              </div>
              <div className="mini-card mini-side">
                <div className="mini-head">
                  <span>Top categories</span>
                </div>
                <div className="mini-cat">
                  <span className="cat-swatch s1" />
                  Food <b>42%</b>
                </div>
                <div className="mini-cat">
                  <span className="cat-swatch s2" />
                  Transport <b>24%</b>
                </div>
                <div className="mini-cat">
                  <span className="cat-swatch s3" />
                  Bills <b>19%</b>
                </div>
                <div className="mini-cat">
                  <span className="cat-swatch s4" />
                  Shopping <b>15%</b>
                </div>
              </div>
              <div className="mini-card mini-side2">
                <div className="mini-head">
                  <span>Savings rate</span>
                </div>
                <div className="mini-big">63%</div>
                <div className="mini-sub">of income kept this month</div>
              </div>
            </div>
          </div>
        </section>

        <section className="section white" id="examples">
          <div className="container">
            <div className="section-head">
              <span className="eyebrow light-eyebrow">Try saying</span>
              <h2>Your words become clean numbers.</h2>
            </div>
            <div className="prompt-grid">
              {prompts.map((prompt) => (
                <button
                  className="prompt-chip"
                  type="button"
                  key={prompt.text}
                  onClick={() => copyPrompt(prompt.text)}
                >
                  “{prompt.text}” <span>{prompt.tag}</span>
                </button>
              ))}
            </div>
            <p className="center micro-copy">Tap a prompt to copy it, then paste it into your assistant.</p>
          </div>
        </section>

        <section className="cta-band">
          <div className="container cta-inner">
            <div>
              <h2>Ready to see where your money goes?</h2>
              <p>Connect the free MCP server and open your dashboard in under two minutes.</p>
            </div>
            <div className="cta-actions">
              <button className="btn btn-light btn-lg" type="button" onClick={copyUrl}>
                Copy MCP URL
              </button>
              <AuthCta className="btn btn-navy btn-lg" />
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-row">
          <div className="brand footer-brand">
            <img src="/logo.svg" alt="" width="30" height="30" />
            <span>
              Expense Tracker <em>MCP</em>
            </span>
          </div>
          <p>Free remote MCP server on Render + Neon. Built for natural-language personal finance.</p>
          <div className="footer-links">
            <Link to="/dashboard">Dashboard</Link>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
              Setup guide
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
