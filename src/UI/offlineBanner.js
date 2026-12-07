// src/ui/offlineBanner.js
export function initOfflineBanner(banner) {
  const update = () => {
    banner.hidden = navigator.onLine
  }
  window.addEventListener("offline", update)
  window.addEventListener("online", update)
  update() // set the correct initial state
}