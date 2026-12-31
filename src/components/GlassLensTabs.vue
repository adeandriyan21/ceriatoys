<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import WaterDrops from './WaterDrops.vue'

/**
 * GlassLensTabs — a Vue port of the "GlassTabBar" liquid-glass idea:
 * a capsule of glass tabs where the selection lifts into a refracting lens.
 * Press a tab and the lens springs under it, swells and stands proud of the bar.
 * Drag and the lens follows the pointer, stretching longer & thinner with speed,
 * rubber-banding past either end and snapping to the nearest tab on release.
 * The lens bends the bar behind it through an SVG displacement map and shows
 * the tabs in their selected colour through a pinned copy of the row.
 */

const props = defineProps({
  items: { type: Array, required: true },
  modelValue: { type: String, default: undefined },
  /** 'frosted' (milky white lens, dark ink) or 'liquid' (clear glass, bright rim) */
  lens: { type: String, default: 'frosted' },
  /** 'bar' (icon + label), 'compact' (small pills), 'dock' (floating icon-over-label dock) */
  variant: { type: String, default: 'bar' },
  ariaLabel: { type: String, default: 'Tab' },
  /** Allow the tab row to scroll horizontally when it is wider than its container */
  scrollable: { type: Boolean, default: false },
  /** Lay tabs out in a wrapped grid so every option stays visible (lens glides across rows) */
  wrap: { type: Boolean, default: false },
  /** Number of grid columns when `wrap` is enabled */
  columns: { type: Number, default: 3 },
})
const emit = defineEmits(['update:modelValue', 'change'])

const ICONS = {
  home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  edu: '<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>',
  gift: '<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
  store: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  fire: '<path d="M12 2c1.5 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2.2-5 .3 1.6 1.1 2.4 2 2.8C11 7.5 11 4.5 12 2z"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/>',
  cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
  chart: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M3 9h18"/><path d="M9 21V9"/>',
  truck: '<path d="M1 4h14v12H1z"/><path d="M15 8h4l4 4v4h-8V8z"/><circle cx="5.5" cy="18.5" r="2.2"/><circle cx="18.5" cy="18.5" r="2.2"/>',
  bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  blocks: '<rect x="3" y="13" width="8" height="8" rx="1.4"/><rect x="13" y="13" width="8" height="8" rx="1.4"/><rect x="8" y="3" width="8" height="8" rx="1.4"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91 0z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
  car: '<path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M9 17h6"/><path d="M3 12h18"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8.5" cy="15.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3.3 7.5L12 12l8.7-4.5"/><path d="M12 22V12"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1H5"/><circle cx="16.5" cy="13" r="1.3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
}

const LIFT = computed(() => {
  if (props.variant === 'dock') return { x: 10, y: 10 }
  if (props.variant === 'compact') return { x: 8, y: 7 }
  return { x: 9, y: 8 }
})

const uid = (useId() || 'lens').replace(/[^a-zA-Z0-9_-]/g, '') || Math.random().toString(36).slice(2)
const filterId = `glass-lens-${uid}`

const trackEl = ref(null)
const lensEl = ref(null)
const copyEl = ref(null)
const ready = ref(false)
const pressed = ref(false)
const dragging = ref(false)
const tabEls = []

const mapHref = ref('')
const displaceScale = ref(24)
const mapCache = new Map()
let mapKey = ''

const activeValue = ref(props.modelValue ?? props.items[0]?.value)

watch(
  () => props.modelValue,
  (v) => {
    if (v !== undefined && v !== null) activeValue.value = v
  }
)

watch(
  () => props.items.map((it) => `${it.value}:${it.label}:${it.icon || ''}:${it.badge ?? ''}`).join('|'),
  () => {
    if (!props.items.some((it) => it.value === activeValue.value)) {
      activeValue.value = props.items[0]?.value
    }
    nextTick(() => measure())
  }
)

const activeIndex = computed(() => {
  const i = props.items.findIndex((it) => it.value === activeValue.value)
  return i < 0 ? 0 : i
})
const pressIndex = ref(activeIndex.value)

watch(activeIndex, (i) => {
  if (!pressed.value) pressIndex.value = i
  updateMap()
  ensureLoop()
})

const geom = { tabs: [], trackW: 0, trackH: 0 }
const springs = {
  x: { pos: 0, vel: 0, target: 0, k: 560, d: 38 },
  y: { pos: 0, vel: 0, target: 0, k: 660, d: 42 },
  w: { pos: 0, vel: 0, target: 0, k: 560, d: 38 },
  h: { pos: 0, vel: 0, target: 0, k: 660, d: 42 },
}
const SPRING_KEYS = ['x', 'y', 'w', 'h']

let drag = null
let raf = 0
let lastTs = 0
let reduceMotion = false
let resizeObs = null
let pointerHandledAt = -1

/* Water ripples spawned where a pointer presses the lens */
const ripples = ref([])
let rippleSeq = 0
const rippleTimers = new Set()

function spawnRipple(x, y, size = 14) {
  if (reduceMotion) return
  const id = ++rippleSeq
  ripples.value.push({ id, x, y, size })
  const timer = setTimeout(() => {
    rippleTimers.delete(timer)
    ripples.value = ripples.value.filter((r) => r.id !== id)
  }, 720)
  rippleTimers.add(timer)
}

function setTabRef(el, i) {
  if (el) tabEls[i] = el
}

/* ---------- Displacement map (pill lens bevel) ---------- */

function buildDisplacementMap(width, height) {
  const W = Math.min(220, Math.max(48, Math.round(width)))
  const H = Math.min(110, Math.max(26, Math.round(height)))
  const key = `${W}x${H}`
  if (mapCache.has(key)) return mapCache.get(key)
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const image = ctx.createImageData(W, H)
  const r = H / 2
  const bevel = r * 1.18
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = x + 0.5
      const py = y + 0.5
      let d
      let nx = 0
      let ny = 0
      if (px < r || px > W - r) {
        const cx = Math.min(Math.max(px, r), W - r)
        const dx = px - cx
        const dy = py - r
        const dc = Math.hypot(dx, dy)
        d = r - dc
        if (dc > 1e-5) {
          nx = dx / dc
          ny = dy / dc
        }
      } else {
        d = r - Math.abs(py - r)
        ny = py < r ? -1 : 1
      }
      const t = Math.min(1, Math.max(0, 1 - Math.max(0, d) / bevel))
      const mag = Math.pow(t, 1.85)
      // Sample inward at the rim: pixels shift toward the centre like a bevelled lens.
      const ox = -nx * mag
      const oy = -ny * mag
      const i = (y * W + x) * 4
      image.data[i] = Math.round(128 + ox * 127)
      image.data[i + 1] = Math.round(128 + oy * 127)
      image.data[i + 2] = 128
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  const url = canvas.toDataURL('image/png')
  mapCache.set(key, url)
  return url
}

function updateMap() {
  const idx = pressed.value ? pressIndex.value : activeIndex.value
  const t = geom.tabs[idx] || geom.tabs[0]
  if (!t) return
  const lift = LIFT.value
  const w = Math.round(t.w + lift.x * 2)
  const h = Math.round(t.h + lift.y * 2)
  const key = `${w}x${h}`
  if (key === mapKey) return
  mapKey = key
  mapHref.value = buildDisplacementMap(w, h)
  displaceScale.value = Math.round(Math.max(16, Math.min(42, h * 0.44)))
}

/* ---------- Layout measurement ---------- */

function targetFor(index) {
  const t = geom.tabs[index] || geom.tabs[0]
  if (!t) return null
  const lifted = pressed.value || dragging.value
  const lift = lifted ? LIFT.value : { x: 0, y: 0 }
  return {
    x: t.left - lift.x,
    y: t.top - lift.y,
    w: t.w + lift.x * 2,
    h: t.h + lift.y * 2,
  }
}

function measure(snap = false) {
  const track = trackEl.value
  if (!track) return
  const tr = track.getBoundingClientRect()
  if (tr.width < 1) return
  const bl = track.clientLeft
  const bt = track.clientTop
  const tabs = []
  for (let i = 0; i < props.items.length; i++) {
    const el = tabEls[i]
    if (!el) continue
    const r = el.getBoundingClientRect()
    if (r.width < 1) continue
    const left = r.left - tr.left - bl
    tabs.push({
      left,
      top: r.top - tr.top - bt,
      w: r.width,
      h: r.height,
      center: left + r.width / 2,
    })
  }
  if (!tabs.length) return
  geom.tabs = tabs
  geom.trackW = track.clientWidth
  geom.trackH = track.clientHeight
  if (copyEl.value) {
    copyEl.value.style.width = `${geom.trackW}px`
    copyEl.value.style.height = `${geom.trackH}px`
  }
  updateMap()
  const target = targetFor(pressed.value ? pressIndex.value : activeIndex.value)
  if (!target) return
  if (snap || !ready.value) {
    for (const k of SPRING_KEYS) {
      const s = springs[k]
      s.pos = target[k]
      s.vel = 0
      s.target = target[k]
    }
    writeLens()
    ready.value = true
  } else {
    ensureLoop()
  }
}

/* ---------- Spring loop ---------- */

function writeLens() {
  const lens = lensEl.value
  if (!lens) return
  const w = Math.max(0, springs.w.pos)
  const h = Math.max(0, springs.h.pos)
  lens.style.width = `${w.toFixed(2)}px`
  lens.style.height = `${h.toFixed(2)}px`
  lens.style.transform = `translate3d(${springs.x.pos.toFixed(2)}px, ${springs.y.pos.toFixed(2)}px, 0)`
  const copy = copyEl.value
  if (copy) {
    copy.style.transform = `translate3d(${(-springs.x.pos).toFixed(2)}px, ${(-springs.y.pos).toFixed(2)}px, 0)`
    // Pin the crisp copy row to the lens aperture only, so inactive tabs keep
    // their own (bright) colour on the glass bar.
    const tw = geom.trackW
    const th = geom.trackH
    if (tw > 0 && th > 0) {
      const x = springs.x.pos
      const y = springs.y.pos
      const clip = `inset(${Math.max(0, y).toFixed(2)}px ${Math.max(0, tw - x - w).toFixed(2)}px ${Math.max(0, th - y - h).toFixed(2)}px ${Math.max(0, x).toFixed(2)}px round 999px)`
      copy.style.clipPath = clip
      copy.style.webkitClipPath = clip
    }
  }
}

function ensureLoop() {
  if (raf || typeof window === 'undefined') return
  lastTs = 0
  raf = requestAnimationFrame(tick)
}

function tick(ts) {
  raf = 0
  const now = ts || performance.now()
  const dt = lastTs ? Math.min((now - lastTs) / 1000, 1 / 30) : 1 / 60
  lastTs = now
  const active = dragging.value && drag && drag.moved
  const target = targetFor(pressed.value ? pressIndex.value : activeIndex.value)
  let settled = true

  if (active) {
    applyDrag()
    settled = false
  } else if (target) {
    if (reduceMotion) {
      for (const k of SPRING_KEYS) {
        const s = springs[k]
        s.target = target[k]
        s.pos = target[k]
        s.vel = 0
      }
    } else {
      const steps = 2
      const sdt = dt / steps
      for (const k of SPRING_KEYS) {
        const s = springs[k]
        s.target = target[k]
        for (let i = 0; i < steps; i++) {
          const accel = (s.target - s.pos) * s.k - s.vel * s.d
          s.vel += accel * sdt
          s.pos += s.vel * sdt
        }
        if (Math.abs(s.target - s.pos) > 0.06 || Math.abs(s.vel) > 0.6) settled = false
        else {
          s.pos = s.target
          s.vel = 0
        }
      }
    }
  }

  writeLens()
  if (!settled) {
    raf = requestAnimationFrame(tick)
  } else {
    lastTs = 0
  }
}

function applyDrag() {
  const t = geom.tabs[pressIndex.value] || geom.tabs[0]
  if (!t) return
  const lift = LIFT.value
  const baseW = t.w + lift.x * 2
  const baseH = t.h + lift.y * 2
  const stretch = reduceMotion ? 0 : Math.min(Math.abs(drag.vx) * 0.3, 0.46)
  const w = baseW * (1 + stretch) + Math.abs(drag.over) * 0.85
  const h = baseH * (1 - stretch * 0.36)
  let rowTop = t.top
  if (props.wrap) {
    let nearestRow = null
    let nearestDist = Infinity
    for (const tab of geom.tabs) {
      const dist = Math.abs(tab.top + tab.h / 2 - drag.py)
      if (dist < nearestDist) {
        nearestDist = dist
        nearestRow = tab
      }
    }
    if (nearestRow) rowTop = nearestRow.top
  }
  springs.x.pos = drag.center - w / 2
  springs.y.pos = rowTop - lift.y + (baseH - h) / 2
  springs.w.pos = w
  springs.h.pos = h
  springs.x.vel = Math.max(-1600, Math.min(1600, drag.vx * 1000 * 0.45))
  springs.y.vel = 0
  springs.w.vel = 0
  springs.h.vel = 0
}

/* ---------- Selection ---------- */

function selectIndex(i) {
  const item = props.items[i]
  if (!item) return
  const changed = activeValue.value !== item.value
  activeValue.value = item.value
  emit('update:modelValue', item.value)
  if (changed) emit('change', item.value)
  updateMap()
  ensureLoop()
}

function onTabClick(e, i) {
  // Pointer selections resolve on pointerup; keyboard and programmatic clicks land here.
  if (e.detail > 0 && performance.now() - pointerHandledAt < 700) return
  selectIndex(i)
}

function onKeydown(e, i) {
  const count = props.items.length
  if (!count) return
  let next = -1
  if (e.key === 'ArrowRight') next = (i + 1) % count
  else if (e.key === 'ArrowLeft') next = (i - 1 + count) % count
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = count - 1
  if (next < 0) return
  e.preventDefault()
  tabEls[next]?.focus?.({ preventScroll: true })
  pressIndex.value = next
  selectIndex(next)
}

/* ---------- Pointer / drag ---------- */

function pointerTabIndex(e) {
  const el = e.target?.closest ? e.target.closest('.lens-tabs__tab') : null
  if (!el) return -1
  return tabEls.indexOf(el)
}

function setShine(percentX, percentY = 0) {
  const lens = lensEl.value
  if (!lens) return
  lens.style.setProperty('--shine-x', `${percentX.toFixed(1)}%`)
  lens.style.setProperty('--shine-y', `${percentY}%`)
}

function onPointerDown(e) {
  if (reduceMotion) return
  if (typeof e.button === 'number' && e.button !== 0) return
  const track = trackEl.value
  if (!track) return
  const idx = pointerTabIndex(e)
  if (idx < 0) return
  const tab = geom.tabs[idx]
  if (!tab) return
  e.preventDefault()
  tabEls[idx]?.focus?.({ preventScroll: true })
  const rect = track.getBoundingClientRect()
  const px = e.clientX - rect.left - track.clientLeft
  const py = e.clientY - rect.top - track.clientTop
  drag = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    index: idx,
    moved: false,
    grab: px - tab.center,
    lastX: e.clientX,
    lastT: performance.now(),
    vx: 0,
    center: tab.center,
    over: 0,
    py,
  }
  try {
    track.setPointerCapture(e.pointerId)
  } catch {
    /* noop */
  }
  pressed.value = true
  pressIndex.value = idx
  // A water drop: ripple outwards from the exact point the lens was pressed.
  const lift = LIFT.value
  spawnRipple(
    px - (tab.left - lift.x),
    py - (tab.top - lift.y),
    Math.max(12, Math.min(24, tab.h * 0.42))
  )
  setShine(Math.min(100, Math.max(0, ((px - tab.left) / Math.max(1, tab.w)) * 100)), 0)
  updateMap()
  ensureLoop()
}

function onPointerMove(e) {
  if (!drag || e.pointerId !== drag.pointerId) return
  const track = trackEl.value
  if (!track) return
  const rect = track.getBoundingClientRect()
  const px = e.clientX - rect.left - track.clientLeft
  drag.py = e.clientY - rect.top - track.clientTop
  const dx = e.clientX - drag.startX
  if (!drag.moved) {
    if (Math.abs(dx) < 5) return
    drag.moved = true
    dragging.value = true
    drag.lastX = e.clientX
    drag.lastT = performance.now()
  }
  const now = performance.now()
  const dt = Math.max(1, now - drag.lastT)
  const inst = (e.clientX - drag.lastX) / dt
  drag.vx = drag.vx * 0.62 + inst * 0.38
  drag.lastX = e.clientX
  drag.lastT = now
  const t = geom.tabs[pressIndex.value] || geom.tabs[0]
  if (!t) return
  const rawCenter = px - drag.grab
  const minC = t.w / 2 + 1
  const maxC = Math.max(minC, geom.trackW - t.w / 2 - 1)
  let center = rawCenter
  let over = 0
  if (rawCenter < minC) {
    over = rawCenter - minC
    center = minC + over * 0.3
  } else if (rawCenter > maxC) {
    over = rawCenter - maxC
    center = maxC + over * 0.3
  }
  drag.center = center
  drag.over = over
  const shine = Math.min(1, Math.max(0, 0.5 + (px - center) / Math.max(1, t.w)))
  setShine(shine * 100, 14)
  ensureLoop()
}

function finishPointer(e, cancelled) {
  if (!drag) return
  if (e && e.pointerId !== undefined && e.pointerId !== drag.pointerId) return
  const d = drag
  drag = null
  pointerHandledAt = performance.now()
  try {
    trackEl.value?.releasePointerCapture?.(d.pointerId)
  } catch {
    /* noop */
  }
  let chosen = d.index
  if (d.moved && !cancelled) {
    let best = d.index
    let bestDist = Infinity
    geom.tabs.forEach((t, i) => {
      const dx = t.center - d.center
      const dy = props.wrap ? t.top + t.h / 2 - d.py : 0
      const dist = Math.hypot(dx, dy)
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    })
    chosen = best
  }
  const wasDragging = d.moved
  dragging.value = false
  pressed.value = false
  if (!cancelled) {
    pressIndex.value = chosen
    selectIndex(chosen)
  }
  pressIndex.value = activeIndex.value
  setShine(50, 0)
  if (wasDragging) {
    springs.x.vel = Math.max(-1500, Math.min(1500, d.vx * 1000 * 0.4))
    springs.y.vel = 0
    springs.w.vel = 0
    springs.h.vel = 0
  }
  updateMap()
  ensureLoop()
}

function onPointerUp(e) {
  finishPointer(e, false)
}
function onPointerCancel(e) {
  finishPointer(e, true)
}
function onLostCapture(e) {
  if (drag && e.pointerId === drag.pointerId) finishPointer(e, true)
}

/* ---------- Lifecycle ---------- */

function onResize() {
  measure()
}

onMounted(async () => {
  reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
  pressIndex.value = activeIndex.value
  await nextTick()
  measure(true)
  resizeObs = new ResizeObserver(() => measure())
  if (trackEl.value) resizeObs.observe(trackEl.value)
  tabEls.forEach((el) => el && resizeObs.observe(el))
  window.addEventListener('resize', onResize)
  document.fonts?.ready?.then(() => {
    if (!unmounted) measure()
  })
})

let unmounted = false

onBeforeUnmount(() => {
  unmounted = true
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  rippleTimers.forEach((t) => clearTimeout(t))
  rippleTimers.clear()
  resizeObs?.disconnect()
  window.removeEventListener('resize', onResize)
  if (drag) {
    try {
      trackEl.value?.releasePointerCapture?.(drag.pointerId)
    } catch {
      /* noop */
    }
    drag = null
  }
})
</script>

<template>
  <div
    class="lens-tabs"
    :class="[
      `lens-tabs--${variant}`,
      `lens-tabs--${lens}`,
      {
        'is-ready': ready,
        'is-pressed': pressed,
        'is-dragging': dragging,
        'is-scrollable': scrollable,
        'is-wrap': wrap,
      },
    ]"
    :style="wrap ? { '--lt-cols': columns } : undefined"
  >
    <div class="lens-tabs__viewport">
      <div
        ref="trackEl"
        class="lens-tabs__track"
        role="tablist"
        aria-orientation="horizontal"
        :aria-label="ariaLabel"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerCancel"
        @lostpointercapture="onLostCapture"
      >
        <WaterDrops v-if="variant === 'dock'" :count="10" :seed="17" />
        <button
          v-for="(item, i) in items"
          :key="item.value"
          :ref="(el) => setTabRef(el, i)"
          type="button"
          role="tab"
          class="lens-tabs__tab"
          :class="{ 'is-current': i === activeIndex }"
          :aria-selected="i === activeIndex"
          :tabindex="i === activeIndex ? 0 : -1"
          @click="onTabClick($event, i)"
          @keydown="onKeydown($event, i)"
        >
          <span v-if="$slots.icon || item.icon" class="lens-tabs__icon" aria-hidden="true">
            <slot v-if="$slots.icon" name="icon" :item="item" />
            <svg
              v-else
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
              v-html="ICONS[item.icon] || ''"
            />
          </span>
          <span class="lens-tabs__label">{{ item.label }}</span>
          <span
            v-if="item.badge !== undefined && item.badge !== null && item.badge !== ''"
            class="lens-tabs__badge tabular-nums"
          >{{ item.badge }}</span>
        </button>

        <div ref="lensEl" class="lens" aria-hidden="true">
          <div class="lens__frost" />
          <div
            class="lens__refract"
            :style="{ backdropFilter: `url(#${filterId}) saturate(170%) brightness(1.08)`, WebkitBackdropFilter: `url(#${filterId}) saturate(170%) brightness(1.08)` }"
          />
          <div class="lens__tint" />
          <div class="lens__caustic" />
          <div ref="copyEl" class="lens__copy">
            <span
              v-for="(item, i) in items"
              :key="item.value"
              class="lens-tabs__tab lens-tabs__tab--copy"
              :class="{ 'is-current': i === activeIndex }"
            >
              <span v-if="$slots.icon || item.icon" class="lens-tabs__icon" aria-hidden="true">
                <slot v-if="$slots.icon" name="icon" :item="item" />
                <svg
                  v-else
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.9"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  v-html="ICONS[item.icon] || ''"
                />
              </span>
              <span class="lens-tabs__label">{{ item.label }}</span>
              <span
                v-if="item.badge !== undefined && item.badge !== null && item.badge !== ''"
                class="lens-tabs__badge tabular-nums"
              >{{ item.badge }}</span>
            </span>
          </div>
          <div class="lens__ripples">
            <span
              v-for="r in ripples"
              :key="r.id"
              class="lens__ripple"
              :style="{
                left: `${r.x}px`,
                top: `${r.y}px`,
                width: `${r.size}px`,
                height: `${r.size}px`,
              }"
            />
          </div>
          <div class="lens__rim" />
          <div class="lens__shine" />
        </div>
      </div>
    </div>

    <svg class="lens-tabs__defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter :id="filterId" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
          <feImage :href="mapHref" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.9" result="soft" />
          <feDisplacementMap in="soft" in2="map" :scale="displaceScale" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  </div>
</template>

<style scoped>
.lens-tabs {
  --lt-pad: 4px;
  --lt-gap: 2px;
  --lt-px: 16px;
  --lt-py: 8px;
  --lt-font: 0.83rem;
  --lt-icon: 15px;
  position: relative;
  display: inline-flex;
  max-width: 100%;
  vertical-align: middle;
}

.lens-tabs__defs {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
}

.lens-tabs__viewport {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  max-width: 100%;
}

.lens-tabs.is-scrollable {
  display: flex;
  width: 100%;
  max-width: 100%;
}

.lens-tabs.is-scrollable .lens-tabs__viewport {
  flex: 1 1 auto;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 14px 8px;
  margin: -14px -8px;
  scrollbar-width: none;
  -ms-overflow-style: none;
  -webkit-overflow-scrolling: touch;
}

.lens-tabs.is-scrollable .lens-tabs__viewport::-webkit-scrollbar {
  display: none;
}

.lens-tabs.is-scrollable .lens-tabs__track {
  width: max-content;
  flex: none;
}

/* ---------- Wrapped grid (all options visible, lens glides between rows) ---------- */

.lens-tabs.is-wrap {
  display: flex;
  width: 100%;
  max-width: 100%;
}

.lens-tabs.is-wrap .lens-tabs__viewport {
  flex: 1 1 auto;
  overflow: visible;
}

.lens-tabs.is-wrap .lens-tabs__track {
  display: grid;
  grid-template-columns: repeat(var(--lt-cols, 3), minmax(0, 1fr));
  gap: 4px;
  width: 100%;
  padding: 4px;
  border-radius: 24px;
  touch-action: pan-y;
}

.lens-tabs.is-wrap .lens-tabs__tab {
  min-width: 0;
  padding: 8px 6px;
  gap: 5px;
  font-size: 0.74rem;
  font-weight: 700;
  justify-content: center;
}

.lens-tabs.is-wrap .lens__copy {
  display: grid;
  grid-template-columns: repeat(var(--lt-cols, 3), minmax(0, 1fr));
  gap: 4px;
  padding: 4px;
  align-items: stretch;
}

.lens-tabs.is-wrap .lens__copy .lens-tabs__tab {
  min-width: 0;
  padding: 8px 6px;
  gap: 5px;
  font-size: 0.74rem;
  font-weight: 700;
  justify-content: center;
}

@media (max-width: 560px) {
  .lens-tabs.is-wrap .lens-tabs__track,
  .lens-tabs.is-wrap .lens__copy {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.lens-tabs__track {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--lt-gap);
  padding: var(--lt-pad);
  border-radius: 999px;
  background: rgba(18, 12, 9, 0.26);
  border: 1px solid rgba(255, 255, 255, 0.09);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    inset 0 8px 18px rgba(0, 0, 0, 0.18);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  backdrop-filter: blur(18px) saturate(160%);
  isolation: isolate;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.lens-tabs__tab {
  position: relative;
  z-index: 1;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: var(--lt-py) var(--lt-px);
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: rgba(251, 242, 231, 0.76);
  font-family: var(--font-sans);
  font-size: var(--lt-font);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.005em;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: color 0.22s ease;
}

.lens-tabs__tab:hover {
  color: #fff;
}

.lens-tabs__tab:focus-visible {
  outline: 2px solid rgba(255, 214, 160, 0.8);
  outline-offset: 2px;
}

.lens-tabs__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  opacity: 0.74;
  transition: opacity 0.2s ease;
  flex: none;
}

.lens-tabs__icon svg,
.lens-tabs__icon :deep(svg) {
  display: block;
  width: var(--lt-icon);
  height: var(--lt-icon);
}

.lens-tabs__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  margin-left: 1px;
  padding: 1px 6px;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffd596 0%, #f0a555 100%);
  color: #2c1707;
  font-size: 0.64rem;
  font-weight: 800;
  line-height: 1.35;
  letter-spacing: 0;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.55),
    0 2px 6px -2px rgba(0, 0, 0, 0.45);
}

.lens-tabs__tab:hover .lens-tabs__icon {
  opacity: 1;
}

.lens-tabs__tab.is-current {
  color: #fff;
}

/* While the lens sits on a tab, its crisp copy inside the lens takes over. */
.lens-tabs:not(.is-dragging) .lens-tabs__track > .lens-tabs__tab.is-current > * {
  opacity: 0;
}

/* ---------- The lens ---------- */

.lens {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 3;
  width: 0;
  height: 0;
  border-radius: 999px;
  pointer-events: none;
  opacity: 0;
  will-change: transform, width, height;
  transition: opacity 0.28s ease;
  transform: translate3d(0, 0, 0);
  isolation: isolate;
}

.lens-tabs.is-ready .lens {
  opacity: 1;
}

.lens > * {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}

.lens__frost {
  -webkit-backdrop-filter: blur(4px) saturate(165%) brightness(1.06);
  backdrop-filter: blur(4px) saturate(165%) brightness(1.06);
}

.lens-tabs--liquid .lens__frost {
  -webkit-backdrop-filter: blur(3px) saturate(185%) brightness(1.02);
  backdrop-filter: blur(3px) saturate(185%) brightness(1.02);
}

.lens__refract {
  will-change: backdrop-filter;
}

.lens-tabs--frosted .lens__tint {
  background:
    radial-gradient(90% 150% at 50% 0%, rgba(255, 255, 255, 0.4), rgba(255, 255, 255, 0) 58%),
    linear-gradient(180deg, rgba(255, 252, 247, 0.9) 0%, rgba(249, 239, 226, 0.82) 52%, rgba(236, 221, 202, 0.76) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.95),
    inset 0 -1px 0 rgba(255, 255, 255, 0.4),
    inset 0 -10px 16px -10px rgba(140, 96, 54, 0.32);
}

.lens-tabs--frosted .lens__rim {
  border: 1px solid rgba(255, 255, 255, 0.82);
  box-shadow:
    inset 0 1px 1px rgba(255, 255, 255, 0.98),
    inset 1.5px 0 2.5px rgba(255, 196, 128, 0.5),
    inset -1.5px 0 2.5px rgba(130, 190, 255, 0.45),
    inset 0 -2px 3px rgba(120, 82, 46, 0.36),
    0 14px 26px -12px rgba(0, 0, 0, 0.72),
    0 4px 10px -4px rgba(0, 0, 0, 0.45);
}

.lens-tabs--liquid .lens__tint {
  background:
    radial-gradient(110% 160% at 50% 0%, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0) 56%),
    linear-gradient(180deg, rgba(48, 31, 18, 0.42) 0%, rgba(26, 16, 10, 0.28) 54%, rgba(44, 28, 16, 0.44) 100%);
  box-shadow:
    inset 0 0 18px rgba(255, 255, 255, 0.1),
    inset 0 -10px 18px -12px rgba(0, 0, 0, 0.5);
}

.lens-tabs--liquid .lens__rim {
  border: 1px solid rgba(255, 255, 255, 0.64);
  box-shadow:
    inset 0 1px 1.5px rgba(255, 255, 255, 1),
    inset 0 -1px 1px rgba(255, 255, 255, 0.45),
    inset 2.5px 0 3.5px rgba(255, 184, 110, 0.55),
    inset -2.5px 0 3.5px rgba(136, 200, 255, 0.55),
    inset 0 0 14px rgba(255, 255, 255, 0.2),
    0 16px 30px -12px rgba(0, 0, 0, 0.76),
    0 0 28px -6px rgba(255, 196, 130, 0.42);
}

.lens__copy {
  inset: auto;
  left: 0;
  top: 0;
  display: flex;
  align-items: center;
  gap: var(--lt-gap);
  padding: var(--lt-pad);
  border-radius: 0;
  color: #24170d;
}

.lens-tabs .lens-tabs__tab--copy,
.lens-tabs .lens-tabs__tab--copy.is-current {
  cursor: default;
  pointer-events: none;
  color: #24170d;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.55);
}

.lens-tabs .lens-tabs__tab--copy .lens-tabs__icon {
  color: #b96a22;
  opacity: 1;
}

.lens-tabs--liquid .lens-tabs__tab--copy,
.lens-tabs--liquid .lens-tabs__tab--copy.is-current {
  color: #ffffff;
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.5);
}

.lens-tabs--liquid .lens-tabs__tab--copy .lens-tabs__icon {
  color: #ffe2ba;
}

.lens__rim {
  mix-blend-mode: normal;
}

.lens__shine {
  background: radial-gradient(
    68% 130% at var(--shine-x, 50%) var(--shine-y, 0%),
    rgba(255, 255, 255, 0.62),
    rgba(255, 255, 255, 0) 62%
  );
  opacity: 0.5;
  mix-blend-mode: screen;
  transition: opacity 0.25s ease;
}

.lens-tabs.is-pressed .lens__shine,
.lens-tabs.is-dragging .lens__shine {
  opacity: 0.95;
}

.lens-tabs--liquid .lens__shine {
  background: radial-gradient(
    64% 130% at var(--shine-x, 50%) var(--shine-y, 0%),
    rgba(255, 255, 255, 0.66),
    rgba(255, 255, 255, 0) 64%
  );
}

/* ---------- Water: drifting caustics + press ripples inside the lens ---------- */

.lens__caustic {
  background:
    radial-gradient(40% 90% at 18% 34%, rgba(255, 255, 255, 0.6) 0%, rgba(255, 255, 255, 0) 70%),
    radial-gradient(34% 80% at 80% 66%, rgba(172, 222, 255, 0.45) 0%, rgba(172, 222, 255, 0) 70%),
    radial-gradient(38% 90% at 54% 10%, rgba(255, 206, 150, 0.5) 0%, rgba(255, 206, 150, 0) 70%);
  background-size: 190% 190%;
  background-position: 0% 30%;
  opacity: 0.55;
  animation: lens-caustic 6.5s ease-in-out infinite alternate;
}

.lens-tabs--frosted .lens__caustic {
  opacity: 0.5;
}

.lens-tabs--liquid .lens__caustic {
  opacity: 0.85;
}

.lens__ripples {
  overflow: hidden;
}

.lens__ripple {
  position: absolute;
  border-radius: 50%;
  transform: translate(-50%, -50%) scale(0.35);
  border: 1.5px solid rgba(160, 96, 40, 0.55);
  background: radial-gradient(circle, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0) 62%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.35);
  opacity: 0;
  animation: lens-ripple 0.72s cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
}

.lens-tabs--liquid .lens__ripple {
  border-color: rgba(255, 236, 210, 0.85);
  background: radial-gradient(circle, rgba(255, 255, 255, 0.5) 0%, rgba(255, 255, 255, 0) 62%);
}

@keyframes lens-caustic {
  0% {
    background-position: 0% 30%;
  }
  50% {
    background-position: 55% 72%;
  }
  100% {
    background-position: 100% 18%;
  }
}

@keyframes lens-ripple {
  0% {
    transform: translate(-50%, -50%) scale(0.35);
    opacity: 0.95;
  }
  60% {
    opacity: 0.55;
  }
  100% {
    transform: translate(-50%, -50%) scale(9);
    opacity: 0;
  }
}

/* ---------- Compact variant (sort tabs, branch pills) ---------- */

.lens-tabs--compact {
  --lt-pad: 3px;
  --lt-px: 13px;
  --lt-py: 7px;
  --lt-font: 0.79rem;
  --lt-icon: 13px;
}

.lens-tabs--compact .lens-tabs__tab {
  gap: 6px;
}

.lens-tabs--compact .lens__rim {
  border-width: 1px;
}

/* ---------- Dock variant (floating tab bar) ---------- */

.lens-tabs--dock {
  --lt-pad: 7px;
  --lt-gap: 2px;
  display: flex;
  width: 100%;
}

.lens-tabs--dock .lens-tabs__viewport {
  flex: 1 1 auto;
}

.lens-tabs--dock .lens-tabs__track {
  width: 100%;
  padding: var(--lt-pad);
  gap: var(--lt-gap);
  background: linear-gradient(
    150deg,
    rgba(255, 255, 255, 0.2) 0%,
    rgba(255, 255, 255, 0.09) 38%,
    rgba(255, 255, 255, 0.055) 68%,
    rgba(255, 255, 255, 0.12) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.24);
  box-shadow:
    0 26px 52px -20px rgba(0, 0, 0, 0.78),
    0 10px 24px -12px rgba(0, 0, 0, 0.52),
    inset 0 1px 0 rgba(255, 255, 255, 0.42),
    inset 0 -1px 0 rgba(255, 255, 255, 0.08);
  -webkit-backdrop-filter: blur(28px) saturate(180%) brightness(1.05);
  backdrop-filter: blur(28px) saturate(180%) brightness(1.05);
}

.lens-tabs--dock .lens-tabs__tab {
  flex: 1 1 0;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding: 9px 6px 8px;
  font-size: 0.64rem;
  letter-spacing: 0.02em;
}

.lens-tabs--dock .lens-tabs__icon svg {
  width: 21px;
  height: 21px;
}

.lens-tabs--dock .lens__copy {
  padding: var(--lt-pad);
  gap: var(--lt-gap);
  align-items: center;
}

.lens-tabs--dock .lens__rim {
  border-color: rgba(255, 255, 255, 0.66);
}

@media (prefers-reduced-motion: reduce) {
  .lens,
  .lens__shine {
    transition: none;
  }
  .lens__shine {
    display: none;
  }
  .lens__caustic {
    animation: none;
  }
  .lens__ripple {
    display: none;
  }
}
</style>
