export type ErrorCode =
  | "UNAUTHORIZED"
  | "VALIDATION"
  | "INPUT_INVALID"
  | "EMAIL_SERVICE"
  | "UNKNOWN";

export class AppError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
  }
}

export class AuthError extends AppError {
  constructor(message = "Unauthorized") {
    super("UNAUTHORIZED", message);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super("VALIDATION", message);
  }
}

export class InputError extends AppError {
  constructor(message: string) {
    super("INPUT_INVALID", message);
  }
}

export class EmailServiceError extends AppError {
  readonly cause: unknown;

  constructor(message: string, cause: unknown) {
    super("EMAIL_SERVICE", message);
    this.cause = cause;
  }
}
