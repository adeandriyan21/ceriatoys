<script setup>
/**
 * WaterDrops — realistic water beads clinging to a glass navbar surface.
 *
 * - Beads of varied size with a specular glint, inner refraction rim and cast
 *   shadow. Medium/large beads also use backdrop-filter so they visibly bend
 *   (brighten / saturate / blur) whatever sits behind the glass — like real
 *   water drops acting as tiny lenses.
 * - A couple of "runner" drops periodically slide down the surface, leaving a
 *   thin wet trail and releasing a small ripple ring when they come to rest.
 * - Drops near the mouse pointer are gently pushed aside and spring back,
 *   like real water beads being disturbed on a pane of glass.
 * - The `bar` variant (navigation bars) is intentionally quieter: fewer, much
 *   smaller beads kept to the upper/lower edges of the bar, one slow runner,
 *   softer glints and gentler pointer reaction so the effect never fights the
 *   logo, labels or menu.
 *
 * The layer is purely decorative (aria-hidden, pointer-events: none) and sits
 * at z-index -1 inside a stacking-context host (any glass bar with
 * backdrop-filter), i.e. above the host background but below its content.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  /** Number of drops rendered on the surface. */
  count: { type: Number, default: 12 },
  /** Deterministic layout seed so each navbar gets its own arrangement. */
  seed: { type: Number, default: 1 },
  /** 'bar' for horizontal navbars, 'panel' for tall surfaces (dock, drawer). */
  variant: { type: String, default: 'bar' },
  /** Push drops away from the pointer. */
  interactive: { type: Boolean, default: true },
})

const rootEl = ref(null)

let hostEl = null
let hostRect = null
let raf = 0
let pointer = null
let reduceMotion = false
let resizeObs = null
let dropEls = []

/* Deterministic PRNG (mulberry32) so drops sit in the same place on every load. */
function mulberry32(a) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/* Slightly irregular blob outline so beads do not look like perfect circles. */
function makeShape(rnd) {
  const r = () => (44 + rnd() * 12).toFixed(0)
  return `${r()}% ${r()}% ${r()}% ${r()}% / ${r()}% ${r()}% ${r()}% ${r()}%`
}

const drops = computed(() => {
  const rnd = mulberry32((props.seed + 1) * 7919)
  const panel = props.variant === 'panel'
  const n = Math.max(3, Math.round(props.count))

  // Panels get two runners; horizontal bars get a single slow one.
  const runnerIdx = new Set(
    panel
      ? [
          Math.min(n - 1, Math.max(1, Math.round(n * 0.24))),
          Math.min(n - 1, Math.max(2, Math.round(n * 0.76))),
        ]
      : [Math.min(n - 1, Math.max(1, Math.round(n * 0.62)))]
  )

  const out = []
  for (let i = 0; i < n; i++) {
    const runner = runnerIdx.has(i)
    const r = rnd()
    let size
    let x
    let y0
    let y1

    if (panel) {
      size = runner ? 7 + rnd() * 2.4 : 2.8 + r * r * 5.4
      x = runner ? 26 + rnd() * 40 : 18 + rnd() * 48
      if (runner) {
        y0 = 2 + rnd() * 5
        y1 = 58 + rnd() * 28
      } else {
        // Stratified down the panel so beads spread out evenly.
        y0 = 4 + ((i + 0.2 + rnd() * 0.6) / n) * 90
        y1 = y0
      }
    } else {
      // Bar: fewer, much smaller beads; mostly tiny ones with a few soft lenses.
      size = runner ? 5.4 + rnd() * 1.5 : 1.8 + r * r * 6
      if (runner) {
        x = 16 + rnd() * 68
        y0 = 6 + rnd() * 8
        y1 = 60 + rnd() * 22
      } else {
        // Stratified along the bar, tucked into the top/bottom edges so the
        // middle band (logo, labels, menu) stays calm and readable.
        x = 5 + ((i + 0.2 + rnd() * 0.6) / n) * 90
        y0 = i % 2 === 0 ? 4 + rnd() * 22 : 66 + rnd() * 24
        y1 = y0
      }
    }

    const w = size
    const h = runner ? size * 1.24 : size * (0.92 + rnd() * 0.16)
    const dur = panel
      ? runner
        ? 10.5 + rnd() * 5.5
        : 5.5 + rnd() * 6.5
      : runner
        ? 19 + rnd() * 8
        : 10.5 + rnd() * 8.5
    const delay = -rnd() * dur
    const trail = panel ? 26 + size * 1.8 : 11 + size * 1.8
    const tier = panel
      ? size >= 9
        ? 'lg'
        : size >= 6.4
          ? 'md'
          : 'sm'
      : size >= 6.1
        ? 'lg'
        : size >= 4
          ? 'md'
          : 'sm'

    out.push({
      id: i,
      runner,
      tier,
      x,
      y: y0,
      style: {
        '--x': `${x.toFixed(2)}%`,
        '--y': `${y0.toFixed(2)}%`,
        '--y0': `${y0.toFixed(2)}%`,
        '--y1': `${y1.toFixed(2)}%`,
        '--w': `${w.toFixed(2)}px`,
        '--h': `${h.toFixed(2)}px`,
        '--shape': makeShape(rnd),
        '--dur': `${dur.toFixed(2)}s`,
        '--delay': `${delay.toFixed(2)}s`,
        '--trail': `${trail.toFixed(1)}px`,
      },
    })
  }
  return out
})

/* ---------- Pointer repulsion (drops glide away, then spring back) ---------- */

function onPointerMove(e) {
  if (e.pointerType === 'touch') return
  pointer = { x: e.clientX, y: e.clientY }
  if (!raf) raf = requestAnimationFrame(applyPush)
}

function onPointerLeave() {
  if (!pointer) return
  pointer = null
  if (!raf) raf = requestAnimationFrame(applyPush)
}

function applyPush() {
  raf = 0
  if (!hostEl) return
  hostRect = hostEl.getBoundingClientRect()
  const R = props.variant === 'panel' ? 44 : 42
  const strength = props.variant === 'panel' ? 8 : 5.5
  for (const d of dropEls) {
    let dx = 0
    let dy = 0
    if (pointer) {
      const cx = hostRect.left + (d.x / 100) * hostRect.width
      const cy = hostRect.top + (d.y / 100) * hostRect.height
      const vx = cx - pointer.x
      const vy = cy - pointer.y
      const dist = Math.hypot(vx, vy)
      if (dist < R && dist > 0.001) {
        const f = Math.pow(1 - dist / R, 1.35) * strength
        dx = (vx / dist) * f
        dy = (vy / dist) * f
      }
    }
    d.el.style.setProperty('--dx', `${dx.toFixed(2)}px`)
    d.el.style.setProperty('--dy', `${dy.toFixed(2)}px`)
  }
}

onMounted(() => {
  reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
  hostEl = rootEl.value?.parentElement || null
  if (!hostEl || !rootEl.value) return

  dropEls = Array.from(rootEl.value.querySelectorAll('.wd__drop')).map((el, i) => ({
    el,
    x: drops.value[i]?.x ?? 0,
    y: drops.value[i]?.y ?? 0,
  }))

  if (props.interactive && !reduceMotion) {
    hostEl.addEventListener('pointermove', onPointerMove, { passive: true })
    hostEl.addEventListener('pointerleave', onPointerLeave, { passive: true })
    window.addEventListener('blur', onPointerLeave)
  }

  resizeObs = new ResizeObserver(() => {
    hostRect = null
  })
  resizeObs.observe(hostEl)
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  resizeObs?.disconnect()
  if (hostEl) {
    hostEl.removeEventListener('pointermove', onPointerMove)
    hostEl.removeEventListener('pointerleave', onPointerLeave)
  }
  window.removeEventListener('blur', onPointerLeave)
})
</script>

<template>
  <div ref="rootEl" class="wd" :class="`wd--${variant}`" aria-hidden="true">
    <span
      v-for="d in drops"
      :key="d.id"
      class="wd__drop"
      :class="[`wd__drop--${d.tier}`, { 'wd__drop--runner': d.runner }]"
      :style="d.style"
    >
      <span v-if="d.runner" class="wd__trail" />
      <span class="wd__body" />
      <span v-if="d.runner" class="wd__ring" />
    </span>
  </div>
</template>

<style scoped>
.wd {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
  contain: layout style paint;
}

.wd__drop {
  position: absolute;
  left: var(--x, 50%);
  top: var(--y, 50%);
  width: var(--w, 8px);
  height: var(--h, 8px);
  pointer-events: none;
  transform: translate3d(var(--dx, 0px), var(--dy, 0px), 0);
  transition: transform 0.42s cubic-bezier(0.2, 0.8, 0.3, 1);
  will-change: transform;
}

/* ---------- The water bead itself ---------- */

.wd__body {
  position: absolute;
  inset: 0;
  border-radius: var(--shape, 50%);
  transform-origin: 50% 55%;
  /* Specular glint (top-left) + refracted light crescent (bottom-right) +
     translucent body that keeps the glass visible through the drop. */
  background:
    radial-gradient(
      circle at 33% 27%,
      rgba(255, 255, 255, 1) 0%,
      rgba(255, 255, 255, 0.86) 9%,
      rgba(255, 255, 255, 0.26) 22%,
      rgba(255, 255, 255, 0) 44%
    ),
    radial-gradient(
      ellipse 68% 52% at 58% 86%,
      rgba(255, 255, 255, 0.7) 0%,
      rgba(255, 255, 255, 0.2) 46%,
      rgba(255, 255, 255, 0) 100%
    ),
    radial-gradient(
      circle at 46% 44%,
      rgba(255, 255, 255, 0.03) 0%,
      rgba(255, 255, 255, 0.1) 56%,
      rgba(255, 255, 255, 0.2) 82%,
      rgba(255, 255, 255, 0.38) 100%
    );
  box-shadow:
    inset 1.5px 2px 3px rgba(8, 5, 2, 0.34),
    inset -1.5px -2.5px 3.5px rgba(255, 255, 255, 0.62),
    inset 0 0 0 0.6px rgba(255, 255, 255, 0.28),
    0 4px 6px -2px rgba(0, 0, 0, 0.5),
    0 1.5px 2px rgba(0, 0, 0, 0.32);
}

/* Tiny crisp highlight inside the bead. */
.wd__body::before {
  content: '';
  position: absolute;
  left: 22%;
  top: 15%;
  width: 30%;
  height: 24%;
  border-radius: 50%;
  background: radial-gradient(
    circle at 40% 40%,
    #fff 0%,
    rgba(255, 255, 255, 0.92) 42%,
    rgba(255, 255, 255, 0) 100%
  );
  filter: blur(0.25px);
}

/* Bigger beads bend the light behind the glass: they glow and lift a little. */
.wd__drop--md .wd__body,
.wd__drop--lg .wd__body {
  -webkit-backdrop-filter: blur(1.4px) saturate(1.55) brightness(1.3) contrast(1.05);
  backdrop-filter: blur(1.4px) saturate(1.55) brightness(1.3) contrast(1.05);
}

/* Beads resting on the glass shimmer very slightly, like a trembling surface. */
.wd__drop:not(.wd__drop--runner) .wd__body {
  animation: wd-sway var(--dur, 8s) ease-in-out var(--delay, 0s) infinite;
}

@keyframes wd-sway {
  0%,
  100% {
    transform: scale(1) rotate(0deg);
  }
  30% {
    transform: scale(1.04, 0.965) rotate(-2.5deg);
  }
  65% {
    transform: scale(0.97, 1.04) rotate(1.8deg);
  }
}

/* ---------- Bar variant: quieter, softer beads on navigation bars ---------- */

.wd--bar .wd__body {
  opacity: 0.72;
}

.wd--bar .wd__drop {
  transition-duration: 0.55s;
}

.wd--bar .wd__drop--md .wd__body,
.wd--bar .wd__drop--lg .wd__body {
  -webkit-backdrop-filter: blur(1.1px) saturate(1.4) brightness(1.16);
  backdrop-filter: blur(1.1px) saturate(1.4) brightness(1.16);
}

.wd--bar .wd__drop:not(.wd__drop--runner) .wd__body {
  animation-name: wd-sway-soft;
}

@keyframes wd-sway-soft {
  0%,
  100% {
    transform: scale(1) rotate(0deg);
  }
  35% {
    transform: scale(1.02, 0.985) rotate(-1.2deg);
  }
  70% {
    transform: scale(0.985, 1.02) rotate(0.9deg);
  }
}

.wd--bar .wd__trail {
  width: max(1px, calc(var(--w, 8px) * 0.34));
  opacity: 0.55;
  filter: blur(0.25px);
}

.wd--bar .wd__ring {
  border-color: rgba(255, 255, 255, 0.5);
  box-shadow: none;
}

/* ---------- Runners: drops that slowly slide down and drip ---------- */

.wd__drop--runner {
  animation: wd-run var(--dur, 12s) linear var(--delay, 0s) infinite;
  will-change: top, transform;
}

.wd__drop--runner .wd__body {
  border-radius: 50% 50% 46% 54% / 42% 42% 58% 58%;
}

/* Wet film left behind the sliding drop. */
.wd__trail {
  position: absolute;
  left: 50%;
  bottom: 58%;
  width: max(1.5px, calc(var(--w, 8px) * 0.42));
  height: var(--trail, 28px);
  transform: translateX(-50%);
  border-radius: 999px;
  background: linear-gradient(
    to top,
    rgba(255, 255, 255, 0.42) 0%,
    rgba(255, 255, 255, 0.16) 42%,
    rgba(255, 255, 255, 0) 100%
  );
  filter: blur(0.35px);
  opacity: 0.85;
}

/* Ripple ring released where the drop comes to rest. */
.wd__ring {
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--w, 8px);
  height: var(--w, 8px);
  margin: calc(var(--w, 8px) / -2) 0 0 calc(var(--w, 8px) / -2);
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.75);
  box-shadow: 0 0 6px rgba(255, 255, 255, 0.25);
  opacity: 0;
  animation: wd-ring var(--dur, 12s) linear var(--delay, 0s) infinite;
}

@keyframes wd-run {
  0% {
    top: var(--y0);
    opacity: 0;
  }
  4% {
    opacity: 1;
  }
  8% {
    top: var(--y0);
  }
  /* slide a little, hesitate (surface tension), slide again, come to rest */
  26% {
    top: calc(var(--y0) + (var(--y1) - var(--y0)) * 0.3);
  }
  32% {
    top: calc(var(--y0) + (var(--y1) - var(--y0)) * 0.32);
  }
  56% {
    top: calc(var(--y0) + (var(--y1) - var(--y0)) * 0.72);
  }
  63% {
    top: calc(var(--y0) + (var(--y1) - var(--y0)) * 0.74);
  }
  84% {
    top: var(--y1);
  }
  93% {
    top: var(--y1);
    opacity: 1;
  }
  97% {
    top: var(--y1);
    opacity: 0;
  }
  98%,
  100% {
    top: var(--y0);
    opacity: 0;
  }
}

@keyframes wd-ring {
  0%,
  84% {
    opacity: 0;
    transform: scale(0.35);
  }
  86% {
    opacity: 0.8;
    transform: scale(0.55);
  }
  96% {
    opacity: 0;
    transform: scale(2.5);
  }
  100% {
    opacity: 0;
    transform: scale(2.5);
  }
}

/* ---------- Reduced motion: drops stay as still beads on the glass ---------- */

@media (prefers-reduced-motion: reduce) {
  .wd__drop,
  .wd__drop .wd__body,
  .wd__ring {
    animation: none !important;
    transition: none !important;
  }
  .wd__ring {
    display: none;
  }
  .wd__drop {
    will-change: auto;
  }
}
</style>
