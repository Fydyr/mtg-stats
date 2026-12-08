/**
 * Formate un montant en euros selon les conventions françaises.
 */
export function formatEur(n: number | null | undefined, smartDecimals = false): string {
  if (n == null || Number.isNaN(n)) return '-'
  const useDecimals = smartDecimals && n < 25
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: useDecimals && !Number.isInteger(n) ? 2 : 0,
    maximumFractionDigits: useDecimals ? 2 : 0
  }).format(n)
}

/**
 * Formate une variation en pourcentage signée.
 */
export function formatPct(n: number | null | undefined, decimals = 2): string {
  if (n == null || Number.isNaN(n)) return '-'
  return `${n > 0 ? '+' : ''}${n.toFixed(decimals).replace('.', ',')} %`
}

/**
 * Retourne la classe CSS sémantique associée à une variation.
 */
export function varClass(n: number | null | undefined): 'up' | 'down' | 'muted' {
  if (n == null || Number.isNaN(n)) return 'muted'
  if (n > 0) return 'up'
  if (n < 0) return 'down'
  return 'muted'
}

/**
 * Formate un mois YYYY-MM en libellé français (ex: "novembre 2026").
 */
export function formatMonthLabel(m: string | null | undefined): string {
  if (!m) return ''
  return new Date(`${m}-01`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

/**
 * Formate une date de sortie ISO en mois/année français.
 */
export function formatReleaseMonth(d: string | null | undefined, monthFormat: 'short' | 'long' = 'short'): string {
  if (!d) return '-'
  const date = new Date(d)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleDateString('fr-FR', { month: monthFormat, year: 'numeric' })
}

/**
 * Détecte si un produit scellé correspond à un Bundle ou Fat Pack.
 */
export function isBundleProduct(item: { type?: string; name?: string }): boolean {
  return item.type === 'BUNDLE' || /\b(?:bundle|fat\s*pack)\b/i.test(item.name || '')
}

/**
 * Calcule le ratio EV/Prix valide (entre 15% et 220%) hors produits Vintage (< 2003).
 */
export function computeValidEvRatio(
  ev: number | null | undefined,
  price: number | null | undefined,
  releaseDate?: string | null
): number | null {
  if (ev == null || price == null || ev <= 0 || price <= 0) return null
  if (releaseDate && new Date(releaseDate).getFullYear() < 2003) return null
  const ratio = Math.round((ev / price) * 100)
  return ratio >= 15 && ratio <= 220 ? ratio : null
}
