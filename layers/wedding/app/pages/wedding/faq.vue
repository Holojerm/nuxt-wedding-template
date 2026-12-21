<script setup lang="ts">
definePageMeta({ layout: 'wedding', colorMode: 'light' })

const wedding = useWedding()

useSeo({
  title: `FAQ · ${wedding.title}`,
  titleMode: 'exact',
  description: `Questions and answers for ${wedding.title}'s guests.`,
  noindex: true,
})
</script>

<template>
  <section class="wedding-column mx-auto max-w-2xl px-4 py-16 sm:px-6">
    <WeddingHeading :level="1" label="Questions" title="FAQ" />
    <WeddingTabPhoto tab="faq" class="mt-10" />
    <!-- Plain headings and paragraphs rather than an accordion: every answer is
         findable with the browser's own search, and nothing hides behind a tap. -->
    <div class="mt-10 flex flex-col">
      <div v-for="(item, i) in wedding.faq" :key="i" class="border-b border-muted py-6">
        <h2 class="text-3xl text-highlighted">
          <WeddingStoredText :field="`faq[${i}].q`" :text="item.q" />
        </h2>
        <p class="mt-2 text-lg leading-relaxed">
          <WeddingStoredText :field="`faq[${i}].a`" :text="item.a" linked />
        </p>
      </div>
    </div>
    <p class="mt-10 text-muted">
      Something else?
      <a
        :href="`mailto:${wedding.rsvp.contactEmail}`"
        class="rounded-sm underline underline-offset-4 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
        >Email us</a
      >.
    </p>
  </section>
</template>
