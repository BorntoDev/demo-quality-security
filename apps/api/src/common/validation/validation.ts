import { BadRequestException, ValidationError, ValidationPipe } from '@nestjs/common';

/** Constraints that mean "the value is missing" are reported before format errors. */
const PRIORITY_CONSTRAINTS = ['isDefined', 'isNotEmpty'];

/**
 * Global ValidationPipe:
 * - whitelist + forbidNonWhitelisted: unknown properties are rejected (no mass assignment)
 * - transform: query strings are converted to the DTO types (e.g. page -> number)
 * - errors are returned per field: { errors: { title: 'Title is required' } }
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) =>
      new BadRequestException({
        message: 'Validation failed',
        errors: flattenValidationErrors(errors),
      }),
  });
}

export function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = '',
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const error of errors) {
    const path = parentPath ? `${parentPath}.${error.property}` : error.property;

    if (error.constraints) {
      const priority = PRIORITY_CONSTRAINTS.find((name) => error.constraints?.[name]);
      result[path] = priority
        ? error.constraints[priority]
        : (Object.values(error.constraints)[0] ?? 'Invalid value');
    }

    if (error.children && error.children.length > 0) {
      Object.assign(result, flattenValidationErrors(error.children, path));
    }
  }

  return result;
}

/** class-transformer helper: trims strings, leaves other types untouched. */
export const trimString = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;
