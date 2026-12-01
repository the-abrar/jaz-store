import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// The backend enforces an origin-based CORS allowlist. Requests flowing
// through the /backend same-origin proxy carry the browser's Origin header,
// which the backend rejects unless it is allowlisted (e.g. localhost:3000
// is not allowlisted against the production backend). Strip it so the
// backend sees a no-origin request, the same as a server-to-server call.
// Cookies and credentials are unaffected; same-origin requests are not
// subject to CORS in the browser.
export function middleware(request: NextRequest): NextResponse {
  if (request.nextUrl.pathname.startsWith('/backend/')) {
    const headers = new Headers(request.headers);
    headers.delete('origin');
    return NextResponse.next({ request: { headers } });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/backend/:path*'],
};
