import { useMemo, useState } from 'react';
import BookingModal from './components/BookingModal';
import SceneCanvas from './components/SceneCanvas';
import SeatMapPanel from './components/SeatMapPanel';
import { CAMERA_PRESETS, MOVIES } from './data/movies';
import { getShowtimeKey, useBookingStore } from './store/useBookingStore';

export default function App() {
  const [historyOpen, setHistoryOpen] = useState(false);

  const selectedMovieId = useBookingStore((s) => s.selectedMovieId);
  const selectedShowtime = useBookingStore((s) => s.selectedShowtime);
  const seatsByName = useBookingStore((s) => s.seatsByName);
  const selectedSeats = useBookingStore((s) => s.selectedSeats);
  const bookedByShowtime = useBookingStore((s) => s.bookedByShowtime);
  const bookingHistory = useBookingStore((s) => s.bookingHistory);
  const activePovSeat = useBookingStore((s) => s.activePovSeat);
  const cameraPreset = useBookingStore((s) => s.cameraPreset);
  const hoveredSeat = useBookingStore((s) => s.hoveredSeat);
  const autoPovOnSelect = useBookingStore((s) => s.autoPovOnSelect);
  const seatMapOpen = useBookingStore((s) => s.seatMapOpen);
  const toast = useBookingStore((s) => s.toast);

  const setMovieAndShowtime = useBookingStore((s) => s.setMovieAndShowtime);
  const toggleSeat = useBookingStore((s) => s.toggleSeat);
  const clearSelectedSeats = useBookingStore((s) => s.clearSelectedSeats);
  const enterSeatPov = useBookingStore((s) => s.enterSeatPov);
  const stepSeatPov = useBookingStore((s) => s.stepSeatPov);
  const setCameraPreset = useBookingStore((s) => s.setCameraPreset);
  const resetView = useBookingStore((s) => s.resetView);
  const setAutoPovOnSelect = useBookingStore((s) => s.setAutoPovOnSelect);
  const setSeatMapOpen = useBookingStore((s) => s.setSeatMapOpen);
  const setCheckoutOpen = useBookingStore((s) => s.setCheckoutOpen);
  const resetDemoBookings = useBookingStore((s) => s.resetDemoBookings);

  const activeMovie = useMemo(
    () => MOVIES.find((m) => m.id === selectedMovieId) || MOVIES[0],
    [selectedMovieId],
  );

  const bookedSet = useMemo(() => {
    const key = getShowtimeKey(selectedMovieId, selectedShowtime);
    return new Set(bookedByShowtime[key] || []);
  }, [bookedByShowtime, selectedMovieId, selectedShowtime]);

  const totalSeatsCount = Object.keys(seatsByName).length;
  const availableCount = Math.max(0, totalSeatsCount - bookedSet.size);

  const selectedSeatObjects = useMemo(
    () => selectedSeats.map((id) => seatsByName[id]).filter(Boolean),
    [selectedSeats, seatsByName],
  );

  const subtotal = selectedSeatObjects.reduce((sum, s) => sum + s.price, 0);

  const hoveredInfo = hoveredSeat ? seatsByName[hoveredSeat] : null;
  const hoveredStatus = hoveredInfo
    ? bookedSet.has(hoveredInfo.id)
      ? 'Booked'
      : selectedSeats.includes(hoveredInfo.id)
        ? 'Selected'
        : 'Available'
    : null;

  const povInfo = activePovSeat ? seatsByName[activePovSeat.name] : null;
  const povIsBooked = povInfo ? bookedSet.has(povInfo.id) : false;
  const povIsSelected = povInfo ? selectedSeats.includes(povInfo.id) : false;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050814] text-slate-100 select-none">
      {/* 3D Auditorium Canvas */}
      <SceneCanvas />

      {/* Top HUD Bar */}
      <header className="pointer-events-none absolute top-0 right-0 left-0 z-20 flex flex-wrap items-center justify-between gap-3 p-4">
        {/* Brand + Movie & Showtime Selector */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl border border-sky-400/20 bg-slate-950/78 px-4 py-2.5 shadow-xl backdrop-blur-xl">
          <div className="flex items-center gap-2.5 pr-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-500 text-xs font-black text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.5)]">
              NV
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-wide text-white">
                NeonVerse IMAX
              </h1>
              <p className="text-[11px] text-slate-400">
                {availableCount}/{totalSeatsCount || 305} seats open
              </p>
            </div>
          </div>

          <div className="h-7 w-px bg-slate-800 max-sm:hidden" />

          {/* Movie Dropdown */}
          <select
            aria-label="Select Movie"
            value={selectedMovieId}
            onChange={(e) => setMovieAndShowtime(e.target.value)}
            className="rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none"
          >
            {MOVIES.map((movie) => (
              <option key={movie.id} value={movie.id}>
                {movie.title} ({movie.format})
              </option>
            ))}
          </select>

          {/* Showtime Pills */}
          <div className="flex items-center gap-1.5">
            {activeMovie.showtimes.map((time) => {
              const active = time === selectedShowtime;
              return (
                <button
                  key={time}
                  type="button"
                  onClick={() => setMovieAndShowtime(activeMovie.id, time)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition ${
                    active
                      ? 'bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.5)]'
                      : 'border border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-sky-400/50 hover:text-white'
                  }`}
                >
                  {time}
                </button>
              );
            })}
          </div>
        </div>

        {/* Camera Presets & Tools */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-sky-400/20 bg-slate-950/78 px-3 py-2 shadow-xl backdrop-blur-xl">
          <div className="flex items-center gap-1">
            {Object.entries(CAMERA_PRESETS).map(([key, preset]) => {
              const isActive = !activePovSeat && cameraPreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCameraPreset(key)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    isActive
                      ? 'bg-sky-500/25 text-cyan-200 ring-1 ring-cyan-400/60'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="h-5 w-px bg-slate-800" />

          <label className="flex cursor-pointer items-center gap-1.5 px-1.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={autoPovOnSelect}
              onChange={(e) => setAutoPovOnSelect(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>Auto-POV</span>
          </label>

          <button
            type="button"
            onClick={() => setSeatMapOpen(!seatMapOpen)}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              seatMapOpen
                ? 'bg-cyan-400 text-slate-950'
                : 'border border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-sky-400/50'
            }`}
          >
            2D Map
          </button>

          {bookingHistory.length > 0 && (
            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              className="rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/25"
            >
              Tickets ({bookingHistory.length})
            </button>
          )}
        </div>
      </header>

      {/* Active Seat POV Banner */}
      {povInfo && (
        <div className="pointer-events-auto absolute top-20 left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center gap-2 rounded-2xl border border-amber-300/35 bg-slate-950/88 px-4 py-2 shadow-2xl backdrop-blur-xl">
          <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_#fcd34d]" />
          <span className="text-xs font-semibold text-white">
            POV: Seat {povInfo.label}
          </span>
          <span className="text-xs text-slate-400">
            ({povInfo.tierName} • ${povInfo.price})
          </span>

          <div className="mx-1 flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepSeatPov(-1)}
              className="rounded-md border border-slate-700 px-2 py-0.5 text-xs text-slate-200 hover:border-sky-400/60"
              title="Previous seat in row"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => stepSeatPov(1)}
              className="rounded-md border border-slate-700 px-2 py-0.5 text-xs text-slate-200 hover:border-sky-400/60"
              title="Next seat in row"
            >
              →
            </button>
          </div>

          {!povIsBooked && (
            <button
              type="button"
              onClick={() => toggleSeat(povInfo.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                povIsSelected
                  ? 'border border-rose-400/40 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                  : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
              }`}
            >
              {povIsSelected ? `Deselect ${povInfo.label}` : `Select ${povInfo.label}`}
            </button>
          )}

          <button
            type="button"
            onClick={resetView}
            className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 transition hover:text-white"
          >
            Exit POV
          </button>
        </div>
      )}

      {/* Hovered Seat Floating Tooltip */}
      {hoveredInfo && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-sky-400/30 bg-slate-950/90 px-4 py-1.5 text-xs shadow-xl backdrop-blur-md">
          <span className="font-mono font-bold text-cyan-300">
            Seat {hoveredInfo.label}
          </span>
          <span className="text-slate-400">•</span>
          <span className="text-slate-200">{hoveredInfo.tierName}</span>
          <span className="text-slate-400">•</span>
          <span className="font-mono font-semibold text-white">
            ${hoveredInfo.price}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              hoveredStatus === 'Booked'
                ? 'bg-rose-500/20 text-rose-300'
                : hoveredStatus === 'Selected'
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'bg-emerald-500/20 text-emerald-300'
            }`}
          >
            {hoveredStatus}
          </span>
          <span className="text-[11px] text-slate-400 max-sm:hidden">
            Double-click for POV
          </span>
        </div>
      )}

      {/* Toast Message */}
      {toast && (
        <div
          role="status"
          className={`pointer-events-none absolute top-20 left-4 z-30 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-xl backdrop-blur-xl ${
            toast.type === 'warn'
              ? 'border-amber-400/40 bg-amber-950/85 text-amber-200'
              : 'border-sky-400/40 bg-slate-950/85 text-sky-200'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Optional Booking History Drawer */}
      {historyOpen && (
        <aside className="pointer-events-auto absolute top-20 left-4 z-30 w-80 rounded-2xl border border-emerald-400/25 bg-slate-950/92 p-4 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <h2 className="text-sm font-semibold text-white">Booked Tickets</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetDemoBookings}
                className="text-[11px] text-slate-400 hover:text-rose-300"
              >
                Reset Demo
              </button>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
          <div className="nv-scroll mt-3 max-h-64 space-y-2.5 overflow-y-auto">
            {bookingHistory.map((item) => (
              <div
                key={item.bookingId}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-cyan-300">
                    {item.bookingId}
                  </span>
                  <span className="font-mono text-emerald-300">
                    ${item.total.toFixed(2)}
                  </span>
                </div>
                <p className="mt-1 font-medium text-white">{item.movieTitle}</p>
                <p className="text-slate-400">
                  {item.showtime} • Seats:{' '}
                  {item.seats.map((s) => s.label).join(', ')}
                </p>
              </div>
            ))}
          </div>
        </aside>
      )}

      {/* Interactive 2D Seat Map */}
      <SeatMapPanel />

      {/* Bottom Floating Booking Dock */}
      <footer className="pointer-events-none absolute right-0 bottom-0 left-0 z-20 p-4">
        <div className="pointer-events-auto mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/25 bg-slate-950/84 px-4 py-3 shadow-2xl backdrop-blur-xl">
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm border border-slate-500 bg-slate-800" />
              Available
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-cyan-400 shadow-[0_0_8px_#00f0ff]" />
              Selected
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm border border-rose-500/60 bg-rose-900" />
              Booked
            </span>
          </div>

          {/* Selected Seats Chips */}
          <div className="flex flex-1 flex-wrap items-center justify-center gap-1.5">
            {selectedSeatObjects.length === 0 ? (
              <p className="text-xs text-slate-400">
                Drag to orbit • Click seats to select • Double-click for POV
              </p>
            ) : (
              selectedSeatObjects.map((seat) => (
                <div
                  key={seat.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 text-xs text-cyan-100"
                >
                  <button
                    type="button"
                    onClick={() => enterSeatPov(seat.id)}
                    className="font-mono font-semibold text-cyan-300 hover:underline"
                    title={`Preview ${seat.label} POV`}
                  >
                    {seat.label}
                  </button>
                  <span className="text-[11px] text-slate-300">
                    ${seat.price}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSeat(seat.id)}
                    aria-label={`Remove seat ${seat.label}`}
                    className="ml-0.5 text-slate-400 hover:text-rose-300"
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Checkout CTA */}
          <div className="flex items-center gap-3">
            {selectedSeatObjects.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={clearSelectedSeats}
                  className="text-xs text-slate-400 transition hover:text-white"
                >
                  Clear
                </button>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400">Subtotal</p>
                  <p className="font-mono text-sm font-bold text-cyan-300">
                    ${subtotal.toFixed(2)}
                  </p>
                </div>
              </>
            )}

            <button
              type="button"
              disabled={selectedSeatObjects.length === 0}
              onClick={() => setCheckoutOpen(true)}
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.4)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:shadow-none"
            >
              {selectedSeatObjects.length > 0
                ? `Book ${selectedSeatObjects.length} Ticket${selectedSeatObjects.length > 1 ? 's' : ''}`
                : 'Select Seats'}
            </button>
          </div>
        </div>
      </footer>

      {/* Checkout & Ticket Confirmation Modal */}
      <BookingModal />
    </div>
  );
}
