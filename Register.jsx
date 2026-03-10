import React from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api } from "../api.js";
import { AuthContext } from "../App.jsx";

export default function Register() {
  const { t } = useTranslation();
  const auth = React.useContext(AuthContext);
  const nav = useNavigate();
  const [displayName, setDisplayName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/api/auth/register", { email, password, displayName });
      auth.login(res.data);
      nav("/");
    } catch (err) {
      setError(err?.response?.data?.error || "register_failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2>{t("register")}</h2>
      <form onSubmit={submit} className="form">
        <label>
          <div className="label">{t("name")}</div>
          <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </label>
        <label>
          <div className="label">{t("email")}</div>
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        </label>
        <label>
          <div className="label">{t("password")}</div>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            minLength={6}
            required
          />
        </label>
        {error ? <div className="error">{error}</div> : null}
        <button className="btn" disabled={loading}>
          {t("register")}
        </button>
      </form>
      <div className="muted">
        {t("login")}?: <Link to="/login">{t("login")}</Link>
      </div>
    </div>
  );
}

