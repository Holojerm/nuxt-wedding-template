<script setup lang="ts">
// "Nearby": what to do around the venue for guests in town for the weekend.
// Only linked when the wedding's config has a `guide`. Guests skim this page,
// so it opens with the map and a way to each section, and every place is a
// short row. The map, photos and `area` are each optional.
definePageMeta({ layout: 'wedding', colorMode: 'light' })

const wedding = useWedding()
if (!wedding.guide) throw createError({ statusCode: 404, message: 'Not found', fatal: true })
const guide = wedding.guide

useSeo({
  title: `Nearby · ${wedding.title}`,
  titleMode: 'exact',
  description: `Things to do near the ${wedding.venue.name}.`,
  noindex: true,
})

const numbered = numberGuide(guide, wedding.guideMap)
const places = numbered.flat()
const map =
  wedding.guideMap && wedding.venue.position && places.some((place) => place.number)
    ? {
        map: wedding.guideMap,
        venue: { name: wedding.venue.name, position: wedding.venue.position },
        places,
      }
    : null

const sections = guide.sections
  .map((section, i) => ({ title: section.title, id: `section-${i + 1}`, places: numbered[i]! }))
  .filter((section) => section.places.length)

const photos = new Map(wedding.photos.map((photo) => [photo.src, photo]))
const photoOf = (src: string | undefined) => (src ? photos.get(src) : undefined)
// Set once at the foot: a credit under each thumbnail would be a wall of text again.
const credits = places.flatMap(({ item, id }) => {
  const photo = photoOf(item.photo)
  return photo && (photo.credit || photo.caption) ? [{ id, name: item.name, photo }] : []
})
const count = (n: number) => `${n} ${n === 1 ? 'place' : 'places'}`
</script>

<template>
  <div class="pt-10 sm:pt-16">
    <header
      class="mx-auto grid max-w-(--ui-container) gap-8 px-4 pb-10 sm:px-6"
      :class="{ 'lg:grid-cols-2 lg:gap-12': map }"
    >
      <div>
        <WeddingOrnament class="mb-5" />
        <WeddingLabel :text="wedding.city" />
        <h1 class="mt-3 text-6xl text-highlighted">Nearby</h1>
        <p v-if="guide.intro" class="mt-4 max-w-2xl text-lg text-toned">
          <WeddingStoredText field="guide.intro" :text="guide.intro" />
        </p>
        <nav v-if="sections.length > 1" aria-label="On this page" class="mt-6">
          <ul class="flex flex-wrap gap-2">
            <li v-for="section in sections" :key="section.id">
              <a
                :href="`#${section.id}`"
                class="inline-flex min-h-11 items-center gap-2 rounded-md border border-default px-3.5 py-1.5 text-highlighted hover:bg-elevated focus-visible:ring-2 focus-visible:ring-primary"
              >
                {{ section.title }}
                <span class="text-sm tabular-nums text-muted" aria-hidden="true">{{
                  section.places.length
                }}</span>
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <WeddingNearbyMap v-if="map" v-bind="map" />
    </header>

    <section
      v-for="(section, i) in sections"
      :id="section.id"
      :key="section.id"
      :aria-labelledby="`${section.id}-title`"
      class="border-t border-muted"
      :class="{ 'bg-muted': i % 2 === 0 }"
    >
      <div class="mx-auto max-w-(--ui-container) px-4 pt-10 pb-6 sm:px-6">
        <WeddingLabel :number="i + 1" :text="count(section.places.length)" />
        <h2 :id="`${section.id}-title`" class="mt-2 text-4xl text-highlighted">
          {{ section.title }}
        </h2>
        <ul class="mt-5 grid gap-x-12 md:grid-cols-2">
          <WeddingGuidePlace
            v-for="place in section.places"
            :key="place.id"
            :entry="place"
            :photo="photoOf(place.item.photo)"
            :city="wedding.city"
          />
        </ul>
      </div>
    </section>

    <section
      v-if="credits.length"
      aria-labelledby="photo-notes"
      class="border-t border-muted"
      :class="{ 'bg-muted': sections.length % 2 === 0 }"
    >
      <div class="mx-auto max-w-(--ui-container) px-4 py-10 sm:px-6">
        <h2 id="photo-notes" class="text-2xl text-highlighted">About the photos</h2>
        <ul class="mt-3 grid gap-x-12 gap-y-2 text-sm text-muted md:grid-cols-2">
          <li v-for="{ id, name, photo } in credits" :key="id" class="wrap-anywhere">
            <span class="text-default">{{ name }}.</span>
            <WeddingText :text="photo.caption" />{{ ' ' }}
            <WeddingCredit v-if="photo.credit" :credit="photo.credit" />
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>
