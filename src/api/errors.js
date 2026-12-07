// src/api/errors.js
import axios from "axios"

/**
 * Translate any error into a short, friendly message for users.
 * Returns null for cancelled requests (not a real error – show nothing).
 */
export function getErrorMessage(error) {
  if (axios.isCancel(error)) return null

  // Not an Axios error → a bug in our own code (e.g. TypeError on bad data)
  if (!axios.isAxiosError(error)) {
    return "Something unexpected happened. Please refresh the page."
  }

  // Timeout
  if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
    return "The server is taking too long. Check your connection and try again."
  }

  // Network error: request was sent but no response came back
  if (!error.response) {
    return navigator.onLine
      ? "Can't reach the server right now. Please try again."
      : "You appear to be offline. Reconnect and try again."
  }

  const { status, data } = error.response

  const messages = {
    400: "Some information is invalid. Please check the form.",
    401: "Your session has expired. Please log in again.",
    403: "You don't have permission to do that.",
    404: "We couldn't find what you were looking for.",
    409: "This item was changed by someone else. Refresh and try again.",
    422: data?.message ?? "Please correct the highlighted fields.",
    429: "Too many requests. Wait a moment and try again.",
  }

  if (messages[status]) return messages[status]
  if (status >= 500) return "Our server had a problem. Please try again in a few minutes."
  return "Something went wrong. Please try again."
}