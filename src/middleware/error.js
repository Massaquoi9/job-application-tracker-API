import { env } from "../config/env.js";

export function errorHandler(err, req, res, next) {
  const status = err.status ?? 500;

  console.error({
    message: err.message,
    status: err.status,
    details: err.details,
  });

  res.status(status).json({
    message: status >= 500 ? "Server Error" : err.message,
    ...(err.details && { details: err.details }),
    ...(env.NODE_ENV === "development" && { stack: err.stack }),
  });
}