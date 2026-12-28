import { CSSProperties, FormEvent, useEffect, useLayoutEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { HOME, useAuth } from '../auth/AuthContext';
import { DEMO, DemoEntry } from '../auth/DemoEntry';
import { Icon } from '../components/icons';
import { Button, Field, FormError, Input } from '../components/ui';
import { PageArt } from '../scene/PageArt';
import { isDark, skyAt, tashkentHour } from '../scene/sky';
import { initTheme } from '../utils/theme';
import { Landscape } from './admin/dashboard/Landscape';
import './login.css';

/** Kirish sahifasi: tashqarida (Toshkentda) soat nechchi bo'lsa, manzara ham shunday. */
export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(false);
  const [t, setT] = useState(() => tashkentHour());
  const dark = isDark(t);

  useEffect(() => {
    const timer = window.setInterval(() => setT(tashkentHour()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    return initTheme;
  }, [dark]);

  const enter = async (name: string, password: string) => {
    setBusy(true);
    setError(null);
    try {
      const user = await login(name, password);
      navigate(HOME[user.role], { replace: true });
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    void enter(String(form.get('login')), String(form.get('password')));
  };

  const sky = skyAt(t);
  return (
    <div className={`login ${dark ? 'is-night' : ''}`} style={sky.vars as CSSProperties}>
      <Landscape t={t} around=".login-card" cover=".login-card" gap={84} />
      <div className="login-school" aria-hidden="true">
        <PageArt name="rooms" />
      </div>
      <form className="login-card" onSubmit={submit}>
        <div className="brand">
          <span className="brand-mark">E</span>
          <span className="brand-name">Eduvia</span>
        </div>
        <div>
          <h1>Xush kelibsiz</h1>
          <p className="login-title">O'qishni davom ettirish uchun hisobingizga kiring.</p>
        </div>
        <Field label="Login" name="login" error={error}>
          <Input name="login" autoComplete="username" autoFocus required placeholder="Loginni kiriting" />
        </Field>
        <Field label="Parol" name="password" error={error}>
          <span className="login-password">
            <Input name="password" type={shown ? 'text' : 'password'} autoComplete="current-password" required placeholder="Parolingizni kiriting" />
            <button type="button" className="cred-btn" aria-label={shown ? 'Yashirish' : "Ko'rsatish"} title={shown ? 'Yashirish' : "Ko'rsatish"} onClick={() => setShown(!shown)}>
              <Icon name={shown ? 'eyeOff' : 'eye'} size={18} />
            </button>
          </span>
        </Field>
        <FormError error={error} />
        <Button type="submit" loading={busy}>
          Kirish
        </Button>
        {DEMO && <DemoEntry busy={busy} onEnter={enter} />}
      </form>
    </div>
  );
}
