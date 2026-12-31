import { supabase } from './supabase';
import { GOOGLE_CLIENT_ID, SITE_URL } from './site';
import { sichaIdFromPath } from './sichaPage';

// Google names the address it returns to ("continue to ..."). Going through
// Supabase shows Supabase's address, so here Google returns straight to this
// site with a signed token, which Supabase then checks.

const KEY = 'sichos-google-login';
const canReturnHere = window.location.origin + '/' === SITE_URL;
const randomText = () => [...crypto.getRandomValues(new Uint8Array(24))].map((n) => n.toString(16).padStart(2, '0')).join('');

async function sha256(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((n) => n.toString(16).padStart(2, '0')).join('');
}

/** Leaves for Google. Returns an error message if it couldn't. */
export async function startGoogleLogin(): Promise<string | null> {
  if (!canReturnHere) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    return error?.message ?? null;
  }
  try {
    const nonce = randomText();
    const state = randomText();
    localStorage.setItem(KEY, JSON.stringify({ nonce, state, path: window.location.pathname }));
    window.location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: SITE_URL,
      response_type: 'id_token',
      scope: 'openid email profile',
      nonce: await sha256(nonce),
      state,
      prompt: 'select_account',
    }));
    return null;
  } catch {
    return "Google login couldn't start. Please try again.";
  }
}

const FAILED = "Google login didn't finish. Please try again.";

async function finish(): Promise<string | null> {
  const params = new URLSearchParams(window.location.hash.slice(1));
  window.history.replaceState(null, '', window.location.pathname);
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { nonce: string; state: string; path?: string } | null;
    localStorage.removeItem(KEY);
    // Google always returns to the home page; go on to the sicha they logged in from
    if (saved?.path && sichaIdFromPath(saved.path)) window.history.replaceState(null, '', saved.path);
    if (params.get('error') === 'access_denied') return null; // they pressed Cancel
    const token = params.get('id_token');
    if (!token || !saved || saved.state !== params.get('state')) return FAILED;
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token, nonce: saved.nonce });
    return error ? FAILED : null;
  } catch {
    return FAILED;
  }
}

/** Set when the page was opened by Google returning; resolves to an error message or null. */
export const googleReturn: Promise<string | null> | null =
  canReturnHere && /[#&]state=/.test(window.location.hash) && /[#&](id_token|error)=/.test(window.location.hash) ? finish() : null;
