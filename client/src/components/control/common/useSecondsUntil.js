import { useEffect, useState } from 'react';

/** Sisa detik menuju `endsAt` (timestamp ms dari server). 0 jika tidak ada tenggat. */
export function useSecondsUntil(endsAt) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  return endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
}
