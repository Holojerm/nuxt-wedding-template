<script setup lang="ts">
import type { WeddingOrnament } from '../../../shared/utils/wedding-look'

// The one drawn mark a look may carry, in the trim color. Every shape is
// geometry written here, so nothing is fetched and nothing comes from the
// couple. Decorative only. DESIGN.md › Looks › Ornament.
const props = withDefaults(defineProps<{ size?: 'sm' | 'lg' }>(), { size: 'sm' })

const wedding = useWedding()
const kind = computed<WeddingOrnament>(() => wedding.look.ornament)

/** Leaves along one half of the branch; the other half is its mirror. */
const LEAVES = [0, 1, 2, 3, 4, 5].flatMap((i) => {
  const x = 10 + i * 10.5
  const y = 14 - Math.sin((x / 76) * Math.PI) * 4
  const scale = 1 - i * 0.09
  return [
    `translate(${x} ${y.toFixed(2)}) rotate(-38) scale(${scale.toFixed(2)})`,
    `translate(${x + 3} ${y.toFixed(2)}) rotate(34) scale(${(scale * 0.92).toFixed(2)})`,
  ]
})
// Drawn at one scale: the waves are a shorter mark, so they take less width.
const width = computed(() =>
  kind.value === 'waves'
    ? props.size === 'lg'
      ? 'w-44'
      : 'w-28'
    : props.size === 'lg'
      ? 'w-64'
      : 'w-40',
)
const RAYS = [-72, -48, -24, 0, 24, 48, 72]
const SCALLOPS = [0, 1, 2, 3, 4, 5, 6, 7, 8]
</script>

<template>
  <svg
    v-if="hasOrnamentMark(kind)"
    :viewBox="kind === 'waves' ? '28 0 124 28' : '0 0 180 28'"
    fill="none"
    stroke="currentColor"
    stroke-width="1.25"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    class="wedding-ornament block h-auto max-w-full"
    :class="width"
  >
    <template v-if="kind === 'rules'">
      <path d="M2 12H78M102 12H178" stroke-width="2.25" stroke-linecap="butt" />
      <path d="M2 16.5H78M102 16.5H178" stroke-width="0.75" stroke-linecap="butt" />
      <path d="M90 7.5 96.5 14 90 20.5 83.5 14Z" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="kind === 'sprig'">
      <g v-for="side in [1, -1]" :key="side" :transform="`translate(90 0) scale(${side} 1)`">
        <path d="M3 14.5C20 8 48 7 76 14" stroke-width="1" />
        <path
          v-for="leaf in LEAVES"
          :key="leaf"
          :transform="leaf"
          d="M0 0C3-4 9-4.4 13 0 9 2.6 3 2.8 0 0Z"
          fill="currentColor"
          stroke="none"
        />
        <path
          transform="translate(75 13.6) rotate(8)"
          d="M0 0C2-2.4 6-2.6 9 0 6 1.8 2 1.8 0 0Z"
          fill="currentColor"
          stroke="none"
        />
      </g>
      <circle cx="90" cy="15" r="2.4" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="kind === 'deco'">
      <path d="M70 25A20 20 0 0 1 110 25M76 25A14 14 0 0 1 104 25M83 25A7 7 0 0 1 97 25" />
      <path v-for="ray in RAYS" :key="ray" d="M90 17V2.5" :transform="`rotate(${ray} 90 25)`" />
      <path d="M2 25H64M18 21H64M34 17H64M116 25H178M116 21H162M116 17H146" stroke-linecap="butt" />
    </template>

    <template v-else-if="kind === 'scallop'">
      <g v-for="i in SCALLOPS" :key="i" :transform="`translate(${9 + i * 18} 8)`">
        <path d="M0 0A9 9 0 0 0 18 0" stroke-width="1.75" />
        <circle cx="9" cy="1.5" r="1.9" fill="currentColor" stroke="none" />
      </g>
    </template>

    <template v-else-if="kind === 'stars'">
      <g fill="currentColor" stroke="none">
        <path d="M90 1C91 10.5 93.5 13 103 14 93.5 15 91 17.5 90 27 89 17.5 86.5 15 77 14 86.5 13 89 10.5 90 1Z" />
        <path d="M58 8C58.5 12.6 59.400 13.500 64 14 59.400 14.500 58.500 15.400 58 20 57.500 15.400 56.600 14.500 52 14 56.600 13.500 57.500 12.600 58 8Z" />
        <path d="M122 8C122.500 12.600 123.400 13.500 128 14 123.400 14.500 122.500 15.400 122 20 121.500 15.400 120.600 14.500 116 14 120.600 13.500 121.500 12.600 122 8Z" />
        <circle cx="71" cy="14" r="1.1" />
        <circle cx="109" cy="14" r="1.1" />
      </g>
      <path d="M4 14H44M136 14H176" stroke-width="0.9" />
    </template>

    <template v-else-if="kind === 'waves'">
      <path
        d="M30 9c5-5 10-5 15 0s10 5 15 0 10-5 15 0 10 5 15 0 10-5 15 0 10 5 15 0 10-5 15 0 10 5 15 0"
        stroke-width="2"
      />
      <path
        d="M52 19c4.500-4.500 9-4.500 13.500 0s9 4.500 13.500 0 9-4.500 13.500 0 9 4.500 13.500 0 9-4.500 13.500 0 6 3.600 8.500 2"
        stroke-width="1.5"
      />
    </template>
  </svg>
</template>
