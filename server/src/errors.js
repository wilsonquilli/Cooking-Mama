import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (what) => new HttpError(404, `${what} not found.`);

// eslint-disable-next-line no-unused-vars -- Express needs all four arguments
export function handleError(error, req, res, next) {
  if (error instanceof ZodError) {
    const [issue] = error.issues;
    const field = issue.path.join('.');
    return res.status(400).json({ error: field ? `${field}: ${issue.message}` : issue.message });
  }
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(error);
  return res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
}
