import config from '../config/default.js';

/** Payme and Click's own domains, so that a mistyped link can't send a customer's money elsewhere. */
const DOMAINS = { payme: ['payme.uz', 'paycom.uz'], click: ['click.uz'] };

export function isPaymentLink(name, text) {
  let url;
  try {
    url = new URL(text);
  } catch {
    return false;
  }
  return url.protocol === 'https:' && !url.username && !url.port
    && DOMAINS[name].some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`));
}

/** Payme and Click through the admin's links: { payme: 'https://…' }. A Telegram payment token replaces its link. */
export const paymentLinks = (settings) => Object.fromEntries(
  Object.keys(DOMAINS)
    .filter((name) => settings[`${name}Link`] && !config.paymentTokens[name])
    .map((name) => [name, settings[`${name}Link`]]),
);

/** Money that arrives outside Telegram: the customer sends a receipt and staff confirm it. */
export const isManual = (payment) => payment !== 'naqd' && !config.paymentTokens[payment];

/** Cash always; a card transfer once there is a card; Payme and Click once there is a link or a token. */
export function isOffered(payment, settings) {
  if (payment === 'naqd') return true;
  if (payment === 'karta') return Boolean(settings.cardNumber);
  return Object.hasOwn(config.paymentTokens, payment) || Object.hasOwn(paymentLinks(settings), payment);
}
