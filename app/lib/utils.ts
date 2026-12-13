export const CATEGORY_META: Record<string, { emoji: string; label: string }> = {
  ceremony: { emoji: '💍', label: 'Ceremony' },
  reception: { emoji: '🎉', label: 'Reception' },
  dancing: { emoji: '💃', label: 'Dancing' },
  drama: { emoji: '🍿', label: 'Drama' },
  food: { emoji: '🍰', label: 'Food & Drinks' },
  misc: { emoji: '🎲', label: 'Misc' },
}

export function calcPayout(amount: number, price: number): number {
  if (price <= 0 || price >= 100) return amount
  return Math.round((amount * 100) / price)
}

export function calcProfit(amount: number, price: number): number {
  return calcPayout(amount, price) - amount
}

export function calcMultiplier(price: number): string {
  if (price <= 0 || price >= 100) return '1.00x'
  return (100 / price).toFixed(2) + 'x'
}

export const STARTING_BALANCE = 10_00_000 // ₹10 lakh
export const REFILL_AMOUNT = 5_00_000 // ₹5 lakh per shot
export const MIN_BET = 1_000

// ₹10,00,000 (Indian digit grouping)
export function formatRupees(n: number): string {
  const sign = n < 0 ? '-' : ''
  return sign + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')
}

// ₹10L, ₹1.39L, ₹50K, ₹1.2Cr
export function formatShort(n: number): string {
  const sign = n < 0 ? '-' : ''
  const a = Math.abs(n)
  const trim = (x: number) => (Math.round(x * 100) / 100).toString()
  if (a >= 1_00_00_000) return `${sign}₹${trim(a / 1_00_00_000)}Cr`
  if (a >= 1_00_000) return `${sign}₹${trim(a / 1_00_000)}L`
  if (a >= 1_000) return `${sign}₹${Math.round(a / 1_000)}K`
  return `${sign}₹${Math.round(a)}`
}

// Traditional moneyline: favourites negative, underdogs positive
export function formatLine(price: number): string {
  if (price === 50) return 'EVEN'
  if (price > 50) return '-' + Math.round((price * 100) / (100 - price))
  return '+' + Math.round(((100 - price) * 100) / price)
}

// "₹1L → ₹1.39L"
export function lineExample(price: number): string {
  return `${formatShort(1_00_000)} → ${formatShort(calcPayout(1_00_000, price))}`
}

/** @deprecated kept for old imports */
export function formatChips(n: number): string {
  return formatRupees(n)
}

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}
