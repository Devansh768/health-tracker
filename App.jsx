import React from "react";
import { Routes, Route, Navigate, Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";

function useAuth() {
  const [token, setToken] = React.useState(() => localStorage.getItem("token"));
  const [user, setUser] = React.useState(() => {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  });

  const login = (payload) => {
    localStorage.setItem("token", payload.token);
    localStorage.setItem("user", JSON.stringify(payload.user));
    setToken(payload.token);
    setUser(payload.user);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  };

  return { token, user, login, logout };
}

export const AuthContext = React.createContext(null);

function Protected({ children }) {
  const auth = React.useContext(AuthContext);
  if (!auth?.token) return <Navigate to="/login" replace />;
  return children;
}

function TopBar() {
  const { t, i18n } = useTranslation();
  const auth = React.useContext(AuthContext);
  const nav = useNavigate();

  const setLang = (lng) => {
    i18n.changeLanguage(lng);
    localStorage.setItem("lang", lng);
  };

  return (
    <div className="topbar">
      <div className="brand">
        <span className="dot" />
        <span>{t("appName")}</span>
      </div>
      <div className="topbar-right">
        <label className="lang">
          <span>{t("language")}</span>
          <select value={i18n.language} onChange={(e) => setLang(e.target.value)}>
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
            <option value="te">తెలుగు</option>
          </select>
        </label>
        {auth?.token ? (
          <>
            <Link to="/">{t("dashboard")}</Link>
            <button
              className="btn ghost"
              onClick={() => {
                auth.logout();
                nav("/login");
              }}
            >
              {t("logout")}
            </button>
          </>
        ) : (
          <>
            <Link to="/login">{t("login")}</Link>
            <Link to="/register">{t("register")}</Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const auth = useAuth();
  return (
    <AuthContext.Provider value={auth}>
      <div className="app-shell">
        <TopBar />
        <div className="container">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/"
              element={
                <Protected>
                  <Dashboard />
                </Protected>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </AuthContext.Provider>
  );
}

