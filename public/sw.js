// Makes BillSheba installable on a phone. It deliberately caches nothing: bills and balances
// must always come from the server, and a stale page after a deploy would be worse than none.
self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))
// a fetch handler is what makes some browsers offer "Install app"; it just passes requests through
self.addEventListener("fetch", () => {})
