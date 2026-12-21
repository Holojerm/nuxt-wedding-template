<script setup lang="ts">
// The `cover` layout's one page of facts, set down the centre like the
// invitation: the venue, the schedule, and everything else its home page leaves
// out. It opens straight on the venue, whose name is the <h1>, with no title of
// its own. In the other layouts this address redirects to /schedule
// (app/router.options.ts). DESIGN.md › Looks › Layout.
definePageMeta({ layout: 'wedding', colorMode: 'light' })

const wedding = useWedding()
const now = useWeddingNow()

useSeo({
  title: `${schedulePage(wedding).label} · ${wedding.title}`,
  titleMode: 'exact',
  description: `The venue and the schedule for ${wedding.title}.`,
  noindex: true,
})
</script>

<template>
  <div>
    <WeddingToday :wedding="wedding" :now="now" />

    <div
      class="wedding-invitation mx-auto flex max-w-3xl flex-col gap-10 px-4 pt-8 pb-20 text-center sm:px-6 sm:pt-10"
    >
      <WeddingInvitationVenue :wedding="wedding" />
      <WeddingDivider />
      <WeddingInvitationSchedule :wedding="wedding" />
      <template v-if="wedding.story.length">
        <WeddingDivider />
        <WeddingInvitationStory :story="wedding.story" class="mx-auto max-w-xl" />
      </template>
      <WeddingLettersCard
        v-if="wedding.letters?.showOnSite"
        class="mx-auto w-full max-w-xl"
        :url="wedding.letters.url"
        :opens-on="wedding.letters.opensOn"
      />
    </div>
  </div>
</template>
