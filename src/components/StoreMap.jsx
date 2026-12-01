// [GenAI Use] Documentation -------
// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Next" continues the Red prompt (TM-HOME-RED-001) in tests/home.spec.js. All TM-HOME prompt IDs are interconnected from that first big prompt in the session.
// [GenAI Use] Model & effort: "GPT-6.2 Astra (Codex). Reasoning effort: Max"
// [GenAI Use] Context: "tests/home.spec.js, src/pages/Home.jsx, and the Leaflet 1.9.4 API reference (https://leafletjs.com/reference-1.9.4.html)."
// [GenAI Use] Changes made/location: "StoreMap fits demo coordinates, exposes keyboard-operable markers and zoom, and handles tile failures. package.json and package-lock.json pin leaflet 1.9.4 (BSD-2-Clause)."
// [GenAI Use] Reflection: This is the major file for our Green changes. While the rest of these files are primarily front-end
//                         aesthetic changes, this is the big-ticket item in the Green slice of our TDG dev cycle. As such,
//                         this is really cool to see what a modern high-powered max agent can do.
//
//                         Before any implementation, the agent and I discussed what my priorities were. Ultimately, Leaflet &
//                         OpenStreetMap would work as a map & location service for now, as while other alternatives offered
//                         places data (i.e., Geoapify), our current plan, to my knowledge, is just focusing on the UCLA area
//                         for the demo. I plan on including a request area button that will be an email form or something of
//                         the like. However, I have no plans to actually implement an extended search area.
//
//                         The agent, as cited in its context, read up on Leaflet's documentation, which I personally also
//                         reviewed to check its usage against the actual documented usage and implementation to see how it
//                         followed it.
//
//                         The fitPins comment was clear and factually matches the if statement.
//
//                         The majority of the code is fairly simple in reality, with most lines contributing to the heavy
//                         animations needed for a fully functional and vibrant map needed in an app such as ours.
//
//                         mapRef.current = map saves the Leaflet map for later effects. However, I do find L.tileLayer(...)
//                         to be genius. It uses the zoom level and tile coordinates to request PNGs from OpenStreetMap.
//                         In my own opinion, this is where the magic of this file happens.
//
//                         All 17 tests passed with three workers, including the three homepage tests.
// [GenAI Use] Documentation -------

// [GenAI Use] Prompt ID: "TM-HOME-GREEN-001"
// [GenAI Use] Prompt: "Render a real street map with selectable store pins and zoom controls."
// [GenAI Use] LLM Response Start
import { useEffect, useRef, useState } from 'react'
import L from '../lib/leaflet.js'
import 'leaflet.markercluster'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'

function fitPins(map, pins) {
  // In mobile List view the map starts hidden. Let Leaflet first measure it when visible.
  const canvas = map.getContainer()
  if (!canvas.clientWidth || !canvas.clientHeight || pins.size === 0) return
  const points = Array.from(pins.values(), ({ marker }) => marker.getLatLng())
  map.fitBounds(L.latLngBounds(points), { padding: [40, 44], maxZoom: 16, animate: false })
}

function clusterIcon(cluster) {
  const count = cluster.getChildCount()
  return L.divIcon({
    html: `<span aria-hidden="true">${count}</span><span class="sr-only">${count} stores, zoom in</span>`,
    className: 'explore-cluster',
    iconSize: [46, 46],
  })
}

export default function StoreMap({ stores, selectedId, onSelect }) {
  const container = useRef(null)
  const mapRef = useRef(null)
  const clusterRef = useRef(null)
  const pinsRef = useRef(new Map())
  const pinsRebuiltRef = useRef(false)
  const [missingTiles, setMissingTiles] = useState(false)

  useEffect(() => {
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const map = L.map(container.current, {
      zoomControl: false,
      scrollWheelZoom: false,
      zoomSnap: 0.25,
      zoomAnimation: animate,
      fadeAnimation: animate,
      inertia: animate,
    })
    mapRef.current = map
    L.control.zoom({ position: 'topright' }).addTo(map)
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Store data by <a href="https://www.geoapify.com/">Geoapify</a>',
    })
    const failedTiles = new Set()
    tiles.on('tileerror', ({ tile }) => {
      failedTiles.add(tile)
      tile.style.visibility = 'hidden'
      setMissingTiles(true)
    })
    tiles.on('tileunload', ({ tile }) => {
      if (failedTiles.delete(tile)) setMissingTiles(failedTiles.size > 0)
    })
    tiles.addTo(map)

    const resize = new ResizeObserver(() => {
      map.invalidateSize({ pan: false })
      fitPins(map, pinsRef.current)
    })
    resize.observe(container.current)
    return () => {
      resize.disconnect()
      tiles.off()
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const layer = L.markerClusterGroup({
      maxClusterRadius: 50,
      showCoverageOnHover: false,
      iconCreateFunction: clusterIcon,
    }).addTo(map)
    clusterRef.current = layer
    const pins = new Map()
    for (const store of stores) {
      if (!store.coordinates) continue
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'explore-pin'
      button.textContent = store.monogram
      button.title = store.name
      button.setAttribute('aria-label', `Select ${store.name}`)
      button.addEventListener('click', event => {
        event.stopPropagation()
        onSelect(store.id)
      })
      const icon = L.divIcon({
        html: button,
        className: 'explore-pin-anchor',
        iconSize: [44, 44],
        iconAnchor: [22, 44],
      })
      const marker = L.marker(store.coordinates, { icon, keyboard: false })
      layer.addLayer(marker)
      pins.set(store.id, { marker, button })
    }
    pinsRef.current = pins
    pinsRebuiltRef.current = true
    fitPins(map, pins)
    if (!pins.size && map.getZoom() === undefined) map.fitWorld()
    return () => { layer.remove() }
  }, [stores, onSelect])

  useEffect(() => {
    const map = mapRef.current
    const pins = pinsRef.current
    for (const [id, { marker, button }] of pins) {
      const selected = id === selectedId
      button.setAttribute('aria-pressed', String(selected))
      marker.setZIndexOffset(selected ? 500 : 0)
    }
    const justRebuilt = pinsRebuiltRef.current
    pinsRebuiltRef.current = false
    const marker = pins.get(selectedId)?.marker
    if (!marker || map.getZoom() === undefined || map.getSize().x === 0) return
    if (clusterRef.current.getVisibleParent(marker) !== marker) {
      if (!justRebuilt) clusterRef.current.zoomToShowLayer(marker)
    } else if (!map.getBounds().pad(-0.1).contains(marker.getLatLng())) {
      map.panTo(marker.getLatLng(), { animate: false })
    }
  }, [selectedId, stores])

  return (
    <section className="explore-map" aria-label="Store map">
      <div className="explore-map-canvas" ref={container} aria-label="Interactive store map" />
      {missingTiles && (
        <p className="explore-map-notice" role="status">
          Some streets couldn't load.{stores.length > 0 && ' You can still select the store pins.'}
        </p>
      )}
    </section>
  )
}
// [GenAI Use] LLM Response End
