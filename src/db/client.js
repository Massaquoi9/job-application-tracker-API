import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { env } from "../config/env.js";

const adapter = new PrismaMariaDb({
  host: env.DB_HOST,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  connectionLimit: 10,
  allowPublicKeyRetrieval: true, // local dev only
});

export const prisma = new PrismaClient({ adapter });

export async function checkConnection() {
  await prisma.$queryRaw`SELECT 1`;
}