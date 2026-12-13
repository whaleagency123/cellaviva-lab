'use client'
import { useLanguage } from '@/lib/i18n'

export function PressLabel() {
  const { locale, t } = useLanguage()
  return <>{locale === 'ar' ? t('press.label') : 'As featured in'}</>
}
