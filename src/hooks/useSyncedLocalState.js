import { useEffect, useState } from 'react';
import { readStore } from '../config/constants.js';
import { seal } from '../security/seal.js';

export function useSyncedLocalState(key, fallback, normalize) {
  const [value, setValue] = useState(() => normalize(readStore(key, fallback)));

  useEffect(() => {
    function syncFromOtherTab(event) {
      if (event.key !== key) return;
      let next = fallback;
      try {
        next = normalize(event.newValue === null ? fallback : JSON.parse(event.newValue));
      } catch {
        return;
      }
      setValue((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next));
    }
    window.addEventListener('storage', syncFromOtherTab);
    return () => window.removeEventListener('storage', syncFromOtherTab);
  }, [key, fallback, normalize]);

  useEffect(() => {
    try {
      const serialized = JSON.stringify(value);
      if (localStorage.getItem(key) !== serialized) {
        localStorage.setItem(key, serialized);
        seal(key, serialized);
      }
    } catch (error) {
      console.warn(`Could not persist ${key}`, error);
    }
  }, [key, value]);

  return [value, setValue];
}
