import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { t } from './i18n.js';

const REFRESH_MS = 15000;
const FRESH_MS = 12 * 60 * 60 * 1000;
const clock = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Tashkent', timeStyle: 'short' });

/** What an order goes through, in order. */
export const STAGES = ['kutilmoqda', 'tasdiqlandi', 'kuryer', 'yolda', 'yetkazildi'];
export const stageName = (status) => ({
  kutilmoqda: t('Zakaz qabul qilindi'),
  tasdiqlandi: t('Tayyorlanmoqda'),
  kuryer: t('Kuryer kutilmoqda'),
  yolda: t("Kuryer yo'lda"),
  yetkazildi: t('Yetkazildi'),
})[status];

export const isActive = (order) => order.status !== 'yetkazildi';
/** Worth showing on the home page: an order forgotten by the staff should not stay there for ever. */
export const isFresh = (order) => isActive(order) && Date.now() - new Date(order.createdAt) < FRESH_MS;

/** "10:16", or null until the staff promise a time. */
export const arrival = (order) =>
  (order.minutes && order.acceptedAt
    ? clock.format(new Date(order.acceptedAt).getTime() + order.minutes * 60000)
    : null);

/** The customer's orders, kept up to date while one of them is on its way. */
export function useOrders(ready) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setOrders(await api('/orders'));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    if (ready) load();
  }, [ready, load]);

  const active = orders?.some(isActive) ?? false;
  useEffect(() => {
    if (!active) return undefined;
    const refresh = () => {
      // A lost connection is not worth an error here: the next try is seconds away.
      if (!document.hidden) api('/orders').then(setOrders, () => {});
    };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [active]);

  return { orders, error, setError, load };
}
