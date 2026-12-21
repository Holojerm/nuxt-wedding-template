<script setup lang="ts">
definePageMeta({ layout: 'wedding', colorMode: 'light' })

const wedding = useWedding()

useSeo({
  title: `Registry · ${wedding.title}`,
  titleMode: 'exact',
  description: `Registry for ${wedding.title}.`,
  noindex: true,
})
</script>

<template>
  <section class="wedding-column mx-auto max-w-2xl px-4 py-16 sm:px-6">
    <WeddingHeading :level="1" label="Gifts" title="Registry" />
    <p class="mt-4 text-lg text-toned">
      <WeddingStoredText field="registry.intro" :text="wedding.registry.intro" linked />
    </p>
    <WeddingTabPhoto tab="registry" class="mt-10" />
    <ul v-if="wedding.registry.links.length" class="mt-10 flex flex-col gap-4">
      <li v-for="link in wedding.registry.links" :key="link.url">
        <UButton
          :to="link.url"
          target="_blank"
          size="xl"
          color="neutral"
          variant="outline"
          trailing-icon="i-lucide-external-link"
          block
        >
          {{ link.name }}
        </UButton>
        <p v-if="link.note" class="mt-2 text-sm text-muted"><WeddingText :text="link.note" /></p>
      </li>
    </ul>
  </section>
</template>
