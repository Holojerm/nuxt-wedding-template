<script setup lang="ts">
import type { WeddingConfig } from '../../../shared/utils/wedding-types'

// The `cover` layout's header: the names on a row of their own, a hairline, and
// the tabs centred underneath. Only the tabs stick. The header is `contents` so
// that their bar sticks within the page, not within the header.
defineProps<{ wedding: WeddingConfig; links: { label: string; to: string }[] }>()
const url = useWeddingUrl()
</script>

<template>
  <header class="contents print:hidden">
    <div class="border-b border-muted px-5 py-4 text-center sm:py-7">
      <NuxtLink
        :to="url('/')"
        class="wedding-display wedding-title rounded-sm text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
        :style="{
          '--wedding-title-chars': wedding.title.length,
          '--wedding-longest': longestWord(wedding.title),
        }"
      >
        {{ wedding.title }}
      </NuxtLink>
    </div>

    <div class="sticky top-0 z-40 border-b border-muted bg-default">
      <nav
        aria-label="Wedding"
        class="wedding-tabs hidden h-(--ui-header-height) items-center justify-center gap-6 px-6 md:flex lg:gap-9"
      >
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="min-touch inline-flex items-center justify-center rounded-sm py-1 text-sm whitespace-nowrap uppercase tracking-widest text-highlighted decoration-primary underline-offset-8 hover:underline focus-visible:ring-2 focus-visible:ring-primary aria-[current=page]:underline"
        >
          {{ link.label }}
        </NuxtLink>
        <UButton
          :to="url('/rsvp')"
          size="md"
          class="min-touch justify-center px-5 uppercase tracking-widest"
          >RSVP</UButton
        >
      </nav>

      <div
        class="wedding-tabs flex h-(--ui-header-height) items-center justify-center gap-4 px-4 md:hidden"
      >
        <WeddingMenu :links="links">
          <UButton
            icon="i-lucide-menu"
            color="neutral"
            variant="ghost"
            size="md"
            class="min-touch -ms-4 px-4 uppercase tracking-widest"
            >Menu</UButton
          >
        </WeddingMenu>
        <UButton
          :to="url('/rsvp')"
          size="md"
          class="min-touch justify-center px-5 uppercase tracking-widest"
          >RSVP</UButton
        >
      </div>
    </div>
  </header>
</template>
