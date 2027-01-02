/** The customer's @username, if they have one. */
export const accountOf = (user) => (user.username ? `@${user.username}` : '');

/**
 * Makes the customer's name in a staff message open their Telegram account. It also works without a
 * username. A link button would not do: Telegram refuses the whole message if the account is private.
 */
export function nameLink(text, user) {
  const offset = text.lastIndexOf(`${user.name}, `);
  if (offset < 0 || !user.telegramId) return [];
  const id = Number(user.telegramId);
  return [{
    type: 'text_mention', offset, length: user.name.length, user: { id, is_bot: false, first_name: user.name },
  }];
}
