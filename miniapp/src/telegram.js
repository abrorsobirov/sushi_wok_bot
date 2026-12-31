export const telegram = window.Telegram?.WebApp;

export function initTelegram() {
  if (!telegram) return;
  telegram.ready();
  telegram.expand();
  if (telegram.isVersionAtLeast('6.1')) {
    telegram.setHeaderColor('#0d0d0f');
    telegram.setBackgroundColor('#ffffff');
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

export const tapFeedback = () => {
  if (telegram?.isVersionAtLeast('6.1')) telegram.HapticFeedback.impactOccurred('light');
};
