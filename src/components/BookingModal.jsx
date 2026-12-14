import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Ticket,
  X,
} from 'lucide-react';
import {
  CONVENIENCE_FEE_PER_SEAT,
  MOVIES,
  SHOW_DATES,
  formatCurrency,
} from '../data/movies';
import { useBookingStore } from '../store/useBookingStore';

function TicketQrGraphic({ code }) {
  // Deterministic 7x7 pseudo-QR matrix derived from booking code
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < code.length; i += 1) {
      hash ^= code.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const grid = [];
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const isCorner =
          (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
        const bit = ((hash >>> ((r * 7 + c) % 24)) & 1) === 1;
        if (isCorner || bit) {
          grid.push({ r, c });
        }
      }
    }
    return grid;
  }, [code]);

  return (
    <svg
      viewBox="0 0 70 70"
      className="h-20 w-20 bg-white p-1.5"
      aria-label={`Ticket QR for ${code}`}
    >
      {cells.map(({ r, c }) => (
        <rect
          key={`${r}-${c}`}
          x={c * 10 + 1}
          y={r * 10 + 1}
          width="8"
          height="8"
          rx="1.5"
          fill="#050814"
        />
      ))}
    </svg>
  );
}

function downloadTicketText(ticket) {
  const lines = [
    '========================================',
    '        NEONVERSE CINEMA E-TICKET       ',
    '========================================',
    `Booking ID : ${ticket.bookingId}`,
    `Movie      : ${ticket.movieTitle}`,
    `Format     : ${ticket.format}`,
    `Hall       : ${ticket.hall}`,
    `Date       : ${ticket.dateLabel}`,
    `Showtime   : ${ticket.showtime}`,
    `Guest      : ${ticket.customerName} (${ticket.customerEmail})`,
    `Seats      : ${ticket.seats.map((s) => `${s.label} (${s.tierName} ${formatCurrency(s.price, false)})`).join(', ')}`,
    `Subtotal   : ${formatCurrency(ticket.subtotal)}`,
    `Fees       : ${formatCurrency(ticket.fees)}`,
    `Total Paid : ${formatCurrency(ticket.total)}`,
    `Issued At  : ${new Date(ticket.bookedAt).toLocaleString()}`,
    '========================================',
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${ticket.bookingId}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function BookingModal() {
  const checkoutOpen = useBookingStore((s) => s.checkoutOpen);
  const setCheckoutOpen = useBookingStore((s) => s.setCheckoutOpen);
  const selectedMovieId = useBookingStore((s) => s.selectedMovieId);
  const selectedDate = useBookingStore((s) => s.selectedDate);
  const selectedShowtime = useBookingStore((s) => s.selectedShowtime);
  const selectedSeats = useBookingStore((s) => s.selectedSeats);
  const seatsByName = useBookingStore((s) => s.seatsByName);
  const lastBooking = useBookingStore((s) => s.lastBooking);
  const clearLastBooking = useBookingStore((s) => s.clearLastBooking);
  const confirmBooking = useBookingStore((s) => s.confirmBooking);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [error, setError] = useState('');

  const movie = useMemo(
    () => MOVIES.find((m) => m.id === selectedMovieId) || MOVIES[0],
    [selectedMovieId],
  );

  const dateObj = useMemo(
    () => SHOW_DATES.find((d) => d.key === selectedDate) || SHOW_DATES[0],
    [selectedDate],
  );

  const seatDetails = useMemo(
    () => selectedSeats.map((id) => seatsByName[id]).filter(Boolean),
    [selectedSeats, seatsByName],
  );

  const subtotal = seatDetails.reduce((sum, s) => sum + s.price, 0);
  const fees = seatDetails.length * CONVENIENCE_FEE_PER_SEAT;
  const total = subtotal + fees;

  if (!checkoutOpen) return null;

  const handleClose = () => {
    setError('');
    clearLastBooking();
    setCheckoutOpen(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = customerName.trim();
    const trimmedEmail = customerEmail.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address for your e-ticket.');
      return;
    }

    setError('');
    const ticket = confirmBooking({
      customerName: trimmedName,
      customerEmail: trimmedEmail,
    });
    if (ticket) {
      setCustomerName('');
      setCustomerEmail('');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ticket Checkout"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-lg overflow-hidden border border-sky-400/30 bg-[#080d1f] shadow-[0_24px_80px_rgba(0,0,0,0.8)]">
        {lastBooking ? (
          <div className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Booking Confirmed
                </span>
                <h2 className="mt-2 text-xl font-bold text-white">
                  {lastBooking.movieTitle}
                </h2>
                <p className="text-xs text-slate-400">
                  {lastBooking.format} • {lastBooking.hall}
                </p>
              </div>
              <TicketQrGraphic code={lastBooking.bookingId} />
            </div>

            <div className="my-5 grid grid-cols-2 gap-3 border border-slate-800 bg-slate-900/70 p-4 text-xs">
              <div>
                <p className="text-slate-400">Booking Ref</p>
                <p className="mt-0.5 font-semibold text-cyan-300">
                  {lastBooking.bookingId}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Showtime</p>
                <p className="mt-0.5 font-semibold text-white">
                  {lastBooking.dateLabel} • {lastBooking.showtime}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Guest</p>
                <p className="mt-0.5 font-medium text-slate-200">
                  {lastBooking.customerName}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Total Paid</p>
                <p className="mt-0.5 font-semibold text-emerald-300">
                  {formatCurrency(lastBooking.total)}
                </p>
              </div>
              <div className="col-span-2 border-t border-slate-800 pt-2.5">
                <p className="text-slate-400">Confirmed Seats</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {lastBooking.seats.map((s) => (
                    <span
                      key={s.id}
                      className="border border-cyan-400/35 bg-cyan-500/15 px-2 py-0.5 text-xs font-semibold text-cyan-200"
                    >
                      {s.label} ({s.tierName})
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => downloadTicketText(lastBooking)}
                className="inline-flex items-center gap-1.5 border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-400/50 hover:text-white"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download E-Ticket
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex items-center gap-1.5 bg-cyan-400 px-5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to 3D Hall
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                {movie.posterImage && (
                  <img
                    src={movie.posterImage}
                    alt={`${movie.title} poster`}
                    className="h-16 w-11 shrink-0 border border-white/20 object-cover"
                  />
                )}
                <div>
                  <p className="font-orbitron text-[10px] font-bold tracking-wider text-cyan-400 uppercase">
                    NEONVERSE Checkout
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-white">
                    {movie.title}
                  </h2>
                  <p className="text-xs text-slate-300">
                    {movie.director} • {movie.genre} • {movie.format}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {dateObj.fullLabel} at {selectedShowtime}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close checkout"
                className="border border-slate-800 p-1.5 text-slate-400 transition hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {movie.synopsis && (
              <p className="mt-3 border-l-2 border-cyan-400/60 bg-slate-900/50 px-3 py-1.5 text-[11px] text-slate-300">
                {movie.synopsis}
              </p>
            )}

            <div className="nv-scroll mt-4 max-h-40 space-y-1.5 overflow-y-auto border border-slate-800 bg-slate-900/60 p-3">
              {seatDetails.map((seat) => (
                <div
                  key={seat.id}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="text-slate-200">
                    <span className="font-semibold text-cyan-300">
                      {seat.label}
                    </span>{' '}
                    <span className="text-slate-400">• {seat.tierName}</span>
                  </span>
                  <span className="text-slate-200">
                    {formatCurrency(seat.price)}
                  </span>
                </div>
              ))}
              <div className="border-t border-slate-800 pt-2 text-xs text-slate-400">
                <div className="flex justify-between">
                  <span>
                    Convenience Fee ({seatDetails.length} ×{' '}
                    {formatCurrency(CONVENIENCE_FEE_PER_SEAT, false)})
                  </span>
                  <span>{formatCurrency(fees)}</span>
                </div>
                <div className="mt-1 flex justify-between text-sm font-semibold text-white">
                  <span>Total</span>
                  <span className="text-cyan-300">{formatCurrency(total)}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="nv-customer-name"
                  className="block text-xs font-medium text-slate-300"
                >
                  Full Name
                </label>
                <input
                  id="nv-customer-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Alex Mercer"
                  className="mt-1 w-full border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="nv-customer-email"
                  className="block text-xs font-medium text-slate-300"
                >
                  Email for E-Ticket
                </label>
                <input
                  id="nv-customer-email"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="alex@neonverse.io"
                  className="mt-1 w-full border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="mt-3 border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 transition hover:text-white"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={seatDetails.length === 0}
                className="inline-flex items-center gap-1.5 bg-gradient-to-r from-cyan-400 to-sky-400 px-5 py-2 text-xs font-bold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.45)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                Confirm &amp; Pay {formatCurrency(total)}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
