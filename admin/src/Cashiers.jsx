import { useEffect, useState } from 'react';
import { api } from './api.js';

/** The admin adds cashiers, changes their passwords and removes them. */
export default function Cashiers() {
  const [cashiers, setCashiers] = useState(null);
  const [form, setForm] = useState({ name: '', password: '' });
  const [editing, setEditing] = useState(null); // { id, password }
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const load = () => api('/cashiers').then(setCashiers, (e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const run = async (message, ...request) => {
    setDone('');
    try {
      await api(...request);
      setError('');
      setDone(message);
      setEditing(null);
      await load();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    }
  };

  const add = async (event) => {
    event.preventDefault();
    if (await run(`${form.name} qo'shildi.`, '/cashiers', 'POST', form)) setForm({ name: '', password: '' });
  };

  return (
    <>
      <h1>Kassirlar</h1>
      <section className="panel">
        <form className="line" onSubmit={add}>
          <input
            placeholder="Kassir ismi" aria-label="Kassir ismi" autoComplete="off" required maxLength={60}
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            type="password" placeholder="Parol, kamida 8 belgi" aria-label="Yangi kassir paroli"
            autoComplete="new-password" required minLength={8}
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <button className="primary">Kassir qo'shish</button>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
        {done && <p className="paid" role="status">{done}</p>}
      </section>
      {cashiers?.length === 0 && <p className="muted">Hali kassir yo'q.</p>}
      {cashiers?.map((c) => (
        <section className="panel" key={c.id}>
          <div className="line">
            <b>{c.name}</b>
            <span className={c.inBot ? 'paid' : 'muted'}>{c.inBot ? 'Zakazlar botga keladi' : 'Botga ulanmagan'}</span>
            <button onClick={() => setEditing({ id: c.id, password: '' })}>Parolni o'zgartirish</button>
            <button
              onClick={() => window.confirm(`${c.name} o'chirilsinmi?`) && run(`${c.name} o'chirildi.`, `/cashiers/${c.id}`, 'DELETE')}
            >
              O'chirish
            </button>
          </div>
          {editing?.id === c.id && (
            <form
              className="line"
              onSubmit={(event) => {
                event.preventDefault();
                run(`${c.name} paroli o'zgardi.`, `/cashiers/${c.id}`, 'PATCH', { password: editing.password });
              }}
            >
              <input
                type="password" placeholder="Yangi parol" aria-label={`${c.name} uchun yangi parol`}
                autoComplete="new-password" required minLength={8} autoFocus
                value={editing.password} onChange={(e) => setEditing({ ...editing, password: e.target.value })}
              />
              <button className="primary">Saqlash</button>
              <button type="button" onClick={() => setEditing(null)}>Bekor qilish</button>
            </form>
          )}
        </section>
      ))}
    </>
  );
}
