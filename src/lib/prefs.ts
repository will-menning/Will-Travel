// Small personal choices (like your profile cover or alert settings), kept on this device
// so they're still there next time you open the app.
import { useCallback, useState } from 'react';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

/** Like useState, but the value is saved on this device. */
export function usePref<T>(key: string, fallback: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => read(key, fallback));
  const set = useCallback(
    (v: T) => {
      setValue(v);
      try {
        globalThis.localStorage?.setItem(key, JSON.stringify(v));
      } catch {
        // Not important if this can't be saved.
      }
    },
    [key],
  );
  return [value, set];
}
