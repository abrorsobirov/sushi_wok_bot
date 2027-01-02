export const telegram = window.Telegram?.WebApp;

export function initTelegram() {
  if (!telegram) return;
  telegram.ready();
  telegram.expand();
  if (telegram.isVersionAtLeast('6.1')) {
    telegram.setHeaderColor('#111214');
    telegram.setBackgroundColor(document.documentElement.dataset.background === 'dark' ? '#111214' : '#faf9f7');
  }
  if (telegram.isVersionAtLeast('7.7')) telegram.disableVerticalSwipes();
}

export const canAskPhone = Boolean(telegram?.isVersionAtLeast('6.9'));
export const canAskLocation = Boolean(telegram?.isVersionAtLeast('8.0'));

/** Resolves to the phone number, or null if the customer declined. */
export function askPhone() {
  return new Promise((resolve) => {
    telegram.requestContact((shared, event) => {
      resolve(shared ? (event?.responseUnsafe?.contact?.phone_number ?? null) : null);
    });
  });
}

/**
 * Someone who opened the app from a link never pressed Start, and the bot can't write to them about
 * the order until they allow it. Resolves whatever they answer.
 */
export function askToWrite() {
  return new Promise((resolve) => {
    const user = telegram?.initDataUnsafe?.user;
    if (!user || user.allows_write_to_pm || !telegram.isVersionAtLeast('6.9')) return resolve();
    telegram.requestWriteAccess(() => resolve());
  });
}

/** Resolves to { lat, lon }, or null if location isn't available. */
export function askLocation() {
  return new Promise((resolve) => {
    const manager = telegram.LocationManager;
    const read = () => {
      if (!manager.isLocationAvailable) return resolve(null);
      manager.getLocation((data) =>
        resolve(data ? { lat: data.latitude, lon: data.longitude } : null),
      );
    };
    if (manager.isInited) read();
    else manager.init(read);
  });
}

// Gives Telegram a moment to tell the server about the payment before orders are read again.
const PAID_DELAY_MS = 1500;

/** Opens Telegram's payment window. Resolves once it closes, whether or not it was paid. */
export function openInvoice(url) {
  return new Promise((resolve) => {
    telegram.openInvoice(url, (status) => {
      if (status === 'paid') setTimeout(resolve, PAID_DELAY_MS);
      else resolve();
    });
  });
}

/** Opens a web page outside the app. */
export function openPage(url) {
  if (telegram?.isVersionAtLeast('6.1')) telegram.openLink(url);
  else window.open(url, '_blank', 'noopener');
}

export const canPayOnline = Boolean(telegram?.isVersionAtLeast('6.1'));

export const tapFeedback = () => {
  if (telegram?.isVersionAtLeast('6.1')) telegram.HapticFeedback.impactOccurred('light');
};
