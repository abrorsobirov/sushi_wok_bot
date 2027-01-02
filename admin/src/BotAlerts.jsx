import { useEffect, useState } from 'react';
import { api } from './api.js';

/** Connects the signed-in person's own Telegram, so new orders reach them in the bot. */
export default function BotAlerts() {
  const [inBot, setInBot] = useState(null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const check = () => api('/me').then((me) => setInBot(me.inBot), () => {});
    check();
    // They come back here after pressing Start in Telegram.
    window.addEventListener('focus', check);
    return () => window.removeEventListener('focus', check);
  }, []);

  const connect = () => api('/bot-link', 'POST').then((link) => setUrl(link.url), (e) => setError(e.message));
  const leave = () =>
    api('/bot-link', 'DELETE').then(() => {
      setUrl('');
      setInBot(false);
    }, (e) => setError(e.message));

  if (inBot === null) return null;
  return (
    <section className="panel">
      <div className="line">
        {inBot && <span className="paid">Zakazlar Telegramingizga keladi</span>}
        {inBot && <button onClick={leave}>To'xtatish</button>}
        {!inBot && !url && <button className="primary" onClick={connect}>Zakazlar botga kelsin</button>}
        {!inBot && url && (
          <>
            <a className="primary button" href={url} target="_blank" rel="noreferrer">Telegramni ochish</a>
            <span>Botda «Start» tugmasini bosing. Yoki botga «admin» yoki «kassir» deb yozib, parolingizni kiriting.</span>
          </>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
