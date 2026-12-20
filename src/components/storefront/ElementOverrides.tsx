import { prisma } from '@/lib/prisma'

export async function ElementOverrides() {
  let overrides: Record<string, { x: number; y: number; w?: number; h?: number }> = {}
  try {
    const row = await prisma.storeSettings.findUnique({ where: { key: 'elementOverrides' } })
    if (row?.value) overrides = JSON.parse(row.value)
  } catch {}

  const entries = Object.entries(overrides)
  if (entries.length === 0) return null

  // Values come from a stored setting: numbers only, and no "<" or braces in a
  // selector, so nothing can close the <style> tag or add rules of its own.
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
  const css = entries
    .filter(([selector]) => typeof selector === 'string' && !/[<>{}]/.test(selector))
    .map(([selector, t]) => {
      const transform = `translate(${num(t.x)}px, ${num(t.y)}px)`
      const w = t.w != null ? `width:${num(t.w)}px !important;` : ''
      const h = t.h != null ? `height:${num(t.h)}px !important;` : ''
      return `${selector}{position:relative;transform:${transform};${w}${h}z-index:10;}`
    })
    .join('\n')

  return <style dangerouslySetInnerHTML={{ __html: css }} />
}
