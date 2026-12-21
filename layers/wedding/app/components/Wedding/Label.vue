<script setup lang="ts">
// The museum wall-label eyebrow: a catalogue number and a short title.
// DESIGN.md › Motifs. Decorative only — the real heading follows it.
const props = defineProps<{ number?: number; text: string }>()

const wedding = useWedding()
const numbered = computed(() => props.number !== undefined && numbersSections(wedding))
</script>

<template>
  <p class="wedding-label flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-secondary">
    <template v-if="numbered">
      <span class="tabular-nums">No. {{ String(number).padStart(2, '0') }}</span>
      <span aria-hidden="true" class="h-px w-8 bg-current" />
    </template>
    <span>{{ text }}</span>
  </p>
</template>
