<script setup lang="ts">
// The couple's story as the last part of the `cover` layout's Details page.
// Story.vue is the other layouts' home page section.
defineProps<{ story: string[] }>()
</script>

<template>
  <section aria-labelledby="story">
    <h2 id="story" class="text-4xl text-highlighted">How we got here</h2>
    <div class="mt-5 flex flex-col gap-4 leading-relaxed text-pretty">
      <p v-for="(paragraph, i) in story" :key="i">
        <WeddingStoredText :field="`story[${i}]`" :text="paragraph" linked />
      </p>
    </div>
  </section>
</template>
