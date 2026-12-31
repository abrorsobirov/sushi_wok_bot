import { telegram } from './telegram.js';

export async function api(path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': telegram?.initData ?? '',
        'ngrok-skip-browser-warning': '1',
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Internet aloqasi yo'q. Qayta urinib ko'ring.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.error ?? "Server javob bermadi. Qayta urinib ko'ring.");
  }
  return data;
}

export const money = (n) => `${String(n).replace(/\B(?=(\d{3})+$)/g, ' ')} so'm`;

export const ingredients = (product) =>
  product.description.split(',').map((s) => s.trim()).filter(Boolean);
