export class AppError extends Error {
  constructor(message, status = 500, details, code) {
    super(message);
    this.status = status;
    this.details = details;
    this.code = code;
  }
}