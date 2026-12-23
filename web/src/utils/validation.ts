const EMAIL_REGEX = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export interface PasswordRuleResult {
  minLength: boolean;
  hasUppercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  noSpaces: boolean;
  isValid: boolean;
}

/**
 * Matches the exact rules enforced in SignUp.swift and newpassword.php:
 * - At least 8 characters
 * - At least 1 uppercase letter
 * - At least 1 number
 * - At least 1 special character (non-alphanumeric)
 * - No whitespace
 */
export function validatePasswordRules(password: string): PasswordRuleResult {
  const minLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^a-zA-Z0-9\s]/.test(password);
  const noSpaces = !/\s/.test(password);

  return {
    minLength,
    hasUppercase,
    hasNumber,
    hasSpecial,
    noSpaces,
    isValid: minLength && hasUppercase && hasNumber && hasSpecial && noSpaces,
  };
}

export function isValidOtp(otp: string): boolean {
  return /^[0-9]{6}$/.test(otp.trim());
}
