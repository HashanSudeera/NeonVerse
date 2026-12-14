import { memo, useMemo } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { SEAT_TIERS, formatCurrency } from '../data/movies';
import { getShowtimeKey, useBookingStore } from '../store/useBookingStore';

const MIN_X = -9.1;
const MAX_X = 9.1;

function xToPercent(x) {
  return ((x - MIN_X) / (MAX_X - MIN_X)) * 100;
}

const SeatMiniMap = memo(function SeatMiniMap({
  orderedRows,
  bookedSet,
  selectedSet,
  activePovSeatId,
  onExpand,
}) {
  return (
    <button
      type="button"
      onClick={onExpand}
      aria-label="Open large 2D Auditorium Seat Map"
      title="Click to enlarge 2D Seat Map"
      className="group pointer-events-auto absolute top-[7.6rem] right-4 z-20 flex w-[168px] cursor-pointer flex-col border-2 border-cyan-400/85 bg-[#050814]/92 p-2.5 text-left shadow-[0_0_24px_rgba(34,211,238,0.28)] backdrop-blur-md transition-all hover:scale-[1.03] hover:border-cyan-300 hover:shadow-[0_0_32px_rgba(34,211,238,0.5)] sm:w-[186px]"
    >
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[7px] font-semibold tracking-[0.18em] text-cyan-300 uppercase">
          IMAX SCREEN
        </span>
        <span className="inline-flex items-center gap-1 bg-cyan-400/15 px-1 py-0.5 text-[7px] font-semibold text-cyan-200 transition group-hover:bg-cyan-400 group-hover:text-slate-950">
          <Maximize2 className="h-2.5 w-2.5" aria-hidden="true" />
          Expand
        </span>
      </div>

      <div className="mx-auto mb-2 h-[2px] w-full bg-gradient-to-r from-cyan-500/30 via-cyan-300 to-cyan-500/30 shadow-[0_0_8px_rgba(34,211,238,0.85)]" />

      <div className="space-y-[3px]">
        {orderedRows.length === 0 ? (
          <div className="py-6 text-center text-[9px] text-slate-500">
            Loading seats...
          </div>
        ) : (
          orderedRows.map(({ row, seats }) => (
            <div key={row} className="relative h-[5px] w-full">
              {seats.map((seat) => {
                const isBooked = bookedSet.has(seat.id);
                const isSelected = selectedSet.has(seat.id);
                const isPov = activePovSeatId === seat.id;
                const leftPct = xToPercent(seat.position[0]);

                let colorClass = 'bg-slate-400/65';
                if (isBooked) {
                  colorClass = 'bg-rose-500';
                } else if (isSelected) {
                  colorClass = 'bg-cyan-300 shadow-[0_0_6px_#00f0ff]';
                } else if (isPov) {
                  colorClass = 'bg-amber-300';
                }

                return (
                  <span
                    key={seat.id}
                    style={{ left: `${leftPct}%` }}
                    className={`absolute top-1/2 h-[3.5px] w-[3.5px] -translate-x-1/2 -translate-y-1/2 ${colorClass}`}
                  />
                );
              })}
            </div>
          ))
        )}
      </div>
    </button>
  );
});

function SeatLargeMap({
  orderedRows,
  bookedSet,
  selectedSet,
  activePovSeatId,
  onMinimize,
}) {
  const hoveredSeat = useBookingStore((s) => s.hoveredSeat);
  const toggleSeat = useBookingStore((s) => s.toggleSeat);
  const enterSeatPov = useBookingStore((s) => s.enterSeatPov);
  const setHoveredSeat = useBookingStore((s) => s.setHoveredSeat);

  return (
    <aside
      aria-label="Large 2D Auditorium Seat Map"
      className="pointer-events-auto absolute top-[7.6rem] right-4 left-4 z-30 flex max-h-[calc(100vh-13rem)] flex-col overflow-hidden border border-cyan-400/45 bg-[#070c1b]/96 shadow-[0_28px_80px_rgba(0,0,0,0.88)] backdrop-blur-xl sm:left-auto sm:w-[min(94vw,600px)]"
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
          onClick={onMinimize}
          className="inline-flex items-center gap-1.5 border border-cyan-400/40 bg-slate-900/90 px-3 py-1 text-xs font-medium text-cyan-200 transition hover:bg-cyan-400 hover:text-slate-950"
        >
          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
          Minimize
        </button>
      </div>

      {/* Curved Screen Indicator */}
      <div className="px-6 pt-4 pb-2">
        <div className="mx-auto h-0.5 w-full bg-gradient-to-r from-cyan-500/40 via-cyan-300 to-cyan-500/40 shadow-[0_0_14px_rgba(34,211,238,0.85)]" />
        <p className="mt-2 text-center text-[10px] font-semibold tracking-[0.24em] text-cyan-300/85 uppercase">
          IMAX CURVED SCOPE SCREEN
        </p>
      </div>

      {/* Rows */}
      <div className="nv-scroll flex-1 space-y-2 overflow-y-auto px-5 pt-1 pb-4">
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
              <div key={row} className="flex items-center gap-3">
                <span
                  className="w-4 shrink-0 text-center text-xs font-bold"
                  style={{ color: tier.badgeColor }}
                  title={`${tier.name} (${formatCurrency(tier.price, false)})`}
                >
                  {row}
                </span>

                <div className="relative h-6 flex-1">
                  {seats.map((seat) => {
                    const isBooked = bookedSet.has(seat.id);
                    const isSelected = selectedSet.has(seat.id);
                    const isHovered = hoveredSeat === seat.id;
                    const isPov = activePovSeatId === seat.id;
                    const leftPct = xToPercent(seat.position[0]);

                    let tone =
                      'bg-slate-800/95 border-slate-500/60 text-slate-200 hover:border-cyan-400 hover:bg-sky-900/70';
                    if (isBooked) {
                      tone =
                        'bg-rose-700/85 border-rose-500/70 text-rose-100/70 cursor-not-allowed';
                    } else if (isSelected) {
                      tone =
                        'bg-cyan-400 border-cyan-200 text-slate-950 font-bold shadow-[0_0_12px_rgba(0,240,255,0.85)]';
                    } else if (isHovered) {
                      tone =
                        'bg-sky-500/50 border-sky-300 text-white';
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
                        title={`${seat.label} • ${seat.tierName} • ${formatCurrency(seat.price, false)}${isBooked ? ' (Booked)' : ''}`}
                        className={`absolute top-1/2 h-5 w-4 -translate-x-1/2 -translate-y-1/2 border text-[8px] leading-none transition-all ${tone} ${
                          isPov ? 'ring-2 ring-amber-300 ring-offset-1 ring-offset-slate-950' : ''
                        }`}
                      >
                        {seat.number}
                      </button>
                    );
                  })}
                </div>

                <span className="w-16 shrink-0 text-right text-[10px] text-slate-400">
                  {formatCurrency(tier.price, false)}
                </span>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}

export default function SeatMapPanel() {
  const seatMapOpen = useBookingStore((s) => s.seatMapOpen);
  const setSeatMapOpen = useBookingStore((s) => s.setSeatMapOpen);
  const orderedRows = useBookingStore((s) => s.orderedRows);
  const selectedMovieId = useBookingStore((s) => s.selectedMovieId);
  const selectedDate = useBookingStore((s) => s.selectedDate);
  const selectedShowtime = useBookingStore((s) => s.selectedShowtime);
  const selectedSeats = useBookingStore((s) => s.selectedSeats);
  const bookedByShowtime = useBookingStore((s) => s.bookedByShowtime);
  const activePovSeat = useBookingStore((s) => s.activePovSeat);

  const bookedSet = useMemo(() => {
    const key = getShowtimeKey(selectedMovieId, selectedDate, selectedShowtime);
    return new Set(bookedByShowtime[key] || []);
  }, [bookedByShowtime, selectedMovieId, selectedDate, selectedShowtime]);

  const selectedSet = useMemo(() => new Set(selectedSeats), [selectedSeats]);

  if (!seatMapOpen) {
    return (
      <SeatMiniMap
        orderedRows={orderedRows}
        bookedSet={bookedSet}
        selectedSet={selectedSet}
        activePovSeatId={activePovSeat?.name}
        onExpand={() => setSeatMapOpen(true)}
      />
    );
  }

  return (
    <SeatLargeMap
      orderedRows={orderedRows}
      bookedSet={bookedSet}
      selectedSet={selectedSet}
      activePovSeatId={activePovSeat?.name}
      onMinimize={() => setSeatMapOpen(false)}
    />
  );
}
