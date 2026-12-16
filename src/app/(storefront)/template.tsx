/**
 * Re-mounts on every storefront navigation (unlike the layout), so each new page
 * fades in softly instead of appearing abruptly. Opacity only: a transform here
 * would break position:fixed elements on the page (sticky bars, drawers).
 */
export default function StorefrontTemplate({ children }: { children: React.ReactNode }) {
  return <div className="lux-page-in">{children}</div>
}
