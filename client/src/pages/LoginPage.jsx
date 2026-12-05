// Вхід і реєстрація (Студент 1 — Frontend)
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../store.jsx';

export default function LoginPage() {
  const { user, login, register, toast } = useApp();
  const [params] = useSearchParams();
  const [mode, setMode] = useState(params.get('mode') === 'register' ? 'register' : 'login');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (mode === 'register' && password !== password2) return setError('Паролі не збігаються');
    setBusy(true);
    try {
      if (mode === 'login') await login(name, password);
      else await register(name, password);
      toast(mode === 'login' ? 'З поверненням!' : 'Акаунт створено, прогрес збережено ✔', 'success');
      navigate('/profile');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!user.guest) {
    return (
      <div className="page auth-page">
        <div className="auth-card panel">
          <h1>Ви вже увійшли як {user.name}</h1>
          <Link to="/profile" className="btn btn--primary">До профілю</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page auth-page">
      <form className="auth-card panel" onSubmit={submit}>
        <div className="segmented">
          <button type="button" className={mode === 'login' ? 'is-active' : ''} onClick={() => setMode('login')}>Вхід</button>
          <button type="button" className={mode === 'register' ? 'is-active' : ''} onClick={() => setMode('register')}>Реєстрація</button>
        </div>
        <h1>{mode === 'login' ? 'Увійти в акаунт' : 'Створити акаунт'}</h1>
        <p className="muted">
          {mode === 'login'
            ? 'Увійдіть, щоб повернутись до свого інвентаря.'
            : `Ваш поточний гостьовий прогрес (${user.inventory.length} предметів) буде збережено в новому акаунті.`}
        </p>
        <label className="field">
          <span>Нікнейм</span>
          <input className="input" value={name} onChange={e => setName(e.target.value)} minLength={3} maxLength={16} required autoComplete="username" placeholder="Напр. Toper" />
        </label>
        <label className="field">
          <span>Пароль</span>
          <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={6} required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        </label>
        {mode === 'register' && (
          <label className="field">
            <span>Повторіть пароль</span>
            <input className="input" type="password" value={password2} onChange={e => setPassword2(e.target.value)} minLength={6} required autoComplete="new-password" />
          </label>
        )}
        {error && <div className="form-error">{error}</div>}
        <button className="btn btn--primary btn--lg" disabled={busy}>{busy ? 'Зачекайте…' : mode === 'login' ? 'Увійти' : 'Зареєструватися'}</button>
        <p className="muted small">🔒 Пароль зберігається лише у вигляді хешу (scrypt). Не використовуйте паролі від інших сайтів.</p>
      </form>
    </div>
  );
}
