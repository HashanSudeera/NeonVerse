import { create } from 'zustand';
import {
  CONVENIENCE_FEE_PER_SEAT,
  INITIAL_BOOKED_BY_SHOWTIME,
  MAX_SEATS_PER_BOOKING,
  MOVIES,
  SHOW_DATES,
} from '../data/movies';

const STORAGE_KEY = 'neonverse_imax_bookings_v2';
const HISTORY_KEY = 'neonverse_imax_history_v2';

function loadStoredBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(INITIAL_BOOKED_BY_SHOWTIME);
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? parsed
      : structuredClone(INITIAL_BOOKED_BY_SHOWTIME);
  } catch {
    return structuredClone(INITIAL_BOOKED_BY_SHOWTIME);
  }
}

function saveStoredBookings(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(items) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function getShowtimeKey(movieId, dateKey, showtime) {
  return `${movieId}__${dateKey}__${showtime}`;
}

export const useBookingStore = create((set, get) => ({
  selectedMovieId: MOVIES[0].id,
  selectedDate: SHOW_DATES[0].key,
  selectedShowtime: MOVIES[0].showtimes[0],
  seatsByName: {},
  orderedRows: [],
  selectedSeats: [],
  bookedByShowtime: loadStoredBookings(),
  bookingHistory: loadHistory(),
  lastBooking: null,

  activePovSeat: null, // { name, position }
  povLocked: false,
  cameraPreset: 'overview',
  cameraTrigger: 0,
  centerPovTrigger: 0,

  hoveredSeat: null,
  autoPovOnSelect: false,
  seatMapOpen: false,
  checkoutOpen: false,
  toast: null,

  showToast: (message, type = 'info') => {
    const id = Date.now() + Math.random();
    set({ toast: { id, message, type } });
    setTimeout(() => {
      if (get().toast?.id === id) {
        set({ toast: null });
      }
    }, 3200);
  },

  registerSeats: (seatList) => {
    const seatsByName = {};
    const rowsMap = new Map();

    for (const seat of seatList) {
      seatsByName[seat.id] = seat;
      if (!rowsMap.has(seat.row)) rowsMap.set(seat.row, []);
      rowsMap.get(seat.row).push(seat);
    }

    const orderedRows = Array.from(rowsMap.entries())
      .sort(([rowA], [rowB]) => rowA.localeCompare(rowB))
      .map(([row, seats]) => ({
        row,
        seats: [...seats].sort((a, b) => a.number - b.number),
      }));

    set({ seatsByName, orderedRows });
  },

  setMovieAndShowtime: (movieId, showtime) => {
    const movie = MOVIES.find((m) => m.id === movieId) || MOVIES[0];
    const nextShowtime =
      showtime && movie.showtimes.includes(showtime)
        ? showtime
        : movie.showtimes[0];
    set({
      selectedMovieId: movie.id,
      selectedShowtime: nextShowtime,
      selectedSeats: [],
    });
  },

  setSelectedDate: (dateKey) => {
    set({
      selectedDate: dateKey,
      selectedSeats: [],
    });
  },

  setHoveredSeat: (seatId) => set({ hoveredSeat: seatId }),

  setAutoPovOnSelect: (enabled) => set({ autoPovOnSelect: enabled }),

  setSeatMapOpen: (open) => set({ seatMapOpen: open }),

  setCheckoutOpen: (open) =>
    set(open ? { checkoutOpen: true, lastBooking: null } : { checkoutOpen: false }),

  clearLastBooking: () => set({ lastBooking: null }),

  toggleSeat: (seatId) => {
    const state = get();
    const seat = state.seatsByName[seatId];
    if (!seat) return;

    const showKey = getShowtimeKey(
      state.selectedMovieId,
      state.selectedDate,
      state.selectedShowtime,
    );
    const booked = state.bookedByShowtime[showKey] || [];
    if (booked.includes(seatId)) {
      state.showToast(`Seat ${seat.label} is already booked for this showtime.`, 'warn');
      return;
    }

    const exists = state.selectedSeats.includes(seatId);
    if (!exists && state.selectedSeats.length >= MAX_SEATS_PER_BOOKING) {
      state.showToast(`Maximum ${MAX_SEATS_PER_BOOKING} seats allowed per booking.`, 'warn');
      return;
    }

    const nextSelected = exists
      ? state.selectedSeats.filter((id) => id !== seatId)
      : [...state.selectedSeats, seatId].sort((a, b) => {
          const sa = state.seatsByName[a];
          const sb = state.seatsByName[b];
          if (!sa || !sb) return a.localeCompare(b);
          return sa.row.localeCompare(sb.row) || sa.number - sb.number;
        });

    const updates = { selectedSeats: nextSelected };

    // Only fly to POV on NEW selection when autoPovOnSelect is enabled; never fly on deselection!
    if (!exists && state.autoPovOnSelect) {
      updates.activePovSeat = { name: seatId, position: seat.position };
      updates.povLocked = true;
      updates.cameraTrigger = state.cameraTrigger + 1;
    }

    set(updates);
  },

  clearSelectedSeats: () => set({ selectedSeats: [] }),

  enterSeatPov: (seatId) => {
    const seat = get().seatsByName[seatId];
    if (!seat) return;
    set((state) => ({
      activePovSeat: { name: seat.id, position: seat.position },
      povLocked: true,
      cameraTrigger: state.cameraTrigger + 1,
    }));
  },

  unlockPov: () => {
    const state = get();
    if (!state.povLocked) return;
    set({ povLocked: false });
    state.showToast('Free Mode unlocked — drag to orbit, right-drag to pan, scroll to zoom.', 'info');
  },

  centerPovScreen: () =>
    set((state) => ({
      centerPovTrigger: state.centerPovTrigger + 1,
    })),

  stepSeatPov: (direction) => {
    const state = get();
    if (!state.activePovSeat) return;
    const current = state.seatsByName[state.activePovSeat.name];
    if (!current) return;

    const rowEntry = state.orderedRows.find((r) => r.row === current.row);
    if (!rowEntry) return;
    const idx = rowEntry.seats.findIndex((s) => s.id === current.id);
    if (idx === -1) return;

    const nextIdx = (idx + direction + rowEntry.seats.length) % rowEntry.seats.length;
    const nextSeat = rowEntry.seats[nextIdx];
    set((prev) => ({
      activePovSeat: { name: nextSeat.id, position: nextSeat.position },
      povLocked: true,
      cameraTrigger: prev.cameraTrigger + 1,
    }));
  },

  setCameraPreset: (preset) =>
    set((state) => ({
      activePovSeat: null,
      povLocked: false,
      cameraPreset: preset,
      cameraTrigger: state.cameraTrigger + 1,
    })),

  resetView: () =>
    set((state) => ({
      activePovSeat: null,
      povLocked: false,
      cameraPreset: 'overview',
      cameraTrigger: state.cameraTrigger + 1,
    })),

  confirmBooking: ({ customerName, customerEmail }) => {
    const state = get();
    if (state.selectedSeats.length === 0) return null;

    const movie = MOVIES.find((m) => m.id === state.selectedMovieId) || MOVIES[0];
    const dateObj = SHOW_DATES.find((d) => d.key === state.selectedDate) || SHOW_DATES[0];
    const showKey = getShowtimeKey(movie.id, state.selectedDate, state.selectedShowtime);
    const existingBooked = new Set(state.bookedByShowtime[showKey] || []);

    const seatObjects = state.selectedSeats
      .map((id) => state.seatsByName[id])
      .filter((s) => s && !existingBooked.has(s.id));

    if (seatObjects.length === 0) {
      state.showToast('Selected seats are no longer available.', 'warn');
      return null;
    }

    const subtotal = seatObjects.reduce((sum, s) => sum + s.price, 0);
    const fees = seatObjects.length * CONVENIENCE_FEE_PER_SEAT;
    const total = subtotal + fees;

    const updatedBooked = {
      ...state.bookedByShowtime,
      [showKey]: [...existingBooked, ...seatObjects.map((s) => s.id)],
    };

    const ticket = {
      bookingId: `NV-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Date.now().toString().slice(-4)}`,
      movieTitle: movie.title,
      format: movie.format,
      dateLabel: dateObj.fullLabel,
      showtime: state.selectedShowtime,
      hall: 'NEONVERSE Cinema • Hall 01',
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      seats: seatObjects.map((s) => ({
        id: s.id,
        label: s.label,
        tierName: s.tierName,
        price: s.price,
      })),
      subtotal,
      fees,
      total,
      bookedAt: new Date().toISOString(),
    };

    const nextHistory = [ticket, ...state.bookingHistory].slice(0, 12);
    saveStoredBookings(updatedBooked);
    saveHistory(nextHistory);

    set({
      bookedByShowtime: updatedBooked,
      bookingHistory: nextHistory,
      selectedSeats: [],
      lastBooking: ticket,
    });

    return ticket;
  },

  resetDemoBookings: () => {
    const fresh = structuredClone(INITIAL_BOOKED_BY_SHOWTIME);
    saveStoredBookings(fresh);
    saveHistory([]);
    set({
      bookedByShowtime: fresh,
      bookingHistory: [],
      selectedSeats: [],
      lastBooking: null,
    });
    get().showToast('Demo bookings reset to default.', 'info');
  },
}));
