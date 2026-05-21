// composables/useApi.js
// Cliente HTTP que aponta para os webhooks do n8n
import { ref } from 'vue';

const BASE_URL = import.meta.env.VITE_N8N_BASE_URL;

async function request(method, path, body = null) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) options.body = JSON.stringify(body);

  const res = await fetch(`${BASE_URL}/${path}`, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || `Erro ${res.status}`);
  }
  const text = await res.text();
  if (!text || !text.trim()) return {};
  return JSON.parse(text);
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
};
