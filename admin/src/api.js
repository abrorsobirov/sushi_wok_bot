export async function api(path, method = 'GET', body) {
  const isFile = body instanceof Blob;
  let response;
  try {
    response = await fetch(`/api/admin${path}`, {
      method,
      headers: { 'Content-Type': isFile ? body.type : 'application/json' },
      body: isFile ? body : body && JSON.stringify(body),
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
