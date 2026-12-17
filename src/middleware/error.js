import { env } from "../config/env.js";
import { AppError } from "../lib/AppError.js";

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const status = err.status ?? 500;

  if (status >= 500) console.error(err);

  res.status(status).json({
    message: status >= 500 ? "Server Error" : err.message,
    ...(err.details && { details: err.details }),
    ...(err instanceof AppError && err.code && { code: err.code }),
    ...(env.NODE_ENV === "development" && { stack: err.stack }),
  });
}