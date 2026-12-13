export const SEAT_TIERS = {
  front: {
    key: 'front',
    name: 'Front Immersion',
    rows: ['A', 'B', 'C', 'D', 'E'],
    price: 14,
    badgeColor: '#38bdf8',
  },
  prime: {
    key: 'prime',
    name: 'IMAX Prime',
    rows: ['F', 'G', 'H', 'I'],
    price: 20,
    badgeColor: '#22d3ee',
  },
  vip: {
    key: 'vip',
    name: 'VIP Balcony',
    rows: ['J', 'K', 'L', 'M'],
    price: 26,
    badgeColor: '#a855f7',
  },
};

export const CONVENIENCE_FEE_PER_SEAT = 1.5;
export const MAX_SEATS_PER_BOOKING = 8;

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

export const MOVIES = [
  {
    id: 'tron-horizon',
    title: 'Neon Horizon: Overdrive',
    format: 'IMAX Laser 3D',
    rating: 'PG-13',
    duration: '2h 28m',
    genre: 'Sci-Fi Action',
    screenAccent: '#7dd3fc',
    tagline: 'Shot with IMAX-certified digital cameras for 1.90:1 expanded ratio',
    showtimes: ['16:30', '19:45', '22:30'],
  },
  {
    id: 'solar-drift',
    title: 'Solaris Drift',
    format: 'IMAX 70mm Scope',
    rating: 'PG-13',
    duration: '2h 44m',
    genre: 'Space Odyssey',
    screenAccent: '#93c5fd',
    tagline: '12-channel spatial audio & curved floor-to-ceiling laser projection',
    showtimes: ['15:00', '18:15', '21:30'],
  },
  {
    id: 'cyber-nocturne',
    title: 'Cyber Nocturne',
    format: 'IMAX Midnight',
    rating: 'R',
    duration: '2h 12m',
    genre: 'Neo-Noir Thriller',
    screenAccent: '#a5b4fc',
    tagline: 'Ultra-high contrast dual-laser projection in NeonVerse Hall 1',
    showtimes: ['17:30', '20:45', '23:45'],
  },
];

export const INITIAL_BOOKED_BY_SHOWTIME = {
  'tron-horizon__19:45': [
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
  'tron-horizon__16:30': ['Seat_G12', 'Seat_G13', 'Seat_E11', 'Seat_E12', 'Seat_L10'],
  'tron-horizon__22:30': ['Seat_H14', 'Seat_H15', 'Seat_H16', 'Seat_I14', 'Seat_I15'],
  'solar-drift__18:15': ['Seat_F14', 'Seat_F15', 'Seat_G13', 'Seat_G14', 'Seat_J9', 'Seat_J10'],
  'cyber-nocturne__20:45': ['Seat_G14', 'Seat_G15', 'Seat_H14', 'Seat_H15', 'Seat_M11', 'Seat_M12'],
};

export const CAMERA_PRESETS = {
  overview: {
    label: 'Overview',
    position: [0, 8.2, 14.4],
    target: [0, 4.4, -3.5],
  },
  screenToHall: {
    label: 'Screen to Hall',
    position: [0, 6.4, -5.0],
    target: [0, 3.2, 7.5],
  },
  balcony: {
    label: 'VIP Balcony',
    position: [0, 7.1, 13.8],
    target: [0, 4.8, -5.8],
  },
  screen: {
    label: 'Front View',
    position: [0, 2.4, 2.2],
    target: [0, 5.4, -6.6],
  },
};
