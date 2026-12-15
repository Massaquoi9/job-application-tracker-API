import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../db/client.js";
import { AppError } from "../lib/AppError.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(new AppError("Authentication required", 401));
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return next(new AppError("Invalid or expired token", 401));
  }

  const user = await prisma.user.findUnique({
    where: { id: Number(payload.sub) },
    select: { id: true, tokens_valid_after: true },
  });

  const changedAt = user?.tokens_valid_after
    ? Math.floor(user.tokens_valid_after.getTime() / 1000)
    : 0;

  if (!user || payload.iat < changedAt) {
    return next(new AppError("Invalid or expired token", 401));
  }

  req.user = { id: Number(user.id) };
  next();
}