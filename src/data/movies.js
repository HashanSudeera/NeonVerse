export const SEAT_TIERS = {
  front: {
    key: 'front',
    name: 'Front Immersion',
    rows: ['A', 'B', 'C', 'D', 'E'],
    price: 1400,
    badgeColor: '#38bdf8',
  },
  prime: {
    key: 'prime',
    name: 'IMAX Prime',
    rows: ['F', 'G', 'H', 'I'],
    price: 2000,
    badgeColor: '#22d3ee',
  },
  vip: {
    key: 'vip',
    name: 'VIP Balcony',
    rows: ['J', 'K', 'L', 'M'],
    price: 2200,
    badgeColor: '#a855f7',
  },
};

export const CONVENIENCE_FEE_PER_SEAT = 150;
export const MAX_SEATS_PER_BOOKING = 8;

export function formatCurrency(amount, showDecimals = true) {
  return `LKR ${Number(amount).toLocaleString('en-US', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  })}`;
}

export function getTierForRow(row) {
  if (SEAT_TIERS.front.rows.includes(row)) return SEAT_TIERS.front;
  if (SEAT_TIERS.prime.rows.includes(row)) return SEAT_TIERS.prime;
  return SEAT_TIERS.vip;
}

export function parseSeatName(seatName) {
  const match = /^Seat_([A-Z])(\d+)$/.exec(seatName);
  if (!match) return null;
  const row = match[1];
  const number = Number(match[2]);
  const tier = getTierForRow(row);
  return {
    id: seatName,
    label: `${row}${number}`,
    row,
    number,
    tierKey: tier.key,
    tierName: tier.name,
    price: tier.price,
  };
}

function buildShowDates() {
  const weekdays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const base = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return {
      key: `${yyyy}-${mm}-${dd}`,
      dayNum: dd,
      weekday: weekdays[d.getDay()],
      fullLabel: d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
    };
  });
}

export const SHOW_DATES = buildShowDates();

const GOLD_HALL_THEME = {
  ambientColor: '#fcd34d',
  ambientIntensity: 0.52,
  hemiSkyColor: '#fbbf24',
  hemiGroundColor: '#1a1104',
  dirColor: '#fde68a',
  downlightColor: '#f59e0b',
  downlightIntensity: 20,
  backLightColor: '#d97706',
  backLightIntensity: 22,
  screenLightIntensity: 46,
  ledCoreColor: '#fef08a',
  ledCoreEmissive: '#f59e0b',
  ledCoreIntensity: 3.3,
  ledGlowColor: '#fbbf24',
  ledGlowEmissive: '#d97706',
  ledGlowIntensity: 1.85,
  ceilingEmissive: '#fde68a',
  ceilingIntensity: 2.5,
  fogColor: '#0e0903',
};

export const MOVIES = [
  {
    id: 'the-odyssey',
    title: 'The Odyssey',
    description: 'Christopher Nolan • IMAX 70mm • Mythic Action Epic',
    format: 'IMAX 70mm Film',
    director: 'Christopher Nolan',
    genre: 'Mythic Action Epic',
    synopsis:
      'Homer’s mythic Greek epic brought to the screen by Christopher Nolan, following Odysseus on his perilous voyage home after the Trojan War.',
    posterImage: '/TheOddesy/TheOdyssey_poster.jpg',
    screenSlides: [
      '/TheOddesy/screen%201.jpeg',
      '/TheOddesy/screen%202.jpg',
      '/TheOddesy/screen%203.jpg',
      '/TheOddesy/screen%204.jpg',
    ],
    posterCode: 'TO',
    posterGradient: 'from-amber-500 via-orange-700 to-stone-950',
    screenAccent: '#fbbf24',
    hallTheme: GOLD_HALL_THEME,
    showtimes: ['10:00 AM', '12:45 PM', '7:00 PM'],
  },
  {
    id: 'dune-part-3',
    title: 'Dune: Part Three',
    description: 'Denis Villeneuve • Filmed for IMAX • Sci-Fi Epic',
    format: 'Filmed for IMAX',
    director: 'Denis Villeneuve',
    genre: 'Sci-Fi Epic',
    synopsis:
      'The epic conclusion to the Dune saga, filmed for IMAX with monumental desert scale and immersive spatial sound.',
    posterImage: '/DunePart3/Dune%20part3%20poster.jpg',
    screenSlides: [
      '/DunePart3/Screen1.jpg',
      '/DunePart3/Screen2.jpg',
      '/DunePart3/Screen3.jpg',
    ],
    posterCode: 'D3',
    posterGradient: 'from-amber-400 via-yellow-700 to-stone-950',
    screenAccent: '#fbbf24',
    hallTheme: GOLD_HALL_THEME,
    showtimes: ['11:15 AM', '3:30 PM', '8:15 PM'],
  },
  {
    id: 'avengers-doomsday',
    title: 'Avengers: Doomsday',
    description: 'Russo Brothers • Marvel Studios • IMAX 3D',
    format: 'IMAX 3D',
    director: 'Anthony & Joe Russo',
    genre: 'Superhero Sci-Fi Action',
    synopsis:
      'Doctor Doom emerges as the Multiverse faces its ultimate reckoning in Marvel Studios’ Avengers: Doomsday.',
    posterImage: '/AvengersDoomsday/poster.jpg',
    screenSlides: [
      '/AvengersDoomsday/Screen1.jpg',
      '/AvengersDoomsday/Screen2.jpg',
      '/AvengersDoomsday/Screen3.jpg',
    ],
    posterCode: 'AD',
    posterGradient: 'from-emerald-500 via-green-800 to-slate-950',
    screenAccent: '#22c55e',
    hallTheme: {
      ambientColor: '#4ade80',
      ambientIntensity: 0.55,
      hemiSkyColor: '#4ade80',
      hemiGroundColor: '#031509',
      dirColor: '#86efac',
      downlightColor: '#22c55e',
      downlightIntensity: 22,
      backLightColor: '#16a34a',
      backLightIntensity: 24,
      screenLightIntensity: 48,
      ledCoreColor: '#bbf7d0',
      ledCoreEmissive: '#22c55e',
      ledCoreIntensity: 3.4,
      ledGlowColor: '#4ade80',
      ledGlowEmissive: '#16a34a',
      ledGlowIntensity: 1.9,
      ceilingEmissive: '#4ade80',
      ceilingIntensity: 2.6,
      fogColor: '#031107',
    },
    showtimes: ['10:30 AM', '2:15 PM', '8:45 PM'],
  },
  {
    id: 'neon-horizon',
    title: 'Neon Horizon',
    description: 'IMAX Laser 3D • 2h 28m • Sci-Fi',
    format: 'IMAX Laser 3D',
    director: 'NEONVERSE Studios',
    genre: 'Sci-Fi',
    synopsis:
      'Shot with IMAX-certified digital cameras in an expanded 1.90:1 aspect ratio.',
    posterImage: null,
    posterCode: 'NH',
    posterGradient: 'from-cyan-400 via-sky-500 to-indigo-700',
    screenAccent: '#7dd3fc',
    showtimes: ['10:00 AM', '12:45 PM', '7:00 PM'],
  },
  {
    id: 'solaris-drift',
    title: 'Solaris Drift',
    description: 'IMAX 70mm • 2h 44m • Odyssey',
    format: 'IMAX 70mm Scope',
    director: 'NEONVERSE Studios',
    genre: 'Space Odyssey',
    synopsis:
      '12-channel spatial audio and curved floor-to-ceiling laser projection.',
    posterImage: null,
    posterCode: 'SD',
    posterGradient: 'from-indigo-400 via-blue-600 to-slate-900',
    screenAccent: '#93c5fd',
    showtimes: ['11:15 AM', '3:30 PM', '8:15 PM'],
  },
];

const DEFAULT_DATE = SHOW_DATES[0].key;

export const INITIAL_BOOKED_BY_SHOWTIME = {
  [`the-odyssey__${DEFAULT_DATE}__10:00 AM`]: [
    'Seat_F13',
    'Seat_F14',
    'Seat_F15',
    'Seat_G14',
    'Seat_G15',
    'Seat_G16',
    'Seat_H12',
    'Seat_H13',
    'Seat_D10',
    'Seat_D11',
    'Seat_K11',
    'Seat_K12',
    'Seat_M9',
    'Seat_M10',
  ],
  [`the-odyssey__${DEFAULT_DATE}__12:45 PM`]: [
    'Seat_G12',
    'Seat_G13',
    'Seat_E11',
    'Seat_E12',
    'Seat_L10',
  ],
  [`the-odyssey__${DEFAULT_DATE}__7:00 PM`]: [
    'Seat_H14',
    'Seat_H15',
    'Seat_H16',
    'Seat_I14',
    'Seat_I15',
    'Seat_F14',
    'Seat_F15',
  ],
  [`dune-part-3__${DEFAULT_DATE}__11:15 AM`]: [
    'Seat_F13',
    'Seat_F14',
    'Seat_G14',
    'Seat_G15',
    'Seat_H13',
    'Seat_H14',
    'Seat_K10',
    'Seat_K11',
  ],
  [`dune-part-3__${DEFAULT_DATE}__3:30 PM`]: [
    'Seat_G12',
    'Seat_G13',
    'Seat_G14',
    'Seat_J10',
    'Seat_J11',
  ],
  [`avengers-doomsday__${DEFAULT_DATE}__10:30 AM`]: [
    'Seat_F12',
    'Seat_F13',
    'Seat_F14',
    'Seat_G13',
    'Seat_G14',
    'Seat_G15',
    'Seat_H14',
    'Seat_H15',
    'Seat_L9',
    'Seat_L10',
  ],
  [`avengers-doomsday__${DEFAULT_DATE}__2:15 PM`]: [
    'Seat_G14',
    'Seat_G15',
    'Seat_H14',
    'Seat_M10',
    'Seat_M11',
  ],
  [`neon-horizon__${DEFAULT_DATE}__10:00 AM`]: [
    'Seat_F14',
    'Seat_F15',
    'Seat_G13',
    'Seat_G14',
    'Seat_J9',
    'Seat_J10',
  ],
  [`solaris-drift__${DEFAULT_DATE}__3:30 PM`]: [
    'Seat_G14',
    'Seat_G15',
    'Seat_H14',
    'Seat_H15',
    'Seat_M11',
    'Seat_M12',
  ],
};

export const CAMERA_PRESETS = {
  overview: {
    label: 'Overview',
    position: [0, 8.2, 14.4],
    target: [0, 4.4, -3.5],
  },
  screenToHall: {
    label: 'Screen to Hall',
    position: [0, 9.2, -5.8],
    target: [0, 2.2, 5.8],
  },
  balcony: {
    label: 'VIP Balcony',
    position: [0, 7.1, 13.8],
    target: [0, 4.8, -5.8],
  },
};
