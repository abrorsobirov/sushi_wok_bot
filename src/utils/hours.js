import { t } from './i18n.js';

const SHORT = ['du', 'se', 'cho', 'pa', 'ju', 'sha', 'ya'];
const DAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];

/**
 * 'Du 10:00–22:00, Se–Ya 10:00–23:00' becomes a line for each day in the customer's language.
 * null when the admin wrote the hours in another way; they are then shown as written.
 */
export function weekHours(text, language) {
  const week = [];
  for (const part of text.split(',')) {
    const [, from, to = from, time] = part.trim().toLowerCase().match(/^(\p{L}+)(?:\s*[–-]\s*(\p{L}+))?\s+(\d.*)$/u) ?? [];
    const [first, last] = [SHORT.indexOf(from), SHORT.indexOf(to)];
    if (first < 0 || last < first) return null;
    for (let day = first; day <= last; day += 1) week[day] = time;
  }
  if (DAYS.some((_, day) => !week[day])) return null;
  return DAYS.map((name, day) => ({ name: t(language, name), time: week[day] }));
}
