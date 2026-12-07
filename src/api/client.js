// src/api/client.js
//
// NOTE FOR THE TEAM: responses are NOT unwrapped here, so use `res.data`.
// All interceptors live in this file and are added to OUR instance (`api`),
// never to the global `axios`.
//
// Request interceptors run in REVERSE order of registration.
// Response interceptors run in the order they were added.
import axios from "axios"
import { getErrorMessage } from "./errors.js"

export const api = axios.create({
  baseURL: "https://dummyjson.com",
  timeout: 8000,
})

/* Step 2a: attach Authorization header if a token exists */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token")
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config // always return the config
})

/* Step 2b: log method + URL (and timing) in development only */
if (import.meta.env.DEV) {
  api.interceptors.request.use((config) => {
    config.metadata = { start: performance.now() }
    console.log(`➡️ ${config.method.toUpperCase()} ${config.url}`, config.params ?? "")
    return config
  })

  api.interceptors.response.use(
    (response) => {
      const ms = Math.round(performance.now() - response.config.metadata.start)
      console.log(`✅ ${response.status} ${response.config.url} (${ms}ms)`)
      return response
    },
    (error) => {
      const start = error.config?.metadata?.start
      const ms = start ? Math.round(performance.now() - start) : "?"
      console.error(
        `❌ ${error.response?.status ?? error.code} ${error.config?.url} (${ms}ms)`,
        error,
      )
      return Promise.reject(error)
    },
  )
}

/* Step 4: retry with exponential backoff (GET/idempotent only, max 3).
   Registered BEFORE the normaliser so retries happen first. */
const RETRYABLE_STATUS = [429, 502, 503, 504]
const IDEMPOTENT = ["get", "put", "delete", "head", "options"]
const MAX_RETRIES = 3
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

api.interceptors.response.use(null, async (error) => {
  const config = error.config
  if (!config || axios.isCancel(error)) return Promise.reject(error)

  const isIdempotent = IDEMPOTENT.includes(config.method)
  const status = error.response?.status
  // no response = network error or timeout → temporary
  const isTemporary = !error.response || RETRYABLE_STATUS.includes(status)

  config.__retryCount = config.__retryCount ?? 0

  if (!isIdempotent || !isTemporary || config.__retryCount >= MAX_RETRIES) {
    return Promise.reject(error)
  }

  config.__retryCount += 1
  const delay = 500 * 2 ** (config.__retryCount - 1) // 500, 1000, 2000 ms
  console.warn(`Retrying ${config.url} in ${delay}ms (attempt ${config.__retryCount}/${MAX_RETRIES})`)

  // Let the UI show "Retrying…" without coupling it to this file
  window.dispatchEvent(
    new CustomEvent("api:retry", {
      detail: { url: config.url, attempt: config.__retryCount, max: MAX_RETRIES, delay },
    }),
  )

  await wait(delay)
  return api(config) // re-send the same request
})

/* Step 3: attach friendly message + handle 401 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token")
      window.location.assign("/login.html") // session expired → fake login page
    }
    error.userMessage = getErrorMessage(error) // may be null for cancelled requests
    return Promise.reject(error) // keep it rejected so callers know it failed
  },
)