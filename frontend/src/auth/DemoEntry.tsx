import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Button } from '../components/ui';

export const DEMO = import.meta.env.VITE_DEMO === 'true';

/** Ochiq demo hisoblari (backend/src/database/seed.ts dagi bilan bir xil). Demo server faqat o'qishga ruxsat beradi. */
const ACCOUNTS = [
  { label: 'Admin', login: 'admin', password: 'admin123' },
  { label: 'Ustoz', login: 'dilnoza.rahimova', password: 'ustoz123' },
  { label: "O'quvchi", login: 'malika.yusupova', password: 'oquvchi123' },
];

export function DemoEntry({ busy, onEnter }: { busy: boolean; onEnter: (login: string, password: string) => void }) {
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    const stop = new AbortController();
    let retry = 0;
    // Tez javob kelsa, xabar umuman ko'rinmaydi.
    const slow = window.setTimeout(() => setWaking(true), 2500);
    const ping = async () => {
      const ok = await api.awake(stop.signal);
      if (stop.signal.aborted) return;
      if (!ok) {
        retry = window.setTimeout(ping, 4000);
        return;
      }
      window.clearTimeout(slow);
      setWaking(false);
    };
    void ping();
    return () => {
      stop.abort();
      window.clearTimeout(slow);
      window.clearTimeout(retry);
    };
  }, []);

  return (
    <div className="demo-entry">
      <strong>Demo hisob bilan ko'ring</strong>
      <div className="demo-roles">
        {ACCOUNTS.map((a) => (
          <Button key={a.login} type="button" variant="secondary" disabled={busy || waking} onClick={() => onEnter(a.login, a.password)}>
            {a.label}
          </Button>
        ))}
      </div>
      <p role="status">{waking ? "Demo server uyg'onmoqda. Bu bir daqiqagacha cho'zilishi mumkin." : "Hamma narsani ko'rish mumkin, o'zgartirishlar saqlanmaydi."}</p>
    </div>
  );
}
