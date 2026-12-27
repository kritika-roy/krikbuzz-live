import { useState } from 'react';
import { api } from './Predict.jsx';

const supported = 'serviceWorker' in navigator && 'PushManager' in window;

function toBytes(key) {
  const base64 = (key + '='.repeat((4 - (key.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

export default function Alerts() {
  const [message, setMessage] = useState('');

  async function enable() {
    try {
      const token = localStorage.getItem('token');
      if (!token) return setMessage('Log in first to get alerts.');
      if ((await Notification.requestPermission()) !== 'granted') return setMessage('Notifications are blocked.');
      const registration = await navigator.serviceWorker.ready;
      const { key } = await api('/push/key');
      const subscription = await registration.pushManager.getSubscription()
        ?? await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(key) });
      await api('/push/subscribe', subscription.toJSON(), token);
      setMessage('Wicket alerts are on.');
    } catch (err) { setMessage(err.message); }
  }

  async function disable() {
    const registration = await navigator.serviceWorker.ready;
    await (await registration.pushManager.getSubscription())?.unsubscribe();
    setMessage('Wicket alerts are off.');
  }

  if (!supported) return null;
  return (
    <section>
      <h2>Wicket alerts</h2>
      <button type="button" onClick={enable}>🔔 Turn on</button>
      <button type="button" onClick={disable}>Turn off</button>
      <p role="status">{message}</p>
    </section>
  );
}
