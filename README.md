# Week 6 · Day 3 — Bullet-proof the product catalogue

Product catalogue (DummyJSON) with centralised Axios error handling.

## Run it

```bash
npm install
npm run dev
```

## What was built

| # | Task | Where |
|---|------|-------|
| 1 | `getErrorMessage()` – technical error → friendly message | `src/api/errors.js` |
| 2 | Request interceptors: dev logging (method + URL + timing) and `Authorization` header from `localStorage` | `src/api/client.js` |
| 3 | Response interceptor: attaches `error.userMessage`, on 401 clears token and redirects to `/login.html`, re-rejects | `src/api/client.js`, `login.html` |
| 4 | Retry interceptor: GET/idempotent only, 429/502/503/504/network/timeout, exponential backoff 500 → 1000 → 2000 ms, max 3 | `src/api/client.js` |
| 5 | `renderError()` with a working **Try again** button, used for every error | `src/ui/renderError.js`, `src/main.js` |
| 6 | Offline banner driven by `offline` / `online` events | `src/ui/offlineBanner.js` |

Design decisions
- Interceptors are on the `api` instance, not global `axios`.
- The retry interceptor is registered **before** the normaliser, so retries finish before a message is attached.
- Cancelled requests (new search typed) return `null` from `getErrorMessage` and show nothing.
- Bad data (missing `data.products`) is detected in `products.js`; it surfaces as the generic "Something unexpected happened" message.
- Responses are not unwrapped, so callers use `res.data`.

## Proving the retry works (Step 4)

1. Open DevTools → Network, right-click the `products` request → **Block request URL**.
2. Reload. The console logs `Retrying … (attempt 1/3)` and the page shows "retrying in 0.5s…".
3. **Unblock** the URL before attempt 3 finishes → the products appear without a manual refresh.
4. If you never unblock it, after 3 attempts you see the error box with **Try again**.

## Test matrix

Use the "Error test panel" on the page or DevTools. Fill in the screenshot column yourself.

| Failure | How I triggered it | What the user saw | Screenshot |
|---|---|---|---|
| 404 | Panel → **404** (`/products/999999`) | "We couldn't find what you were looking for." + Try again | `screenshots/404.png` |

![alt text](image.png)

| 500 | Panel → **500** (`httpstat.us/500`) | "Our server had a problem. Please try again in a few minutes." | `screenshots/500.png` |

![alt text](image-1.png)

| Timeout | Panel → **Timeout** (`timeout: 1`) | After 3 retries: "The server is taking too long. Check your connection and try again." | `screenshots/timeout.png` |

![alt text](<Screenshot 2026-12-07 204901.png>)

| Offline | DevTools → Network → Offline | Amber offline banner; on reload: "You appear to be offline. Reconnect and try again." | `screenshots/offline.png` |
| Slow | DevTools → Network → Slow 4G | "Loading…" status, then products (or timeout message if > 8 s) | `screenshots/slow.png` |
| Blocked URL | Right-click request → Block request URL | "Retrying…" status, then error box (or success if unblocked in time) | `screenshots/blocked.png` |
| 401 | Panel → **401** | Redirected to `/login.html` | `screenshots/401.png` |  
![alt text](<Screenshot 2026-12-07 205031.png>)

| Bad data | Panel → **Bad data** | "Something unexpected happened. Please refresh the page." | `screenshots/bad-data.png` |

![alt text](<Screenshot 2026-12-07 204920.png>)

Notes
- `httpstat.us` is sometimes down. If it is, use a mock or change the URL in `main.js`.
- `https://httpstat.us/200?sleep=5000` is another way to test slow responses.