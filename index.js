import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { openDb, run, get, all } from "./db.js";
import { migrate } from "./migrate.js";
import { requireAuth, signToken } from "./auth.js";

const PORT = Number(process.env.PORT ?? 4000);
const JWT_SECRET = process.env.JWT_SECRET ?? "dev_secret_change_me";
const DATABASE_FILE = process.env.DATABASE_FILE ?? "./data/app.db";
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";

const db = openDb({ filename: DATABASE_FILE });
await migrate(db);

const app = express();
app.use(helmet());
app.use(morgan("dev"));
app.use(express.json({ limit: "1mb" }));
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: false
  })
);

app.get("/api/health", (req, res) => res.json({ ok: true }));

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  displayName: z.string().min(1).max(80).optional()
});

app.post("/api/auth/register", async (req, res) => {
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_body" });
  const { email, password, displayName } = parsed.data;

  const password_hash = await bcrypt.hash(password, 10);
  try {
    const result = await run(
      db,
      "INSERT INTO users(email, password_hash, display_name) VALUES(?,?,?)",
      [email.toLowerCase(), password_hash, displayName ?? null]
    );
    const user = { id: result.lastID, email: email.toLowerCase(), role: "patient" };
    const token = signToken({ user, jwtSecret: JWT_SECRET });
    return res.json({ token, user });
  } catch (e) {
    if (String(e?.message ?? "").includes("UNIQUE")) {
      return res.status(409).json({ error: "email_taken" });
    }
    return res.status(500).json({ error: "server_error" });
  }
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

app.post("/api/auth/login", async (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_body" });
  const { email, password } = parsed.data;

  const userRow = await get(db, "SELECT id, email, password_hash, role FROM users WHERE email = ?", [
    email.toLowerCase()
  ]);
  if (!userRow) return res.status(401).json({ error: "invalid_credentials" });
  const ok = await bcrypt.compare(password, userRow.password_hash);
  if (!ok) return res.status(401).json({ error: "invalid_credentials" });

  const user = { id: userRow.id, email: userRow.email, role: userRow.role };
  const token = signToken({ user, jwtSecret: JWT_SECRET });
  return res.json({ token, user });
});

const authed = requireAuth(JWT_SECRET);

app.get("/api/me", authed, async (req, res) => {
  const row = await get(db, "SELECT id, email, role, display_name FROM users WHERE id = ?", [req.user.id]);
  return res.json({ user: row });
});

// Reports (blood report etc.)
const CreateReportSchema = z.object({
  type: z.string().min(1).max(40), // e.g. blood, prescription, scan
  title: z.string().min(1).max(120),
  reportDate: z.string().min(4).max(30).optional(),
  notes: z.string().max(2000).optional()
});

app.get("/api/reports", authed, async (req, res) => {
  const rows = await all(
    db,
    "SELECT id, type, title, report_date as reportDate, notes, created_at as createdAt FROM reports WHERE user_id = ? ORDER BY created_at DESC",
    [req.user.id]
  );
  return res.json({ reports: rows });
});

app.post("/api/reports", authed, async (req, res) => {
  const parsed = CreateReportSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_body" });
  const { type, title, reportDate, notes } = parsed.data;
  const result = await run(
    db,
    "INSERT INTO reports(user_id, type, title, report_date, notes) VALUES(?,?,?,?,?)",
    [req.user.id, type, title, reportDate ?? null, notes ?? null]
  );
  return res.status(201).json({ id: result.lastID });
});

// Medications & schedule (notification happens on client)
const MedicationSchema = z.object({
  name: z.string().min(1).max(120),
  dosage: z.string().max(120).optional(),
  times: z.array(z.string().regex(/^\d{2}:\d{2}$/)).min(1).max(10), // ["08:00","14:00"]
  startDate: z.string().min(4).max(30).optional(),
  endDate: z.string().min(4).max(30).optional(),
  active: z.boolean().optional()
});

app.get("/api/medications", authed, async (req, res) => {
  const rows = await all(
    db,
    "SELECT id, name, dosage, times_json as timesJson, start_date as startDate, end_date as endDate, active, created_at as createdAt FROM medications WHERE user_id = ? ORDER BY created_at DESC",
    [req.user.id]
  );
  const meds = rows.map((r) => ({
    ...r,
    times: safeJsonParse(r.timesJson, [])
  }));
  return res.json({ medications: meds });
});

app.post("/api/medications", authed, async (req, res) => {
  const parsed = MedicationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_body" });
  const { name, dosage, times, startDate, endDate, active } = parsed.data;
  const result = await run(
    db,
    "INSERT INTO medications(user_id, name, dosage, times_json, start_date, end_date, active) VALUES(?,?,?,?,?,?,?)",
    [
      req.user.id,
      name,
      dosage ?? null,
      JSON.stringify(times),
      startDate ?? null,
      endDate ?? null,
      active === false ? 0 : 1
    ]
  );
  return res.status(201).json({ id: result.lastID });
});

// Vitals ingestion from light sensor device/app
const VitalsSchema = z.object({
  userId: z.number().int().positive().optional(), // optional for authed users
  source: z.string().min(1).max(40).optional(),
  heartBpm: z.number().finite().nonnegative().optional(),
  breathRpm: z.number().finite().nonnegative().optional(),
  rawLight: z.number().finite().optional(),
  recordedAt: z.string().min(4).max(40).optional()
});

app.post("/api/vitals", authed, async (req, res) => {
  const parsed = VitalsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "invalid_body" });
  const v = parsed.data;
  const userId = v.userId ?? req.user.id;
  if (userId !== req.user.id && req.user.role !== "admin") return res.status(403).json({ error: "forbidden" });

  const result = await run(
    db,
    "INSERT INTO vitals(user_id, source, heart_bpm, breath_rpm, raw_light, recorded_at) VALUES(?,?,?,?,?,COALESCE(?, datetime('now')))",
    [
      userId,
      v.source ?? "light_sensor",
      v.heartBpm ?? null,
      v.breathRpm ?? null,
      v.rawLight ?? null,
      v.recordedAt ?? null
    ]
  );
  return res.status(201).json({ id: result.lastID });
});

app.get("/api/vitals", authed, async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 50), 500);
  const rows = await all(
    db,
    "SELECT id, source, heart_bpm as heartBpm, breath_rpm as breathRpm, raw_light as rawLight, recorded_at as recordedAt FROM vitals WHERE user_id = ? ORDER BY recorded_at DESC LIMIT ?",
    [req.user.id, limit]
  );
  return res.json({ vitals: rows });
});

function safeJsonParse(s, fallback) {
  try {
    return JSON.parse(s);
  } catch {
    return fallback;
  }
}

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`API listening on http://localhost:${PORT}`);
});

