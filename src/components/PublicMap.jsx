import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  LngLatBounds,
  Map as MapLibreMap,
  NavigationControl,
  Popup,
  setWorkerUrl,
} from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'

import { MapBubbleCard, MapDeviceCard } from '@/components/MapCard'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { BANDS, UNKNOWN } from '@/lib/aqi-bands.g'
import { cityKey, devicesToGeoJSON, NO_LIVE_AQI } from '@/lib/map'
import { cn } from '@/lib/utils'

const WORLD_CENTER = [20, 20]
const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty'
const MAX_PRIVACY_ZOOM = 12
const DEVICE_ICON_SIZE = 64
// Close enough to tell a city's monitors apart.
const CLOSE_ZOOM = MAX_PRIVACY_ZOOM - 1

// A font the default map style serves. MapLibre's own default isn't there.
const MARKER_FONT = ['Noto Sans Bold']

const BUBBLE_RADIUS = 24
// The count badge sits on the bubble's bottom-right edge.
const BADGE_OFFSET = [18, 18]
const CLICKABLE = ['device-clusters', 'cluster-badge', 'device-points']

// The card opens above its marker. It leaves room for the marker below it and
// a margin above, however short the map is.
const CARD_MAX_HEIGHT = 440
const CARD_ROOM = 110

// The loading, error and empty states float over the map in a small card, and
// let clicks through to the map around it.
const OVERLAY = 'pointer-events-none absolute inset-0 grid place-items-center p-6'
const OVERLAY_CARD = 'w-full max-w-xs rounded-3xl border bg-popover shadow-lift'

// Vite must bundle MapLibre's module worker as a self-contained asset. Without
// this explicit URL, dependency optimization can point the browser at a worker
// file that was never copied into node_modules/.vite/deps.
setWorkerUrl(maplibreWorkerUrl)

function styleUrl() {
  return import.meta.env.VITE_MAP_STYLE_URL || OPENFREEMAP_STYLE
}

// A MapLibre step expression that picks a value per AQI band for `aqi`, itself
// an expression. The breakpoints come from BANDS, so the map can't drift from
// the band tokens. A negative AQI (nothing live, see `live_aqi`) gets
// `unknown` instead.
function bandExpression(aqi, pick, unknown) {
  return [
    'case',
    ['<', aqi, 0],
    unknown,
    [
      'step',
      aqi,
      pick(BANDS[0], 0),
      ...BANDS.slice(1).flatMap((band, index) => [BANDS[index].max + 1, pick(band, index + 1)]),
    ],
  ]
}

const LIVE_AQI = ['get', 'live_aqi']

// A bubble's average AQI, by the same rule as summarizeDevices: live outdoor
// monitors if there are any, else live indoor ones, else nothing.
const AVERAGE_AQI = [
  'case',
  ['>', ['get', 'outdoor_live'], 0],
  ['round', ['/', ['get', 'outdoor_aqi'], ['get', 'outdoor_live']]],
  ['>', ['get', 'indoor_live'], 0],
  ['round', ['/', ['get', 'indoor_aqi'], ['get', 'indoor_live']]],
  NO_LIVE_AQI,
]

const sum = (property) => ['+', ['get', property]]

// Colors a marker by its AQI band, or gray when nothing is live.
function colorExpression(aqi) {
  return bandExpression(aqi, (band) => band.bg, UNKNOWN.bg)
}

// The band's own text tone, the token pairing for anything drawn on its fill.
// Band fills don't change with the theme, so neither do these labels.
function labelExpression(aqi) {
  return bandExpression(aqi, (band) => band.fg, UNKNOWN.fg)
}

function iconExpression(aqi) {
  return bandExpression(aqi, (_band, index) => `device-${index}`, 'device-offline')
}

// themeColor reads a design token from the page, e.g. themeColor('card').
// MapLibre and canvas can't resolve `var(--card)`, so we hand them the value.
function themeColor(name, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim()
  return value || fallback
}

// The outline around markers and clusters follows the theme's card color.
function outlineColor() {
  return themeColor('card', '#ffffff')
}

function deviceIcon(band, outline) {
  const canvas = document.createElement('canvas')
  canvas.width = DEVICE_ICON_SIZE
  canvas.height = DEVICE_ICON_SIZE
  const context = canvas.getContext('2d')

  context.strokeStyle = outline
  context.lineWidth = 4
  context.lineCap = 'round'
  context.beginPath()
  context.moveTo(32, 12)
  context.lineTo(32, 20)
  context.moveTo(26, 12)
  context.lineTo(38, 12)
  context.stroke()

  context.fillStyle = band.bg
  context.strokeStyle = outline
  context.lineWidth = 4
  context.beginPath()
  context.roundRect(12, 18, 40, 36, 8)
  context.fill()
  context.stroke()

  context.fillStyle = band.fg
  context.globalAlpha = 0.45
  context.fillRect(22, 45, 4, 3)
  context.fillRect(30, 45, 4, 3)
  context.fillRect(38, 45, 4, 3)
  return context.getImageData(0, 0, DEVICE_ICON_SIZE, DEVICE_ICON_SIZE)
}

// paintOutlines redraws everything that follows the theme. Call it once the
// layers exist, and again when the theme changes.
function paintOutlines(map) {
  const outline = outlineColor()
  const icons = [
    ...BANDS.map((band, index) => [`device-${index}`, band]),
    ['device-offline', UNKNOWN],
  ]
  icons.forEach(([id, band]) => {
    const image = deviceIcon(band, outline)
    if (map.hasImage(id)) map.updateImage(id, image)
    else map.addImage(id, image, { pixelRatio: 2 })
  })
  if (map.getLayer('device-clusters')) {
    map.setPaintProperty('device-clusters', 'circle-stroke-color', outline)
    map.setPaintProperty('cluster-badge', 'circle-color', outline)
    map.setPaintProperty('cluster-badge', 'circle-stroke-color', themeColor('border', '#d9cbb8'))
    map.setPaintProperty('cluster-count', 'text-color', themeColor('foreground', '#3b2716'))
  }
}

// The card's own element. React renders into it, and MapLibre places it.
function createCardNode() {
  const node = document.createElement('div')
  node.className = 'map-card'
  node.tabIndex = -1
  node.setAttribute('role', 'dialog')
  node.setAttribute('aria-label', 'Monitor details')
  return node
}

function fitTo(map, devices, { compact, duration }) {
  const bounds = new LngLatBounds()
  devices.forEach((device) => bounds.extend([device.lon, device.lat]))
  // The attribution line covers the bottom edge of a small map.
  const padding = compact ? { top: 50, left: 50, right: 50, bottom: 80 } : 80
  map.fitBounds(bounds, { padding, maxZoom: CLOSE_ZOOM, duration })
}

// PublicMap draws the shared monitors. Nearby ones join into a bubble with
// their average AQI and a count. `city` (a cityKey) frames that city's
// monitors; `selectedId` moves to one monitor and opens its card. Closing the
// card calls `onSelect(null)`.
export function PublicMap({
  devices,
  filtered = false,
  state = 'ready',
  error,
  retry,
  city,
  selectedId,
  onSelect,
  compact = false,
  className,
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const readyRef = useRef(false)
  // What's been framed so far: a city's key, or 'all'.
  const framedRef = useRef(null)
  const shownIdRef = useRef(null)
  // The open card: `{ ids, lngLat, zoom, bubble }`, or null.
  const [open, setOpen] = useState(null)
  const openRef = useRef(null)
  const [cardNode] = useState(createCardNode)
  const geojson = useMemo(() => devicesToGeoJSON(devices), [devices])
  const latest = useRef({})
  latest.current = { devices, geojson, city, selectedId, onSelect }

  const show = useCallback((next) => {
    openRef.current = next
    setOpen(next)
  }, [])

  const close = useCallback(() => {
    if (!openRef.current) return
    show(null)
    shownIdRef.current = null
    latest.current.onSelect?.(null)
    mapRef.current?.getCanvas().focus({ preventScroll: true })
  }, [show])

  // Opens a card, moving its marker low enough for the card to fit above it.
  const reveal = useCallback(
    (next, zoom) => {
      const map = mapRef.current
      const height = map.getContainer().clientHeight
      cardNode.style.maxHeight = `${Math.min(CARD_MAX_HEIGHT, height - CARD_ROOM)}px`
      show(next)
      map.easeTo({
        center: next.lngLat,
        offset: [0, Math.max(0, Math.min(height / 2 - 60, 200))],
        ...(zoom == null ? {} : { zoom }),
      })
    },
    [cardNode, show],
  )

  const openDevice = useCallback(
    (device, zoom) => {
      shownIdRef.current = device.id
      reveal({ ids: [device.id], lngLat: [device.lon, device.lat], bubble: false }, zoom)
    },
    [reveal],
  )

  const pickDevice = useCallback(
    (device) => {
      openDevice(device)
      latest.current.onSelect?.(device.id)
    },
    [openDevice],
  )

  // Brings the map in line with the props. Safe to call again on every
  // refresh: it only moves when the city or the selection is new.
  const sync = useCallback(() => {
    const map = mapRef.current
    if (!map || !readyRef.current) return
    const now = latest.current
    map.getSource('devices').setData(now.geojson)

    const inCity = now.city ? now.devices.filter((device) => cityKey(device) === now.city) : []
    const frame = inCity.length ? now.city : 'all'
    const targets = inCity.length ? inCity : now.devices
    // Filters can empty the city, so losing it never moves the map back.
    if (targets.length && framedRef.current !== frame && !(framedRef.current && frame === 'all')) {
      fitTo(map, targets, { compact, duration: framedRef.current ? 600 : 0 })
      framedRef.current = frame
    }

    if (now.selectedId && now.selectedId !== shownIdRef.current) {
      const selected = now.devices.find((device) => device.id === now.selectedId)
      if (selected) openDevice(selected, Math.max(map.getZoom(), CLOSE_ZOOM))
    }
  }, [compact, openDevice])

  const mapStyle = styleUrl()

  useEffect(() => {
    if (!containerRef.current || mapRef.current || !mapStyle) return
    const map = new MapLibreMap({
      container: containerRef.current,
      style: mapStyle,
      center: WORLD_CENTER,
      zoom: 1.25,
      maxZoom: MAX_PRIVACY_ZOOM,
      attributionControl: true,
    })
    const resizeObserver = new ResizeObserver(() => map.resize())
    resizeObserver.observe(containerRef.current)
    mapRef.current = map
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right')
    map.on('load', () => {
      paintOutlines(map)
      map.addSource('devices', {
        type: 'geojson',
        data: latest.current.geojson,
        cluster: true,
        // Monitors at the same spot can't be told apart at any zoom, so they
        // stay a bubble all the way in and its card lists them.
        clusterMaxZoom: MAX_PRIVACY_ZOOM,
        clusterRadius: 52,
        clusterProperties: {
          outdoor_live: sum('outdoor_live'),
          outdoor_aqi: sum('outdoor_aqi'),
          indoor_live: sum('indoor_live'),
          indoor_aqi: sum('indoor_aqi'),
        },
      })
      map.addLayer({
        id: 'device-clusters',
        type: 'circle',
        source: 'devices',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': colorExpression(AVERAGE_AQI),
          'circle-radius': BUBBLE_RADIUS,
          'circle-stroke-color': outlineColor(),
          'circle-stroke-width': 3,
        },
      })
      map.addLayer({
        id: 'cluster-aqi',
        type: 'symbol',
        source: 'devices',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['case', ['<', AVERAGE_AQI, 0], '--', ['to-string', AVERAGE_AQI]],
          'text-font': MARKER_FONT,
          'text-size': 16,
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: { 'text-color': labelExpression(AVERAGE_AQI) },
      })
      map.addLayer({
        id: 'cluster-badge',
        type: 'circle',
        source: 'devices',
        filter: ['has', 'point_count'],
        paint: {
          'circle-radius': 10,
          'circle-translate': BADGE_OFFSET,
          'circle-stroke-width': 1,
        },
      })
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'devices',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': MARKER_FONT,
          'text-size': 11,
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: { 'text-translate': BADGE_OFFSET },
      })
      map.addLayer({
        id: 'device-privacy-area',
        type: 'circle',
        source: 'devices',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': colorExpression(LIVE_AQI),
          'circle-radius': 38,
          'circle-opacity': ['case', ['==', ['get', 'status'], 'offline'], 0.08, 0.14],
          'circle-stroke-color': colorExpression(LIVE_AQI),
          'circle-stroke-opacity': 0.3,
          'circle-stroke-width': 1,
        },
      })
      map.addLayer({
        id: 'device-points',
        type: 'symbol',
        source: 'devices',
        filter: ['!', ['has', 'point_count']],
        layout: {
          'icon-image': iconExpression(LIVE_AQI),
          'icon-size': 2,
          'icon-allow-overlap': true,
        },
        paint: {
          'icon-opacity': ['case', ['==', ['get', 'status'], 'offline'], 0.68, 1],
        },
      })
      map.addLayer({
        id: 'device-aqi',
        type: 'symbol',
        source: 'devices',
        // An offline sensor's marker stays blank instead of showing an old AQI.
        filter: ['all', ['!', ['has', 'point_count']], ['>=', ['get', 'live_aqi'], 0]],
        layout: {
          'text-field': ['to-string', ['get', 'live_aqi']],
          'text-font': MARKER_FONT,
          'text-size': 16,
          'text-allow-overlap': true,
        },
        paint: { 'text-color': labelExpression(LIVE_AQI) },
      })
      paintOutlines(map)
      readyRef.current = true
      sync()

      map.on('click', async (event) => {
        const [feature] = map.queryRenderedFeatures(event.point, { layers: CLICKABLE })
        if (!feature) return close()
        const { cluster_id: clusterId, point_count: count, id } = feature.properties
        if (clusterId == null) {
          const device = latest.current.devices.find((item) => item.id === id)
          if (device) pickDevice(device)
          return
        }
        try {
          const source = map.getSource('devices')
          const [leaves, zoom] = await Promise.all([
            source.getClusterLeaves(clusterId, count, 0),
            source.getClusterExpansionZoom(clusterId),
          ])
          shownIdRef.current = null
          latest.current.onSelect?.(null)
          reveal({
            ids: leaves.map((leaf) => leaf.properties.id),
            lngLat: feature.geometry.coordinates,
            zoom,
            bubble: true,
          })
        } catch {
          // A refresh replaced the bubble mid-click; the next click finds it.
        }
      })
      // Zooming splits or joins bubbles, so an open bubble card goes stale.
      map.on('zoomstart', () => {
        if (openRef.current?.bubble) show(null)
      })
      for (const layer of CLICKABLE) {
        map.on('mouseenter', layer, () => {
          map.getCanvas().style.cursor = 'pointer'
        })
        map.on('mouseleave', layer, () => {
          map.getCanvas().style.cursor = ''
        })
      }
    })
    // The theme lives in a class on <html>. When it flips, the tokens have new
    // values, so repaint the outlines to match.
    const themeObserver = new MutationObserver(() => {
      if (readyRef.current) paintOutlines(map)
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    })
    return () => {
      themeObserver.disconnect()
      resizeObserver.disconnect()
      map.remove()
      mapRef.current = null
      readyRef.current = false
      framedRef.current = null
      shownIdRef.current = null
    }
  }, [close, mapStyle, pickDevice, reveal, show, sync])

  useEffect(sync, [sync, geojson, city, selectedId])

  useEffect(() => {
    const map = mapRef.current
    if (!open || !map) return
    const popup = new Popup({
      anchor: 'bottom',
      offset: 28,
      maxWidth: 'none',
      closeButton: false,
      closeOnClick: false,
      focusAfterOpen: false,
    })
      .setLngLat(open.lngLat)
      .setDOMContent(cardNode)
      .addTo(map)
    cardNode.focus({ preventScroll: true })
    return () => popup.remove()
  }, [open, cardNode])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, close])

  // A card reads the latest devices, so a refresh updates it in place.
  const openDevices = open ? devices.filter((device) => open.ids.includes(device.id)) : []
  const gone = open != null && openDevices.length === 0
  useEffect(() => {
    if (gone) close()
  }, [gone, close])

  return (
    <div className={cn('relative overflow-hidden bg-muted', className)}>
      <div className="absolute inset-0">
        <div
          ref={containerRef}
          className="h-full w-full"
          role="region"
          aria-label="Map of public Open AIQ sensors"
        />
      </div>
      {openDevices.length > 0 &&
        createPortal(
          openDevices.length === 1 ? (
            <MapDeviceCard
              device={openDevices[0]}
              onClose={close}
            />
          ) : (
            <MapBubbleCard
              devices={openDevices}
              onPick={pickDevice}
              onClose={close}
              onZoom={
                open.zoom <= MAX_PRIVACY_ZOOM
                  ? () => {
                      show(null)
                      mapRef.current.easeTo({ center: open.lngLat, zoom: open.zoom })
                    }
                  : undefined
              }
            />
          ),
          cardNode,
        )}
      {state === 'loading' && (
        <div className={OVERLAY}>
          <div className={cn(OVERLAY_CARD, 'p-6')}>
            <LoadingState label="Loading sensors" />
          </div>
        </div>
      )}
      {state === 'error' && (
        <div className={OVERLAY}>
          <div className={cn(OVERLAY_CARD, 'pointer-events-auto')}>
            <ErrorState
              compact
              title="Couldn’t load the map’s sensors"
              onRetry={retry}
              detail={error}
            />
          </div>
        </div>
      )}
      {state === 'ready' && devices.length === 0 && (
        <div className={OVERLAY}>
          <div className={OVERLAY_CARD}>
            {filtered ? (
              <EmptyState
                title="No sensors match these filters"
                className="py-8"
              >
                Try widening your search.
              </EmptyState>
            ) : (
              <EmptyState
                title="No shared sensors here yet"
                className="py-8"
              >
                When people share a sensor and its location, it shows up on this map.
              </EmptyState>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
