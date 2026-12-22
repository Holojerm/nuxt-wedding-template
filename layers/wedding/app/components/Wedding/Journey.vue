<script setup lang="ts">
import type { JourneyStop, WeddingJourney } from '../../../shared/utils/wedding-types'
import {
  arcPoint,
  boundsRect,
  isApart,
  journeyState,
  journeyToWedding,
  wholeJourney,
  type JourneyState,
  type Point,
  type Rect,
} from '../../../shared/utils/wedding-journey'
import { MAP_HEIGHT, MAP_WIDTH, project } from '../../../shared/utils/wedding-map'

// Where the couple lived, year by year: the stops down one side and a drawn map beside them
// (above them on a phone), where the two of them travel as the guest scrolls, both ways.
// DESIGN.md › The journey. The stops are the content: an ordered list that reads on its own,
// with no script and to a screen reader. The map is a picture of it, hidden from screen
// readers, drawn only once the section comes near and only from the site's own files. Under
// reduced motion it stands still, the whole route at once.
const props = defineProps<{
  journey: WeddingJourney
  /** The wedding's date as the page writes it, for the last stop. */
  when: string
}>()

const wedding = useWedding()
const dark = isDarkPaper(wedding.look.palette)
const names = [wedding.couple.first, wedding.couple.second] as const
// The couple's stops, then the wedding at the venue.
const drawn = computed(() => journeyToWedding({ ...wedding, journey: props.journey }, props.when))
const stops = computed(() => drawn.value.journey.stops)
const ending = computed(() => (drawn.value.ending ? stops.value.length - 1 : -1))
const figures = computed(() => [props.journey.figures?.first, props.journey.figures?.second])

/** Each place once, in the order they first reached it. */
const places = computed(() => {
  const list: { name: string; at: Point; stop: number }[] = []
  stops.value.forEach((stop, i) => {
    for (const place of stop.second ? [stop.first, stop.second] : [stop.first]) {
      const at = project(place.position)
      if (!list.some((p) => Math.abs(p.at.x - at.x) + Math.abs(p.at.y - at.y) < 1e-7)) {
        list.push({ name: place.name, at, stop: i })
      }
    }
  })
  return list
})
const placeOf = (stop: JourneyStop, who: 0 | 1) =>
  who === 1 && stop.second ? stop.second.name : stop.first.name

const current = ref(-1)
const live = ref(false)

const section = ref<HTMLElement>()
const box = ref<HTMLElement>()
const baseCanvas = ref<HTMLCanvasElement>()
const topCanvas = ref<HTMLCanvasElement>()
const probe = ref<HTMLElement>()
const stopEls: HTMLElement[] = []
const labelEls: HTMLElement[] = []
const figureEls: HTMLElement[] = []

interface Drawing {
  rect: Rect
  paths: Partial<Record<'water' | 'river' | 'highway', Path2D>>
}

onMounted(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const wide = matchMedia('(width >= 48rem)')
  const el = box.value!
  const base = baseCanvas.value!.getContext('2d')!
  const top = topCanvas.value!.getContext('2d')!
  const water = document.createElement('canvas')
  const waterCtx = water.getContext('2d')!
  const drawings: Drawing[] = []
  let colors = { ink: '', accent: '', trim: '', paper: '' }
  let hatch: CanvasPattern | null = null
  let width = 0
  let height = 0
  let dpr = 1
  let lastCamera = ''
  let frame = 0
  let started = false

  const readColors = () => {
    const [ink, accent, trim, paper] = [...probe.value!.children].map((c) => getComputedStyle(c))
    colors = {
      ink: ink!.color,
      accent: accent!.color,
      trim: trim!.color,
      paper: paper!.backgroundColor,
    }
    // Pencil hatching for water, laid in screen space so it never scales.
    const tile = document.createElement('canvas')
    tile.width = tile.height = Math.round(7 * dpr)
    const t = tile.getContext('2d')!
    t.strokeStyle = colors.ink
    t.lineWidth = 0.6 * dpr
    t.beginPath()
    t.moveTo(0, tile.height)
    t.lineTo(tile.width, 0)
    t.stroke()
    hatch = base.createPattern(tile, 'repeat')
  }

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = el.clientWidth
    height = el.clientHeight
    for (const canvas of [baseCanvas.value!, topCanvas.value!, water]) {
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }
    readColors()
    lastCamera = ''
    schedule()
  }

  const phone = () => width < 480
  /** A drawing of a whole person stands tall; anything squarer, such as a locket, is small. */
  const markerSize = (who: 0 | 1) => {
    const shape = figures.value[who]
    if (!shape) return { w: 32, h: 32 }
    const tall = shape.height / shape.width > 1.6
    const h = tall ? (phone() ? 58 : 84) : phone() ? 38 : 48
    return { w: (h * shape.width) / shape.height, h }
  }

  /** From the world to the box, fitting the camera's view inside the room the figures leave. */
  const viewFor = (camera: Rect) => {
    const padTop = Math.max(markerSize(0).h, markerSize(1).h) + 10
    const padBottom = 30
    const padSide = width < 480 ? 24 : 56
    const cw = camera.x1 - camera.x0
    const ch = camera.y1 - camera.y0
    const k = Math.min((width - 2 * padSide) / cw, (height - padTop - padBottom) / ch)
    const cx = (camera.x0 + camera.x1) / 2
    const cy = (camera.y0 + camera.y1) / 2
    const oy = padTop + (height - padTop - padBottom) / 2
    return {
      k,
      toScreen: (p: Point) => ({ x: width / 2 + (p.x - cx) * k, y: oy + (p.y - cy) * k }),
      visible: {
        x0: cx - width / 2 / k,
        x1: cx + width / 2 / k,
        y0: cy - oy / k,
        y1: cy + (height - oy) / k,
      },
    }
  }

  /** How much a closer drawing shows: all of it once the view sits well inside it. */
  const closeness = (d: Rect, v: Rect) => {
    const dw = d.x1 - d.x0
    const vw = v.x1 - v.x0
    const inside = v.x0 >= d.x0 && v.x1 <= d.x1 && v.y0 >= d.y0 && v.y1 <= d.y1
    if (!inside) return 0
    return Math.min(1, Math.max(0, (dw * 0.85 - vw) / (dw * 0.35)))
  }

  const drawMap = (camera: Rect) => {
    const view = viewFor(camera)
    base.setTransform(1, 0, 0, 1, 0, 0)
    base.clearRect(0, 0, base.canvas.width, base.canvas.height)
    drawings.forEach((d, i) => {
      const alpha = i === 0 ? 1 : closeness(d.rect, view.visible)
      if (alpha <= 0) return
      const a = ((d.rect.x1 - d.rect.x0) / MAP_WIDTH) * view.k
      const b = ((d.rect.y1 - d.rect.y0) / MAP_HEIGHT) * view.k
      const at = view.toScreen({ x: d.rect.x0, y: d.rect.y0 })
      const place = (ctx: CanvasRenderingContext2D, dx = 0, dy = 0) =>
        ctx.setTransform(dpr * a, 0, 0, dpr * b, dpr * (at.x + dx), dpr * (at.y + dy))
      base.globalAlpha = alpha
      if (i > 0) {
        // Paper over the wider drawing, so the closer one does not draw every shore twice.
        base.setTransform(dpr, 0, 0, dpr, 0, 0)
        base.fillStyle = colors.paper
        base.fillRect(at.x, at.y, (d.rect.x1 - d.rect.x0) * view.k, (d.rect.y1 - d.rect.y0) * view.k)
      }
      const { water: sea, river, highway } = d.paths
      if (sea) {
        waterCtx.setTransform(1, 0, 0, 1, 0, 0)
        waterCtx.globalCompositeOperation = 'source-over'
        waterCtx.clearRect(0, 0, water.width, water.height)
        place(waterCtx)
        // A mask the water's hatching is cut to, never seen: design-check-ignore
        waterCtx.fillStyle = '#000'
        waterCtx.fill(sea)
        waterCtx.setTransform(1, 0, 0, 1, 0, 0)
        waterCtx.globalCompositeOperation = 'source-in'
        if (hatch) waterCtx.fillStyle = hatch
        waterCtx.fillRect(0, 0, water.width, water.height)
        base.setTransform(1, 0, 0, 1, 0, 0)
        base.globalAlpha = alpha * 0.32
        base.drawImage(water, 0, 0)
        // The shore twice, a hair apart, as a pencil goes over a line.
        base.strokeStyle = colors.ink
        base.lineJoin = 'round'
        place(base)
        base.globalAlpha = alpha * 0.55
        base.lineWidth = 1.1 / a
        base.stroke(sea)
        place(base, 0.8, 0.6)
        base.globalAlpha = alpha * 0.2
        base.lineWidth = 0.8 / a
        base.stroke(sea)
      }
      if (river) {
        place(base)
        base.globalAlpha = alpha * 0.4
        base.lineWidth = 1 / a
        base.stroke(river)
      }
      if (highway) {
        place(base)
        base.globalAlpha = alpha * 0.06
        base.lineWidth = 1 / a
        base.stroke(highway)
      }
    })
    base.globalAlpha = 1
  }

  const arc = (from: Point, to: Point, share: number, toScreen: (p: Point) => Point) => {
    const steps = 32
    top.beginPath()
    for (let s = 0; s <= steps; s++) {
      const p = toScreen(arcPoint(from, to, (s / steps) * share))
      if (s) top.lineTo(p.x, p.y)
      else top.moveTo(p.x, p.y)
    }
    top.stroke()
  }

  const draw = (state: JourneyState) => {
    const key = Object.values(state.camera).join()
    if (key !== lastCamera) {
      drawMap(state.camera)
      lastCamera = key
    }
    const { toScreen } = viewFor(state.camera)
    top.setTransform(dpr, 0, 0, dpr, 0, 0)
    top.clearRect(0, 0, width, height)
    top.lineCap = 'round'
    top.strokeStyle = colors.trim
    top.lineWidth = 1.5
    top.setLineDash([5, 6])
    top.globalAlpha = 0.7
    for (const visit of state.visits) arc(visit.from, visit.to, visit.share, toScreen)
    top.strokeStyle = colors.accent
    top.lineWidth = 1.8
    top.setLineDash([0.5, 5])
    for (const trail of state.trails) {
      top.globalAlpha = 0.85 * trail.alpha
      arc(trail.from, trail.to, trail.share, toScreen)
    }
    top.setLineDash([])
    top.fillStyle = colors.ink
    top.globalAlpha = 0.8

    // Names: this stop's places first, then the latest, and none over another.
    const shown: { x: number; y: number; w: number }[] = []
    const order = places.value
      .map((place, i) => ({ place, i }))
      .sort((p, q) => Number(q.place.stop === state.reached) - Number(p.place.stop === state.reached) || q.place.stop - p.place.stop)
    for (const { place, i } of order) {
      const label = labelEls[i]
      if (!label) continue
      const p = toScreen(place.at)
      const reached = place.stop <= state.reached
      const w = place.name.length * 7.5 + 10
      const free =
        reached &&
        p.x > -20 &&
        p.x < width + 20 &&
        !shown.some((s) => Math.abs(s.x - p.x) < (s.w + w) / 2 && Math.abs(s.y - p.y) < 18)
      if (reached && place.stop === ending.value) {
        // The venue: a small heart in the accent.
        top.fillStyle = colors.accent
        top.beginPath()
        top.moveTo(p.x, p.y + 4)
        top.bezierCurveTo(p.x - 7, p.y - 1, p.x - 4, p.y - 7, p.x, p.y - 3)
        top.bezierCurveTo(p.x + 4, p.y - 7, p.x + 7, p.y - 1, p.x, p.y + 4)
        top.fill()
        top.fillStyle = colors.ink
      } else if (reached) {
        top.beginPath()
        top.arc(p.x, p.y, 3, 0, Math.PI * 2)
        top.fill()
      }
      if (free) shown.push({ x: p.x, y: p.y, w })
      label.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y + 7).toFixed(1)}px) translateX(-50%)`
      label.style.opacity = free ? '1' : '0'
    }
    top.globalAlpha = 1

    // The two of them, side by side when they stand in one place.
    const at = state.people.map((person) => toScreen(person.at))
    const together = Math.hypot(at[0]!.x - at[1]!.x, at[0]!.y - at[1]!.y) < 22
    state.people.forEach((person, who) => {
      const figure = figureEls[who]
      if (!figure) return
      const { w, h } = markerSize(who as 0 | 1)
      // Side by side in one place, close enough to overlap a little, as the lockets do.
      const side = together ? (who === 0 ? -1 : 1) * Math.max(w * 0.36, 12) : 0
      const p = at[who]!
      const lean = person.walking === null ? 0 : Math.sin(person.walking * Math.PI * 10) * 4
      const lift = figures.value[who] ? h : 40
      figure.style.width = `${w}px`
      figure.style.height = `${h}px`
      figure.style.transform = `translate(${(p.x - w / 2 + side).toFixed(1)}px, ${(p.y - lift).toFixed(1)}px) rotate(${lean.toFixed(2)}deg)`
    })
    if (current.value !== state.reached) current.value = state.reached
  }

  /** The scroll position in stops: 0 when the first is in the middle of the reading place. */
  const progress = () => {
    const rect = el.getBoundingClientRect()
    const line = wide.matches ? innerHeight * 0.5 : rect.bottom + (innerHeight - rect.bottom) * 0.45
    const centers = stopEls.map((s) => {
      const r = s.getBoundingClientRect()
      return { mid: r.top + r.height / 2, size: r.height }
    })
    const n = centers.length
    if (line <= centers[0]!.mid) return (line - centers[0]!.mid) / centers[0]!.size
    for (let i = 0; i < n - 1; i++) {
      const a = centers[i]!.mid
      const b = centers[i + 1]!.mid
      if (line < b) return i + (line - a) / (b - a)
    }
    return n - 1 + (line - centers[n - 1]!.mid) / centers[n - 1]!.size
  }

  const still = (): JourneyState => {
    const state = journeyState(drawn.value.journey, stops.value.length - 1)
    return {
      ...state,
      camera: wholeJourney(drawn.value.journey),
      reached: stops.value.length - 1,
      trails: state.trails.map((trail) => ({ ...trail, alpha: 1 })),
      visits: [],
    }
  }

  const render = () => {
    frame = 0
    if (!width) return
    draw(reduced ? still() : journeyState(drawn.value.journey, progress()))
  }
  function schedule() {
    if (!frame && started) frame = requestAnimationFrame(render)
  }

  const load = async () => {
    const parser = new DOMParser()
    const loaded = await Promise.all(
      (props.journey.maps ?? []).map(async (map) => {
        try {
          const response = await fetch(map.src)
          if (!response.ok) return null
          const doc = parser.parseFromString(await response.text(), 'image/svg+xml')
          const paths: Drawing['paths'] = {}
          for (const id of ['water', 'river', 'highway'] as const) {
            const d = doc.getElementById(id)?.getAttribute('d')
            if (d && d !== 'M0 0') paths[id] = new Path2D(d)
          }
          return { rect: boundsRect(map.bounds), paths }
        } catch {
          return null
        }
      }),
    )
    // The first is the whole route; a missing one leaves paper, never a broken page.
    drawings.push(...loaded.filter((d): d is Drawing => !!d))
    lastCamera = ''
    schedule()
  }

  const start = () => {
    if (started) return
    started = true
    live.value = !reduced
    resize()
    void load()
    if (!reduced) {
      addEventListener('scroll', schedule, { passive: true })
      addEventListener('resize', schedule, { passive: true })
    }
  }

  const near = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        start()
        near.disconnect()
      }
    },
    { rootMargin: '100% 0px' },
  )
  near.observe(section.value!)
  const sized = new ResizeObserver(() => started && resize())
  sized.observe(el)

  onBeforeUnmount(() => {
    near.disconnect()
    sized.disconnect()
    removeEventListener('scroll', schedule)
    removeEventListener('resize', schedule)
    if (frame) cancelAnimationFrame(frame)
  })
})

const initial = (name: string) => [...name.trim()][0]?.toUpperCase() ?? ''
</script>

<template>
  <section
    ref="section"
    aria-labelledby="journey-title"
    class="wedding-journey"
    :data-live="live || undefined"
  >
    <h2 id="journey-title" class="wedding-journey-title text-highlighted">How we got here</h2>
    <div class="wedding-journey-body">
      <div class="wedding-journey-map-wrap">
        <div ref="box" class="wedding-journey-map" aria-hidden="true">
          <canvas ref="baseCanvas" class="wedding-journey-canvas" />
          <canvas ref="topCanvas" class="wedding-journey-canvas" />
          <span
            v-for="(place, i) in places"
            :key="i"
            :ref="(node) => (labelEls[i] = node as HTMLElement)"
            class="wedding-journey-label"
            >{{ place.name }}</span
          >
          <div
            v-for="who in [0, 1] as const"
            :key="who"
            :ref="(node) => (figureEls[who] = node as HTMLElement)"
            class="wedding-journey-figure"
          >
            <!-- No onerror: on the server NuxtImg writes an inline one, which a strict CSP blocks. -->
            <NuxtImg
              v-if="figures[who]"
              :onerror="null"
              :src="figures[who]!.src"
              :width="figures[who]!.width"
              :height="figures[who]!.height"
              sizes="96px"
              format="auto"
              alt=""
              loading="lazy"
              decoding="async"
              class="block size-full"
              :class="{ 'wedding-journey-figure-dark': dark }"
            />
            <span
              v-else
              class="wedding-journey-disc"
              :class="who === 0 ? 'text-primary' : 'text-secondary'"
              >{{ initial(names[who]) }}</span
            >
          </div>
          <!-- The colours the canvas draws in, read from the look. -->
          <span ref="probe" class="hidden">
            <span class="text-highlighted" />
            <span class="text-primary" />
            <span class="text-secondary" />
            <span class="bg-default" />
          </span>
        </div>
        <!-- Both names are required by the data's licenses. -->
        <p v-if="journey.maps?.length" class="wedding-journey-credit">
          <a
            href="https://www.openmaptiles.org/"
            target="_blank"
            rel="noopener"
            class="rounded-sm underline underline-offset-2 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
            >© OpenMapTiles</a
          >, data from
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener"
            class="rounded-sm underline underline-offset-2 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
            >OpenStreetMap</a
          >
        </p>
      </div>

      <ol class="wedding-journey-stops">
        <li
          v-for="(stop, i) in stops"
          :key="i"
          :ref="(node) => (stopEls[i] = node as HTMLElement)"
          class="wedding-journey-stop"
          :data-apart="isApart(stop) || undefined"
          :data-current="i === current || undefined"
        >
          <div class="wedding-journey-words">
            <p class="wedding-journey-years text-toned uppercase">{{ stop.years }}</p>
            <template v-if="isApart(stop)">
              <p v-for="who in [0, 1] as const" :key="who" class="wedding-journey-where">
                <span class="sr-only">{{ names[who] }} in </span>
                <span class="wedding-journey-place wedding-display text-highlighted">{{ placeOf(stop, who) }}</span>
                <span class="wedding-journey-who text-toned uppercase" aria-hidden="true">{{
                  names[who]
                }}</span>
              </p>
            </template>
            <p v-else class="wedding-journey-where">
              <span class="wedding-journey-place wedding-display text-highlighted">{{ stop.first.name }}</span>
            </p>
            <ul v-if="stop.lines?.length" class="wedding-journey-lines text-default">
              <li v-for="(line, j) in stop.lines" :key="j">{{ line }}</li>
            </ul>
          </div>
        </li>
      </ol>
    </div>
  </section>
</template>
