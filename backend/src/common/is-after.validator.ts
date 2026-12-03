import { registerDecorator, ValidationArguments, ValidationOptions } from 'class-validator';

// `@IsAfter('startDate')`: the date string must be strictly later than the other property.
// Skipped when either side is missing; PATCH re-checks against the stored value in the service.
export function IsAfter(property: string, options?: ValidationOptions) {
  return (object: object, propertyName: string) =>
    registerDecorator({
      name: 'isAfter',
      target: object.constructor,
      propertyName,
      constraints: [property],
      options,
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const other = (args.object as Record<string, unknown>)[property];
          if (typeof value !== 'string' || typeof other !== 'string') return true;
          return new Date(value) > new Date(other);
        }
      }
    });
}
