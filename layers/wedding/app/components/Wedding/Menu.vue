<script setup lang="ts">
// The phone's menu: every page, sliding in from the side. The slot is the button that opens it.
defineProps<{ links: { label: string; to: string }[] }>()
const url = useWeddingUrl()

const open = ref(false)
const route = useRoute()
watch(
  () => route.fullPath,
  () => {
    open.value = false
  },
)
</script>

<template>
  <USlideover v-model:open="open" title="Menu" side="right" :ui="{ title: 'wedding-menu-title' }">
    <slot />
    <template #body>
      <nav aria-label="Wedding" class="wedding-menu flex flex-col gap-2">
        <NuxtLink
          v-for="link in [
            { label: 'Home', to: url('/') },
            ...links,
            { label: 'RSVP', to: url('/rsvp') },
          ]"
          :key="link.to"
          :to="link.to"
          class="wedding-display rounded-sm py-2 text-3xl text-highlighted decoration-primary decoration-2 underline-offset-8 focus-visible:ring-2 focus-visible:ring-primary aria-[current=page]:underline"
        >
          {{ link.label }}
        </NuxtLink>
      </nav>
    </template>
  </USlideover>
</template>
