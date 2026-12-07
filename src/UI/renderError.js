// src/ui/renderError.js
export function renderError(container, message, onRetry) {
  container.replaceChildren()

  const box = document.createElement("div")
  box.setAttribute("role", "alert")
  box.className = "rounded-lg border border-red-200 bg-red-50 p-4 text-red-800"

  const p = document.createElement("p")
  p.textContent = message

  const btn = document.createElement("button")
  btn.textContent = "Try again"
  btn.className = "mt-3 rounded bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
  btn.addEventListener("click", onRetry)

  box.append(p, btn)
  container.append(box)
}