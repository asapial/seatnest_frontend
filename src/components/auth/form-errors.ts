import { ApiError } from "@/lib/api/core";

/** Maps API validation errors onto local form fields, keeping a readable fallback. */
export function applyFormError(
  error: unknown,
  options: {
    knownFields: string[];
    /** API field name → local field name. */
    aliases?: Record<string, string>;
    setErrors: (errors: Record<string, string>) => void;
    setFormError: (message: string | null) => void;
  },
): void {
  const { knownFields, aliases = {}, setErrors, setFormError } = options;
  if (error instanceof ApiError) {
    const mapped: Record<string, string> = {};
    for (const [apiKey, message] of Object.entries(error.fieldErrors)) {
      const localKey = aliases[apiKey] ?? apiKey;
      if (knownFields.includes(localKey) && !(localKey in mapped)) mapped[localKey] = message;
    }
    setErrors(mapped);
    setFormError(Object.keys(mapped).length > 0 ? null : error.message);
    return;
  }
  setErrors({});
  setFormError(error instanceof Error && error.message ? error.message : "Something went wrong. Please try again.");
}
