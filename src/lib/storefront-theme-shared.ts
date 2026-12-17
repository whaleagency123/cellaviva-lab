export interface StorefrontTheme {
  sfPrimary: string
  sfPrimaryDark: string
  sfAccentLight: string
  sfText: string
  sfTextMuted: string
  sfBg: string
  sfBorder: string
  sfDarkBg: string
  sfDarkSection: string
  sfIconSize: 'sm' | 'md' | 'lg'
  sfRadiusBtn: 'pill' | 'lg' | 'md' | 'sm' | 'none'
  sfRadiusCard: 'xl' | 'lg' | 'md' | 'sm' | 'none'
  sfSpacing: 'compact' | 'default' | 'comfortable'
  sfIconGuarantee1: string
  sfIconGuarantee2: string
  sfIconGuarantee3: string
  sfIconFaq: string
  sfIconCart: string
  sfFontDisplay: string
  sfFontBody: string
  sfFontLibrary: string
}

export const THEME_DEFAULTS: StorefrontTheme = {
  // "Emerald & Gold" — deep forest greens, ivory paper, champagne gold accents
  sfPrimary:        '#1F4D3A',
  sfPrimaryDark:    '#0F2E22',
  sfAccentLight:    '#E4EBE1',
  sfText:           '#10231A',
  sfTextMuted:      '#566A5D',
  sfBg:             '#F7F4EC',
  sfBorder:         '#DDD5C2',
  sfDarkBg:         '#081711',
  sfDarkSection:    '#0E2A1F',
  sfIconSize:       'md',
  sfRadiusBtn:      'pill',
  sfRadiusCard:     'lg',
  sfSpacing:        'default',
  sfIconGuarantee1: 'Banknote',
  sfIconGuarantee2: 'MessageCircle',
  sfIconGuarantee3: 'Package',
  sfIconFaq:        'HelpCircle',
  sfIconCart:       'ShoppingBag',
  sfFontDisplay:    'Cormorant Garamond',
  sfFontBody:       'DM Sans',
  sfFontLibrary:    '[]',
}
