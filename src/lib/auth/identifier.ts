export type IdentifierType = 'EMAIL' | 'PHONE' | 'INVALID';

/**
 * Detects whether the provided identifier is an Email, Phone number, or Invalid.
 */
export function detectIdentifierType(input: string): IdentifierType {
  const trimmed = input.trim();
  if (!trimmed) return 'INVALID';

  // Check email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (emailRegex.test(trimmed)) {
    return 'EMAIL';
  }

  // Check phone number: allows optional '+', spaces, dashes, parentheses, dots and digits
  // Minimum 7 digits, max 15 digits (E.164 standard limit)
  const phoneDigitsOnly = trimmed.replace(/\D/g, '');
  if (phoneDigitsOnly.length >= 7 && phoneDigitsOnly.length <= 15) {
    // Basic phone pattern check
    const phoneRegex = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\./0-9]*$/;
    if (phoneRegex.test(trimmed)) {
      return 'PHONE';
    }
  }

  return 'INVALID';
}

/**
 * Normalizes email address to lower-case trimmed string.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Normalizes phone number by removing spaces, dashes, parentheses.
 */
export function normalizePhone(phone: string): string {
  return phone.trim().replace(/[\s\-\(\)\.]/g, '');
}

/**
 * Validates email format strictly.
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Validates phone format strictly.
 */
export function isValidPhone(phone: string): boolean {
  const phoneDigitsOnly = phone.trim().replace(/\D/g, '');
  return phoneDigitsOnly.length >= 7 && phoneDigitsOnly.length <= 15;
}
