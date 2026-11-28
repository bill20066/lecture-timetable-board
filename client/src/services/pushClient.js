// Browser-side helpers for web push notifications.
import { getPushPublicKey, subscribePush } from './api';

// The VAPID public key arrives as base64url; the browser needs bytes.
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

// iPhone/iPad Safari only allows push from an installed home-screen app.
export function isIOSBrowser() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent);
}

export function isStandalone() {
  return window.navigator.standalone === true
    || window.matchMedia('(display-mode: standalone)').matches;
}

export function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

// Current subscription on this device, if any.
export async function getExistingSubscription() {
  if (!pushSupported()) return null;
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

// Ask permission, subscribe this device, and save the subscription server-side.
export async function enablePushOnThisDevice() {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Notifications are blocked. Allow them in your browser settings to get alerts.');
  }

  const { publicKey } = await getPushPublicKey();
  if (!publicKey) {
    throw new Error('Push is not set up on the server yet.');
  }

  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey)
  });

  await subscribePush(subscription.toJSON());
  return subscription;
}

// Turn alerts off for this device (browser + server).
export async function disablePushOnThisDevice(subscription) {
  const endpoint = subscription && subscription.endpoint;
  if (subscription) await subscription.unsubscribe();
  if (endpoint) await unsubscribePush(endpoint);
}
