/**
 * Public API / WebSocket URLs for client-side code.
 * Set in production via NEXT_PUBLIC_* env vars (see .env.example).
 */
const rawApi = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const API_BASE = rawApi.replace(/\/$/, '');

export const API_URL = `${API_BASE}/api`;

/** WebSocket origin (no path). Uses WSS when API URL is https. */
export function getWebSocketOrigin(): string {
  const explicit = process.env.NEXT_PUBLIC_WS_URL;
  if (explicit) return explicit.replace(/\/$/, '');
  return API_BASE.replace(/^http/, 'ws');
}

export function getWebSocketUrl(token: string): string {
  return `${getWebSocketOrigin()}?token=${encodeURIComponent(token)}`;
}
