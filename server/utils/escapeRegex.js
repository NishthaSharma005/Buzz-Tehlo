const MAX_SEARCH_LENGTH = 100;

/**
 * Escapes special regular expression characters in user-provided search strings
 * and caps input length to prevent regex injection or unsafe pattern evaluation.
 */
export function escapeRegex(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim().slice(0, MAX_SEARCH_LENGTH);
  if (!trimmed) return "";
  return trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
