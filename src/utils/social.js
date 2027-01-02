const SITES = {
  instagram: { hosts: ['instagram.com', 'www.instagram.com'], base: 'https://www.instagram.com/' },
  telegram: { hosts: ['t.me', 'telegram.me'], base: 'https://t.me/' },
};

/** "@sushi", "sushi" or a whole link as a clean link to that account, or null if it is something else. */
export function socialLink(name, text) {
  const { hosts, base } = SITES[name];
  let account = text.trim().replace(/^@/, '');
  if (/[/:]/.test(account)) {
    let url;
    try {
      url = new URL(/^https?:\/\//i.test(account) ? account : `https://${account}`);
    } catch {
      return null;
    }
    if (!hosts.includes(url.hostname)) return null;
    account = url.pathname.replace(/^\/|\/$/g, '');
  }
  return /^\+?[\w.-]{2,64}$/.test(account) ? base + account : null;
}
