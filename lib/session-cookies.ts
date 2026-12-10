import "server-only"
import { cookies } from "next/headers"
import {
  ACCESS_COOKIE,
  cookieOptions,
  maxAge,
  REFRESH_COOKIE,
} from "@/lib/session-cookie-options"

export { ACCESS_COOKIE, REFRESH_COOKIE }

type Tokens = {
  access_token: string
  access_token_exp: number
  refresh_token?: string
  refresh_token_exp?: number
}

export async function setSessionCookies(t: Tokens) {
  const store = await cookies()
  store.set(ACCESS_COOKIE, t.access_token, {
    ...cookieOptions,
    maxAge: maxAge(t.access_token_exp),
  })
  if (t.refresh_token && t.refresh_token_exp) {
    store.set(REFRESH_COOKIE, t.refresh_token, {
      ...cookieOptions,
      maxAge: maxAge(t.refresh_token_exp),
    })
  }
}

export async function clearSessionCookies() {
  const store = await cookies()
  store.delete(ACCESS_COOKIE)
  store.delete(REFRESH_COOKIE)
}
