import { createClient } from '@supabase/supabase-js';

const { VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_API_URL } = import.meta.env;

// An expired or used email link comes back with its error in the address. Read it before
// Supabase starts, and remove it so a refresh doesn't show it again.
const linkParams = new URLSearchParams(window.location.hash.slice(1));
export const linkError = linkParams.get('error_code') || linkParams.get('error');
if (linkError) window.history.replaceState(null, '', window.location.pathname);

// Without settings the site still works, just without accounts.
export const supabase = VITE_SUPABASE_URL && VITE_SUPABASE_PUBLISHABLE_KEY && VITE_API_URL
  ? createClient(VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY)
  : null;

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }

  // Worth trying again: no connection, or the server had a problem of its own.
  get isTemporary() {
    return this.status === 0 || this.status >= 500;
  }
}

export async function api(userId, method, path, body) {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.user.id !== userId) throw new ApiError(401, 'Please log in again.');

  const content = body && JSON.stringify(body);
  let response;
  try {
    response = await fetch(VITE_API_URL.replace(/\/$/, '') + path, {
      method,
      headers: { authorization: `Bearer ${session.access_token}`, 'content-type': 'application/json' },
      body: content,
      // Lets a change finish saving even if the page closes. Browsers only allow this for small ones.
      keepalive: method !== 'GET' && (content?.length ?? 0) < 50000,
    });
  } catch {
    throw new ApiError(0, "Can't reach the Cooking Mama server.");
  }
  if (response.status === 204) return null;
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, result?.error || 'Something went wrong. Please try again.');
  return result;
}
