import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import fleetSedan from '@/assets/fleet-sedan.jpg'
import fleetAuto from '@/assets/fleet-auto.jpg'
import fleetBike from '@/assets/fleet-bike.jpg'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export const DEFAULT_COORDS = { lat: 28.6448, lng: 77.2167 }

export const VEHICLE_CATALOG = [
  {
    key: 'car',
    name: 'Cabzy Go',
    shortName: 'Sedan',
    tagline: 'Quiet, air-conditioned city sedan',
    seats: 4,
    etaRange: '3–5 min',
    image: fleetSedan,
    baseNote: 'Comfort',
  },
  {
    key: 'auto',
    name: 'Cabzy Auto',
    shortName: 'Auto',
    tagline: 'Agile electric three-wheeler',
    seats: 3,
    etaRange: '2–4 min',
    image: fleetAuto,
    baseNote: 'Value',
  },
  {
    key: 'bike',
    name: 'Cabzy Bike',
    shortName: 'Moto',
    tagline: 'Fastest solo ride through traffic',
    seats: 1,
    etaRange: '1–3 min',
    image: fleetBike,
    baseNote: 'Fastest',
  },
]

export function getVehicleMeta(type) {
  if (type === 'motorcycle' || type === 'bike') {
    return VEHICLE_CATALOG[2]
  }
  if (type === 'auto') {
    return VEHICLE_CATALOG[1]
  }
  return VEHICLE_CATALOG[0]
}

export function formatCurrency(amount) {
  const value = Number(amount)
  if (!Number.isFinite(value)) return '—'
  return `₹${Math.round(value).toLocaleString('en-IN')}`
}

export function formatDistance(km) {
  const value = Number(km)
  if (!Number.isFinite(value)) return '—'
  return `${value % 1 === 0 ? value.toFixed(0) : value.toFixed(1)} km`
}

export function formatDuration(mins) {
  const value = Number(mins)
  if (!Number.isFinite(value)) return '—'
  if (value < 60) return `${Math.round(value)} min`
  const h = Math.floor(value / 60)
  const m = Math.round(value % 60)
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

export function formatOtp(otp) {
  const str = String(otp || '').replace(/\D/g, '')
  if (str.length === 6) {
    return `${str.slice(0, 3)} ${str.slice(3)}`
  }
  return str || '------'
}

export function formatDateTime(iso) {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return ''
  }
}

export function getPersonName(person, fallback = 'Guest') {
  const first = person?.fullname?.firstname || ''
  const last = person?.fullname?.lastname || ''
  const combined = `${first} ${last}`.trim()
  return combined || fallback
}

export function getInitials(person, fallback = 'CZ') {
  const first = person?.fullname?.firstname?.[0] || ''
  const last = person?.fullname?.lastname?.[0] || ''
  return (first + last).toUpperCase() || fallback
}

const TECHNICAL_ERROR_PATTERN =
  /buffering timed out|findone\(|mongoose|mongodb|mongoserver|econnrefused|enotfound|cast to objectid|client must be connected|topology is closed/i

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const rawMessage =
    error?.response?.data?.message ||
    (Array.isArray(error?.response?.data?.errors) && error.response.data.errors[0]?.msg) ||
    ''

  if (rawMessage) {
    if (TECHNICAL_ERROR_PATTERN.test(rawMessage)) {
      return 'Service is temporarily unavailable. Please try again in a moment.'
    }
    return rawMessage
  }
  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. The server may be waking up — please retry.'
  }
  if (!error?.response && error?.message === 'Network Error') {
    return 'Cannot reach the Cabzy server. Check your connection and try again.'
  }
  if (error?.message && TECHNICAL_ERROR_PATTERN.test(error.message)) {
    return 'Service is temporarily unavailable. Please try again in a moment.'
  }
  return error?.message || fallback
}
