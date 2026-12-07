import { AppError } from '../utils/AppError.js';

/** Validates and replaces req[part] with the parsed (stripped, coerced) value. */
export const validate = (schema, part = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[part] ?? {});
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return next(AppError.badRequest(details[0]?.message ?? 'Dados inválidos.', details));
  }
  // why: Express 5 exposes req.query as a getter, so it must be redefined rather than assigned.
  Object.defineProperty(req, part, { value: result.data, writable: true, configurable: true });
  return next();
};
