import { useMemo, useState } from 'react';
import { RotateCcw, Ticket, X } from 'lucide-react';
import BookingModal from './components/BookingModal';
import Navbar from './components/Navbar';
import SceneCanvas from './components/SceneCanvas';
import SeatMapPanel from './components/SeatMapPanel';
import { formatCurrency } from './data/movies';
import { getShowtimeKey, useBookingStore } from './store/useBookingStore';

export default function App() {
  const [historyOpen, setHistoryOpen] = useState(false);

  const selectedMovieId = useBookingStore((s) => s.selectedMovieId);
  const selectedDate = useBookingStore((s) => s.selectedDate);
  const selectedShowtime = useBookingStore((s) => s.selectedShowtime);
  const seatsByName = useBookingStore((s) => s.seatsByName);
  const selectedSeats = useBookingStore((s) => s.selectedSeats);
  const bookedByShowtime = useBookingStore((s) => s.bookedByShowtime);
  const bookingHistory = useBookingStore((s) => s.bookingHistory);
  const hoveredSeat = useBookingStore((s) => s.hoveredSeat);
  const toast = useBookingStore((s) => s.toast);

  const toggleSeat = useBookingStore((s) => s.toggleSeat);
  const enterSeatPov = useBookingStore((s) => s.enterSeatPov);
  const setCheckoutOpen = useBookingStore((s) => s.setCheckoutOpen);
  const resetDemoBookings = useBookingStore((s) => s.resetDemoBookings);

  const bookedSet = useMemo(() => {
    const key = getShowtimeKey(selectedMovieId, selectedDate, selectedShowtime);
    return new Set(bookedByShowtime[key] || []);
  }, [bookedByShowtime, selectedMovieId, selectedDate, selectedShowtime]);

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

  return (
    <div className="font-sora relative h-full w-full overflow-hidden bg-[#050814] text-slate-100 select-none">
      {/* 3D Auditorium Canvas */}
      <SceneCanvas />

      {/* Top Brand Strip & Frosted Sub-Navbar */}
      <Navbar onToggleHistory={() => setHistoryOpen((v) => !v)} />

      {/* 2D Mini-Map (side) -> Click to enlarge into full interactive Seat Map */}
      <SeatMapPanel />

      {/* Hovered Seat Floating Tooltip */}
      {hoveredInfo && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2.5 border border-cyan-400/35 bg-[#080d1c]/92 px-3.5 py-1.5 text-xs shadow-xl backdrop-blur-md">
          <span className="font-bold text-cyan-300">
            Seat {hoveredInfo.label}
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-200">{hoveredInfo.tierName}</span>
          <span className="text-slate-500">•</span>
          <span className="font-semibold text-white">
            {formatCurrency(hoveredInfo.price, false)}
          </span>
          <span
            className={`px-2 py-0.5 text-[10px] font-semibold ${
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
          className={`pointer-events-none absolute top-[7.6rem] left-4 z-30 border px-3.5 py-2 text-xs font-medium shadow-xl backdrop-blur-xl ${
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
        <aside className="pointer-events-auto absolute top-[7.6rem] left-4 z-30 w-80 border border-emerald-400/25 bg-[#080d1c]/95 p-4 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <h2 className="text-sm font-semibold text-white">Booked Tickets</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetDemoBookings}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-300"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Close Booked Tickets"
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="nv-scroll mt-3 max-h-64 space-y-2.5 overflow-y-auto">
            {bookingHistory.map((item) => (
              <div
                key={item.bookingId}
                className="border border-slate-800 bg-slate-900/75 p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-cyan-300">
                    {item.bookingId}
                  </span>
                  <span className="text-emerald-300">
                    {formatCurrency(item.total)}
                  </span>
                </div>
                <p className="mt-1 font-medium text-white">{item.movieTitle}</p>
                <p className="text-slate-400">
                  {item.dateLabel} • {item.showtime} • Seats:{' '}
                  {item.seats.map((s) => s.label).join(', ')}
                </p>
              </div>
            ))}
          </div>
        </aside>
      )}

      {/* Bottom Booking Dock */}
      <footer className="pointer-events-auto absolute right-0 bottom-0 left-0 z-20 border-t border-white/10 bg-[#050814]/92 px-5 py-2.5 backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-5 text-[11px] text-slate-300">
            <span className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 bg-white shadow-sm" />
              Available
            </span>
            <span className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 bg-cyan-400 shadow-[0_0_8px_#00f0ff]" />
              Selected
            </span>
            <span className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 bg-rose-500 shadow-sm" />
              Booked
            </span>
          </div>

          {/* Selected Seat Tiles */}
          <div className="flex flex-1 flex-wrap items-center justify-center gap-2">
            {selectedSeatObjects.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                Click seats in 3D or open the 2D Mini-Map • Double-click a seat for POV
              </p>
            ) : (
              <>
                <span className="mr-1 text-[11px] text-slate-300">
                  Selected Seat
                </span>
                {selectedSeatObjects.map((seat) => (
                  <div
                    key={seat.id}
                    className="relative inline-flex h-8 min-w-[36px] items-center justify-center bg-white/92 px-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-cyan-300"
                  >
                    <button
                      type="button"
                      onClick={() => enterSeatPov(seat.id)}
                      title={`Preview ${seat.label} POV (${formatCurrency(seat.price, false)})`}
                      className="cursor-pointer leading-none"
                    >
                      {seat.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSeat(seat.id)}
                      aria-label={`Remove seat ${seat.label}`}
                      className="absolute -right-1 -bottom-1 flex h-3.5 w-3.5 items-center justify-center bg-rose-500 text-[9px] leading-none font-bold text-white transition hover:bg-rose-400"
                    >
                      <X className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>

          {/* Subtotal & Buy Ticket CTA */}
          <div className="flex items-center gap-4">
            <div className="text-right leading-tight">
              <p className="text-[10px] text-slate-400">Subtotal</p>
              <p className="text-xs font-bold text-white">
                {formatCurrency(subtotal)}
              </p>
            </div>

            <button
              type="button"
              disabled={selectedSeatObjects.length === 0}
              onClick={() => setCheckoutOpen(true)}
              className="inline-flex items-center gap-1.5 bg-white/90 px-4 py-2 text-xs font-semibold text-slate-950 shadow-md transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none"
            >
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              Buy Ticket
            </button>
          </div>
        </div>
      </footer>

      {/* Checkout & Ticket Confirmation Modal */}
      <BookingModal />
    </div>
  );
}
