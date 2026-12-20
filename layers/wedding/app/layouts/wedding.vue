<script setup lang="ts">
// The shell for every wedding page: the couple's look on <html>, a quiet
// header that stays put so RSVP is always one tap away, and a draft ribbon
// (which scrolls off) while the config still holds placeholder copy. Words wrap
// anywhere they must (`wrap-break-word`), so a long name or venue on a small
// phone breaks instead of making the whole page scroll sideways.
const wedding = useWedding()
const url = useWeddingUrl()

useHead({
  htmlAttrs: {
    lang: 'en',
    'data-wedding-palette': typeof wedding.look.palette === 'string' ? wedding.look.palette : 'custom',
    'data-wedding-type': wedding.look.type,
    'data-wedding-ornament': wedding.look.ornament,
    'data-wedding-frame': wedding.look.frame,
    'data-wedding-layout': wedding.look.layout,
  },
  // Hex colors the engine printed itself, never text from the config.
  style: [{ key: 'wedding-look', innerHTML: lookCss(wedding.look) }],
})

// The link preview a guest sees when the site is texted to them. Pages call
// the host app's useSeo(), which brands og:* with the app; these win over it.
// Cropped to 1200x630 at the edge (needs Image Transformations on the zone).
const origin = useRequestURL().origin
const shareSrc = wedding.shareImage ?? homePhotos(wedding)[0]?.src
const shareImage = shareSrc
  ? `${origin}/cdn-cgi/image/width=1200,height=630,fit=cover,format=jpeg,quality=85${shareSrc}`
  : undefined
useSeoMeta(
  {
    ogSiteName: wedding.title,
    ogUrl: `${origin}${useRoute().path}`,
    ogImage: shareImage,
    ogImageWidth: shareImage ? 1200 : undefined,
    ogImageHeight: shareImage ? 630 : undefined,
    ogImageAlt: shareImage ? `${wedding.title} ${atVenue(wedding.venue.name)}` : undefined,
    twitterImage: shareImage,
  },
  { tagPriority: 'high' },
)

const links = [
  { label: 'Schedule', to: '/schedule' },
  { label: 'Travel', to: '/travel' },
  ...(wedding.guide ? [{ label: 'Nearby', to: '/guide' }] : []),
  { label: 'Registry', to: '/registry' },
  { label: 'FAQ', to: '/faq' },
].map((link) => ({ ...link, to: url(link.to) }))

const menuOpen = ref(false)
const route = useRoute()
watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  },
)

// A long pair of names takes two lines of the fixed-height header, so it is set smaller.
const longTitle = wedding.title.length > 16
// An ampersand in the title is its own span, so a script that draws a poor one can borrow the sans's.
const titleParts = computed(() => wedding.title.split('&'))

const dateLine = computed(() => (wedding.date ? formatPlainDate(wedding.date) : 'Date to come'))
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-default text-default wrap-break-word">
    <!-- Moving between pages changes no focus, so this reads the new page's title out. -->
    <NuxtRouteAnnouncer />
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-elevated focus:px-4 focus:py-2 focus:text-highlighted focus:ring-2 focus:ring-primary"
    >
      Skip to content
    </a>

    <p
      v-if="wedding.placeholders.length"
      class="bg-inverted px-4 py-2 text-center text-xs uppercase tracking-widest text-inverted print:hidden"
    >
      Draft · some details below are placeholders
    </p>

    <!-- Only the header sticks. Its height is --ui-header-height, which wedding.css
         also uses to keep jump targets clear of it; z-40 sits under overlays and the skip link. -->
    <header class="sticky top-0 z-40 border-b border-muted bg-default print:hidden">
      <div
        class="mx-auto flex h-(--ui-header-height) max-w-(--ui-container) items-center justify-between gap-4 px-4 sm:px-6"
      >
        <NuxtLink
          :to="url('/')"
          class="wedding-display line-clamp-2 min-w-0 rounded-sm leading-tight text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
          :class="longTitle ? 'wedding-wordmark text-xl lg:text-2xl' : 'text-2xl'"
          :style="{ '--wedding-longest': longestWord(wedding.title) }"
        >
          <template v-for="(part, i) in titleParts" :key="i"
            ><span v-if="i" class="wedding-amp">&amp;</span>{{ part }}</template
          >
        </NuxtLink>

        <nav aria-label="Wedding" class="hidden shrink-0 items-center gap-4 md:flex lg:gap-6">
          <NuxtLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="min-touch inline-flex items-center justify-center rounded-sm py-1 text-sm uppercase tracking-widest text-muted decoration-primary underline-offset-8 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary aria-[current=page]:text-highlighted aria-[current=page]:underline"
          >
            {{ link.label }}
          </NuxtLink>
          <UButton :to="url('/rsvp')" size="md" class="min-touch justify-center px-4">RSVP</UButton>
        </nav>

        <div class="flex shrink-0 items-center gap-2 md:hidden">
          <UButton :to="url('/rsvp')" size="md" class="min-touch justify-center px-4">RSVP</UButton>
          <USlideover v-model:open="menuOpen" title="Menu" side="right">
            <UButton
              icon="i-lucide-menu"
              color="neutral"
              variant="ghost"
              size="lg"
              class="min-touch"
              aria-label="Open menu"
            />
            <template #body>
              <nav aria-label="Wedding" class="flex flex-col gap-2">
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
        </div>
      </div>
    </header>

    <!-- tabindex="-1" so the skip link moves focus here, not only the scroll
         position; without it the next Tab lands back in the header. No ring: only the
         skip link ever focuses `main`, and a ring around the whole page reads as a bug.
         design-check-ignore (a marker for hosts that lint for removed outlines) -->
    <main id="main" tabindex="-1" class="flex-1 focus:outline-none">
      <slot />
    </main>

    <footer
      class="wedding-footer border-t border-muted print:hidden"
      :class="{ 'wedding-field': wedding.look.layout === 'lush' }"
    >
      <div
        class="mx-auto flex max-w-(--ui-container) flex-col items-center gap-2 px-4 py-12 text-center sm:px-6"
      >
        <WeddingOrnament class="mb-4" />
        <p class="wedding-display text-3xl text-highlighted">
          <template v-for="(part, i) in titleParts" :key="i"
            ><span v-if="i" class="wedding-amp">&amp;</span>{{ part }}</template
          >
        </p>
        <p class="wedding-caps text-sm uppercase tracking-widest text-muted">
          {{ dateLine }} · {{ wedding.venue.name }}
        </p>
        <p class="text-sm text-muted">
          Questions?
          <a
            :href="`mailto:${wedding.rsvp.contactEmail}`"
            class="rounded-sm underline underline-offset-4 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
            >{{ wedding.rsvp.contactEmail }}</a
          >
        </p>
        <p v-if="wedding.footerLinks?.length" class="flex flex-wrap justify-center gap-4 text-sm">
          <a
            v-for="link in wedding.footerLinks"
            :key="link.url"
            :href="link.url"
            class="rounded-sm text-muted underline underline-offset-4 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
            >{{ link.label }}</a
          >
        </p>
      </div>
    </footer>
  </div>
</template>
