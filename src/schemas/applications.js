import { z } from "zod";

const STATUSES = ["saved", "applied", "interview", "offer", "rejected", "withdrawn"];
const WORK_MODES = ["remote", "hybrid", "onsite"];
const EMPLOYMENT_TYPES = ["full_time", "part_time", "contract", "internship"];
const SALARY_PERIODS = ["hourly", "monthly", "annual"];

const text = (max) => z.string().trim().min(1).max(max);

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .transform((s) => new Date(s))
  .refine((d) => !Number.isNaN(d.getTime()), "Invalid date");

const fields = {
  company: text(100),
  job_title: text(100),
  job_url: z.url().max(2048).nullable().optional(),
  location: text(120).nullable().optional(),
  work_mode: z.enum(WORK_MODES).nullable().optional(),
  employment_type: z.enum(EMPLOYMENT_TYPES).optional(),
  status: z.enum(STATUSES).optional(),
  salary_min: z.number().nonnegative().nullable().optional(),
  salary_max: z.number().nonnegative().nullable().optional(),
  salary_currency: z.string().length(3).toUpperCase().optional(),
  salary_period: z.enum(SALARY_PERIODS).optional(),
  source: text(100).nullable().optional(),
  date_applied: dateOnly.nullable().optional(),
  follow_up_date: dateOnly.nullable().optional(),
  notes: z.string().max(10000).nullable().optional(),
};

const salaryRangeOk = (d) =>
  d.salary_min == null || d.salary_max == null || d.salary_min <= d.salary_max;

export const createBody = z
  .object(fields)
  .refine(salaryRangeOk, { message: "salary_min cannot exceed salary_max" });

export const updateBody = z
  .object(fields)
  .partial()
  .refine((d) => Object.keys(d).length > 0, {
    message: "Provide at least one field to update",
  })
  .refine(salaryRangeOk, { message: "salary_min cannot exceed salary_max" });

export const idParams = z.object({
  id: z.coerce.number().int().positive(),
});

export const listQuery = z.object({
  status: z.enum(STATUSES).optional(),
  q: z.string().trim().min(1).max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});