# Wedding sites — design system

The visual contract for every wedding site the `wedding` layer serves. One system, one
look per couple. A host app's own design system does not apply on a
wedding host: the wedding layout swaps the tokens out from under NuxtUI, so components are the
same and only the values change.

Research behind the decisions: [`docs/research.md`](docs/research.md) (cited below as R1–R12,
its numbered takeaways).

**Where the tokens live:** `app/assets/css/wedding.css`, compiled by hand from this file. Every
rule there is scoped to a `data-wedding-*` attribute on `<html>`, which only
`app/layouts/wedding.vue` sets. A couple's own colors are derived in
`shared/utils/wedding-look.ts` instead. Change a value here first, then in the code.

---

## Principles

1. **Logistics first, romance second.** Every page answers a guest's question: when, where, what
   to wear, how to reply, where to sleep. Decoration never sits between a guest and those answers
   (R8).
2. **Editorial, not template.** A strong serif display face, a plain face for details, generous
   white space, one voice. No script fonts, no stock florals, no confetti (R10). A look may carry
   one ornament, drawn by the engine in one color.
3. **Built for the oldest guest on the smallest phone.** 18px body, 44px+ targets, big two-choice
   buttons, visible labels, plain-language errors. If it works for a grandparent on an iPhone SE,
   it works for everyone (R7).
4. **The couple's taste, the engine's craft.** A couple chooses from ranges; the engine does the
   spacing, the shades and the sums, so no combination it accepts looks broken or is hard to read.
5. **The venue is the motif.** Each preset borrows from its real venue, lightly. Labels and
   numbering, not illustrations (R11, R12).
6. **Quiet by default.** No ads, no countdown animations, no autoplaying music, no parallax. The
   only motion is NuxtUI's own (focus, hover and the menu sliding in, R9) and the `reel` and `cover`
   layouts' band of photos, which a couple chooses, drifts slowly and pauses at a tap, and the
   journey's map (The journey), which a couple also chooses and which moves only as far as the guest
   scrolls. All of it stops under `prefers-reduced-motion`.

---

## Looks

A wedding's `look` is five choices and nothing else. `shared/utils/wedding-look.ts` holds the
types, what each choice does in words (`LOOK_CHOICES`), the validator (`lookProblems`) and the
CSS (`lookCss`). Nothing a couple types reaches a stylesheet: colors are parsed to numbers and
printed back as hex, and the rest are keys.

| Choice | Options | Where it is drawn |
| --- | --- | --- |
| `palette` | `brick`, `ink-blue`, or four hex colors | `wedding.css` for the named two, `lookCss()` for the rest |
| `type` | `bookish` `stationery` `italic` `marquee` `poster` `plain` `handwritten` `engraved` | `wedding.css` › Type |
| `ornament` | `none` `rules` `sprig` `deco` `scallop` `stars` `waves` `ribbon` | `components/Wedding/Ornament.vue`; `ribbon` in `RibbonFrame.vue` |
| `frame` | `mat` `plain` `arch` `print` | `wedding.css` › Photo frames |
| `layout` | `formal` `relaxed` `spare` `lush` `reel` `cover` | `components/Wedding/Hero.vue`, `Reel.vue`, `Cover.vue`, `CoverHeader.vue` and `wedding.css` › Layout |

Five well-made choices beat twenty knobs. Corners come with the type, card tints with the trim,
and spacing with the layout, so there is no radius, opacity or padding to get wrong. Before adding
an option, check that it makes a page a guest would not mistake for one of the others.

### Palette

A couple gives four colors with fixed jobs.

| Color | Job | Rule |
| --- | --- | --- |
| `paper` | the page; light, colored or dark | not a middle tone: some ink must reach 7:1 on it |
| `ink` | all text | ≥ 7:1 on the paper |
| `accent` | buttons, links, the "and", the `lush` blocks | ≥ 4.5:1 on the paper and on a card |
| `trim` | ornament, frames, card tints | visibly different from the paper |

The trim is what lets a couple have blush, champagne or gold, none of which can carry words on
ivory. It is never used for text: the small labels take a shade of the same hue moved until it
reads. Everything else (cards, borders, secondary text, alerts) is mixed from the four and
measured, so each text pair clears AA in any palette the validator accepts.
`test/wedding-look.test.ts` holds that over 6,000 random palettes. A refusal says which color,
why, the measured ratio and the nearest color that passes.

Dark paper is allowed. Those pages set `color-scheme: dark` and print dark on white.

### Type

Eight voices cut from six families (Cormorant Garamond, Jost, Fraunces, Figtree, Pinyon Script,
Libre Baskerville), and a font of one character, the script's "&".
Each family adds about 12 KB of `@font-face` rules to every page of every wedding, so a new one has
to earn its place over another cut of these. Pinyon Script earned it: no cut of the others reads as
a script, and couples ask for one. It is Nicole Fally's, under the SIL Open Font License 1.1, and
`@nuxt/fonts` self-hosts it from Google Fonts like the rest. The "&" costs a 1 KB
file and one rule, and is fetched only where one is drawn.

| Voice | Display | Body | Radius |
| --- | --- | --- | --- |
| `bookish` | Cormorant Garamond 500 | Jost | 0.125rem |
| `stationery` | Fraunces 400 | Figtree | 0.375rem |
| `italic` | Cormorant Garamond 500 italic | Figtree | 0.5rem |
| `marquee` | Jost 400, capitals, tracked 0.14em | Jost | 0 |
| `poster` | Fraunces 700, tracked −0.03em | Figtree | 0.75rem |
| `plain` | Figtree 500, tracked −0.035em | Figtree | 0.25rem |
| `handwritten` | Pinyon Script 400, leading 1.3, with its own "&" | Figtree | 0.5rem |
| `engraved` | as `handwritten` | Libre Baskerville | 0.5rem |

The last six set their own display sizes. In every voice the couple's longest name caps the size of
the names, so "Christopher" fits a phone, and section headings do the same for a venue's name.

`handwritten` is a display face only: the names, `h1`–`h3`, `.wedding-display` and the wordmark.
Labels, dates, addresses, buttons and body copy stay in Figtree, because a script set small or in
capitals stops being readable. Pinyon is a formal English roundhand: one weight, no italic (it is
slanted already), hairline thin strokes, a lowercase a third of its size, capitals and ascenders
0.86em above the baseline and tails 0.38em below. So the voice turns off faux bold and italic
(`font-synthesis`), sets every display size larger than the other voices' (`text-2xl` is
1.875rem), headings at a 1.3 leading and the names at 1.2 (1.15 in `spare`). In the header it sets a
1.4 leading inside the two-line clip with room for the J's swash. Two lines fit only up to 1.375rem,
so no title is larger than that until 64rem, where it has a line to itself; none is under 1.25rem,
where the hairlines break up. Over the `reel` band the photos are darkened by 60% rather than 50%,
for the hairlines. The value keeps its name, `handwritten`, as sites store it.

`engraved` is the same script with Libre Baskerville for everything else: a printed invitation, where
`handwritten` with its plain sans is a note. A couple asked for the face by name, for their tabs in
small, spaced capitals, and that is why it is here; Cormorant Garamond's capitals are too thin at that
size and Fraunces is too soft. It sets the labels, dates, buttons and running text as well as the
tabs, because the script, a serif and a sans on one page read as three systems. Its letters are broad,
so in the `cover` layout's tabs they are 0.8125rem, tracked 0.12em. In the phone's menu, which is
those tabs, it takes the place of the script. It is the Libre Baskerville Project's, under the SIL
Open Font License 1.1.

The script's "&" is not Pinyon's, which reads as a cross with a loop, but EB Garamond's upright roman,
the classic shape (Georg Duffner and Octavio Pardo, also under the SIL Open Font License 1.1). It is
0.66 of the script's size, about the height of its lowercase, and leaned 22° to its slant about the
baseline, so it stays level between two ordinary word spaces. The face's own italic "&" is a
different, flourished shape. Between the names it takes their ink rather than the accent, as on an
engraved card; anywhere else it is the color of the words around it.

Size and lean are drawn into the font, `app/assets/fonts/ampersand.woff2`, which stands before Pinyon
in the script's `font-family`. So every "&" in the script is this one, a couple's own words included
("Dinner & dancing", a venue's name, the invitation line), with no markup. The template's
`scripts/ampersand.py` draws the file.

### Layout

Every layout but `cover` says the same things at the top of the home page: names, invitation line, date and
place, countdown, reply. They come in that order in every layout but `reel`, which says the
invitation line first, on its photos, and the rest in that order beneath; in all of them the date,
place and reply follow the names, so a guest always finds them in the same place. `formal` centres
them like an invitation, `relaxed` sets them beside the first photo, `spare` hangs them from the
left, `lush` sets them on a field of the accent, and `reel` opens on a band of the couple's photos
with the invitation line written across it.

`reel` rules:

- **The band:** one row of photos from edge to edge, under the header, at least `clamp(17rem,
  52svh, 38rem)` tall (about half the first screen on a phone or a computer), and taller when a
  long line on a narrow phone needs it, so no word is ever cut off. The photos stand side by
  side at the band's height with nothing between or around them, and are cut off at both edges
  of the screen as they pass. The look's frame dresses the plates below, never the band.
- **The line:** the `tagline`, in the display face, white, centred straight on the photos. No
  panel or box: the whole band is darkened evenly by 50% black (60% under the `handwritten`
  script's hairlines), so white over the brightest photo is still 3.9:1, past the 3:1 large type needs, and a soft shadow lifts it further. It is set as
  large as two lines of it allow, between `text-2xl` (`text-3xl` from 40rem) and `text-6xl`
  (`text-8xl`), balanced over the lines it takes; a long line wraps and gets smaller. The couple
  edits it in place like any stored text.
- **Beneath:** the names (the `h1`, one line where they fit, at `text-5xl`, `text-6xl` from
  40rem), date and place, countdown and reply, centred and compact, so the band and the RSVP
  button share the first screen. No ornament or label.
- **Which photos:** those marked `reel: true`, or every home page photo when none is, never a
  drawing (Imagery). Marked
  photos (a photo booth strip, say) are kept off the venue plates while the layout is `reel`, so
  the band is where they are shown properly and its first pass carries their alt text; unmarked
  ones are still plates below, which carry it, and the band is hidden from screen readers.
  On the `cover` there are no plates, so the band always carries the alt text.
  Repeats are always hidden. One photo fills the band and stands still. With no photo at all the
  top is drawn as `formal`.
- **Motion:** CSS only. One pass is the photos repeated to at least twelve tiles, each at least a
  tenth of the window wide, so a pass is wider than any window; it is drawn twice, and the track
  slides by half its width, left to right, a band height every 9 s (about 50px a second), so the
  loop has no seam and no script runs it. A small pause button in the band's lower right corner
  stops it (WCAG 2.2.2). Under `prefers-reduced-motion` it is a still row and the button is gone.
  In print the photos and the darkening are gone and the line is printed as words.
- **Shape:** each tile keeps its photo's own shape, held between 3:4 and 3:2, and is sized before
  the photo arrives (no layout shift); the photo is cropped to it with `object-fit: cover`, never
  stretched, so a tall booth strip shows its middle. The first four load at once, as the band is
  the first thing on the page; the rest are lazy.
- Below the top the page is `formal`.

`cover` changes three things together, for a couple who want a front door and not a summary:

- **Header:** the names centred on a row of their own, a hairline, and the tabs centred beneath. The
  names are one step under a page title (`text-4xl`, `text-5xl` from 40rem), on one line wherever
  that keeps them at 1.5rem or more, else balanced over the lines they need; nothing is clipped. Only
  the tabs stick (`--ui-header-height` is 3.5rem), so the names scroll away. Below `md` the tabs are
  a Menu button and RSVP, centred, as six tabs do not fit a phone and a row that scrolls would hide
  RSVP.
- **Home page:** the reel's band with the invitation line (47% of the screen rather than 52%, for the
  taller header), then the announcement, if there is one (below), then the date, or What, When and Where (below) in its place, and one RSVP button, or
  "RSVPs have closed · Email us" after the deadline, then the journey if the couple gave one (The journey), below the
  first screen. Nothing else: no venue, countdown, calendar button, deadline nudge or Today. The names
  are in the header just above, so the `<h1>` is only for screen readers and for print. The footer is
  the contact line and the site's links, as its names and date would repeat the page. The band's
  photos are chosen as for `reel`. With none, the line is written in the ink on the paper, under the
  look's ornament.
- **The announcement:** `announcement`, an optional second line such as "Save the date!", centred
  between the band (or the line on the paper) and the date or row, in the display face and the accent.
  It is `text-4xl`, `text-6xl` from 40rem, and a long one shrinks as the invitation line does, to
  `text-2xl` (`text-3xl`) at least. It stands 2.5rem under the band (3.25rem from 40rem), and what
  follows keeps its own space. Without one there is nothing and no gap: it is never filled in for a
  couple. It prints, and is edited in place like any stored text. Only this layout has it, as the
  others already say more under the photos.
- **What, When and Where** (`WeddingHomeRow`): three columns under the band, or at the top of Details, each a picture the couple
  gave it (Imagery › Row pictures), its word in the display face and the accent at `text-5xl`, a line in
  small spaced capitals and a line in the running face at `text-lg`. It shows as soon as one word has a
  picture; the others keep their word and lines, which reads as a caption either side rather than a gap.
  - **The lines come from the site's facts**, so there is nothing to type or to fall out of date. What:
    "The wedding of" and the names as the header has them. When: the day's public events ("Ceremony &
    brunch") and the date; for several days "The weekend" or "The celebrations" (`scheduleLabel()`) and
    "June 11–13, 2027"; and "The day" for one day of more than three events or 40 letters. Where: the
    venue's name and `city` as it is written, never a town guessed from the address.
  - **From 48rem** the columns stand side by side, the pictures on one line and the words level under
    them. Below it they are stacked and centred, the pictures at most 10rem tall, a little over one
    phone screen in all. It prints side by side, with smaller pictures.
  - **It is on one page at a time**, the home page unless the couple move it to Details (`rowPage: 'details'`;
    Details, below). It is one setting for the row and not a mark on each picture, so its three can never be
    split between two pages. The home page then has its date line back, as with no row. The setting makes
    no row by itself: that still takes a picture over one word.
  - In `engraved` its "&"s take the script's shape, at 1.2 times the size of the words around them;
    Baskerville's own is a second kind of "&" beside the names'.
- **Details** (`/details`; its tab and document title say "Wedding Details") takes the Schedule tab's place and holds what the home page left out, set
  down the centre line like the invitation. It opens straight on the venue: no page title, label or
  jump links. In order:
  1. Today, on the days of the wedding only.
  2. One picture, large: the one given the page (Imagery › Tab pictures), else the first drawing, else
     the first plate. With none, the page opens on the venue's name. No other plate is shown here.
  3. The venue's name (the `<h1>`), its address as a map link, and "About the venue".
  4. The divider (Motifs).
  5. The schedule: each day once, in small spaced capitals, then its events, each a start time in the
     same capitals, its name in the display face at `text-4xl`, and its note in italics. No boxes, tints
     or side rules. The place is left out when it is the venue above; a room of it is named alone, and a
     place elsewhere is one small line that opens the maps app. Dress, if given, is a line like it. Its
     heading, "Schedule", is only for screen readers. With the `ribbon` ornament, 5 and 6 are inside
     the ribbon frame (Motifs), the heading too where it shows.
  6. RSVP and Add to calendar, in capitals like the tabs, then one quiet line: "Invited to something not
     listed here? It will be on your RSVP." It is on every site, because shown only where there are
     private events it would tell the guests who are not invited to them.
  7. The divider and the story, if there is one, then the letters card, both centred too.

  **With What, When and Where on it**, the page opens on that row, across the page up to 72rem, in place of
  2 to 4: Where already names the venue, and a second picture of it would say it twice. Then:
  - One quiet line, `text-sm` and muted: the address as a map link and "About the venue", if the couple gave
    them, side by side where they fit. Guests still need the way there.
  - "Schedule" as a visible `<h2>` in the display face and the ink, `text-4xl`, and 1.1 times `text-5xl` from
    48rem, so it stands a little over the row's words. The rest is as in 5 to 7.
  - The `<h1>` is "Wedding Details", only for screen readers, as no name on the page heads all of it.
  - A picture given the page (`tab: 'details'`) is kept but shown nowhere until the row leaves: it does not
    turn up on the home page or in the reel.

  `/schedule` redirects to it, and in every other layout `/details` redirects to `/schedule`, so no
  shared link breaks when a couple changes their look either way.
- **No section numbers** on any page (`numbersSections()`). A label keeps its words ("6 places").

### Presets

Three finished looks, exported as `PRESET_LOOKS`.

- **`catalogue`**: `brick`, `bookish`, no ornament, `mat`, `formal`. Drawn for a neo-Georgian museum
  in red brick with marble trim, facing a formal garden. Reads like a museum's own exhibition
  catalogue: ivory stock, black label type, brick-red rules, nearly square corners like a mat
  board. Jost is in the Futura family, contemporary with the building.
- **`letterpress`**: `ink-blue`, `stationery`, no ornament, `mat`, `formal`. For a wedding whose
  venue isn't chosen yet, or doesn't suggest a palette: cream card stock, ink blue, sage.
- **`keepsake`**: `ink-blue`, `handwritten`, no ornament, `print`, `reel`. A band of the couple's
  photos drifting past like a photo booth strip, with the invitation written across it in a
  formal script, the names in the same hand beneath, and the venue photos below as slightly tilted prints. The sample
  wedding uses it.

Their palettes are hand-tuned OKLCH ramps rather than derived ones:

| Palette | `primary` | `secondary` | `neutral` |
| --- | --- | --- | --- |
| `brick` | brick, hue 35 | park green, 155 | marble to label black, 60–85 |
| `ink-blue` | ink blue, 255 | sage, 135 | cream to blue-black, 90 → 260 |

### Examples

Six more, to show the range. Each is one `look` on the sample wedding.

| | Palette (paper, ink, accent, trim) | Type | Ornament | Frame | Layout |
| --- | --- | --- | --- | --- | --- |
| [Midnight](../../docs/looks/midnight.jpg) | `#131d33` `#f4ecdc` `#d9b46a` `#b98f45` | marquee | deco | plain | formal |
| [Orchard](../../docs/looks/orchard.jpg) | `#f7f3e8` `#2c2a1f` `#6b2337` `#8f9a63` | italic | sprig | arch | lush |
| [Seaside](../../docs/looks/seaside.jpg) | `#fdf6ec` `#23333d` `#b5432a` `#6fb0ad` | poster | waves | print | relaxed |
| [City hall](../../docs/looks/cityhall.jpg) | `#f3f3f1` `#111212` `#1f3fd0` `#8a8d91` | plain | none | plain | spare |
| [Sunny](../../docs/looks/sunny.jpg) | `#f9d9c9` `#4a1526` `#a11f3f` `#e8963f` | poster | scallop | arch | lush |
| [Engraved](../../docs/looks/engraved.jpg) | `#f9f4e9` `#2c2621` `#9a4a1e` `#b98f45` | engraved | none | print | cover |

---

## Color

How the two named palettes map to NuxtUI's variables. A couple's own colors fill the same
variables by measurement instead (Looks › Palette):

| Variable | Shade | Why |
| --- | --- | --- |
| `--ui-bg` | neutral-50 | paper, never white |
| `--ui-bg-elevated`, `--ui-bg-muted` | neutral-100 | event cards and bands |
| `--ui-border` | neutral-300 | rules read at arm's length |
| `--ui-text` | neutral-800 | body text, ≈11:1 on paper |
| `--ui-text-muted` | neutral-600 | secondary text, ≥5.5:1 |
| `--ui-text-highlighted` | neutral-950 | names and headings |
| `--ui-primary` | primary-700 | buttons, rules, the "and"; white on it ≥7:1 |
| `--ui-secondary` | secondary-700 | wall-label eyebrows |

Use only semantic utilities in wedding components (`text-muted`, `bg-elevated`,
`border-primary`), never raw palette classes, so a look reaches every component.
Colors are defined in OKLCH, which keeps lightness steps even across hues and is the space
Tailwind v4's own palette uses.

### Color mode

**One mode.** Every wedding page declares `colorMode: 'light'` and ignores the guest's setting.
Invitations are paper, and a site that changed with the phone would read like a different event.
A couple may choose dark paper; then it is dark for everyone. It also halves the contrast surface to
verify. There is no color-mode toggle.

---

## Typography

| Step | Use | Size (at the 18px root) |
| --- | --- | --- |
| `text-8xl` / `text-6xl` | couple's names, home hero (desktop / mobile) | 6rem / 3.75rem |
| `text-6xl` | page `<h1>` | 3.75rem |
| `text-5xl`, `text-4xl` | section headings | 3rem, 2.25rem |
| `text-3xl` | event names, FAQ questions | 1.875rem |
| `text-lg` | lead paragraphs, FAQ answers, RSVP questions | 1.125rem |
| base | body | 1rem = **18px** |
| `text-sm` | captions, secondary detail | 0.875rem |
| `text-xs` uppercase `tracking-[0.2em]` | wall-label eyebrows only | 0.75rem |

- The wedding root sets `font-size: 112.5%`, so every rem-based NuxtUI size scales up with it
  (R7). Never set body text below `text-sm`.
- `h1`–`h3` and `.wedding-display` use the display face; everything else uses the sans.
- One `<h1>` per page.
- Uppercase is reserved for labels and the nav. Never set a sentence in caps.

---

## Layout

- Reading column `max-w-2xl` for content pages; `max-w-(--ui-container)` (64rem) for the
  header, footer, home bands and `/manage`.
- Side gutter `px-4`, `sm:px-6`. Sections breathe: `py-16` for pages, `py-20`–`py-28` for the
  home hero.
- Mobile first. The header collapses to the title, an RSVP button and a menu button below `md`.
  **RSVP is always visible in the header at every width.**
- The header is sticky, so the menu and RSVP stay one tap away on a long page. Only the header:
  the draft ribbon above it, and anything a host app adds around it, scrolls away, because a phone
  has no room for a second fixed bar. It is opaque paper with the rule beneath, never translucent.
- Its height is fixed at `--ui-header-height` (4rem, so 72px), which `wedding.css` also uses to
  keep a jump target clear of it. Names over 16 characters are set one step smaller and may take
  two lines; the header never grows.
  The `cover` layout's header is its own (Looks › Layout).
- The current page is marked in the nav by a `primary` underline as well as darker text.

---

## Motifs

Used sparingly. Each one has a job beyond decoration.

- **Wall label** (`WeddingLabel`): a small uppercase eyebrow, optionally numbered like a
  catalogue plate (`No. 02 — The weekend`), in every layout but `cover`. It marks sections and is
  decorative; the real heading always follows it. The schedule's label comes from its public events'
  dates (`scheduleLabel()`): "The day", "The weekend" for several days with a Saturday or Sunday
  among them, and "The celebrations" for several without.
- **Event placard** (`WeddingEventCard`): an event set out in a museum label's order —
  title, time, place, dress, note — on an elevated card (R12). `formal` gives it a 2px primary
  rule on the left, `relaxed` rounds it, `spare` leaves one line, `lush` frames it.
- **Ornament** (`WeddingOrnament`): at the head of the home page, each section and the footer.
  `ribbon` draws none of these marks (`hasOrnamentMark()`), so a couple who want the frame below get
  nothing else; there the Details divider is the hairlines and diamond.
- **Ribbon frame** (`WeddingRibbonFrame`, the `ribbon` ornament): a hand-drawn ribbon tied in a bow at the
  top centre, around the Schedule on the `cover` layout's Details page, heading included. Elsewhere, and in
  every other layout, `ribbon` is the same as `none`.
  - **Drawn, not stretched.** `shared/utils/wedding-ribbon.ts` draws it for the section's measured size: two
    edge lines of one ribbon that turns over about once a wave, gentle waves on each side recounted to a
    whole number for its length, rounded corners and the bow at a fixed size, so nothing distorts at any
    width or height. A small fixed unsteadiness makes it read as pen on paper. Nothing random: one size is
    always the same drawing.
  - **Color:** the accent, as no other ornament is. It is a decoration a couple asked for to sit with their
    accent words and buttons, and the accent reads on any paper the validator accepts, dark included. The
    knot is filled with the paper.
  - **Room:** `.wedding-ribboned` is at most 36rem wide and padded 116px at the top (the bow and its tails),
    28px at the sides (48px from 40rem) and 44px at the foot, so no word or button touches the line. The
    line stays inside the box, which a test holds, so it adds no sideways scroll at 320px.
  - It is `aria-hidden` and changes no heading or reading order. It appears once the box is measured;
    its room is there before, so nothing moves. In print it is left off with its padding, as it was
    measured for the screen.
- **Divider** (`WeddingDivider`): between the parts of the `cover` layout's Details page. It is the
  look's ornament, or two hairlines and a small diamond in the trim where the look has none.
- **Draft ribbon**: an inverted bar at the very top while the wedding's `placeholders` list is
  non-empty, so nobody mistakes placeholder copy for the real date.

---

## Components

NuxtUI first. Wedding-specific components live in
`app/components/Wedding/`.

| Need | Use |
| --- | --- |
| Primary action (RSVP, send) | `UButton size="xl"` solid primary |
| Secondary action (calendar, travel) | `UButton` `color="neutral" variant="outline"` |
| Yes/no per event | two `UButton size="xl" block` side by side, `aria-pressed`, labeled "Joyfully accepts" / "Regretfully declines" — never a checkbox or a small radio (R7) |
| Meal choice | `URadioGroup variant="table" size="xl"` (full-width rows) |
| Text entry | `UFormField` with a visible label + `UInput size="xl"` |
| Errors | `UAlert color="error" role="alert"` with one plain sentence that names the fix |
| Mobile menu | `USlideover side="right"` with links in the display face |

FAQ answers are plain headings and paragraphs, not an accordion, so browser search finds
every answer.

---

## Accessibility

The baseline applies on every page (AA contrast, a visible focus ring,
`alt` on images, `aria-label` on icon-only buttons, `min-touch` on them, `min-h-dvh`). On top
of it:

- 18px base font; tap targets are `size="xl"` (≥44px) everywhere a guest taps.
- Every RSVP question is a `role="group"` labeled by the question text.
- Validation runs on submit and reports the *first* unanswered question by name ("Please choose
  a meal for Sam Lee at Dinner & dancing"), not a field-by-field red wash.
- The skip link moves focus into `main`, not only the scroll position.
- A form that swaps its steps in place moves focus to the first line of the new step
  (`useStepFocus()`), and `NuxtRouteAnnouncer` in the layout reads out each page's title.
- No page scrolls sideways at 320px, whatever the couple's names or venue: their names and
  the venue are set smaller to fit (`wedding-names`, `wedding-fit`), and any other long word breaks.
- Nothing moves on its own except the `reel` and `cover` layouts' band of photos, which pauses at a tap and never
  moves under `prefers-reduced-motion`. The journey's map moves only with the guest's own scrolling, and under
  `prefers-reduced-motion` stands still.
- What a picture shows is also words on the page: the journey's map is hidden from screen readers because its
  stops are an ordered list that reads on its own.
- A guest never sees a raw error. `guestErrorMessage()` passes on a sentence the API wrote for
  them and replaces everything else.
- After submitting, the page reads every answer back so mistakes are caught before the day
  (R7's review step).

---

## Imagery

- Photos are optional; every page has to work with none.
- **Venue plates** (`WeddingPlate`): up to three photographs on the home page under "The venue",
  one wide plate and then two side by side. `relaxed` and `lush` set the first at the top of the
  page instead. The `mat` frame is a 1px border and padding on `bg-elevated` and is numbered in
  Roman numerals ("Plate II"). Each is captioned in the wall-label voice:
  one factual sentence, never a superlative.
- **Sources:** the couple's own photos, or freely licensed ones (Wikimedia Commons CC BY / CC
  BY-SA / public domain) with the credit the license requires printed under the caption, linked
  to the source and the license and marked "cropped" when it is. Never the venue's own marketing
  photography or anything found through an image search.
- **Tasteful means:** daylight or warm interior light, architecture over crowds, no exhibit
  banners, vehicles, signage or people in focus. Crop them out rather than settle.
- **Delivery:** commit one high-resolution master per photo (≤2400px wide, JPEG q85) to
  `public/weddings/<slug>/` and render it with `<NuxtImg>`, which uses Cloudflare's edge to cut
  1x/2x renditions per breakpoint and serve AVIF or WebP. This needs Image Transformations
  turned on for the zone, and a custom domain: workers.dev has no image resizing, so the
  template serves the masters as they are until you switch `image.provider` to `cloudflare` in
  `nuxt.config.ts`. The first plate is
  lazy-loaded like the rest, since it sits below the fold.
- **Reel photos** (`reel`) drift across the band at the top in the `reel` and `cover` layouts (Looks ›
  Layout), at the band's height and cropped to a shape between 3:4 and 3:2; any shape works.
- **Drawings** (`drawing`): a line drawing of the venue, dark lines on white or on a transparent
  background. It is set on the paper under the venue's heading, above the plates, the same in
  every layout but `cover`, whose Details page opens on one picture (Looks › Layout): centred, up to
  `max-w-3xl` wide, with no border, tilt or shadow whatever the
  frame, and its caption (if any) centred beneath. It is printed in the look's ink: drawn on white,
  the ink laid over with `lighten` so only the lines take it, and the whole multiplied onto the
  paper, so a white background vanishes and a transparent one shows the paper. On dark paper it
  is inverted, `darken`ed to the ink and `screen`ed on, so its lines are light; it prints dark on
  white like the rest of the page. A drawing is never a plate, the photo at the top or in the
  reel, and the link preview takes one only when there is no photograph. It is for line work: a
  colour painting would come out washed toward the ink.
- **Tab pictures** (`tab`): a home page picture that opens Details, Travel, Nearby, Registry or FAQ
  instead, one a tab. It comes right under the page's title, before the intro, which can run to a
  dozen lines on a phone (on the `cover` layout's Details, which has no title, it comes first). It is
  never cropped, and is centred with its caption beneath, or hung from the left in `spare`. A
  photograph wears the look's frame, with no plate number; a `drawing` is set on the paper in the
  ink, as above.
  - **In `cover` it is large**: 38rem wide, or the page less its margins on a phone, and at most 72% of
    the screen tall (16 to 38rem). On Travel and Nearby the title and the picture stand above the two
    columns, over the intro and the map, and from `lg` the title is centred over the picture.
  - **In the other layouts it is small**: at most 28% of the screen tall (10 to 18rem), so the words
    start on a phone's first screen. On Travel the venue card then goes under the map from `lg`, so
    the two columns stay even.
  - It is shown there and nowhere else: not on the home page, not under "The venue", and not in the
    reel, whatever else it is marked. The link preview does not change.
  - While What, When and Where lead `cover`'s Details, the picture given that page is not shown (Looks ›
    Layout).
  - `details` is the page with the schedule, so it is Schedule in every layout but `cover`, and a
    picture stays put when the couple change their look.
  - No picture is lost to a mistake: if the tab does not exist (Nearby with no guide) or another
    picture already opens it, it stays on the home page.
  - It prints, up to 12rem tall, as the venue's pictures do.
- **Row pictures** (`homeRow`): a picture over What, When or Where in the `cover` layout, one a word, on
  whichever page the row is.
  - Never cropped, and no frame, tilt or shadow in any look. At most 13rem tall, 10rem on a phone, and a
    wide one lower, so a portrait, a square and a landscape cover about as much paper; all three stand
    on the same line.
  - A `drawing` is printed in the look's ink as above, so its dark lines turn light on dark paper. A
    picture not marked as one keeps its own colours, on any paper: mark line work as a drawing.
  - Its description is the alt text. Its caption is not printed, as the word and its lines are there; a
    `credit` is, under the lines.
  - It is shown there and nowhere else, like a tab picture, and cannot be both. The link preview does
    not change. The other layouts have no row, so there the picture keeps its usual place.
- **Place photos** (`guideOnly`) illustrate a place on the Nearby or Travel page: a square
  thumbnail, cropped to its center, beside the place's name. The same sources and credit rules apply, with captions
  and credits listed once at the foot of the page instead of under each thumbnail.
- No map embeds: they need third-party frames the CSP refuses, they send guests' addresses to a map
  company, and they're slow. Every address links to the phone's maps app, and the Nearby and
  Travel pages have drawings of our own (below).

---

## The Nearby page

Guests skim it on a phone, often standing outside. It has to work for three places or sixty, and
with no photos or map, since most couples start with neither.

- **Opening:** the title, the intro, then a link to each section with its count. The map sits
  under them on a phone and beside them from `lg`.
- **Sections** alternate between paper and `bg-muted` bands across the full width, so the page has
  landmarks even when every place looks alike. Places run in two columns from `md`.
- **`area`** is one free line, a town, a distance or both, because that is how a guest sorts a list
  of places. There is no `kind` field: the section's title already says it.

## The Travel page

The same pattern for the three questions a guest brings: where is it, where do I sleep, how do I
get there. It reads whole with no map, photos or `area`, as most couples start with none.

- **Opening:** the title, the intro, links to the two sections, then the venue card (name, address,
  Open in Maps, About the venue). With a map, the card carries the venue's heart, and the map of
  the venue and the places to stay sits beside it from `lg`, or above it when a picture opens the
  page in a layout other than `cover` (Imagery › Tab pictures).
- **Where to stay** comes first, right under the map its pins point to: numbered place rows, with
  "Book a room" for the `url`.
- **Getting there** stays words, one bordered line each, two columns from `md`. A station or an
  airport is usually an hour off the map, so it is not a pin.

## A place

`WeddingPlaceRow`, on both pages, is one short row: number, name (`text-2xl`), `area` in
`secondary`, two lines of the note, then Map and the `url` as 44px targets. "More" opens the rest
of the note and the address; the clipped text is still in the page, so browser search finds it.

- Without an `area`, the address takes its line, in `muted`, so a row always says where it is.
- **Map** shows only on an entry with an `address` or a `position`. One with neither is a note
  ("Sunset"), not a place.

## The maps

`WeddingPlaceMap` is a picture with links on it, 4:3, not a map to pan. It answers "which of
these are near each other, and near the venue?"; directions are the maps app's job. Each page has
its own drawing of its own places, so a hotel downtown does not shrink the Nearby map's streets.

- **Drawing:** shapes only, in an SVG of ours. The page colors them from the look: woods and parks
  in `secondary` at 15%, water in `--ui-border`, roads in `--ui-bg-accented` by width. It follows
  any theme without being redrawn.
- **Pins** are `primary` discs numbered as the list is. Pins that would overlap become one that
  opens a list of its places. The venue is an inverted disc with a heart, and nothing covers it.
- **Names** of towns and water are set at 11px as texture, and the towns beside a pin are placed
  first. A name that does not fit is dropped. They are hidden from screen readers, as every place
  has its `area` in the list.
- **Credit:** "© OpenMapTiles, data from OpenStreetMap", linked, always visible under the map. The
  data's licenses require it.

---

## The journey

`WeddingJourney` (`journey` in the content): where the couple lived, year by year, as a chronology
beside a drawn map on which the two of them travel as the guest scrolls. It is opt-in, and a site
without it is unchanged. Every word in it is the couple's or the site's: places, years and up to
three short lines a stop. It is never filled in for a couple.

- **Where:** on the home page under everything else; on the `cover` layout, under the RSVP button,
  so the first screen is unchanged. Heading "How we got here", in the display face.
- **The stops** are an `<ol>`: the years in small spaced capitals, the place in the display face at
  `text-4xl`, and the couple's lines in the running face at `text-lg`. A stop apart names both places,
  each with its person's name in small capitals. They read as plain text with no script, and a screen
  reader hears "2016–2019. Maya in State College. Theo in Cleveland." The stop being read is full
  ink and the others are 35%; its words hold in place while it is read.
- **The last stop is the wedding**, when the venue has a position: the date as the page writes it, the
  venue's name and `city`, marked on the map by a small heart in the accent. These are the site's own
  facts, so there is nothing to type.
- **Layout:** from 48rem the stops are the left two fifths and the map the right three, held in view
  beside them. Below 48rem the map is held under the header at 42% of the screen and the stops pass
  beneath it, fading into the paper. No sideways scroll at 320px.
- **The map** is drawn on a canvas from the engine's own drawings (The maps), in pencil: shores twice,
  a hair apart, in the ink at 55% and 20%, water hatched in screen space, rivers at 40%. The whole route
  has shores and rivers only, and no pond small enough to be a speck; a closer drawing, for stops near
  each other, adds highways at 6%. The view eases from one stop to the next, out over both and in again.
  On a phone its foot fades into the paper; from 48rem all four edges do.
- **The two of them** are the couple's own drawings, one each (`figures`): a full-length figure stands 84px
  (58px on a phone) and anything squarer, such as a locket, 48px (38px). Without one, a 2rem disc with
  their initial, in the accent and the trim. In one place they stand side by side, overlapping a little.
- **Moves** are dotted lines in the accent along a gentle arc. Only the latest is strong; older ones fade
  to 22%, so the map never carries more than one strong line. **Apart**, the second visits the first and
  goes home, then the first visits the second, each leaving a short dashed trail in the trim that
  follows them back. A stop apart is twice as long to scroll through, for the visits.
- **Motion** is tied to the scroll position and runs both ways; nothing moves by itself. Under
  `prefers-reduced-motion` the map stands still with the whole route, every place named and every
  move drawn, and nothing is held in view. In print the map is left out.
- **Speed:** the stops are in the first HTML. The map's script and drawings load only when the
  section is a screen away, from the site's own origin, and redraw the map only when the view
  changes; the figures are lazy.
- **Credit:** "© OpenMapTiles, data from OpenStreetMap" under the map, as on the other maps.

---

## Links out

- An address is always a map link, built by `mapsLink()`, `eventMapsLink()`, `venueMapsLink()` or
  `placeMapsLink()` in `shared/utils/wedding-links.ts`. Never build a maps URL in a component.
- Wherever the venue appears with its details, so does a link to `venue.url`: on its name at a
  glance and on any event held there (`isAtVenue()`), or as "About the venue" under a heading.
- Text the couple writes goes through `WeddingText`, which links the `https://` addresses in it
  and shows a long one as its host. It renders text only, so nothing typed can become HTML.
  On the pages it is reached through `WeddingStoredText` (README.md › Editing in place), which also
  draws the stored text that has no links in it.
- All three use `WeddingOutsideLink`: underlined in the color of the text around it, opening in a
  new tab.

---

## Voice

Warm, brief and specific. "Please arrive by 5:00 pm. The ceremony starts on time." beats "We
can't wait to celebrate with you!". Use the traditional phrasing in exactly two places, where
guests expect it: "request the pleasure of your company" and "joyfully accepts / regretfully
declines".
