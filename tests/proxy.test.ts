import { NextRequest } from "next/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { proxy } from "@/proxy"

const visit = (path: string, cookie = "") =>
  proxy(new NextRequest(`http://localhost${path}`, { headers: { cookie } }))

const backend = (status: number, body: object = {}) => {
  const fetch = vi.fn(async () => Response.json(body, { status }))
  vi.stubGlobal("fetch", fetch)
  return fetch
}

describe("proxy session", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("renews an expired access cookie instead of sending the user to login", async () => {
    backend(200, { access_token: "new", access_token_exp: Date.now() / 1000 + 3600 })
    const res = await visit("/dashboard", "refresh=r")
    expect(res.headers.get("location")).toBeNull()
    expect(res.cookies.get("token")?.value).toBe("new")
  })

  it("sends a dead session to login and drops the refresh cookie", async () => {
    backend(401)
    const res = await visit("/dashboard", "refresh=r")
    expect(res.headers.get("location")).toBe("http://localhost/login")
    expect(res.cookies.get("refresh")?.value).toBe("")
  })

  it("keeps the refresh cookie while the backend is down", async () => {
    backend(502)
    const res = await visit("/dashboard", "refresh=r")
    expect(res.cookies.get("refresh")).toBeUndefined()
  })

  it("does not call the backend for visitors or valid sessions", async () => {
    const fetch = backend(200)
    await visit("/")
    await visit("/dashboard", "token=t; refresh=r")
    expect(fetch).not.toHaveBeenCalled()
  })
})
