import { AppError } from "../lib/AppError.js";

export const validate = (schemas) => (req, res, next) => {
  const validated = {};
  const details = [];

  for (const key of ["params", "query", "body"]) {
    if (!schemas[key]) continue;

    const result = schemas[key].safeParse(req[key]);

    if (result.success) {
      validated[key] = result.data;
    } else {
      details.push(
        ...result.error.issues.map((issue) => ({
          field: [key, ...issue.path].join("."),
          message: issue.message,
        }))
      );
    }
  }

  if (details.length > 0) {
    return next(new AppError("Validation failed", 400, details));
  }

  req.validated = validated;
  next();
};