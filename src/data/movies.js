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

export const MOVIES = [
  {
    id: 'neon-horizon',
    title: 'Neon Horizon',
    description: 'IMAX Laser 3D • 2h 28m • Sci-Fi',
    format: 'IMAX Laser 3D',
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
    posterCode: 'SD',
    posterGradient: 'from-indigo-400 via-blue-600 to-slate-900',
    screenAccent: '#93c5fd',
    showtimes: ['11:15 AM', '3:30 PM', '8:15 PM'],
  },
  {
    id: 'cyber-nocturne',
    title: 'Cyber Nocturne',
    description: 'IMAX Midnight • 2h 12m • Thriller',
    format: 'IMAX Dual Laser',
    posterCode: 'CN',
    posterGradient: 'from-violet-400 via-fuchsia-600 to-slate-900',
    screenAccent: '#a5b4fc',
    showtimes: ['1:30 PM', '5:45 PM', '9:30 PM'],
  },
];

const DEFAULT_DATE = SHOW_DATES[0].key;

export const INITIAL_BOOKED_BY_SHOWTIME = {
  [`neon-horizon__${DEFAULT_DATE}__10:00 AM`]: [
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
  [`neon-horizon__${DEFAULT_DATE}__12:45 PM`]: [
    'Seat_G12',
    'Seat_G13',
    'Seat_E11',
    'Seat_E12',
    'Seat_L10',
  ],
  [`neon-horizon__${DEFAULT_DATE}__7:00 PM`]: [
    'Seat_H14',
    'Seat_H15',
    'Seat_H16',
    'Seat_I14',
    'Seat_I15',
    'Seat_F14',
    'Seat_F15',
  ],
  [`solaris-drift__${DEFAULT_DATE}__3:30 PM`]: [
    'Seat_F14',
    'Seat_F15',
    'Seat_G13',
    'Seat_G14',
    'Seat_J9',
    'Seat_J10',
  ],
  [`cyber-nocturne__${DEFAULT_DATE}__9:30 PM`]: [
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
    position: [0, 6.4, -5.0],
    target: [0, 3.2, 7.5],
  },
  balcony: {
    label: 'VIP Balcony',
    position: [0, 7.1, 13.8],
    target: [0, 4.8, -5.8],
  },
};
