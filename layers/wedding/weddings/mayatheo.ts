import { PRESET_LOOKS } from '../shared/utils/wedding-look'
import type { WeddingConfig } from '../shared/utils/wedding-types'
import { journeyMaps } from './mayatheo.journey-map'
import { guideMap, travelMap } from './mayatheo.map'

// The sample wedding: a fictional couple at a real, public venue. Copy this
// file to start your own, then delete it. Anything you list in `placeholders`
// shows on /manage and puts a "draft" ribbon on the public pages until the
// list is empty.
export const mayatheo: WeddingConfig = {
  slug: 'mayatheo',
  // Every hostname that should serve this wedding: your custom domain, and the
  // workers.dev address if you use it. The second entry is the public demo.
  hosts: ['mayatheo.example.com', 'nuxt-wedding-template.jeremy-ettlinger.workers.dev'],
  couple: { first: 'Maya', second: 'Theo' },
  title: 'Maya & Theo',
  look: PRESET_LOOKS.keepsake,
  date: '2027-06-12',
  timeZone: 'America/New_York',
  city: 'Pittsburgh',
  venue: {
    name: 'Phipps Conservatory',
    address: '1 Schenley Drive, Pittsburgh, PA 15213',
    mapsUrl: 'https://maps.google.com/?q=Phipps+Conservatory,+1+Schenley+Drive,+Pittsburgh',
    url: 'https://www.phipps.conservatory.org',
    position: { lat: 40.43895, lng: -79.94771 },
  },
  tagline: 'Request the pleasure of your company under glass, at the edge of Schenley Park.',
  story: [
    'Maya and Theo met in a community garden plot neither of them was any good at keeping. Seven summers and one surviving fig tree later, Theo proposed on the bench beside it.',
    'This is where the long version goes: how you met, the first apartment, the proposal. Two or three short paragraphs read best on a phone.',
  ],
  // Where they lived, year by year: a town or a neighbourhood, never a street.
  // `bun run map mayatheo journey` draws the map behind it.
  journey: {
    stops: [
      { years: '2015', first: { name: 'Erie', position: { lat: 42.12922, lng: -80.08506 } } },
      {
        years: '2016–2019',
        first: { name: 'State College', position: { lat: 40.79339, lng: -77.86 } },
        second: { name: 'Cleveland', position: { lat: 41.4993, lng: -81.69436 } },
        lines: ['Maya: architecture', 'Theo: nursing school'],
      },
      {
        years: '2019–2024',
        first: { name: 'Lawrenceville', position: { lat: 40.46733, lng: -79.96072 } },
      },
      {
        years: '2024',
        first: { name: 'Squirrel Hill', position: { lat: 40.43391, lng: -79.92303 } },
      },
    ],
    maps: journeyMaps,
  },
  events: [
    {
      id: 'welcome',
      name: 'Welcome drinks',
      startsAt: '2027-06-11T19:00:00-04:00',
      endsAt: '2027-06-11T22:00:00-04:00',
      venue: 'The Porch at Schenley',
      address: '221 Schenley Drive, Pittsburgh',
      dress: 'Come as you are',
      description: 'An easy evening for everyone in town early.',
      isPublic: true,
    },
    {
      id: 'ceremony',
      name: 'Ceremony',
      startsAt: '2027-06-12T17:30:00-04:00',
      endsAt: '2027-06-12T18:00:00-04:00',
      venue: 'Phipps Conservatory, Broderie Room',
      address: '1 Schenley Drive, Pittsburgh',
      dress: 'Garden formal',
      description: 'Please arrive by 5:00 pm. The ceremony starts on time.',
      isPublic: true,
    },
    {
      id: 'reception',
      name: 'Dinner & dancing',
      startsAt: '2027-06-12T18:00:00-04:00',
      endsAt: '2027-06-12T23:00:00-04:00',
      venue: 'Phipps Conservatory, Palm Court',
      address: '1 Schenley Drive, Pittsburgh',
      dress: 'Garden formal',
      description: 'Cocktails among the palms, then dinner and dancing.',
      meals: ['Beef', 'Fish', 'Vegetarian'],
      isPublic: true,
    },
    {
      id: 'brunch',
      name: 'Farewell brunch',
      startsAt: '2027-06-13T10:30:00-04:00',
      endsAt: '2027-06-13T13:00:00-04:00',
      venue: 'To be announced',
      address: 'Oakland, Pittsburgh',
      description: 'One more round of coffee before everyone heads home.',
      // A private event: only households invited to it on /manage ever see it.
      isPublic: false,
    },
  ],
  travel: {
    intro:
      'The conservatory sits at the entrance to Schenley Park in Oakland, about fifteen minutes from downtown. Leave extra time on a Saturday evening.',
    hotels: [
      {
        name: 'The Oaklander Hotel',
        area: 'North Oakland, 15 min on foot',
        address: '5130 Bigelow Boulevard',
        note: 'The closest hotel to the conservatory, a walk through the university to the park.',
        photo: '/weddings/mayatheo/oaklander-hotel.jpg',
        position: { lat: 40.44514, lng: -79.95489 },
      },
      {
        name: 'Kimpton Hotel Monaco',
        area: 'Downtown, 15 min by car',
        address: '620 William Penn Place',
        note: 'For a weekend in the city as well: the rivers and the restaurants are a short walk away.',
        position: { lat: 40.44137, lng: -79.99628 },
      },
    ],
    gettingThere: [
      'Bus: the 61 and 71 lines run from downtown to Forbes Avenue in Oakland, a 10-minute walk away. Times are at https://www.rideprt.org.',
      'Car: there is metered parking along Schenley Drive. A cab or car service is easiest on the night.',
      'Airport: Pittsburgh International is about 35 minutes by car.',
    ],
  },
  registry: {
    intro: 'Your presence is the gift. For those who have asked, registry links will appear here.',
    links: [],
  },
  faq: [
    {
      q: 'What should I wear?',
      a: 'Garden formal: a suit or a dress you can dance in. The glasshouse stays warm, and the paths are brick, so mind your heels.',
    },
    {
      q: 'Can I bring a guest?',
      a: 'Your invitation lists everyone it includes. If it says "and guest", you can add their name when you RSVP.',
    },
    {
      q: 'Are children invited?',
      a: 'We love your kids, and this is an adults-only evening, except for children named on the invitation.',
    },
    {
      q: 'Is the venue accessible?',
      a: 'Yes. Every room is step-free. Tell us on your RSVP if you need anything else.',
    },
    {
      q: 'Can I take photos?',
      a: 'Please keep phones away during the ceremony. After that, take all the pictures you like.',
    },
    {
      q: 'When do I need to RSVP by?',
      a: 'By the date on the RSVP page. You can change your answer any time before then.',
    },
  ],
  // Freely licensed photographs from Wikimedia Commons, scaled down. Each
  // license requires the credit the plate prints. Replace them with your own.
  photos: [
    {
      src: '/weddings/mayatheo/broderie.jpg',
      width: 1920,
      height: 1282,
      alt: 'A formal knot garden of clipped hedges and red flowers under a curved glass roof, ringed by trellis',
      caption: 'The Broderie Room, a parterre garden under glass, where the ceremony will be.',
      credit: {
        author: 'Dllu',
        license: 'CC BY-SA 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Phipps_Conservatory_Parterre_de_Broderie.jpg',
        note: 'scaled down',
      },
    },
    {
      src: '/weddings/mayatheo/palm-court.jpg',
      width: 1920,
      height: 1282,
      alt: 'Tall palms rising to a glass roof at dusk, around a planted bed with a harp at its center',
      caption: 'The Palm Court, the oldest room in the glasshouse of 1893.',
      credit: {
        author: 'Dllu',
        license: 'CC BY-SA 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Phipps_Conservatory_winter_2015_Palm_Court.jpg',
        note: 'scaled down',
      },
    },
    {
      src: '/weddings/mayatheo/sunken-garden.jpg',
      width: 1920,
      height: 1272,
      alt: 'A round brick planter of yellow flowers around a stone fountain, under a long arched glass roof',
      caption: 'The Sunken Garden, a few steps down from the Palm Court.',
      credit: {
        author: 'Dllu',
        license: 'CC BY-SA 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Phipps_Conservatory_Sunken_Garden_fall_2015.jpg',
        note: 'scaled down',
      },
    },
    // A line drawing on a transparent background: set on the paper in the look's ink.
    {
      src: '/weddings/mayatheo/glasshouse-drawing.png',
      width: 1920,
      height: 936,
      alt: 'A line drawing of a glasshouse: a glass dome over an arched door, between two long glass wings',
      caption: 'The glasshouse from Schenley Drive, as it is drawn on our invitations.',
      drawing: true,
    },
    // For the Nearby and Travel pages only.
    {
      src: '/weddings/mayatheo/schenley-park.jpg',
      width: 960,
      height: 720,
      alt: 'A low bridge of rough dark stone over a stream, among trees in full leaf',
      caption: 'One of the stone bridges in Panther Hollow.',
      credit: {
        author: 'HoboJones',
        license: 'CC BY-SA 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Cobblestone_Bridge_in_Schenley_Park_Pittsburgh.jpg',
        note: 'scaled down',
      },
      guideOnly: true,
    },
    {
      src: '/weddings/mayatheo/cathedral-of-learning.jpg',
      width: 960,
      height: 1280,
      alt: 'A tall, stepped limestone tower above trees, against a clear blue sky',
      caption: 'The tower from its lawn.',
      credit: {
        author: 'Alex Liivet',
        license: 'CC0',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Cathedral_of_Learning_(30242122757).jpg',
        note: 'scaled down',
      },
      guideOnly: true,
    },
    {
      src: '/weddings/mayatheo/oaklander-hotel.jpg',
      width: 960,
      height: 1280,
      alt: 'A tall hotel of pale stone and dark glass against an evening sky, with a glass canopy over its door',
      caption: 'The Oaklander, on Bigelow Boulevard.',
      credit: {
        author: 'Varun Punnam',
        license: 'CC BY-SA 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        sourceUrl:
          'https://commons.wikimedia.org/wiki/File:Pittsburgh_Oaklander_Hotel_Autograph_Collection.jpg',
        note: 'scaled down',
      },
      guideOnly: true,
    },
  ],
  // The sights are real; the places to eat are made up.
  guide: {
    intro:
      'Oakland is Pittsburgh’s museum and university district. Most of this is a walk from the conservatory.',
    sections: [
      {
        title: 'Next door',
        items: [
          {
            name: 'Schenley Park',
            area: 'Starts at the back door',
            note: 'Four hundred acres of trails and overlooks. The loop around Panther Hollow takes about forty minutes, and the path down to the lake is steep in places, so wear real shoes.',
            photo: '/weddings/mayatheo/schenley-park.jpg',
            position: { lat: 40.4344, lng: -79.9428 },
          },
          {
            name: 'Schenley Plaza',
            area: '8 min on foot',
            note: 'A lawn, a carousel and food stands.',
            address: '4100 Forbes Avenue',
            position: { lat: 40.44267, lng: -79.95257 },
          },
        ],
      },
      {
        title: 'Museums and sights',
        items: [
          {
            name: 'Carnegie Museums of Art and Natural History',
            area: '10 min on foot',
            note: 'Two museums under one roof, one ticket for both. Plan on a whole morning, and start with the dinosaurs if you have children with you.',
            address: '4400 Forbes Avenue',
            url: 'https://carnegiemuseums.org',
            position: { lat: 40.44361, lng: -79.95 },
          },
          {
            name: 'Cathedral of Learning',
            area: '12 min on foot',
            note: 'A 42-story Gothic tower. The Nationality Rooms on the first floor are worth the detour.',
            address: '4200 Fifth Avenue',
            photo: '/weddings/mayatheo/cathedral-of-learning.jpg',
            position: { lat: 40.44417, lng: -79.95306 },
          },
        ],
      },
      {
        title: 'Coffee and dinner',
        items: [
          {
            name: 'Fern & Kettle',
            area: 'Central Oakland',
            note: 'Coffee and a proper breakfast from seven. Cash only.',
            position: { lat: 40.4392, lng: -79.9558 },
          },
          {
            name: 'The Long Table',
            area: 'South Oakland',
            note: 'One room, shared tables and a short menu that changes every week. They take bookings a month ahead and fill up on Fridays, so call early if you are coming as a group.',
            position: { lat: 40.4352, lng: -79.9549 },
          },
          {
            name: 'Marigold Counter',
            area: 'North Oakland',
            note: 'Late-night noodles, open after the dancing ends.',
            position: { lat: 40.4462, lng: -79.9479 },
          },
        ],
      },
      {
        title: 'Across town',
        items: [
          {
            name: 'Duquesne Incline',
            area: '20 min by car',
            note: 'A cable car from 1877 up to the best view of the rivers. Go at dusk.',
            address: '1197 West Carson Street',
            url: 'https://www.duquesneincline.org',
            position: { lat: 40.43917, lng: -80.01806 },
          },
          {
            name: 'National Aviary',
            area: 'North Side, 20 min by car',
            note: 'Penguins, parrots and a room where the birds fly over your head.',
            address: '700 Arch Street',
            url: 'https://www.aviary.org',
            position: { lat: 40.4533, lng: -80.01 },
          },
        ],
      },
    ],
  },
  guideMap,
  travelMap,
  rsvp: {
    deadline: '2027-04-30',
    contactEmail: 'hello@mayatheo.example.com',
    notifyEmails: [],
  },
  // Empty keeps /manage locked. README.md › Admin access creates a token.
  adminTokenSha256: '',
  placeholders: [],
}
