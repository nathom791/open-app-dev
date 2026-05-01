export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

export function collectValidation(fn: () => void): ValidationResult {
  try {
    fn();
    return { ok: true, errors: [] };
  } catch (error) {
    return { ok: false, errors: [error instanceof Error ? error.message : String(error)] };
  }
}
