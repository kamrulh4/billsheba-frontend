import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { BACKEND_ORIGIN } from "@/lib/api-config"
import { PROTECTED_PREFIXES } from "@/lib/routes"
import {
  ACCESS_COOKIE,
  cookieOptions,
  maxAge,
  REFRESH_COOKIE,
} from "@/lib/session-cookie-options"

type Refreshed = { access_token: string; access_token_exp: number }

/** A new access token, "rejected" when the session is over, null when Django is unreachable. */
async function refreshSession(refresh: string): Promise<Refreshed | "rejected" | null> {
  try {
    const res = await fetch(`${BACKEND_ORIGIN}/api/v1/users/login/refresh`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ refresh_token: refresh }),
      cache: "no-store",
    })
    if (res.ok) return (await res.json()) as Refreshed
    return [400, 401, 403].includes(res.status) ? "rejected" : null
  } catch {
    return null
  }
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname.replace(/\/+$/, "") || "/"
  let token =
    request.cookies.get(ACCESS_COOKIE)?.value ||
    request.headers.get("authorization")?.replace("Bearer ", "")

  // The access cookie lives one day, the refresh cookie a week: renew here so that
  // server components of this very request already see the new token.
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value
  const renewed = !token && refresh ? await refreshSession(refresh) : null
  const fresh = renewed === "rejected" ? null : renewed
  if (fresh) {
    token = fresh.access_token
    request.cookies.set(ACCESS_COOKIE, token)
  }

  const isProtected = PROTECTED_PREFIXES.some((route) => pathname.startsWith(route))

  let response: NextResponse
  if (isProtected && !token) {
    response = NextResponse.redirect(new URL("/login", request.url))
  } else if (token && ["/", "/login"].includes(pathname)) {
    response = NextResponse.redirect(new URL("/dashboard", request.url))
  } else {
    response = NextResponse.next({ request: { headers: request.headers } })
  }

  if (fresh) {
    response.cookies.set(ACCESS_COOKIE, fresh.access_token, {
      ...cookieOptions,
      maxAge: maxAge(fresh.access_token_exp),
    })
  }
  if (renewed === "rejected") response.cookies.delete(REFRESH_COOKIE)
  return response
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/dashboard",
    "/customers/:path*",
    "/organizations/:path*",
    "/packages/:path*",
    "/payments/:path*",
    "/settings/:path*",
    "/sessions/:path*",
    "/profile/:path*",
    "/accounts/:path*",
    "/complaints/:path*",
    "/payment-requests/:path*",
    "/sms/:path*",
    "/audit/:path*",
    "/receipt/:path*",
    "/billing/:path*",
    "/platform/:path*",
  ],
}
