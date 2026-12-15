import { z } from "zod";
import dotenv from "dotenv";
import path from "path";

// Determine environment from NODE_ENV or default to 'development'
const envName = process.env.NODE_ENV || "development";

// Map environment to corresponding .env file
const envFileMap = {
  development: ".env.dev",
  test: ".env.test",
  production: ".env.prod",
};

// Load the correct .env file
const envFilePath = path.resolve(process.cwd(), envFileMap[envName]);
dotenv.config({ path: envFilePath });

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3000),
  DB_HOST: z.string(),
  DB_USER: z.string(),
  DB_PASSWORD: z.string(),
  DB_NAME: z.string(),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("1d"),
  APP_URL: z.url()
})

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const env = parsed.data;