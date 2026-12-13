import type { SVGProps } from 'react'
import {
  type LucideIcon,
  Apple, AppWindow, Grape, Banknote, Bell, BicepsFlexed, Bot, Briefcase, Brush, Calendar, CalendarDays,
  CalendarRange, Camera, ChartColumn, CircleCheck, CircleHelp, CircleX, ClipboardList, Coffee,
  Compass, Cookie, CreditCard, Dna, Droplet, Eye, FileText, Flame, FlaskConical, FolderOpen, Frown,
  Gift, Hand, Headset, HeartPulse, House, Leaf, ListChecks, Lock, Mail, MapPin, Megaphone,
  MessageCircle, MessagesSquare, Microscope, Minus, Moon, Music, Newspaper, OctagonMinus, Package,
  Palette, PartyPopper, PencilLine, Phone, Pill, Rabbit, Recycle, RefreshCw, Scale, Search,
  ShieldCheck, ShoppingBag, ShoppingCart, SoapDispenserDroplet, Sparkles, Sprout, Star, Stethoscope,
  Store, Sun, Target, Timer, Trash2, TrendingDown, TrendingUp, TriangleAlert, Truck, User, Wallet,
  Waves, Wrench, Zap, ThumbsUp, LayoutTemplate, ArrowDown, Spline, Undo2, ArrowLeftRight,
} from 'lucide-react'

/**
 * Maps the emojis used across the shop (hard-coded and stored in the CMS/DB)
 * to clean line icons. Keys are stored without the U+FE0F variation selector.
 */
const EMOJI_ICONS: Record<string, LucideIcon> = {
  '🌿': Leaf, '🌱': Sprout, '🍵': Leaf, '✨': Sparkles, '🔬': Microscope, '🧬': Dna,
  '💧': Droplet, '🧴': SoapDispenserDroplet, '🪮': Brush, '🩸': HeartPulse, '💊': Pill,
  '👨‍⚕': Stethoscope, '⚗': FlaskConical, '♻': Recycle, '🐰': Rabbit, '🍎': Apple, '🍇': Grape, '☕': Coffee,
  '🌵': Sun, '🌙': Moon, '🌊': Waves, '⚡': Zap, '🔥': Flame, '💪': BicepsFlexed,
  '📊': ChartColumn, '📈': TrendingUp, '📉': TrendingDown, '⏱': Timer, '📅': Calendar,
  '📆': CalendarDays, '🗓': CalendarRange, '✅': CircleCheck, '❌': CircleX, '❓': CircleHelp,
  '⚠': TriangleAlert, '🛑': OctagonMinus, '➖': Minus, '🔄': RefreshCw, '🎯': Target, '⭐': Star,
  '🛡': ShieldCheck, '🔒': Lock, '🚚': Truck, '📦': Package, '🛒': ShoppingCart, '🛍': ShoppingBag,
  '🏪': Store, '💳': CreditCard, '💵': Banknote, '💰': Wallet, '🎁': Gift, '🎉': PartyPopper,
  '📧': Mail, '💌': Mail, '💬': MessageCircle, '🟢': MessagesSquare, '🧑‍💼': Headset, '🤖': Bot,
  '📞': Phone, '📢': Megaphone, '🔔': Bell, '📰': Newspaper, '📸': Camera, '🎵': Music,
  '👍': ThumbsUp, '👤': User, '👋': Hand, '😔': Frown, '👁': Eye, '🔍': Search, '🧭': Compass,
  '🏠': House, '🎨': Palette, '📝': FileText, '✏': PencilLine, '📋': ClipboardList,
  '📂': FolderOpen, '🗂': ListChecks, '🗑': Trash2, '📍': MapPin, '🛠': Wrench, '🪟': AppWindow,
  '💼': Briefcase, '⚖': Scale, '🍪': Cookie, '🃏': LayoutTemplate, '⬇': ArrowDown, '〰': Spline,
  '↩': Undo2, '↔': ArrowLeftRight,
}

const normalize = (s: string) => s.replace(/️/g, '').trim()

export function iconForEmoji(emoji?: string | null): LucideIcon | null {
  if (!emoji) return null
  return EMOJI_ICONS[normalize(emoji)] ?? null
}

interface EmojiIconProps {
  /** The emoji (or CMS value) to render as an icon. Unknown values are rendered as text. */
  emoji?: string | null
  className?: string
  strokeWidth?: number
}

/** Renders an emoji as a line icon sized to the surrounding font-size (1em) in currentColor. */
export function EmojiIcon({ emoji, className = '', strokeWidth = 1.75 }: EmojiIconProps) {
  const Icon = iconForEmoji(emoji)
  if (!Icon) return emoji ? <span className={className}>{emoji}</span> : null
  return (
    <Icon
      aria-hidden
      size="1em"
      strokeWidth={strokeWidth}
      className={`inline-block shrink-0 align-[-0.125em] ${className}`}
    />
  )
}

// ── Brand marks (not part of lucide) ─────────────────────────────────────────

type BrandProps = SVGProps<SVGSVGElement>
const brand = (props: BrandProps) => ({ width: '1em', height: '1em', 'aria-hidden': true, ...props })

export function GoogleIcon(props: BrandProps) {
  return (
    <svg viewBox="0 0 18 18" fill="none" {...brand(props)}>
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
      <path d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
    </svg>
  )
}

export function FacebookIcon(props: BrandProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...brand(props)}>
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  )
}

export function InstagramIcon(props: BrandProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...brand(props)}>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
    </svg>
  )
}

export function TikTokIcon(props: BrandProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...brand(props)}>
      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.31 6.31 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.78 1.52V6.76a4.85 4.85 0 01-1.01-.07z"/>
    </svg>
  )
}

export function XIcon(props: BrandProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...brand(props)}>
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/>
    </svg>
  )
}
