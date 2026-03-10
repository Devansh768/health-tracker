import React from "react";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { api } from "../api.js";

function parseTimesInput(s) {
  return s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function nextDoseTime(med) {
  const now = dayjs();
  const times = Array.isArray(med.times) ? med.times : [];
  const upcoming = times
    .map((t) => {
      const [hh, mm] = t.split(":").map(Number);
      return now.hour(hh).minute(mm).second(0).millisecond(0);
    })
    .map((d) => (d.isBefore(now) ? d.add(1, "day") : d))
    .sort((a, b) => a.valueOf() - b.valueOf());
  return upcoming[0] || null;
}

export default function Dashboard() {
  const { t } = useTranslation();
  const [vitals, setVitals] = React.useState([]);
  const [reports, setReports] = React.useState([]);
  const [meds, setMeds] = React.useState([]);
  const [notifEnabled, setNotifEnabled] = React.useState(() => Notification?.permission === "granted");

  const [reportForm, setReportForm] = React.useState({ type: "blood", title: "", reportDate: "", notes: "" });
  const [medForm, setMedForm] = React.useState({ name: "", dosage: "", timesText: "08:00, 20:00" });

  async function refreshAll() {
    const [v, r, m] = await Promise.all([
      api.get("/api/vitals?limit=50"),
      api.get("/api/reports"),
      api.get("/api/medications")
    ]);
    setVitals(v.data.vitals || []);
    setReports(r.data.reports || []);
    setMeds(m.data.medications || []);
  }

  React.useEffect(() => {
    refreshAll();
  }, []);

  // simple medicine reminders: checks every 30s and fires if within 60s of a scheduled time
  React.useEffect(() => {
    const seen = new Set();
    const timer = setInterval(() => {
      const now = dayjs();
      meds.forEach((med) => {
        if (!med.active) return;
        const times = Array.isArray(med.times) ? med.times : [];
        times.forEach((tt) => {
          const [hh, mm] = tt.split(":").map(Number);
          const at = now.hour(hh).minute(mm).second(0).millisecond(0);
          const key = `${med.id}:${at.format("YYYY-MM-DD HH:mm")}`;
          const diff = Math.abs(at.diff(now, "second"));
          if (diff <= 60 && !seen.has(key)) {
            seen.add(key);
            if (Notification?.permission === "granted") {
              new Notification(t("medications"), { body: `${med.name} (${tt})` });
            }
          }
        });
      });
    }, 30_000);
    return () => clearInterval(timer);
  }, [meds, t]);

  async function enableNotifications() {
    if (!("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setNotifEnabled(perm === "granted");
  }

  async function addReport(e) {
    e.preventDefault();
    await api.post("/api/reports", {
      type: reportForm.type,
      title: reportForm.title,
      reportDate: reportForm.reportDate || undefined,
      notes: reportForm.notes || undefined
    });
    setReportForm({ type: reportForm.type, title: "", reportDate: "", notes: "" });
    await refreshAll();
  }

  async function addMedication(e) {
    e.preventDefault();
    const times = parseTimesInput(medForm.timesText);
    await api.post("/api/medications", {
      name: medForm.name,
      dosage: medForm.dosage || undefined,
      times
    });
    setMedForm({ name: "", dosage: "", timesText: "08:00, 20:00" });
    await refreshAll();
  }

  const latest = vitals[0];

  return (
    <div className="grid">
      <div className="card">
        <h2>{t("dashboard")}</h2>
        <div className="kpis">
          <div className="kpi">
            <div className="kpi-label">{t("heartRate")}</div>
            <div className="kpi-value">{latest?.heartBpm ?? "-"}</div>
          </div>
          <div className="kpi">
            <div className="kpi-label">{t("breathRate")}</div>
            <div className="kpi-value">{latest?.breathRpm ?? "-"}</div>
          </div>
        </div>
        <div className="row">
          <button className="btn ghost" onClick={refreshAll}>
            Refresh
          </button>
          <div className="spacer" />
          <button className="btn" onClick={enableNotifications} disabled={notifEnabled}>
            {notifEnabled ? t("notificationEnabled") : t("enableNotifications")}
          </button>
        </div>
      </div>

      <div className="card">
        <h3>{t("medications")}</h3>
        <form className="form" onSubmit={addMedication}>
          <label>
            <div className="label">{t("title")}</div>
            <input value={medForm.name} onChange={(e) => setMedForm({ ...medForm, name: e.target.value })} required />
          </label>
          <label>
            <div className="label">{t("dosage")}</div>
            <input value={medForm.dosage} onChange={(e) => setMedForm({ ...medForm, dosage: e.target.value })} />
          </label>
          <label>
            <div className="label">{t("times")}</div>
            <input
              value={medForm.timesText}
              onChange={(e) => setMedForm({ ...medForm, timesText: e.target.value })}
              required
            />
          </label>
          <button className="btn">{t("addMedication")}</button>
        </form>

        <div className="list">
          {meds.map((m) => {
            const next = nextDoseTime(m);
            return (
              <div key={m.id} className="list-item">
                <div className="strong">{m.name}</div>
                <div className="muted">
                  {(m.dosage || "").trim() ? `${m.dosage} · ` : ""}
                  {Array.isArray(m.times) ? m.times.join(", ") : ""}
                </div>
                {next ? <div className="pill">{t("nextDose")}: {next.format("DD MMM, HH:mm")}</div> : null}
              </div>
            );
          })}
          {meds.length === 0 ? <div className="muted">—</div> : null}
        </div>
      </div>

      <div className="card">
        <h3>{t("reports")}</h3>
        <form className="form" onSubmit={addReport}>
          <label>
            <div className="label">{t("reportType")}</div>
            <input
              value={reportForm.type}
              onChange={(e) => setReportForm({ ...reportForm, type: e.target.value })}
              required
            />
          </label>
          <label>
            <div className="label">{t("title")}</div>
            <input
              value={reportForm.title}
              onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })}
              required
            />
          </label>
          <label>
            <div className="label">{t("reportDate")}</div>
            <input
              value={reportForm.reportDate}
              onChange={(e) => setReportForm({ ...reportForm, reportDate: e.target.value })}
              placeholder="2026-03-10"
            />
          </label>
          <label>
            <div className="label">{t("notes")}</div>
            <textarea value={reportForm.notes} onChange={(e) => setReportForm({ ...reportForm, notes: e.target.value })} />
          </label>
          <button className="btn">{t("addReport")}</button>
        </form>

        <div className="list">
          {reports.map((r) => (
            <div key={r.id} className="list-item">
              <div className="strong">{r.title}</div>
              <div className="muted">{r.type}{r.reportDate ? ` · ${r.reportDate}` : ""}</div>
              {r.notes ? <div className="muted">{r.notes}</div> : null}
            </div>
          ))}
          {reports.length === 0 ? <div className="muted">—</div> : null}
        </div>
      </div>

      <div className="card">
        <h3>{t("vitals")}</h3>
        <div className="list">
          {vitals.slice(0, 10).map((v) => (
            <div key={v.id} className="list-item">
              <div className="strong">
                {v.heartBpm ?? "-"} BPM · {v.breathRpm ?? "-"} RPM
              </div>
              <div className="muted">{v.recordedAt}</div>
            </div>
          ))}
          {vitals.length === 0 ? <div className="muted">—</div> : null}
        </div>
      </div>
    </div>
  );
}

