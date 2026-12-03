import mysql, { type Pool } from "mysql2/promise";

const cache = globalThis as typeof globalThis & { albaDb?: Pool };

export function db() {
  if (!cache.albaDb) {
    const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;
    if (!DB_HOST || !DB_USER || !DB_PASSWORD || !DB_NAME) throw new Error("Konfigurasi MySQL belum lengkap.");
    cache.albaDb = mysql.createPool({
      allowPublicKeyRetrieval: DB_HOST === "127.0.0.1",
    host: DB_HOST, port: Number(DB_PORT || 3306), user: DB_USER,
      password: DB_PASSWORD, database: DB_NAME, connectionLimit: 5,
      timezone: "Z",
    });
  }
  return cache.albaDb;
}
