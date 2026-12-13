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
  const povLocked = useBookingStore((s) => s.povLocked);
  const cameraPreset = useBookingStore((s) => s.cameraPreset);
  const hoveredSeat = useBookingStore((s) => s.hoveredSeat);
  const seatMapOpen = useBookingStore((s) => s.seatMapOpen);
  const toast = useBookingStore((s) => s.toast);

  const setMovieAndShowtime = useBookingStore((s) => s.setMovieAndShowtime);
  const toggleSeat = useBookingStore((s) => s.toggleSeat);
  const clearSelectedSeats = useBookingStore((s) => s.clearSelectedSeats);
  const enterSeatPov = useBookingStore((s) => s.enterSeatPov);
  const unlockPov = useBookingStore((s) => s.unlockPov);
  const centerPovScreen = useBookingStore((s) => s.centerPovScreen);
  const stepSeatPov = useBookingStore((s) => s.stepSeatPov);
  const resetView = useBookingStore((s) => s.resetView);
  const setSeatMapOpen = useBookingStore((s) => s.setSeatMapOpen);
  const setCheckoutOpen = useBookingStore((s) => s.setCheckoutOpen);
  const resetDemoBookings = useBookingStore((s) => s.resetDemoBookings);
  const showToast = useBookingStore((s) => s.showToast);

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

  const activePresetLabel =
    CAMERA_PRESETS[cameraPreset]?.label || CAMERA_PRESETS.overview.label;

  const handle3dPovButton = () => {
    if (seatMapOpen) {
      setSeatMapOpen(false);
      return;
    }
    if (!activePovSeat && selectedSeats.length > 0) {
      enterSeatPov(selectedSeats[0]);
      return;
    }
    if (activePovSeat) {
      resetView();
      return;
    }
    showToast('Double-click any seat in 3D (or click a selected seat chip) for POV.', 'info');
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050814] text-slate-100 select-none">
      {/* 3D Auditorium Canvas */}
      <SceneCanvas />

      {/* Top Unified Navbar */}
      <header className="pointer-events-none absolute top-0 right-0 left-0 z-20 p-3">
        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-[#080d1c]/88 px-3.5 py-2 shadow-2xl backdrop-blur-xl">
          {/* Left: Brand, Movie & Showtimes */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-sky-500 text-xs font-black text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.45)]">
                NV
              </div>
              <div className="leading-tight">
                <h1 className="text-sm font-bold tracking-wide text-white">
                  NeonVerse
                </h1>
                <p className="text-[11px] text-slate-400">
                  {availableCount}/{totalSeatsCount || 305} open
                </p>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-700/70 max-sm:hidden" />

            {/* Movie Selector */}
            <select
              aria-label="Select Movie"
              value={selectedMovieId}
              onChange={(e) => setMovieAndShowtime(e.target.value)}
              className="rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              {MOVIES.map((movie) => (
                <option key={movie.id} value={movie.id}>
                  {movie.title}
                </option>
              ))}
            </select>

            {/* Showtime Segmented Pills */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/75 p-0.5">
              {activeMovie.showtimes.map((time) => {
                const active = time === selectedShowtime;
                return (
                  <button
                    key={time}
                    type="button"
                    onClick={() => setMovieAndShowtime(activeMovie.id, time)}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold transition ${
                      active
                        ? 'bg-cyan-400 text-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.5)]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {time}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: 3D POV / 2D Map Switch & Tickets */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center rounded-lg border border-slate-700/70 bg-slate-900/90 p-0.5">
              <button
                type="button"
                onClick={handle3dPovButton}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  !seatMapOpen
                    ? 'bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                3D POV
              </button>
              <button
                type="button"
                onClick={() => setSeatMapOpen(!seatMapOpen)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  seatMapOpen
                    ? 'bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                2D Map
              </button>
            </div>

            {bookingHistory.length > 0 && (
              <button
                type="button"
                onClick={() => setHistoryOpen((v) => !v)}
                className="rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
              >
                Tickets ({bookingHistory.length})
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Active Seat POV / Free Mode Banner */}
      {povInfo && (
        <div
          className={`pointer-events-auto absolute top-[4.5rem] left-1/2 z-20 flex max-w-[94vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-xl border bg-[#080d1c]/92 px-4 py-2 shadow-2xl backdrop-blur-xl ${
            povLocked ? 'border-amber-300/40' : 'border-cyan-400/40'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              povLocked
                ? 'bg-amber-300 shadow-[0_0_8px_#fcd34d]'
                : 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]'
            }`}
          />
          <span className="text-xs font-semibold text-white">
            {povLocked
              ? `Locked POV: Seat ${povInfo.label}`
              : `Free Mode (from ${povInfo.label})`}
          </span>
          <span className="text-[11px] text-slate-400 max-md:hidden">
            {povLocked
              ? 'Drag to look left/right • Right-click for Free Mode'
              : 'Drag to orbit • Right-drag to pan • Scroll to zoom'}
          </span>

          {povLocked && (
            <div className="mx-1 flex items-center gap-1">
              <button
                type="button"
                onClick={() => stepSeatPov(-1)}
                className="rounded-md border border-slate-700 px-2 py-0.5 text-xs text-slate-200 hover:border-cyan-400/60"
                title="Previous seat in row"
              >
                ←
              </button>
              <button
                type="button"
                onClick={centerPovScreen}
                className="rounded-md border border-slate-700 px-2 py-0.5 text-[11px] text-slate-200 hover:border-cyan-400/60"
                title="Face center of IMAX screen"
              >
                Screen
              </button>
              <button
                type="button"
                onClick={() => stepSeatPov(1)}
                className="rounded-md border border-slate-700 px-2 py-0.5 text-xs text-slate-200 hover:border-cyan-400/60"
                title="Next seat in row"
              >
                →
              </button>
            </div>
          )}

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

          {povLocked ? (
            <button
              type="button"
              onClick={unlockPov}
              className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/25"
              title="Or right-click anywhere on the 3D view"
            >
              Unlock Free Mode
            </button>
          ) : (
            <button
              type="button"
              onClick={() => enterSeatPov(povInfo.id)}
              className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-2.5 py-1 text-xs font-medium text-amber-200 transition hover:bg-amber-400/25"
            >
              Re-lock {povInfo.label}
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

      {/* Subtle Context Pill above Bottom Dock */}
      <div className="pointer-events-none absolute bottom-[4.75rem] left-1/2 z-20 -translate-x-1/2">
        {hoveredInfo ? (
          <div className="flex items-center gap-2.5 rounded-lg border border-cyan-400/35 bg-[#080d1c]/92 px-3.5 py-1.5 text-xs shadow-xl backdrop-blur-md">
            <span className="font-mono font-bold text-cyan-300">
              Seat {hoveredInfo.label}
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-200">{hoveredInfo.tierName}</span>
            <span className="text-slate-500">•</span>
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
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-slate-700/60 bg-[#080d1c]/82 px-3 py-1 text-[11px] text-slate-300 shadow-lg backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_#00f0ff]" />
            <span>
              {povInfo
                ? povLocked
                  ? `Seat ${povInfo.label} POV`
                  : `Free Mode`
                : activePresetLabel}
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-400">
              {selectedSeatObjects.length > 0
                ? `${selectedSeatObjects.map((s) => s.label).join(', ')} selected`
                : 'Drag to orbit • Double-click any seat for POV'}
            </span>
          </div>
        )}
      </div>

      {/* Toast Message */}
      {toast && (
        <div
          role="status"
          className={`pointer-events-none absolute top-[4.5rem] left-4 z-30 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-xl backdrop-blur-xl ${
            toast.type === 'warn'
              ? 'border-amber-400/40 bg-amber-950/85 text-amber-200'
              : 'border-cyan-400/40 bg-slate-950/90 text-cyan-200'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Booking History Drawer */}
      {historyOpen && (
        <aside className="pointer-events-auto absolute top-[4.5rem] left-3 z-30 w-80 rounded-xl border border-emerald-400/25 bg-[#080d1c]/95 p-4 shadow-2xl backdrop-blur-xl">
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
                className="rounded-lg border border-slate-800 bg-slate-900/75 p-3 text-xs"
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
      <footer className="pointer-events-none absolute right-0 bottom-0 left-0 z-20 px-3 pb-3">
        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/60 bg-[#080d1c]/90 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-[3px] border border-slate-500 bg-slate-800" />
              Available
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-[3px] bg-cyan-400 shadow-[0_0_8px_#00f0ff]" />
              Selected
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-[3px] border border-rose-500/70 bg-rose-800" />
              Booked
            </span>
          </div>

          {/* Selected Seats Chips */}
          <div className="flex flex-1 flex-wrap items-center justify-center gap-2">
            {selectedSeatObjects.length === 0 ? (
              <p className="text-xs text-slate-400">
                Drag to orbit • Click seats to select • Double-click for POV
              </p>
            ) : (
              selectedSeatObjects.map((seat) => (
                <div
                  key={seat.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 text-xs text-slate-100"
                >
                  <button
                    type="button"
                    onClick={() => enterSeatPov(seat.id)}
                    className="font-mono font-bold text-slate-100 hover:text-cyan-300"
                    title={`Preview ${seat.label} POV`}
                  >
                    {seat.label}
                  </button>
                  <span className="font-mono text-[11px] font-semibold text-cyan-300">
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
          <div className="flex items-center gap-4">
            {selectedSeatObjects.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={clearSelectedSeats}
                  className="text-xs text-slate-400 transition hover:text-white"
                >
                  Clear
                </button>
                <div className="text-right leading-tight">
                  <p className="text-[10px] text-slate-400">Subtotal</p>
                  <p className="font-mono text-sm font-bold text-white">
                    ${subtotal.toFixed(2)}
                  </p>
                </div>
              </>
            )}

            <button
              type="button"
              disabled={selectedSeatObjects.length === 0}
              onClick={() => setCheckoutOpen(true)}
              className="rounded-lg bg-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.4)] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none"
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
