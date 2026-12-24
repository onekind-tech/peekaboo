export const hostOf = (url: string): string =>
  URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, '') : '';

// People paste addresses, so https://www.example.com/page is taken as example.com.
export function hostFrom(text: string): string {
  const typed = text.trim();
  return hostOf(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`);
}
