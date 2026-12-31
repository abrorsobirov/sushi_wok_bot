import { useEffect, useState } from 'react';

/** useState that survives closing the app. */
export function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be blocked; the app still works for this visit.
    }
  }, [key, value]);
  return [value, setValue];
}
