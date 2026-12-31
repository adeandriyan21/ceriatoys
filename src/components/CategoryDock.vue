<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import WaterDrops from './WaterDrops.vue'

/**
 * CategoryDock — a vertical, floating liquid-glass dock (like a desktop app sidebar).
 * At rest it minimizes to icons only; hover / keyboard focus expands it to reveal
 * the labels while the selected item stays lifted inside a refracting glass lens.
 */

const props = defineProps({
  items: { type: Array, required: true },
  modelValue: { type: String, default: undefined },
  ariaLabel: { type: String, default: 'Kategori' },
  /** Width of the dock once hovered / focused (px). */
  expandWidth: { type: Number, default: 228 },
})
const emit = defineEmits(['update:modelValue', 'change'])

const ICONS = {
  sparkle:
    '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  edu: '<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>',
  blocks:
    '<rect x="3" y="13" width="8" height="8" rx="1.4"/><rect x="13" y="13" width="8" height="8" rx="1.4"/><rect x="8" y="3" width="8" height="8" rx="1.4"/>',
  heart:
    '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  rocket:
    '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91 0z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
  car: '<path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M9 17h6"/><path d="M3 12h18"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8.5" cy="15.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/>',
  tag: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  pos: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 8h10"/><path d="M7 12h10"/><path d="M7 16h4"/>',
  orders:
    '<path d="M6 2h12a1 1 0 0 1 1 1v18l-3-2-3 2-3-2-3 2V3a1 1 0 0 1 1-1z"/><path d="M9 8h6"/><path d="M9 12h6"/><path d="M9 16h3"/>',
  catalog:
    '<path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3.3 7.5L12 12l8.7-4.5"/><path d="M12 22V12"/>',
  users:
    '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  payments:
    '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/><path d="M6 15h4"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  logs: '<path d="M3 12h4l3 8 4-16 3 8h4"/>',
}

function hasBadge(item) {
  return item.badge !== undefined && item.badge !== null && item.badge !== ''
}

/* The lens stands a hair proud of the active tab on every side. */
const LENS_LIFT = 2

const rootEl = ref(null)
const trackEl = ref(null)
const lensEl = ref(null)
const copyEl = ref(null)
const expanded = ref(false)
const ready = ref(false)

/* Water ripples spawned inside the lens where a tab is pressed */
const ripples = ref([])
let rippleSeq = 0
const rippleTimers = new Set()

function spawnRipple(x, y) {
  if (reduceMotion) return
  const id = ++rippleSeq
  ripples.value.push({ id, x, y })
  const timer = setTimeout(() => {
    rippleTimers.delete(timer)
    ripples.value = ripples.value.filter((r) => r.id !== id)
  }, 720)
  rippleTimers.add(timer)
}

const activeValue = ref(props.modelValue ?? props.items[0]?.value)
const hovering = ref(false)
const kbFocus = ref(false)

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

watch(activeIndex, () => {
  ensureLoop()
})

/* ---------- Layout measurement ---------- */

const tabEls = []
function setTabRef(el, i) {
  if (el) tabEls[i] = el
}

const geom = { tabs: [], trackW: 0, trackH: 0 }
const spring = { pos: 0, vel: 0, target: 0 }
let raf = 0
let lastTs = 0
let reduceMotion = false
let resizeObs = null
let unmounted = false

function targetY() {
  const t = geom.tabs[activeIndex.value] || geom.tabs[0]
  return t ? t.top - LENS_LIFT : 0
}

function measure(snap = false) {
  const track = trackEl.value
  if (!track) return
  const tr = track.getBoundingClientRect()
  if (tr.width < 1) return
  const tabs = []
  for (let i = 0; i < props.items.length; i++) {
    const el = tabEls[i]
    if (!el) continue
    const r = el.getBoundingClientRect()
    if (r.width < 1) continue
    tabs.push({
      left: r.left - tr.left,
      top: r.top - tr.top,
      w: r.width,
      h: r.height,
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
  const ty = targetY()
  if (snap || !ready.value) {
    spring.pos = ty
    spring.vel = 0
    spring.target = ty
    writeLens()
    ready.value = true
  } else {
    ensureLoop()
  }
}

/* ---------- Spring loop (vertical glide) ---------- */

function writeLens() {
  const lens = lensEl.value
  if (!lens) return
  const x = -LENS_LIFT
  const y = spring.pos
  const w = geom.trackW + LENS_LIFT * 2
  const h = (geom.tabs[activeIndex.value]?.h || 46) + LENS_LIFT * 2
  lens.style.width = `${w.toFixed(2)}px`
  lens.style.height = `${h.toFixed(2)}px`
  lens.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`

  const copy = copyEl.value
  if (copy) {
    copy.style.transform = `translate3d(${(-x).toFixed(2)}px, ${(-y).toFixed(2)}px, 0)`
    const tw = geom.trackW
    const th = geom.trackH
    if (tw > 0 && th > 0) {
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
  const target = targetY()
  let settled = true
  if (reduceMotion) {
    spring.pos = target
    spring.vel = 0
  } else {
    const now = ts || performance.now()
    const dt = lastTs ? Math.min((now - lastTs) / 1000, 1 / 30) : 1 / 60
    lastTs = now
    const steps = 2
    const sdt = dt / steps
    for (let i = 0; i < steps; i++) {
      const accel = (target - spring.pos) * 640 - spring.vel * 44
      spring.vel += accel * sdt
      spring.pos += spring.vel * sdt
    }
    if (Math.abs(target - spring.pos) > 0.05 || Math.abs(spring.vel) > 0.5) settled = false
    else {
      spring.pos = target
      spring.vel = 0
    }
  }
  writeLens()
  if (!settled) {
    raf = requestAnimationFrame(tick)
  } else {
    lastTs = 0
  }
}

/* ---------- Selection ---------- */

function select(i) {
  const item = props.items[i]
  if (!item) return
  const changed = activeValue.value !== item.value
  activeValue.value = item.value
  emit('update:modelValue', item.value)
  if (changed) emit('change', item.value)
  ensureLoop()
}

function rippleOnTab(i, clientX, clientY, centered = false) {
  const track = trackEl.value
  const t = geom.tabs[i]
  if (!track || !t) return
  if (centered) {
    spawnRipple(t.w / 2 + LENS_LIFT, t.h / 2 + LENS_LIFT)
    return
  }
  const tr = track.getBoundingClientRect()
  const x = Math.min(t.w + LENS_LIFT * 2, Math.max(0, clientX - (tr.left + t.left - LENS_LIFT)))
  const y = Math.min(t.h + LENS_LIFT * 2, Math.max(0, clientY - (tr.top + t.top - LENS_LIFT)))
  spawnRipple(x, y)
}

function onTabClick(e, i) {
  select(i)
  rippleOnTab(i, e.clientX, e.clientY, e.detail === 0)
}

function onKeydown(e, i) {
  const count = props.items.length
  if (!count) return
  let next = -1
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % count
  else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i - 1 + count) % count
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = count - 1
  if (next < 0) return
  e.preventDefault()
  select(next)
  tabEls[next]?.focus?.({ preventScroll: true })
  rippleOnTab(next, 0, 0, true)
}

/* ---------- Expand / minimize ---------- */

function syncExpanded() {
  expanded.value = hovering.value || kbFocus.value
}

function onPointerEnter(e) {
  if (e.pointerType === 'touch') return
  hovering.value = true
  syncExpanded()
}

function onPointerLeave(e) {
  if (e.pointerType === 'touch') return
  hovering.value = false
  setShine(50, 8)
  syncExpanded()
}

function onFocusIn(e) {
  const el = e.target
  if (el?.matches?.(':focus-visible')) {
    kbFocus.value = true
    syncExpanded()
  }
}

function onFocusOut(e) {
  if (!rootEl.value?.contains(e.relatedTarget)) {
    kbFocus.value = false
    syncExpanded()
  }
}

function setShine(px, py) {
  const lens = lensEl.value
  if (!lens) return
  lens.style.setProperty('--shine-x', `${px.toFixed(1)}%`)
  lens.style.setProperty('--shine-y', `${py.toFixed(1)}%`)
}

function onPointerMove(e) {
  const lens = lensEl.value
  if (!lens) return
  const r = lens.getBoundingClientRect()
  if (r.width < 1 || r.height < 1) return
  const px = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))
  const py = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100))
  setShine(px, py)
}

/* ---------- Lifecycle ---------- */

function onResize() {
  measure()
}

onMounted(async () => {
  reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
  await nextTick()
  measure(true)
  resizeObs = new ResizeObserver(() => measure())
  if (rootEl.value) resizeObs.observe(rootEl.value)
  if (trackEl.value) resizeObs.observe(trackEl.value)
  tabEls.forEach((el) => el && resizeObs.observe(el))
  window.addEventListener('resize', onResize)
  document.fonts?.ready?.then(() => {
    if (!unmounted) measure()
  })
})

onBeforeUnmount(() => {
  unmounted = true
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  rippleTimers.forEach((t) => clearTimeout(t))
  rippleTimers.clear()
  resizeObs?.disconnect()
  window.removeEventListener('resize', onResize)
})
</script>

<template>
  <nav
    ref="rootEl"
    class="cat-dock water-surface"
    :class="{ 'is-expanded': expanded, 'is-ready': ready }"
    :style="{ '--dock-expand-w': `${expandWidth}px` }"
    :aria-label="ariaLabel"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    @pointermove="onPointerMove"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
  >
    <WaterDrops variant="panel" :count="9" :seed="5" />
    <div ref="trackEl" class="cat-dock__track" role="tablist" aria-orientation="vertical">
      <button
        v-for="(item, i) in items"
        :key="item.value"
        :ref="(el) => setTabRef(el, i)"
        type="button"
        role="tab"
        class="cat-dock__tab"
        :class="{ 'is-current': i === activeIndex }"
        :aria-selected="i === activeIndex"
        :aria-label="item.label"
        :title="expanded ? undefined : item.label"
        :tabindex="i === activeIndex ? 0 : -1"
        @click="onTabClick($event, i)"
        @keydown="onKeydown($event, i)"
      >
        <span class="cat-dock__icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
            v-html="ICONS[item.icon] || ICONS.tag"
          />
        </span>
        <span class="cat-dock__label">{{ item.label }}</span>
        <span v-if="hasBadge(item)" class="cat-dock__badge tabular-nums">{{ item.badge }}</span>
      </button>

      <div ref="lensEl" class="cat-dock__lens" aria-hidden="true">
        <div class="cat-dock__lens-tint" />
        <div class="cat-dock__caustic" />
        <div ref="copyEl" class="cat-dock__copy">
          <span
            v-for="(item, i) in items"
            :key="item.value"
            class="cat-dock__tab cat-dock__tab--copy"
            :class="{ 'is-current': i === activeIndex }"
          >
            <span class="cat-dock__icon">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.9"
                stroke-linecap="round"
                stroke-linejoin="round"
                v-html="ICONS[item.icon] || ICONS.tag"
              />
            </span>
            <span class="cat-dock__label">{{ item.label }}</span>
            <span v-if="hasBadge(item)" class="cat-dock__badge tabular-nums">{{ item.badge }}</span>
          </span>
        </div>
        <div class="cat-dock__ripples">
          <span
            v-for="r in ripples"
            :key="r.id"
            class="cat-dock__ripple"
            :style="{ left: `${r.x}px`, top: `${r.y}px` }"
          />
        </div>
        <div class="cat-dock__rim" />
        <div class="cat-dock__shine" />
      </div>
    </div>
  </nav>
</template>

<style scoped>
.cat-dock {
  position: relative;
  display: block;
  width: 66px;
  padding: 7px;
  border-radius: 26px;
  background:
    radial-gradient(120% 80% at 0% 0%, rgba(255, 220, 180, 0.16), transparent 55%),
    linear-gradient(
      158deg,
      rgba(255, 255, 255, 0.2) 0%,
      rgba(255, 255, 255, 0.085) 34%,
      rgba(255, 255, 255, 0.05) 64%,
      rgba(255, 255, 255, 0.12) 100%
    );
  border: 1px solid rgba(255, 255, 255, 0.22);
  -webkit-backdrop-filter: blur(28px) saturate(185%) brightness(1.05);
  backdrop-filter: blur(28px) saturate(185%) brightness(1.05);
  box-shadow:
    0 32px 64px -26px rgba(0, 0, 0, 0.84),
    0 12px 28px -14px rgba(0, 0, 0, 0.55),
    0 0 38px -20px rgba(255, 190, 120, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.44),
    inset 0 -1px 0 rgba(255, 255, 255, 0.08);
  overflow: hidden;
  transition:
    width 0.44s cubic-bezier(0.22, 0.82, 0.24, 1),
    border-color 0.3s ease,
    box-shadow 0.35s ease;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
  -webkit-user-select: none;
}

.cat-dock.is-expanded {
  width: var(--dock-expand-w, 228px);
  border-color: rgba(255, 255, 255, 0.3);
  box-shadow:
    0 40px 80px -26px rgba(0, 0, 0, 0.86),
    0 18px 36px -16px rgba(0, 0, 0, 0.6),
    0 0 52px -20px rgba(255, 190, 120, 0.5),
    inset 0 1px 0 rgba(255, 255, 255, 0.5),
    inset 0 -1px 0 rgba(255, 255, 255, 0.1);
}

.cat-dock__track {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  isolation: isolate;
}

.cat-dock__tab {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  height: 46px;
  padding: 0 15px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: rgba(251, 242, 231, 0.8);
  font-family: var(--font-sans);
  font-size: 0.86rem;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: 0.005em;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    color 0.2s ease,
    background-color 0.2s ease;
}

.cat-dock__track > .cat-dock__tab:hover {
  background: rgba(255, 255, 255, 0.075);
  color: #fff;
}

.cat-dock__track > .cat-dock__tab.is-current:hover {
  background: transparent;
}

.cat-dock__tab:focus-visible {
  outline: 2px solid rgba(255, 214, 160, 0.85);
  outline-offset: -2px;
}

.cat-dock__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 20px;
  height: 20px;
  opacity: 0.78;
  transition: opacity 0.2s ease;
}

.cat-dock__icon svg {
  display: block;
  width: 20px;
  height: 20px;
}

.cat-dock__tab:hover .cat-dock__icon {
  opacity: 1;
}

/* Labels only show while the dock is expanded — when minimized it is icons only. */
.cat-dock__label {
  display: inline-block;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  opacity: 0;
  transform: translateX(-8px);
  transition:
    opacity 0.12s ease,
    transform 0.2s ease;
}

.cat-dock.is-expanded .cat-dock__label {
  opacity: 1;
  transform: translateX(0);
  transition:
    opacity 0.24s ease 0.1s,
    transform 0.32s cubic-bezier(0.22, 0.82, 0.24, 1) 0.08s;
}

/* Count badge (e.g. number of orders / products on the dashboard dock). */
.cat-dock__badge {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  margin-left: auto;
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #fff4e4;
  font-family: var(--font-sans);
  font-size: 0.66rem;
  font-weight: 800;
  line-height: 1;
  letter-spacing: 0;
  font-variant-numeric: tabular-nums;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
  transition:
    opacity 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease,
    border-color 0.2s ease;
}

/* While minimized, the count stays pinned to the icon corner so it is still visible. */
.cat-dock:not(.is-expanded) .cat-dock__badge {
  position: absolute;
  top: 4px;
  right: 3px;
  min-width: 17px;
  height: 17px;
  margin: 0;
  padding: 0 4px;
  font-size: 0.58rem;
}

/* While the lens sits on the active tab, its crisp copy inside the lens takes over. */
.cat-dock__track > .cat-dock__tab.is-current > * {
  opacity: 0;
}

/* ---------- The lens ---------- */

.cat-dock__lens {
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

.cat-dock.is-ready .cat-dock__lens {
  opacity: 1;
}

.cat-dock__lens > * {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}

.cat-dock__lens-tint {
  background:
    radial-gradient(90% 150% at 50% 0%, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0) 58%),
    linear-gradient(180deg, rgba(255, 252, 247, 0.94) 0%, rgba(249, 239, 226, 0.86) 52%, rgba(236, 221, 202, 0.8) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.95),
    inset 0 -1px 0 rgba(255, 255, 255, 0.4),
    inset 0 -10px 16px -10px rgba(140, 96, 54, 0.32);
  -webkit-backdrop-filter: blur(4px) saturate(165%) brightness(1.06);
  backdrop-filter: blur(4px) saturate(165%) brightness(1.06);
}

.cat-dock__caustic {
  background:
    radial-gradient(44% 88% at 16% 34%, rgba(255, 255, 255, 0.62) 0%, rgba(255, 255, 255, 0) 70%),
    radial-gradient(38% 78% at 82% 64%, rgba(168, 220, 255, 0.46) 0%, rgba(168, 220, 255, 0) 70%),
    radial-gradient(42% 88% at 50% 8%, rgba(255, 204, 146, 0.52) 0%, rgba(255, 204, 146, 0) 70%);
  background-size: 190% 190%;
  background-position: 0% 26%;
  opacity: 0.55;
  animation: cat-caustic 7s ease-in-out infinite alternate;
}

.cat-dock__ripples {
  overflow: hidden;
}

.cat-dock__ripple {
  position: absolute;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  transform: translate(-50%, -50%) scale(0.35);
  border: 1.5px solid rgba(160, 96, 40, 0.55);
  background: radial-gradient(circle, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0) 62%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.35);
  opacity: 0;
  animation: cat-ripple 0.72s cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
}

@keyframes cat-caustic {
  0% {
    background-position: 0% 26%;
  }
  50% {
    background-position: 52% 70%;
  }
  100% {
    background-position: 100% 16%;
  }
}

@keyframes cat-ripple {
  0% {
    transform: translate(-50%, -50%) scale(0.35);
    opacity: 0.95;
  }
  60% {
    opacity: 0.55;
  }
  100% {
    transform: translate(-50%, -50%) scale(10);
    opacity: 0;
  }
}

.cat-dock__rim {
  border: 1px solid rgba(255, 255, 255, 0.86);
  box-shadow:
    inset 0 1px 1px rgba(255, 255, 255, 0.98),
    inset 1.5px 0 2.5px rgba(255, 196, 128, 0.5),
    inset -1.5px 0 2.5px rgba(130, 190, 255, 0.45),
    inset 0 -2px 3px rgba(120, 82, 46, 0.36),
    0 10px 20px -10px rgba(0, 0, 0, 0.62),
    0 3px 8px -4px rgba(0, 0, 0, 0.42);
}

.cat-dock__shine {
  background: radial-gradient(
    68% 130% at var(--shine-x, 50%) var(--shine-y, 8%),
    rgba(255, 255, 255, 0.66),
    rgba(255, 255, 255, 0) 64%
  );
  opacity: 0.5;
  mix-blend-mode: screen;
  transition: opacity 0.25s ease;
}

.cat-dock__copy {
  inset: auto;
  left: 0;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  border-radius: 0;
  color: #24170d;
}

.cat-dock .cat-dock__tab--copy,
.cat-dock .cat-dock__tab--copy.is-current {
  cursor: default;
  pointer-events: none;
  color: #24170d;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.55);
}

.cat-dock .cat-dock__tab--copy .cat-dock__icon {
  color: #b96a22;
  opacity: 1;
}

.cat-dock .cat-dock__tab--copy .cat-dock__badge {
  background: linear-gradient(180deg, #ffd596 0%, #f0a555 100%);
  border-color: rgba(255, 255, 255, 0.62);
  color: #2c1707;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.55),
    0 2px 4px -1px rgba(120, 72, 24, 0.35);
}

@media (prefers-reduced-motion: reduce) {
  .cat-dock,
  .cat-dock__label,
  .cat-dock__lens,
  .cat-dock__shine {
    transition: none !important;
  }
  .cat-dock__caustic {
    animation: none;
  }
  .cat-dock__ripple {
    display: none;
  }
}
</style>
