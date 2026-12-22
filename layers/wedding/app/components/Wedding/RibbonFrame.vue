<script setup lang="ts">
// The `ribbon` ornament: a ribbon tied in a bow, drawn around whatever holds it
// (the parent is `.wedding-ribboned`, which gives the room). It fills that box and
// is drawn again for its size whenever the size changes, so the bow and corners
// never stretch. Nothing until the box is measured, as the shape depends on it;
// the padding is already there, so nothing moves when it appears.
// Decorative only. DESIGN.md › Motifs.
const svg = useTemplateRef<SVGSVGElement>('svg')
const size = ref<{ width: number; height: number } | null>(null)

let observer: ResizeObserver | undefined
onMounted(() => {
  const measure = () => {
    const { width, height } = svg.value!.getBoundingClientRect()
    const next = { width: Math.round(width), height: Math.round(height) }
    if (next.width !== size.value?.width || next.height !== size.value?.height) size.value = next
  }
  observer = new ResizeObserver(measure)
  observer.observe(svg.value!)
  measure()
})
onBeforeUnmount(() => observer?.disconnect())

const edges = computed(() => (size.value ? ribbonFrame(size.value.width, size.value.height) : []))
</script>

<template>
  <svg
    ref="svg"
    aria-hidden="true"
    focusable="false"
    fill="none"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    class="wedding-ribbon pointer-events-none absolute inset-0 size-full overflow-visible"
  >
    <template v-if="size && edges.length">
      <path v-for="(d, i) in edges" :key="i" :d="d" :stroke-width="i ? 0.8 : 1.25" />
      <g :transform="`translate(${size.width / 2} ${RIBBON.top})`">
        <path v-for="(d, i) in RIBBON_BOW" :key="i" :d="d" :stroke-width="i % 2 ? 0.8 : 1.25" />
        <ellipse rx="4.2" ry="5" stroke-width="1.2" class="fill-(--ui-bg)" />
      </g>
    </template>
  </svg>
</template>
