import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email().max(255));
const registerPassword = z.string()
  .min(8, "Password must be at least 8 characters")
  .max(20, "Password must be at most 20 characters")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/\d/, "Password must contain at least one number")
  .regex(/[@#$!%*?&]/, "Password must contain at least one special character (@ # $ ! % * ? &)")
  .transform(pwd => pwd); // optional: normalize or store in a specific form

const loginPassword = z
  .string()
  .min(1, "Password is required");


export const registerBody = z.object({
  email,
  password: registerPassword,
});

export const loginBody = z.object({
  email,
  password: loginPassword,
});

export const forgotPasswordBody = z.object({ email });

export const resetPasswordBody = z.object({
  token: z.string().length(64),
  password: registerPassword,
});