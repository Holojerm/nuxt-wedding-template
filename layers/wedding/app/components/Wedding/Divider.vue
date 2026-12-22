<script setup lang="ts">
// The break between the parts of the `cover` layout's Details page: the look's
// ornament, or, for a look with no mark, a hairline with a small diamond in the
// same trim. Decorative only. DESIGN.md › Motifs.
const wedding = useWedding()
</script>

<template>
  <WeddingOrnament v-if="hasOrnamentMark(wedding.look.ornament)" class="mx-auto" />
  <div v-else aria-hidden="true" class="flex items-center justify-center gap-3">
    <span class="h-px w-24 bg-(--ui-border) sm:w-32" />
    <svg viewBox="0 0 8 8" fill="currentColor" class="wedding-ornament size-2">
      <path d="M4 0 8 4 4 8 0 4Z" />
    </svg>
    <span class="h-px w-24 bg-(--ui-border) sm:w-32" />
  </div>
</template>
