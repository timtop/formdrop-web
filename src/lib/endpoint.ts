export const FORM_ORIGIN = process.env.NEXT_PUBLIC_FORM_ORIGIN || 'http://localhost:4000';

export const endpointFor = (hashid: string) => `${FORM_ORIGIN}/f/${hashid}`;

export function timeAgo(iso: string | null) {
  if (!iso) return 'never';
  const then = new Date(iso).getTime();
  const s = Math.round((Date.now() - then) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
