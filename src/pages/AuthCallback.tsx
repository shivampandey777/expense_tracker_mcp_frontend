import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUrl, setToken } from "../api";

export default function AuthCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash;
    const token = new URLSearchParams(hash).get("token");
    if (token) {
      setToken(token);
      window.history.replaceState(null, "", "/dashboard");
      navigate("/dashboard", { replace: true });
    } else {
      setError("The sign-in token is missing. Please start sign-in again.");
    }
  }, [navigate]);

  if (error) {
    return (
      <div className="error-page">
        <main className="error-card">
          <img src="/logo.svg" alt="Expense Tracker MCP" width="72" height="72" />
          <h1>Sign-in failed</h1>
          <p>{error}</p>
          <div className="error-actions">
            <a className="btn btn-primary" href={loginUrl()}>
              Try signing in again
            </a>
            <Link className="btn btn-outline" to="/">
              Back to home
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="loading-page">
      <div className="loading-card">
        <img src="/logo.svg" alt="Expense Tracker MCP" width="64" height="64" />
        <p>Finishing sign-in…</p>
      </div>
    </div>
  );
}
