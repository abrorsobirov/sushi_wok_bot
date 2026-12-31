export async function api(path, method = 'GET', body) {
  let response;
  try {
    response = await fetch(`/api/admin${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Serverga ulanib bo'lmadi. Internetni tekshiring.");
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (response.status === 401 && path !== '/login') window.dispatchEvent(new Event('signed-out'));
  if (!response.ok) throw new Error(data?.error ?? 'Xatolik yuz berdi.');
  return data;
}

export const money = (n) => `${String(n).replace(/\B(?=(\d{3})+$)/g, ' ')} so'm`;
