<script setup lang="ts">
// The couple's story, on the home page. The `cover` layout's is InvitationStory.vue, on Details.
defineProps<{ story: string[]; number: number }>()
</script>

<template>
  <section aria-labelledby="story" class="wedding-column mx-auto max-w-2xl px-4 sm:px-6">
    <WeddingHeading id="story" :number="number" label="The story" title="How we got here" />
    <div class="mt-6 flex flex-col gap-4 text-lg leading-relaxed text-default">
      <p v-for="(paragraph, i) in story" :key="i">
        <WeddingStoredText :field="`story[${i}]`" :text="paragraph" linked />
      </p>
    </div>
  </section>
</template>
