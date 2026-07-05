/**
 * Normalizes an email address to match express-validator's normalizeEmail() defaults.
 * - Lowercases the entire address
 * - For Gmail/Googlemail: removes dots from local part, removes +tags
 * - For Outlook/Hotmail/Live: lowercases (already done)
 *
 * This MUST stay in sync with the normalizeEmail() options used in authValidators.js.
 * If you change normalizeEmail settings there, update this function.
 */
export function normalizeEmail(email) {
  if (!email || typeof email !== 'string') return '';

  let normalized = email.trim().toLowerCase();
  const atIdx = normalized.lastIndexOf('@');
  if (atIdx <= 0) return normalized;

  let local = normalized.slice(0, atIdx);
  const domain = normalized.slice(atIdx + 1);

  const gmailDomains = ['gmail.com', 'googlemail.com'];

  if (gmailDomains.includes(domain)) {
    // Remove dots from local part (Gmail ignores them)
    local = local.replace(/\./g, '');
    // Remove +tag suffix
    const plusIdx = local.indexOf('+');
    if (plusIdx > 0) {
      local = local.slice(0, plusIdx);
    }
  }

  // express-validator defaults also normalize googlemail.com → gmail.com
  const finalDomain = domain === 'googlemail.com' ? 'gmail.com' : domain;

  return `${local}@${finalDomain}`;
}
