import { useEffect, useMemo, useRef } from 'react'
import {
  LngLatBounds,
  Map as MapLibreMap,
  NavigationControl,
  Popup,
  setWorkerUrl,
} from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'

import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { aqiInfo } from '@/lib/aqi'
import { appPath } from '@/lib/paths'
import { BANDS, UNKNOWN } from '@/lib/aqi-bands.g'
import { formatNumber, shortAgo } from '@/lib/format'
import { devicesToGeoJSON, liveAqi } from '@/lib/map'
import { cn } from '@/lib/utils'

const WORLD_CENTER = [20, 20]
const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty'
const MAX_PRIVACY_ZOOM = 12
const DEVICE_ICON_SIZE = 64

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

// A MapLibre step expression that picks a value per AQI band. The breakpoints
// come from BANDS, so the map can't drift from the band tokens. A negative
// value (an offline sensor, see `live_aqi`) gets `unknown` instead.
function bandExpression(property, pick, unknown) {
  return [
    'case',
    ['<', ['get', property], 0],
    unknown,
    [
      'step',
      ['get', property],
      pick(BANDS[0], 0),
      ...BANDS.slice(1).flatMap((band, index) => [BANDS[index].max + 1, pick(band, index + 1)]),
    ],
  ]
}

// Colors each device by its AQI band, or gray once it's offline.
function colorExpression(property) {
  return bandExpression(property, (band) => band.bg, UNKNOWN.bg)
}

// The band's own text tone, the token pairing for anything drawn on its fill.
// Band fills don't change with the theme, so neither do these labels.
function labelExpression(property) {
  return bandExpression(property, (band) => band.fg, UNKNOWN.fg)
}

function iconExpression(property) {
  return bandExpression(property, (_band, index) => `device-${index}`, 'device-offline')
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
  }
}

function popupContent(device) {
  const root = document.createElement('article')
  root.className = 'space-y-2 p-1'
  const title = document.createElement('h3')
  title.className = 'font-semibold'
  title.textContent = device.name
  const aqi = liveAqi(device)
  const reading = document.createElement('p')
  reading.className = 'text-sm'
  const meta = document.createElement('p')
  meta.className = 'text-xs text-muted-foreground'
  const placement = device.is_outdoor ? 'Outdoor' : 'Indoor'
  const details = [reading]
  if (aqi == null) {
    // The last reading may be days old, so it isn't shown as the air now.
    reading.textContent = 'Offline, no recent reading'
    meta.textContent = `${placement} · last reading ${shortAgo(device.measured_at)}`
  } else {
    reading.textContent = `${aqi} US AQI · ${aqiInfo(aqi).label}`
    const metrics = document.createElement('p')
    metrics.className = 'text-xs text-muted-foreground'
    metrics.textContent = `PM2.5 ${formatNumber(device.pm2_5)} µg/m³ · ${formatNumber(device.temperature)}°C`
    details.push(metrics)
    meta.textContent = `${placement} · ${device.status} · ${shortAgo(device.measured_at)}`
  }
  const link = document.createElement('a')
  link.className =
    'inline-block text-sm font-medium text-primary underline-offset-4 hover:underline'
  link.href = appPath(`/devices/${device.id}`)
  link.textContent = 'See readings'
  root.append(title, ...details, meta, link)
  return root
}

export function PublicMap({
  devices,
  filtered = false,
  state = 'ready',
  error,
  retry,
  selectedId,
  onSelect,
  compact = false,
  className,
}) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const popupRef = useRef(null)
  const fittedRef = useRef(false)
  const devicesRef = useRef(devices)
  const geojsonRef = useRef(null)
  const onSelectRef = useRef(onSelect)
  const deviceIndex = useMemo(
    () => new Map(devices.map((device) => [device.id, device])),
    [devices],
  )
  const geojson = useMemo(() => devicesToGeoJSON(devices), [devices])
  devicesRef.current = devices
  geojsonRef.current = geojson
  onSelectRef.current = onSelect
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
    let layersReady = false
    map.on('load', () => {
      paintOutlines(map)
      map.addSource('devices', {
        type: 'geojson',
        data: geojsonRef.current,
        cluster: true,
        clusterMaxZoom: 10,
        clusterRadius: 52,
        // Offline sensors have a live_aqi of -1, so they never set the color.
        clusterProperties: { worst_aqi: ['max', ['get', 'live_aqi']] },
      })
      map.addLayer({
        id: 'device-clusters',
        type: 'circle',
        source: 'devices',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': colorExpression('worst_aqi'),
          'circle-radius': ['step', ['get', 'point_count'], 22, 10, 27, 50, 34],
          'circle-stroke-color': outlineColor(),
          'circle-stroke-width': 3,
        },
      })
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'devices',
        filter: ['has', 'point_count'],
        layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 13 },
        paint: { 'text-color': labelExpression('worst_aqi') },
      })
      map.addLayer({
        id: 'device-privacy-area',
        type: 'circle',
        source: 'devices',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': colorExpression('live_aqi'),
          'circle-radius': 38,
          'circle-opacity': ['case', ['==', ['get', 'status'], 'offline'], 0.08, 0.14],
          'circle-stroke-color': colorExpression('live_aqi'),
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
          'icon-image': iconExpression('live_aqi'),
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
          'text-size': 16,
          'text-allow-overlap': true,
        },
        paint: { 'text-color': labelExpression('live_aqi') },
      })
      layersReady = true
      if (devicesRef.current.length) {
        const bounds = new LngLatBounds()
        devicesRef.current.forEach((device) => bounds.extend([device.lon, device.lat]))
        map.fitBounds(bounds, {
          padding: compact ? 45 : 80,
          maxZoom: MAX_PRIVACY_ZOOM - 1,
          duration: 0,
        })
        fittedRef.current = true
      }

      map.on('click', 'device-clusters', async (event) => {
        const feature = map.queryRenderedFeatures(event.point, { layers: ['device-clusters'] })[0]
        if (!feature) return
        const zoom = await map
          .getSource('devices')
          .getClusterExpansionZoom(feature.properties.cluster_id)
        map.easeTo({ center: feature.geometry.coordinates, zoom: Math.min(zoom, MAX_PRIVACY_ZOOM) })
      })
      map.on('click', 'device-points', (event) => {
        const id = String(event.features?.[0]?.properties?.id ?? '')
        const device = devicesRef.current.find((item) => item.id === id)
        if (!device) return
        onSelectRef.current?.(id)
        popupRef.current?.remove()
        popupRef.current = new Popup({ offset: 24, maxWidth: '280px' })
          .setLngLat([device.lon, device.lat])
          .setDOMContent(popupContent(device))
          .addTo(map)
      })
      for (const layer of ['device-clusters', 'device-points']) {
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
      if (layersReady) paintOutlines(map)
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    })
    return () => {
      themeObserver.disconnect()
      resizeObserver.disconnect()
      popupRef.current?.remove()
      map.remove()
      mapRef.current = null
    }
  }, [compact, mapStyle])

  useEffect(() => {
    const map = mapRef.current
    if (!map?.isStyleLoaded()) return
    map.getSource('devices')?.setData(geojson)
    if (!fittedRef.current && devices.length) {
      const bounds = new LngLatBounds()
      devices.forEach((device) => bounds.extend([device.lon, device.lat]))
      map.fitBounds(bounds, {
        padding: compact ? 45 : 80,
        maxZoom: MAX_PRIVACY_ZOOM - 1,
        duration: 0,
      })
      fittedRef.current = true
    }
  }, [compact, devices, geojson])

  useEffect(() => {
    const map = mapRef.current
    const selected = deviceIndex.get(selectedId)
    if (map && selected)
      map.flyTo({
        center: [selected.lon, selected.lat],
        zoom: Math.min(Math.max(map.getZoom(), 10), MAX_PRIVACY_ZOOM),
        essential: false,
      })
  }, [deviceIndex, selectedId])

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
