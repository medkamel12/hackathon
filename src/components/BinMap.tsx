'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { BinView } from '@/types/bins'
import { STATUS_COLORS, type LatLng } from '@/lib/bin-utils'

interface Props {
  bins: BinView[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  /** Ordered route stops: draws a line and numbers the markers. */
  route?: BinView[]
  origin?: LatLng | null
  /** Admin: click the map to choose a location. */
  onMapClick?: (lat: number, lng: number) => void
  pick?: LatLng | null
  /** Move the map here when it changes. */
  focus?: (LatLng & { key: number }) | null
  className?: string
}

function binIcon(bin: BinView, selected: boolean, order?: number) {
  const color = STATUS_COLORS[bin.status]
  const size = selected ? 42 : 34
  const label = order ?? bin.level
  const ring = selected ? '0 0 0 4px rgba(79,70,229,.45)' : '0 1px 4px rgba(0,0,0,.4)'
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};color:#fff;border:3px solid #fff;box-shadow:${ring};display:flex;align-items:center;justify-content:center;font:700 ${order ? 15 : 12}px system-ui,sans-serif">${label}${order ? '' : '<span style="font-size:8px;margin-top:2px">%</span>'}</div>`,
  })
}

export default function BinMap({
  bins,
  selectedId,
  onSelect,
  route,
  origin,
  onMapClick,
  pick,
  focus,
  className,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)
  const fittedRef = useRef(false)
  const clickRef = useRef(onMapClick)
  const selectRef = useRef(onSelect)

  useEffect(() => {
    clickRef.current = onMapClick
    selectRef.current = onSelect
  })

  // Create the map once.
  useEffect(() => {
    if (!containerRef.current) return
    const map = L.map(containerRef.current, { zoomControl: true }).setView([36.8065, 10.1815], 12)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map)
    layerRef.current = L.layerGroup().addTo(map)
    map.on('click', (e: L.LeafletMouseEvent) => clickRef.current?.(e.latlng.lat, e.latlng.lng))
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
      layerRef.current = null
      fittedRef.current = false
    }
  }, [])

  // Redraw markers, route and picked point.
  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return
    layer.clearLayers()

    const order = new Map<string, number>()
    route?.forEach((b, i) => order.set(b.id, i + 1))

    if (route && route.length) {
      const pts: L.LatLngExpression[] = []
      if (origin) pts.push([origin.lat, origin.lng])
      route.forEach((b) => pts.push([b.lat, b.lng]))
      L.polyline(pts, { color: '#4f46e5', weight: 4, opacity: 0.8, dashArray: '8 8' }).addTo(layer)
    }

    bins.forEach((b) => {
      const marker = L.marker([b.lat, b.lng], {
        icon: binIcon(b, b.id === selectedId, order.get(b.id)),
        title: b.name,
      })
      marker.on('click', () => selectRef.current?.(b.id))
      marker.addTo(layer)
    })

    if (origin) {
      L.circleMarker([origin.lat, origin.lng], {
        radius: 8,
        color: '#fff',
        weight: 3,
        fillColor: '#2563eb',
        fillOpacity: 1,
      })
        .bindTooltip('You are here')
        .addTo(layer)
    }

    if (pick) {
      L.circleMarker([pick.lat, pick.lng], {
        radius: 10,
        color: '#4f46e5',
        weight: 3,
        fillColor: '#818cf8',
        fillOpacity: 0.7,
      })
        .bindTooltip('New bin here')
        .addTo(layer)
    }

    if (!fittedRef.current && bins.length) {
      map.fitBounds(L.latLngBounds(bins.map((b) => [b.lat, b.lng] as [number, number])), {
        padding: [40, 40],
        maxZoom: 15,
      })
      fittedRef.current = true
    }
  }, [bins, selectedId, route, origin, pick])

  useEffect(() => {
    if (focus && mapRef.current) {
      mapRef.current.setView([focus.lat, focus.lng], Math.max(mapRef.current.getZoom(), 15), {
        animate: true,
      })
    }
  }, [focus])

  return (
    <div
      ref={containerRef}
      className={className ?? 'h-full w-full'}
      style={{ cursor: onMapClick ? 'crosshair' : undefined, zIndex: 0 }}
    />
  )
}
