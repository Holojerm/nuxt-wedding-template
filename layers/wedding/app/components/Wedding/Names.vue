<script setup lang="ts">
import type { WeddingConfig } from '../../../shared/utils/wedding-types'

// The couple's names on one line, as they wrote them. `handwritten` sets the "&"
// between them in another face (wedding.css, `wedding-ampersand`), so there it has
// an element of its own. The other voices keep plain text: an element would break
// the kerning around it.
const props = defineProps<{ wedding: WeddingConfig }>()
const parts = computed(() =>
  props.wedding.look.type === 'handwritten' ? splitAmpersand(props.wedding.title) : null,
)
</script>

<template>
  <template v-if="parts"
    >{{ parts[0] }} <span class="wedding-ampersand">&amp;</span> {{ parts[1] }}</template
  >
  <template v-else>{{ wedding.title }}</template>
</template>
