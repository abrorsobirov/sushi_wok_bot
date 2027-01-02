import { useState } from 'react';
import { api } from './api.js';

export default function Login({ onDone }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { role } = await api('/login', 'POST', { password });
      onDone(role);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <form className="login" onSubmit={submit}>
      <img src="/images/logo.svg" alt="Sushi Wok" />
      <h1>Admin Panel</h1>
      <label>
        Parol yoki botdagi kod
        <input
          type="password" autoComplete="current-password" required autoFocus
          value={password} onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <p className="muted">Kod olish: botga «kod» deb yozing.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>Kirish</button>
    </form>
  );
}
