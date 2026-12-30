export function getNavigationUrl(app = 'google-maps', coords = null, address = '') {
  const hasCoords =
    coords && Number.isFinite(Number(coords.lat)) && Number.isFinite(Number(coords.lng))
  const target = hasCoords
    ? `${coords.lat},${coords.lng}`
    : encodeURIComponent(String(address || '').trim())

  if (!target) return null

  if (app === 'apple-maps') {
    return `https://maps.apple.com/?daddr=${target}`
  }
  if (app === 'waze') {
    return hasCoords
      ? `https://waze.com/ul?ll=${coords.lat},${coords.lng}&navigate=yes`
      : `https://waze.com/ul?q=${target}&navigate=yes`
  }
  // Default google-maps
  return `https://www.google.com/maps/dir/?api=1&destination=${target}`
}

export function getPaymentLabel(method) {
  const key = String(method || 'cash').toLowerCase()
  if (key === 'upi') return 'UPI'
  if (key === 'card') return 'Card'
  if (key === 'wallet') return 'Cabzy Wallet'
  return 'Cash'
}
