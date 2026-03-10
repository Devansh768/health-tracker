import React from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api } from "../api.js";
import { AuthContext } from "../App.jsx";

export default function Login() {
  const { t } = useTranslation();
  const auth = React.useContext(AuthContext);
  const nav = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/api/auth/login", { email, password });
      auth.login(res.data);
      nav("/");
    } catch (err) {
      setError(err?.response?.data?.error || "login_failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h2>{t("login")}</h2>
      <form onSubmit={submit} className="form">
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
            required
          />
        </label>
        {error ? <div className="error">{error}</div> : null}
        <button className="btn" disabled={loading}>
          {t("login")}
        </button>
      </form>
      <div className="muted">
        {t("register")}?: <Link to="/register">{t("register")}</Link>
      </div>
    </div>
  );
}

