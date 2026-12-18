// Push notifications and what a tap on one opens. Unchanged from the worker before SvelteKit.

interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

function readPayload(data: PushMessageData | null): PushPayload {
  if (!data) return { title: 'BMX Kalender', body: '', url: '/' };
  try {
    return data.json() as PushPayload;
  } catch (error) {
    console.warn('[sw] Push message is not JSON; showing it as text.', error);
    return { title: 'BMX Kalender', body: data.text(), url: '/' };
  }
}

export function showPushNotification(registration: ServiceWorkerRegistration, data: PushMessageData | null): Promise<void> {
  const payload = readPayload(data);
  // `renotify`, `vibrate`, `timestamp` and `actions` are not in TypeScript's NotificationOptions yet.
  const options: NotificationOptions & Record<string, unknown> = {
    body: payload.body,
    icon: '/bmx-calendar.png',
    badge: '/bmx-calendar.png',
    data: { url: payload.url || '/' },
    tag: payload.tag || 'bmx-notification',
    renotify: true,
    requireInteraction: false,
    actions: payload.url
      ? [
          { action: 'open', title: 'Bekijken' },
          { action: 'close', title: 'Sluiten' },
        ]
      : undefined,
    vibrate: [200, 100, 200],
    timestamp: Date.now(),
    silent: false,
    dir: 'auto',
    lang: 'nl',
  };
  return registration.showNotification(payload.title, options);
}

/** Opens the notification's page in an open app window, or in a new one. */
export async function openNotificationTarget(clients: Clients, origin: string, targetUrl: string): Promise<void> {
  const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const client of windows) {
    if (client.url.includes(origin) && 'focus' in client) {
      const app = client as WindowClient;
      // navigate() rejects for a window this worker does not control yet; focusing it still helps.
      app.navigate(targetUrl).catch((error) => console.warn('[sw] Could not open the notification page.', error));
      await app.focus();
      return;
    }
  }
  if (clients.openWindow) await clients.openWindow(targetUrl);
}
