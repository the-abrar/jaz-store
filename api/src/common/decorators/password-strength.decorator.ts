import {
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'passwordStrength' })
export class PasswordStrengthConstraint implements ValidatorConstraintInterface {
  validate(password: string): boolean {
    if (!password || password.length < 8) return false;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasDigit = /[0-9]/.test(password);
    const hasSymbol = /[^A-Za-z0-9]/.test(password);
    return hasUpper && hasLower && hasDigit && hasSymbol;
  }

  defaultMessage(): string {
    return 'Password must be at least 8 characters with uppercase, lowercase, number, and symbol';
  }
}

export function IsStrongPassword(validationOptions?: ValidationOptions) {
  return registerDecorator({
    target: PasswordStrengthConstraint,
    propertyName: 'password',
    options: validationOptions,
    constraints: [],
    validator: PasswordStrengthConstraint,
  });
}
