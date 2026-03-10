import fs from "node:fs";
import path from "node:path";
import sqlite3 from "sqlite3";

export function openDb({ filename }) {
  const dir = path.dirname(filename);
  fs.mkdirSync(dir, { recursive: true });
  const db = new sqlite3.Database(filename);
  db.exec("PRAGMA foreign_keys = ON;");
  return db;
}

export function run(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

export function get(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row ?? null);
    });
  });
}

export function all(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows ?? []);
    });
  });
}

