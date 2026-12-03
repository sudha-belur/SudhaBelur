export class AppError extends Error {
  constructor(status, code, message, fields = undefined) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function validationError(message = 'Please check the submitted information.', fields = {}) {
  return new AppError(400, 'VALIDATION_ERROR', message, fields);
}

export function unauthorizedError(message = 'Authentication is required.') {
  return new AppError(401, 'UNAUTHORIZED', message);
}

export function forbiddenError(message = 'You do not have permission to perform this action.') {
  return new AppError(403, 'FORBIDDEN', message);
}

export function notFoundError(message = 'The requested resource was not found.') {
  return new AppError(404, 'NOT_FOUND', message);
}

export function conflictError(message = 'The request conflicts with the current resource state.') {
  return new AppError(409, 'CONFLICT', message);
}

export function tooManyRequestsError(message = 'Too many requests. Please try again later.') {
  return new AppError(429, 'RATE_LIMITED', message);
}
