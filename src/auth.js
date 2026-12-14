const enc = new TextEncoder();
const dec = new TextDecoder();

async function digest(s) {
  return crypto.subtle.digest('SHA-256', enc.encode(s));
}

/** Constant-time string comparison. Compares SHA-256 digests so length is not leaked. */
export async function safeEqual(a, b) {
  const [ha, hb] = await Promise.all([digest(String(a)), digest(String(b))]);
  if (typeof crypto.subtle.timingSafeEqual === 'function') return crypto.subtle.timingSafeEqual(ha, hb);
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export function unauthorized() {
  return new Response('Authentication required.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Yummy Bistro Admin", charset="UTF-8"',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

export async function requireBasicAuth(request, env) {
  if (!env.ADMIN_USER || !env.ADMIN_PASS) return new Response('Admin not configured.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const header = request.headers.get('Authorization');
  if (!header) return unauthorized();
  const [scheme, encoded] = header.split(' ');
  if (scheme !== 'Basic' || !encoded) return unauthorized();
  if (encoded.length > 512) return unauthorized();
  let decoded;
  try {
    decoded = dec.decode(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)));
  } catch {
    return unauthorized();
  }
  const idx = decoded.indexOf(':');
  if (idx === -1) return unauthorized();
  const user = decoded.slice(0, idx), pass = decoded.slice(idx + 1);
  const [userOk, passOk] = await Promise.all([safeEqual(user, env.ADMIN_USER), safeEqual(pass, env.ADMIN_PASS)]);
  return userOk && passOk ? null : unauthorized();
}
