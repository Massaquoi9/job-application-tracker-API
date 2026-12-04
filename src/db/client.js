import mysql from "mysql2/promise"
import { env } from "../config/env.js"

export const pool = mysql.createPool({
  host: env.DB_HOST,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  name: env.DB_NAME
});

export async function checkConnection() {
  const connection = await pool.getConnection();
  connection.release();
}