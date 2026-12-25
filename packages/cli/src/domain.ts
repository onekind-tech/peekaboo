/** The domain in an answer, empty when it was skipped, or nothing when it is not a domain. */
export function parseDomain(answer: string): string | undefined {
  const domain = answer
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/|\/+$/g, '');
  return !domain || /^([a-z0-9-]+\.)+[a-z0-9-]+$/.test(domain) ? domain : undefined;
}
