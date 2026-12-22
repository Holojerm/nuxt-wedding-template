# `wedding` layer

Wedding websites, one per couple, each on its own hostname, all from one engine. Product:
[`SPEC.md`](SPEC.md). Design: [`DESIGN.md`](DESIGN.md).

```
weddings/            one config per couple + the index  ← per-repo content
shared/utils/        types and pure helpers (name matching, import parser, deadline)
app/router.options.ts  swaps the route table by hostname
app/pages/wedding/   the pages, mounted at / on a wedding host
app/layouts/wedding.vue, app/components/Wedding/, app/assets/css/wedding.css
server/db/schema.ts  wedding_households, wedding_guests, wedding_responses
server/utils/        host → wedding, admin check, guest-list store
server/api/wedding/  lookup, rsvp, manage/*
server/routes/wedding.ics.get.ts
```

## Adding a wedding

1. Copy `weddings/mayatheo.ts` to `weddings/<slug>.ts`, set `slug`, `hosts`, `look` and the
   content, and register it in `weddings/index.ts`.
2. Add the hostname as a custom domain: a `[[routes]]` entry with `custom_domain = true` in
   `wrangler.toml` (the zone must be on the same Cloudflare account). A workers.dev hostname
   needs no route, only an entry in `hosts`.
3. Create the admin token (below).

Locally, the dev server can't answer on the real hostname, so open any page with
`?wedding=<slug>` to pin a wedding for your browser; `?wedding=` clears it. This works only
under `nuxt dev`.

## Choosing a look

`look` is `PRESET_LOOKS.catalogue`, `PRESET_LOOKS.letterpress`, `PRESET_LOOKS.keepsake`, or your
own five choices:

```ts
look: {
  palette: { paper: '#f7f3e8', ink: '#2c2a1f', accent: '#6b2337', trim: '#8f9a63' },
  type: 'italic',
  ornament: 'sprig',
  frame: 'arch',
  layout: 'lush',
},
```

`bun run test` fails if the colors would be hard to read and says which to change. What each
option does: [`DESIGN.md › Looks`](DESIGN.md#looks). A host that stores looks should call
`lookProblems()` before saving one, and can use `describeLook()` to put it in words.

With `layout: 'reel'` the home page opens on a band of photos drifting left to right, with the
`tagline` written large across them and the names beneath, so write the tagline as a short line
to say over photos ("we're getting married"). To choose which photos, give them `reel: true`: they
then scroll in the band and are left out of the venue plates. With none marked, every home page
photo scrolls and stays a plate too. Any shape works (a tall photo booth strip is cropped to its
middle); six is plenty. One photo fills the band and stands still. With no photos the page looks
`formal`.

With `layout: 'cover'` the names sit above the tabs on every page, and the home page is only that
band, the date (or the row below) and an RSVP button. The venue, the schedule and the story (leave `story: []` for none)
move to a page called Wedding Details (`/details`), and `/schedule` redirects there. That page reads like the invitation and shows
one picture, large, above the venue's name: the photo with `tab: 'details'`, else the first drawing,
else the first venue plate. Other plates are not shown in this layout, so give them a tab of their
own or let them scroll in the band. With no photos the line is written on the paper.

`announcement` is an optional second line for that home page: a few words such as "Save the date!",
written under the band in the display face and the accent color. Leave it out and nothing is shown;
the other layouts ignore it.

A line drawing of the venue (dark lines on white or on a transparent background, a PNG for the
latter) goes in `photos` with `drawing: true`. It is set without a frame under the venue's heading,
above the plates (in `cover`, above the venue's name), and printed in the look's ink, so it sits on any paper, dark
paper included. A drawing is never a plate, the photo at the top or in the reel, and the link
preview uses it only when there is no photograph. See [`DESIGN.md › Imagery`](DESIGN.md#imagery).

To open a tab with one of the home page's pictures, give it `tab: 'details'`, `'travel'`, `'nearby'`,
`'registry'` or `'faq'`. It then shows near the top of that page and nowhere else, never in the
reel, framed as the look says or, with `drawing: true`, in the ink. `'details'` is the page with the
schedule, whichever name the layout gives it. A tab has one picture: `bun run test` fails if two name
the same one. A host that stores photos can check them with `photoTabProblems()`, move one with
`withPhotoTab()` (the picture that had the tab goes back to the home page), and list the tabs a site
has, by the names guests see, with `photoTabs()`.

With `layout: 'cover'`, `homeRow: 'what'`, `'when'` or `'where'` stands a picture over that word in a
row under the band, in place of the date, or on Wedding Details (below). One picture is enough for the row to appear, with all three
words. The two lines under each word are made from `title`, `date`, the public `events`, `venue.name`
and `city` (write it "Hudson, New York"), so there is nothing to type. A picture in the row is shown
nowhere else and cannot also have a `tab`; the other layouts ignore `homeRow`. Any shape works. Give
line work `drawing: true`, or its dark lines vanish on dark paper. A host that stores photos has
`photoRowProblems()` to check them and `withPhotoInHomeRow()` to move one, which takes it out of the
reel and off its tab; `withPhotoTab()` takes it out of the row.

`rowPage: 'details'`, beside `photos`, moves that row from the home page to the top of Wedding Details
(leave it out, or `'home'`, for the home page). The home page then shows the date again, and Wedding
Details opens on the row, a line with the address and "About the venue", and the title "Schedule". The
picture with `tab: 'details'` and the venue's name above the schedule are not shown while the row is
there; nothing is removed from the config, so taking the setting out brings them back. It does nothing
until a photo has `homeRow`. `rowPage()` says which page has the row, if there is one.

## Admin access

`/manage` is unlocked by a per-wedding token. Only its SHA-256 is committed. Create a token,
save it in your password manager, and paste the hash into the config's `adminTokenSha256`:

```bash
TOKEN=$(openssl rand -base64 32 | tr '+/' '-_' | tr -d '=') && echo "token: $TOKEN" && printf '%s' "$TOKEN" | shasum -a 256 | cut -d' ' -f1; unset TOKEN
```

Share the token with the couple. To rotate, run it again and replace the hash; every signed-in
device is signed out.

## Email

Confirmations, reply notices and reminders go straight to [Resend](https://resend.com)'s batch
API, sent as the couple (`"Maya & Theo" <address>`) with reply-to set to the wedding's
`rsvp.contactEmail`. Settings, first match wins:

1. `NUXT_WEDDING_EMAIL_API_KEY` and `NUXT_WEDDING_EMAIL_FROM` (the address is taken from
   `Name <address>` or used as is);
2. the host app's `resend.apiKey` and `resend.from` runtime config, if it has them.

With neither, nothing sends and `/manage` says so. Who hears about replies is the config's
`rsvp.notifyEmails`.

## Places: the Nearby and Travel pages

A wedding with a `guide` gets a Nearby page of things to do; every wedding has a Travel page, whose
places to stay are `travel.hotels`. Both list places the same way. Each needs a `name` (a Nearby
place also a `note`, a place to stay an `address`), and can also have:

- `area`: where it is, in a few words ("Oakland, 5 min on foot", "Downtown, 15 min by car"). Give
  a time as the trip really takes, from a maps app's directions, never from a straight line;
- `address` and `url`. On Nearby, an entry with neither an `address` nor a `position` is a note,
  not a place, and gets no Map link. A place to stay's `url` is its "Book a room" link;
- `photo`: the `src` of an entry in `photos`. Give that photo `guideOnly: true` to keep it off
  the home page. Its caption and credit are listed at the foot of the page that shows it;
- `position`: `{ lat, lng }` in decimal degrees, from the place's page on openstreetmap.org or
  the right-click menu of any map site.

### The maps

With a `position` on `venue` and on at least one place, each page can show a map:

```bash
bun run map <slug>
```

This writes `public/weddings/<slug>/nearby-map.svg` and `travel-map.svg`, and `guideMap` and
`travelMap` in `weddings/<slug>.map.ts`; import both into the wedding's config. Run it again after
changing a position. Each map covers its own page's places and the venue, as places to stay are
often farther out than things to do. A place many times farther out than the rest of its page
stays in the list without a pin.

The drawing is made once from OpenStreetMap data in [OpenFreeMap](https://openfreemap.org)'s
vector tiles, which need no account or key, and is served from your own site: a guest's browser
never contacts a map provider. The page prints the credit the data requires; keep it. OpenFreeMap
runs on donations and allows small downloads a person starts (at most 3,000 tiles, 4 at a time,
with a User-Agent of your own); a map here is at most 12 tiles. Set `MAP_USER_AGENT` to name your
site.

A host that keeps weddings elsewhere calls `guideMapBounds()` or `travelMapBounds()`, then
`drawMap()`, when the places are saved, stores the SVG it returns, and puts the rest in `guideMap`
or `travelMap` with the file's path as `src`. When the bounds still equal the stored map's
(`sameBounds()`), the drawing is current. The path has to be on the site's own origin, because
browsers refuse `<use>` from any other.

### The journey

`journey` puts where the couple lived, year by year, on the home page: the stops beside a map on
which the two of them travel as a guest scrolls (DESIGN.md › The journey). Each stop is the years
and where the first of the couple (`couple.first`) was; a `second` place means they lived apart,
and up to three short `lines` are the couple's own words. A town or a neighbourhood, never a street.
With a `position` on `venue` it ends at the wedding. `figures` gives each of them a drawing of their
own (a full-length figure or something small, such as a locket); without one, their initial.
`journeyProblems()` says what stops one from being drawn.

```bash
bun run map <slug> journey
```

This writes `public/weddings/<slug>/journey-map-*.svg` and `journeyMaps` in
`weddings/<slug>.journey-map.ts`; set it as `journey.maps`. The first drawing is the whole route and
the rest are closer ones where stops are near each other. A host that keeps weddings elsewhere
calls `journeyDrawings(journeyToWedding(wedding, '').journey)` for the areas and draws each with
`drawMap(bounds, { userAgent, ...JOURNEY_DRAWING.whole })` for the first and
`JOURNEY_DRAWING.close` for the rest. The
page reads the drawings with `fetch()`, so they too must be on the site's own origin.

## Letters that open later (optional)

Set `letters: { url, opensOn }` in a wedding's file to print cards that ask guests to write
the couple a letter, for example a [Dear Mantel](https://dearmantel.com) write link whose
letters stay sealed until the first anniversary. `/qr-sheet?link=letters` prints the link as a
QR code, nine cards to a page, and a "Letter cards" button appears on `/manage`. The site only
prints the address: it never sees a letter. Paste the whole address, including the part after
the `#`, which the letter service uses to check its own key.

To show the link to guests as well, on the home page and after they reply, set
`letters.showOnSite: true`. Anyone who can open the site can then write a letter.

## Shared host (optional)

By default a wedding is a file in `weddings/` and its hostname picks it. A host app that keeps
weddings elsewhere, or serves many under one hostname (`example.com/<slug>`), sets the wedding
on the request itself, in server middleware that runs before the layer's handlers:

```ts
event.context.wedding = config          // a WeddingConfig from wherever the host keeps them
event.context.weddingBase = '/maya-theo' // the path it is mounted under; omit at the root
event.context.weddingAdmin = true        // only once the host has checked this is the couple
event.context.weddingSignInUrl = '/login' // where /manage sends a couple who is not signed in
```

- The pages then mount under `weddingBase`, and every link and request the layer makes carries
  it (`useWeddingUrl()`). The host must route `<base>/api/wedding/*` and `<base>/wedding.ics` to
  the layer's handlers, for example by stripping the base from the request path after setting
  the context.
- The config is sent to the browser. Leave `adminTokenSha256` empty and `rsvp.notifyEmails`
  out of what you set, unless guests may see them.
- With `weddingAdmin` unset, the admin token still works if the config has a hash.
- Entering a wedding from the host's own pages needs a full page load, not a client-side
  navigation: the route table is chosen when the app starts.

### Editing in place

The text a couple most often rewords (the tagline, announcement, story, event names and
descriptions, travel and registry intros, hotel and Nearby notes, questions and answers) is drawn by
`WeddingStoredText`, which is told where it is kept: `tagline`, `announcement`, `story[0]`,
`events[1].description`, `faq[2].a`, `guide.sections[0].items[3].note`, `travel.hotels[1].note`. By
default it renders the words and nothing else. A host that
lets a couple fix text on the page provides a component to draw it with instead, from its own
layout:

```ts
const editor = shallowRef<Component | null>(null) // null draws the plain words
provide(weddingTextEditor, editor)
```

- The component gets `field` and `text`, the text as it is stored rather than with its links made.
  It is drawn inside the page's own `<p>`, `<li>` or heading, so it must use phrasing elements.
- Who is editing, how a change is saved and what may be typed are the host's. Provide the component
  only to the couple, and load it only for them.
- On a shared host `useWedding()` is reactive in the browser, so setting the saved text on it
  redraws the page.

## Vendoring into another repo

The layer is self-contained, so an existing Nuxt app can serve wedding sites next to its own
pages. Copy everything except `weddings/`, which holds that repo's own couples:

```bash
rsync -a --delete --exclude weddings/ --exclude docs/ --exclude test/ ../nuxt-wedding-template/layers/wedding/ layers/wedding/
```

The host repo must provide:

- `@nuxt/ui`, `@nuxthub/core` (`hub.db: 'sqlite'`), `@nuxt/image` (needed only once a wedding has
  `photos`), `uqr` (QR codes on `/manage`), `drizzle-orm`, `zod`;
- the layer's tables exported from its Drizzle schema, plus a generated migration;
- two server utils with these signatures (this template's are in `server/utils/`):
  - `rateLimit(event, { name, limit, windowSeconds }): Promise<void>` throws 429 when over;
  - `registerPublicApiRoutes(routes): void`, which tells a host with a session gate that the
    wedding API is public; a host without sessions can no-op it;
- `useSeo({ title, titleMode, description, noindex })` in the app.

Engine changes go into [nuxt-wedding-template](https://github.com/Holojerm/nuxt-wedding-template)
first and are copied out, so there is one source of truth.
