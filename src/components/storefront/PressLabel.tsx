'use client'
import { useLanguage } from '@/lib/i18n'
import { ovText } from '@/lib/i18n/texts'

export function PressLabel() {
  const { locale, t } = useLanguage()
  return <>{locale === 'ar' ? t('press.label') : ovText('en', 'As featured in')}</>
}
