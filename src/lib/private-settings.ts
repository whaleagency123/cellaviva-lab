/** Settings keys that are never public: payout details, secrets, admin state and private configs. */
const PRIVATE_PREFIXES = [
  'payout', 'adminMfa:', 'adminSess:', 'whatsapp:', 'stockAlert', 'cartReminders:', 'cartOptOut:', 'courierFees',
  'dailyReport:', 'adminPush:', 'orderLink:', 'reviewRequest:', 'reviewOptOut:', 'backup:',
  // Not secret, but edited only in Admin → Texts: other editors save all settings back at once.
  'textOverrides',
]

export function isPrivateSettingKey(key: string) {
  return PRIVATE_PREFIXES.some((p) => key.startsWith(p))
}

/** Keys that hold secrets: left out of backups too. */
export function isSecretSettingKey(key: string) {
  return key.startsWith('adminMfa:') || key.startsWith('adminSess:') || key.startsWith('adminPush:') || key.startsWith('orderLink:')
}
