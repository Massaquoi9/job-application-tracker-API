res.status(status).json({
  error: status >= 500 ? "Server Error" : err.message,
  ...(err.details && { details: err.details }),
  ...(env.NODE_ENV === "development" && { stack: err.stack }),
});