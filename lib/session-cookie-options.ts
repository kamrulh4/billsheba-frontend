export const ACCESS_COOKIE = "token"
export const REFRESH_COOKIE = "refresh"

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
}

/** Seconds until the token's `exp`, so the cookie never outlives it by much. */
export const maxAge = (exp: number) => Math.max(exp - Math.floor(Date.now() / 1000), 60)
