// The "lecture alerts" bell: subscribes this device for push notifications.
// States: unsupported / iOS hint / off / on, with a busy spinner in between.
import { useEffect, useState } from 'react';
import {
  enablePushOnThisDevice,
  disablePushOnThisDevice,
  getExistingSubscription,
  pushSupported,
  isIOSBrowser,
  isStandalone
} from '../services/pushClient';
import { ErrorMessage } from './Feedback';

export default function PushButton() {
  const [state, setState] = useState('checking'); // checking | unsupported | ios-hint | off | on
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [subscription, setSubscription] = useState(null);

  useEffect(() => {
    if (!pushSupported()) {
      setState('unsupported');
      return;
    }
    if (isIOSBrowser() && !isStandalone()) {
      setState('ios-hint');
      return;
    }
    getExistingSubscription()
      .then((sub) => {
        setSubscription(sub);
        setState(sub ? 'on' : 'off');
      })
      .catch(() => setState('off'));
  }, []);

  async function handleEnable() {
    setError('');
    setBusy(true);
    try {
      const sub = await enablePushOnThisDevice();
      setSubscription(sub);
      setState('on');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDisable() {
    setError('');
    setBusy(true);
    try {
      await disablePushOnThisDevice(subscription);
      setSubscription(null);
      setState('off');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (state === 'checking') return null;
  if (state === 'unsupported') {
    return <p className="hint">Push alerts are not supported by this browser. You will still see alerts on the site.</p>;
  }
  if (state === 'ios-hint') {
    return (
      <div className="push-card">
        <strong>Get lecture alerts on this iPhone</strong>
        <p className="hint">
          Tap the Share button, choose &quot;Add to Home Screen&quot;, open Lecture Board from the
          home screen icon, then enable alerts from there. (Apple requires this extra step.)
        </p>
      </div>
    );
  }

  return (
    <div className="push-card">
      {state === 'on' ? (
        <>
          <span>🔔 Lecture alerts are <strong>ON</strong> for this device.</span>
          <button type="button" className="btn btn-small" onClick={handleDisable} disabled={busy}>
            {busy ? 'Turning off...' : 'Turn off'}
          </button>
        </>
      ) : (
        <>
          <span>Get lecture alerts right on this phone — even when the app is closed.</span>
          <button type="button" className="btn btn-primary" onClick={handleEnable} disabled={busy}>
            {busy ? 'Enabling...' : '🔔 Enable lecture alerts'}
          </button>
        </>
      )}
      <ErrorMessage message={error} />
    </div>
  );
}
