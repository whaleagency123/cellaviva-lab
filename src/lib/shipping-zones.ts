/**
 * Where the shop delivers, what it costs and how customers there can pay.
 * Used by the checkout (browser) and by the order pricing (server).
 *
 * Only zones with `enabled: true` appear in the checkout and are accepted
 * when an order is placed. Lebanon's fee and free-shipping threshold come
 * from Admin → Payments (see lib/shipping.ts); the other zones use the
 * values here. Cash on delivery is offered only where `cod` is true.
 */
export interface ShippingZone {
  id: 'lb' | 'gulf-me' | 'europe'
  countries: string[]
  fee: number
  freeFrom: number
  cod: boolean
  enabled: boolean
}

export const SHIPPING_ZONES: ShippingZone[] = [
  { id: 'lb', countries: ['LB'], fee: 5, freeFrom: 50, cod: true, enabled: true },
  {
    id: 'gulf-me',
    countries: ['SA', 'AE', 'KW', 'QA', 'BH', 'OM', 'JO', 'EG', 'IQ'],
    fee: 15, freeFrom: 150, cod: false, enabled: false,
  },
  {
    id: 'europe',
    countries: [
      'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV',
      'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'CH', 'GB', 'NO',
    ],
    fee: 25, freeFrom: 150, cod: false, enabled: false,
  },
]

/** The enabled zone that delivers to `country` (ISO code), or null if the shop does not deliver there. */
export function zoneFor(country: string | null | undefined): ShippingZone | null {
  const code = (country || '').trim().toUpperCase()
  return SHIPPING_ZONES.find((z) => z.enabled && z.countries.includes(code)) ?? null
}

/** Every country the shop currently delivers to. */
export const SHIPPING_COUNTRIES: string[] = SHIPPING_ZONES.filter((z) => z.enabled).flatMap((z) => z.countries)

/** Shipping for an order of `itemsTotal` in `zone`; `lebanon` is the admin's fee/threshold for Lebanon. */
export function shippingCost(zone: ShippingZone, itemsTotal: number, lebanon: { threshold: number; fee: number }): number {
  const { fee, freeFrom } = zone.id === 'lb' ? { fee: lebanon.fee, freeFrom: lebanon.threshold } : zone
  return itemsTotal >= freeFrom ? 0 : fee
}

export const NOT_DELIVERED_ERROR = 'We currently deliver only to Lebanon'
