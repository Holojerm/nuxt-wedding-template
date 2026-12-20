<script setup lang="ts">
// One piece of the couple's stored text, named by where it is kept
// (`faq[2].a`). It is only its words, until a host that lets the couple edit in
// place provides a component to draw it with: README.md › Editing in place.
defineProps<{
  field: string
  text: string
  /** Links the web addresses in it, as WeddingText does. */
  linked?: boolean
}>()
const editor = inject(weddingTextEditor, null)
</script>

<template>
  <component :is="editor" v-if="editor" :field="field" :text="text" />
  <WeddingText v-else-if="linked" :text="text" />
  <template v-else>{{ text }}</template>
</template>
