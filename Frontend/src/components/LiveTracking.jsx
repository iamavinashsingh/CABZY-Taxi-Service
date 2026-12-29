import { useEffect, useRef, useState } from 'react'
import { LocateFixed, MapPinOff, Navigation } from 'lucide-react'
import { cn, DEFAULT_COORDS } from '@/lib/utils'

function createMarkerIcon(svg) {
  const H = window.H
  if (!H) return undefined
  return new H.map.Icon(svg, { anchor: { x: 18, y: 18 } })
}

const USER_SVG = `<svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="18" cy="18" r="16" fill="#0071e3" fill-opacity="0.22"/>
  <circle cx="18" cy="18" r="8" fill="#0066cc" stroke="#FFFFFF" stroke-width="3"/>
</svg>`

const PICKUP_SVG = `<svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="18" cy="18" r="14" fill="#0071e3" fill-opacity="0.24"/>
  <circle cx="18" cy="18" r="7" fill="#0066cc" stroke="#FFFFFF" stroke-width="3"/>
</svg>`

const DEST_SVG = `<svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="18" cy="18" r="13" fill="#1d1d1f" fill-opacity="0.16"/>
  <rect x="11" y="11" width="14" height="14" rx="4" fill="#1d1d1f" stroke="#FFFFFF" stroke-width="2.5"/>
</svg>`

const CAPTAIN_SVG = `<svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="18" cy="18" r="16" fill="#1d1d1f" fill-opacity="0.94" stroke="#2997ff" stroke-width="2.5"/>
  <path d="M18 10L24 24L18 20.5L12 24L18 10Z" fill="#2997ff"/>
</svg>`

function hasValidCoords(coords) {
  return (
    coords &&
    typeof coords.lat === 'number' &&
    typeof coords.lng === 'number' &&
    Number.isFinite(coords.lat) &&
    Number.isFinite(coords.lng)
  )
}

export default function LiveTracking({
  pickupCoords,
  destinationCoords,
  captainCoords,
  tone = 'light',
  className,
  onLocationResolved,
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef({ user: null, pickup: null, destination: null, captain: null, line: null })
  const onLocationRef = useRef(onLocationResolved)
  onLocationRef.current = onLocationResolved

  const [currentPosition, setCurrentPosition] = useState(DEFAULT_COORDS)
  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState('')
  const [gpsStatus, setGpsStatus] = useState('locating')

  // Acquire user location cleanly once + gentle watch
  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsStatus('fallback')
      return undefined
    }

    const onSuccess = (position) => {
      const next = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      }
      setCurrentPosition(next)
      setGpsStatus('live')
      onLocationRef.current?.(next)
    }

    const onFailure = () => {
      setGpsStatus((prev) => (prev === 'live' ? prev : 'fallback'))
    }

    navigator.geolocation.getCurrentPosition(onSuccess, onFailure, {
      enableHighAccuracy: true,
      timeout: 8000,
    })

    const watchId = navigator.geolocation.watchPosition(onSuccess, onFailure, {
      enableHighAccuracy: true,
      maximumAge: 10000,
      timeout: 10000,
    })

    return () => {
      navigator.geolocation.clearWatch(watchId)
    }
  }, [])

  // Initialize a SINGLE HERE Map instance
  useEffect(() => {
    const apiKey = import.meta.env.VITE_HERE_MAPS_API_KEY
    if (!apiKey) {
      setMapError('Live map key is not configured for this environment.')
      return undefined
    }

    let cancelled = false
    let resizeObserver = null
    let pollTimer = null
    let attempts = 0

    const initMap = () => {
      if (cancelled || mapRef.current || !containerRef.current) return
      const H = window.H
      if (!H || !H.service || !H.mapevents || !H.ui) {
        attempts += 1
        if (attempts > 30) {
          setMapError('Map tiles could not load right now.')
          return
        }
        pollTimer = window.setTimeout(initMap, 250)
        return
      }

      try {
        const platform = new H.service.Platform({ apikey: apiKey })
        const defaultLayers = platform.createDefaultLayers()
        const baseLayer =
          tone === 'dark' && defaultLayers.vector?.normal?.mapnight
            ? defaultLayers.vector.normal.mapnight
            : defaultLayers.vector.normal.map

        const map = new H.Map(containerRef.current, baseLayer, {
          center: DEFAULT_COORDS,
          zoom: 14,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        })

        new H.mapevents.Behavior(new H.mapevents.MapEvents(map))
        const ui = H.ui.UI.createDefault(map, defaultLayers)
        ui.removeControl('zoom')
        ui.removeControl('mapsettings')
        ui.removeControl('scalebar')

        mapRef.current = map
        setMapReady(true)

        resizeObserver = new ResizeObserver(() => {
          if (mapRef.current) {
            mapRef.current.getViewPort().resize()
          }
        })
        resizeObserver.observe(containerRef.current)
      } catch {
        setMapError('Interactive map is temporarily unavailable.')
      }
    }

    initMap()

    return () => {
      cancelled = true
      if (pollTimer) window.clearTimeout(pollTimer)
      if (resizeObserver) resizeObserver.disconnect()
      if (mapRef.current) {
        try {
          mapRef.current.dispose()
        } catch {
          // ignore dispose failures
        }
        mapRef.current = null
      }
    }
  }, [tone])

  // Update markers and route line smoothly without rebuilding map
  useEffect(() => {
    const map = mapRef.current
    const H = window.H
    if (!mapReady || !map || !H) return

    const markers = markersRef.current

    // User location marker
    if (!markers.user) {
      markers.user = new H.map.Marker(currentPosition, { icon: createMarkerIcon(USER_SVG) })
      map.addObject(markers.user)
    } else {
      markers.user.setGeometry(new H.geo.Point(currentPosition.lat, currentPosition.lng))
    }

    // Pickup marker
    if (hasValidCoords(pickupCoords)) {
      if (!markers.pickup) {
        markers.pickup = new H.map.Marker(pickupCoords, { icon: createMarkerIcon(PICKUP_SVG) })
        map.addObject(markers.pickup)
      } else {
        markers.pickup.setGeometry(new H.geo.Point(pickupCoords.lat, pickupCoords.lng))
      }
    } else if (markers.pickup) {
      map.removeObject(markers.pickup)
      markers.pickup = null
    }

    // Destination marker
    if (hasValidCoords(destinationCoords)) {
      if (!markers.destination) {
        markers.destination = new H.map.Marker(destinationCoords, { icon: createMarkerIcon(DEST_SVG) })
        map.addObject(markers.destination)
      } else {
        markers.destination.setGeometry(new H.geo.Point(destinationCoords.lat, destinationCoords.lng))
      }
    } else if (markers.destination) {
      map.removeObject(markers.destination)
      markers.destination = null
    }

    // Route connector line
    if (markers.line) {
      map.removeObject(markers.line)
      markers.line = null
    }
    if (hasValidCoords(pickupCoords) && hasValidCoords(destinationCoords)) {
      const lineString = new H.geo.LineString()
      lineString.pushLatLngAlt(pickupCoords.lat, pickupCoords.lng)
      lineString.pushLatLngAlt(destinationCoords.lat, destinationCoords.lng)
      markers.line = new H.map.Polyline(lineString, {
        style: {
          strokeColor: '#0066cc',
          lineWidth: 4,
          lineDash: [6, 6],
        },
      })
      map.addObject(markers.line)
    }

    // Live captain marker
    if (hasValidCoords(captainCoords)) {
      if (!markers.captain) {
        markers.captain = new H.map.Marker(captainCoords, { icon: createMarkerIcon(CAPTAIN_SVG) })
        map.addObject(markers.captain)
      } else {
        markers.captain.setGeometry(new H.geo.Point(captainCoords.lat, captainCoords.lng))
      }
    } else if (markers.captain) {
      map.removeObject(markers.captain)
      markers.captain = null
    }

    // Smart camera framing
    const points = [
      hasValidCoords(pickupCoords) ? pickupCoords : null,
      hasValidCoords(destinationCoords) ? destinationCoords : null,
      hasValidCoords(captainCoords) ? captainCoords : null,
    ].filter(Boolean)

    if (points.length >= 2) {
      const bounds = H.geo.Rect.fromPoints(
        ...points.map((pt) => new H.geo.Point(pt.lat, pt.lng))
      )
      map.getViewModel().setLookAtData({ bounds, padding: 64 }, true)
    } else if (points.length === 1) {
      map.setCenter(points[0], true)
      map.setZoom(15, true)
    } else {
      map.setCenter(currentPosition, true)
    }
  }, [mapReady, currentPosition, pickupCoords, destinationCoords, captainCoords])

  const handleRecenter = () => {
    const map = mapRef.current
    if (!map) return
    const target = hasValidCoords(captainCoords) ? captainCoords : currentPosition
    map.setCenter(target, true)
    map.setZoom(15, true)
  }

  return (
    <div
      className={cn(
        'relative h-full w-full overflow-hidden',
        tone === 'dark' ? 'bg-obsidian-900' : 'bg-mineral-100',
        className
      )}
    >
      {/* Interactive map canvas */}
      <div ref={containerRef} className="h-full w-full" />

      {/* Graceful fallback grid if HERE SDK fails or offline */}
      {mapError && (
        <div
          className={cn(
            'absolute inset-0 flex flex-col items-center justify-center p-6 text-center',
            tone === 'dark' ? 'bg-obsidian-900 text-white' : 'bg-mineral-100 text-mineral-900'
          )}
          style={{
            backgroundImage:
              tone === 'dark'
                ? 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)'
                : 'radial-gradient(rgba(12,15,20,0.09) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        >
          <div
            className={cn(
              'mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border',
              tone === 'dark'
                ? 'bg-obsidian-800 border-white/10 text-white/60'
                : 'bg-white border-mineral-200 text-mineral-500 shadow-sm'
            )}
          >
            <MapPinOff className="h-5 w-5" />
          </div>
          <p className="text-[14px] font-semibold">Map preview unavailable</p>
          <p className={cn('mt-1 max-w-xs text-[12.5px]', tone === 'dark' ? 'text-white/50' : 'text-mineral-500')}>
            {mapError} You can still search addresses and book rides normally.
          </p>
        </div>
      )}

      {/* Subtle GPS badge + Recenter control */}
      {!mapError && (
        <div className="pointer-events-none absolute right-4 top-4 z-10 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={handleRecenter}
            aria-label="Recenter map"
            className={cn(
              'pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border shadow-cockpit transition-transform duration-150 active:scale-95',
              tone === 'dark'
                ? 'bg-[#1d1d1f] border-white/15 text-white hover:bg-[#272729]'
                : 'bg-white border-[#e0e0e0] text-ink hover:bg-[#f5f5f7]'
            )}
          >
            <LocateFixed className="h-[18px] w-[18px]" />
          </button>

          {gpsStatus === 'live' && (
            <div
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium',
                tone === 'dark'
                  ? 'bg-[#1d1d1f] border-white/10 text-white/80'
                  : 'bg-white border-[#e0e0e0] text-[#333333]'
              )}
            >
              <Navigation className="h-3 w-3 text-primary-on-dark" />
              <span>GPS Live</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
