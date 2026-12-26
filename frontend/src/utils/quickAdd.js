import api from "../services/api";

const TTL = 30000;
const cache = new Map(); // slug -> { at, promise }

export const loadProduct = (slug) => {
  const hit = cache.get(slug);
  if (hit && Date.now() - hit.at < TTL) return hit.promise;
  const promise = api.get(`/products/${slug}`).then(({ data }) => data.product);
  cache.set(slug, { at: Date.now(), promise });
  promise.catch(() => cache.delete(slug));
  return promise;
};

export const prefetchQuickAdd = (slug) => {
  loadProduct(slug).catch(() => {});
};