export const KEEP_MONTHS = [12, 24] as const;
// Null keeps visits forever.
export type KeepMonths = (typeof KEEP_MONTHS)[number] | null;
