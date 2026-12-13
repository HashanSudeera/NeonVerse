import { useMemo } from 'react';
import { SEAT_TIERS } from '../data/movies';
import { getShowtimeKey, useBookingStore } from '../store/useBookingStore';

const MIN_X = -9.1;
const MAX_X = 9.1;

function xToPercent(x) {
  return ((x - MIN_X) / (MAX_X - MIN_X)) * 100;
}

export default function SeatMapPanel() {
  const seatMapOpen = useBookingStore((s) => s.seatMapOpen);
  const setSeatMapOpen = useBookingStore((s) => s.setSeatMapOpen);
  const orderedRows = useBookingStore((s) => s.orderedRows);
  const selectedMovieId = useBookingStore((s) => s.selectedMovieId);
  const selectedShowtime = useBookingStore((s) => s.selectedShowtime);
  const selectedSeats = useBookingStore((s) => s.selectedSeats);
  const bookedByShowtime = useBookingStore((s) => s.bookedByShowtime);
  const hoveredSeat = useBookingStore((s) => s.hoveredSeat);
  const activePovSeat = useBookingStore((s) => s.activePovSeat);

  const toggleSeat = useBookingStore((s) => s.toggleSeat);
  const enterSeatPov = useBookingStore((s) => s.enterSeatPov);
  const setHoveredSeat = useBookingStore((s) => s.setHoveredSeat);

  const bookedSet = useMemo(() => {
    const key = getShowtimeKey(selectedMovieId, selectedShowtime);
    return new Set(bookedByShowtime[key] || []);
  }, [bookedByShowtime, selectedMovieId, selectedShowtime]);

  const selectedSet = useMemo(() => new Set(selectedSeats), [selectedSeats]);

  if (!seatMapOpen) return null;

  return (
    <aside
      aria-label="2D Auditorium Seat Map"
      className="pointer-events-auto absolute top-20 right-6 z-20 flex max-h-[calc(100vh-11.5rem)] w-[min(92vw,470px)] flex-col overflow-hidden rounded-xl border border-slate-700/70 bg-[#080d1c]/95 shadow-[0_24px_64px_rgba(0,0,0,0.8)] backdrop-blur-xl"
    >
      <div className="flex items-center justify-between border-b border-slate-800/90 px-5 py-3.5">
        <div>
          <h2 className="text-sm font-bold text-slate-100">
            Auditorium Seat Map
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Click seat to select • Double-click for 3D POV
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSeatMapOpen(false)}
          className="rounded-md border border-slate-700 bg-slate-900/90 px-3 py-1 text-xs font-medium text-slate-200 transition hover:border-cyan-400/60 hover:text-white"
        >
          Close
        </button>
      </div>

      {/* Curved Screen Indicator */}
      <div className="px-6 pt-3.5 pb-2">
        <div className="mx-auto h-0.5 w-full rounded-full bg-gradient-to-r from-cyan-500/40 via-cyan-300 to-cyan-500/40 shadow-[0_0_12px_rgba(34,211,238,0.85)]" />
        <p className="mt-2 text-center text-[10px] font-semibold tracking-[0.22em] text-cyan-300/85 uppercase">
          IMAX CURVED SCOPE SCREEN
        </p>
      </div>

      {/* Rows */}
      <div className="nv-scroll flex-1 space-y-1.5 overflow-y-auto px-4 pt-1 pb-4">
        {orderedRows.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            Discovering 3D auditorium seats...
          </div>
        ) : (
          orderedRows.map(({ row, seats }) => {
            const tier =
              row <= 'E'
                ? SEAT_TIERS.front
                : row <= 'I'
                  ? SEAT_TIERS.prime
                  : SEAT_TIERS.vip;

            return (
              <div key={row} className="flex items-center gap-2.5">
                <span
                  className="w-4 shrink-0 text-center font-mono text-[11px] font-bold"
                  style={{ color: tier.badgeColor }}
                  title={`${tier.name} ($${tier.price})`}
                >
                  {row}
                </span>

                <div className="relative h-5 flex-1">
                  {seats.map((seat) => {
                    const isBooked = bookedSet.has(seat.id);
                    const isSelected = selectedSet.has(seat.id);
                    const isHovered = hoveredSeat === seat.id;
                    const isPov = activePovSeat?.name === seat.id;
                    const leftPct = xToPercent(seat.position[0]);

                    let tone =
                      'bg-slate-800/90 border-slate-600/60 text-slate-300 hover:border-cyan-400 hover:bg-sky-900/60';
                    if (isBooked) {
                      tone =
                        'bg-rose-800/85 border-rose-500/60 text-rose-200/70 cursor-not-allowed';
                    } else if (isSelected) {
                      tone =
                        'bg-cyan-400 border-cyan-200 text-slate-950 font-bold shadow-[0_0_10px_rgba(0,240,255,0.8)]';
                    } else if (isHovered) {
                      tone =
                        'bg-sky-500/45 border-sky-300 text-white';
                    }

                    return (
                      <button
                        key={seat.id}
                        type="button"
                        disabled={isBooked}
                        onClick={() => toggleSeat(seat.id)}
                        onDoubleClick={() => enterSeatPov(seat.id)}
                        onMouseEnter={() => setHoveredSeat(seat.id)}
                        onMouseLeave={() => setHoveredSeat(null)}
                        style={{ left: `${leftPct}%` }}
                        title={`${seat.label} • ${seat.tierName} • $${seat.price}${isBooked ? ' (Booked)' : ''}`}
                        className={`absolute top-1/2 h-4 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-[3px] border text-[8px] leading-none transition-all ${tone} ${
                          isPov ? 'ring-2 ring-amber-300 ring-offset-1 ring-offset-slate-950' : ''
                        }`}
                      >
                        {seat.number}
                      </button>
                    );
                  })}
                </div>

                <span className="w-7 shrink-0 text-right font-mono text-[10px] text-slate-400">
                  ${tier.price}
                </span>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
