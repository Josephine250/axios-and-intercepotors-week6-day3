import "./style.css"
import { api } from "./api/client.js"
import { getProducts } from "./api/products.js"
import { getErrorMessage } from "./api/errors.js"
import { renderError } from "./UI/renderError.js"
import { initOfflineBanner } from "./UI/offlineBanner.js"

const content = document.getElementById("content")
const searchInput = document.getElementById("search")
const statusEl = document.getElementById("status")

initOfflineBanner(document.getElementById("offline-banner"))

// Show "Retrying…" while the retry interceptor is working
window.addEventListener("api:retry", (e) => {
  const { attempt, max, delay } = e.detail
  statusEl.textContent = `Couldn't load – retrying in ${delay / 1000}s (attempt ${attempt} of ${max})…`
})

function renderProducts(products) {
  content.replaceChildren()
  if (products.length === 0) {
    const p = document.createElement("p")
    p.className = "text-slate-500"
    p.textContent = "No products found."
    content.append(p)
    return
  }
  const grid = document.createElement("div")
  grid.className = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
  for (const item of products) {
    const card = document.createElement("article")
    card.className = "rounded-lg bg-white p-4 shadow"
    const img = document.createElement("img")
    img.src = item.thumbnail
    img.alt = item.title
    img.className = "mx-auto h-32 object-contain"
    const h2 = document.createElement("h2")
    h2.className = "mt-2 font-semibold"
    h2.textContent = item.title
    const price = document.createElement("p")
    price.className = "text-slate-600"
    price.textContent = `$${item.price}`
    card.append(img, h2, price)
    grid.append(card)
  }
  content.append(grid)
}

let controller // cancel the previous search when a new one starts

async function loadProducts() {
  controller?.abort()
  controller = new AbortController()

  statusEl.textContent = "Loading…"
  try {
    const products = await getProducts({ q: searchInput.value.trim(), signal: controller.signal })
    renderProducts(products)
    statusEl.textContent = ""
  } catch (err) {
    const msg = err.userMessage ?? getErrorMessage(err)
    if (msg === null) return // cancelled → show nothing
    statusEl.textContent = ""
    console.error(err) // technical details for developers
    renderError(content, msg, loadProducts)
  }
}

let timer
searchInput.addEventListener("input", () => {
  clearTimeout(timer)
  timer = setTimeout(loadProducts, 300)
})

loadProducts()

/* ---------- Test panel: create each failure on demand ---------- */
const testOutput = document.getElementById("test-output")
const tests = [
  { label: "404", run: () => api.get("/products/999999") },
  { label: "500", run: () => api.get("https://httpstat.us/500") },
  { label: "Timeout", run: () => api.get("/products", { timeout: 1 }) },
  { label: "401", run: () => api.get("/auth/me") },
  { label: "Bad data", run: () => api.get("/users/1").then(({ data }) => data.items.length) },
]
const panel = document.getElementById("test-panel")
for (const t of tests) {
  const btn = document.createElement("button")
  btn.textContent = t.label
  btn.className = "rounded bg-slate-800 px-3 py-1.5 text-sm text-white hover:bg-slate-700"
  btn.addEventListener("click", async () => {
    testOutput.replaceChildren()
    try {
      await t.run()
      testOutput.textContent = "No error (request succeeded)."
    } catch (err) {
      console.error(err)
      const msg = err.userMessage ?? getErrorMessage(err)
      if (msg) renderError(testOutput, msg, () => btn.click())
    }
  })
  panel.append(btn)
}