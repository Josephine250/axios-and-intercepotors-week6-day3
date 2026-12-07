// src/api/products.js
import { api } from "./client.js"

export async function getProducts({ q = "", limit = 12, signal } = {}) {
  const url = q ? "/products/search" : "/products"
  const { data } = await api.get(url, {
    params: { q: q || undefined, limit },
    signal,
  })

  // "Bad data" isn't an Axios error – guard against the API changing shape
  if (!Array.isArray(data?.products)) {
    throw new Error("Unexpected response shape: data.products is missing")
  }
  return data.products
}