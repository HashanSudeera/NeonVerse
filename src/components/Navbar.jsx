import { useMemo } from 'react';
import { Lock, Ticket, Unlock } from 'lucide-react';
import { CAMERA_PRESETS, MOVIES, SHOW_DATES } from '../data/movies';
import { getShowtimeKey, useBookingStore } from '../store/useBookingStore';

export default function Navbar({ onToggleHistory }) {
  const selectedMovieId = useBookingStore((s) => s.selectedMovieId);
  const selectedDate = useBookingStore((s) => s.selectedDate);
  const selectedShowtime = useBookingStore((s) => s.selectedShowtime);
  const seatsByName = useBookingStore((s) => s.seatsByName);
  const selectedSeats = useBookingStore((s) => s.selectedSeats);
  const bookedByShowtime = useBookingStore((s) => s.bookedByShowtime);
  const bookingHistory = useBookingStore((s) => s.bookingHistory);
  const activePovSeat = useBookingStore((s) => s.activePovSeat);
  const povLocked = useBookingStore((s) => s.povLocked);
  const cameraPreset = useBookingStore((s) => s.cameraPreset);

  const setMovieAndShowtime = useBookingStore((s) => s.setMovieAndShowtime);
  const setSelectedDate = useBookingStore((s) => s.setSelectedDate);
  const setCameraPreset = useBookingStore((s) => s.setCameraPreset);
  const enterSeatPov = useBookingStore((s) => s.enterSeatPov);
  const centerPovScreen = useBookingStore((s) => s.centerPovScreen);
  const resetView = useBookingStore((s) => s.resetView);
  const showToast = useBookingStore((s) => s.showToast);

  const activeMovie = useMemo(
    () => MOVIES.find((m) => m.id === selectedMovieId) || MOVIES[0],
    [selectedMovieId],
  );

  const bookedSet = useMemo(() => {
    const key = getShowtimeKey(selectedMovieId, selectedDate, selectedShowtime);
    return new Set(bookedByShowtime[key] || []);
  }, [bookedByShowtime, selectedMovieId, selectedDate, selectedShowtime]);

  const totalSeatsCount = Object.keys(seatsByName).length || 305;
  const availableCount = Math.max(0, totalSeatsCount - bookedSet.size);

  const povInfo = activePovSeat ? seatsByName[activePovSeat.name] : null;
  const latestSelectedId =
    selectedSeats.length > 0 ? selectedSeats[selectedSeats.length - 1] : null;
  const latestSelectedSeat = latestSelectedId
    ? seatsByName[latestSelectedId]
    : null;
  const activePresetLabel =
    CAMERA_PRESETS[cameraPreset]?.label || CAMERA_PRESETS.overview.label;

  const centerSeat = povInfo || latestSelectedSeat;

  const handleCenterLabelClick = () => {
    if (povInfo) {
      if (povLocked) {
        centerPovScreen();
      } else {
        enterSeatPov(povInfo.id);
      }
      return;
    }
    if (latestSelectedSeat) {
      enterSeatPov(latestSelectedSeat.id);
      return;
    }
    showToast('Select or double-click any seat to preview its POV.', 'info');
  };

  const handleLockIconClick = () => {
    if (povInfo) {
      resetView();
      return;
    }
    if (latestSelectedSeat) {
      enterSeatPov(latestSelectedSeat.id);
    }
  };

  const isActivePov = Boolean(povInfo);
  const lockIconColor = !isActivePov
    ? 'text-slate-400'
    : povLocked
      ? 'text-slate-950'
      : 'text-amber-300';

  return (
    <header className="pointer-events-none absolute top-0 right-0 left-0 z-20 flex flex-col">
      {/* Top Brand Strip */}
      <div className="pointer-events-auto flex items-center justify-between bg-[#050814]/95 px-4 py-2 backdrop-blur-md">
        <div className="flex flex-col items-center leading-none">
          <span className="font-orbitron text-sm font-extrabold tracking-[0.14em] text-cyan-400 drop-shadow-[0_0_12px_rgba(34,211,238,0.5)] sm:text-base">
            NEONVERSE
          </span>
          <span className="mt-0.5 text-[9px] font-medium tracking-[0.44em] text-slate-300 lowercase">
            cinema
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          <span className="hidden text-slate-400 md:inline">
            {availableCount}/{totalSeatsCount} seats available
          </span>

          {bookingHistory.length > 0 && (
            <button
              type="button"
              onClick={onToggleHistory}
              className="inline-flex items-center gap-1.5 border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 font-medium text-emerald-300 transition hover:bg-emerald-500/25"
            >
              <Ticket className="h-3.5 w-3.5" />
              <span>Tickets ({bookingHistory.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Frosted Glass Sub-Navbar */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 border-y border-white/15 bg-slate-200/15 px-4 py-2 shadow-xl backdrop-blur-xl">
        {/* Left: Poster + Movie Info + Dates & Showtimes */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Movie Poster + Details */}
          <div className="flex items-center gap-2.5" title={activeMovie.synopsis}>
            {activeMovie.posterImage ? (
              <img
                src={activeMovie.posterImage}
                alt={`${activeMovie.title} poster`}
                className="h-12 w-8 shrink-0 border border-white/25 object-cover shadow-md"
              />
            ) : (
              <div
                className={`flex h-12 w-8 shrink-0 items-center justify-center border border-white/25 bg-gradient-to-br ${activeMovie.posterGradient} font-orbitron text-[10px] font-bold text-white shadow-md`}
              >
                {activeMovie.posterCode}
              </div>
            )}

            <div className="flex flex-col">
              <select
                aria-label="Select Movie"
                value={selectedMovieId}
                onChange={(e) => setMovieAndShowtime(e.target.value)}
                className="cursor-pointer bg-transparent pr-2 text-xs font-semibold text-white focus:bg-slate-900 focus:outline-none"
              >
                {MOVIES.map((movie) => (
                  <option
                    key={movie.id}
                    value={movie.id}
                    className="bg-slate-900 text-slate-100"
                  >
                    {movie.title}
                  </option>
                ))}
              </select>
              <span className="max-w-[230px] truncate pl-0.5 text-[10px] text-slate-200/85">
                {activeMovie.description}
              </span>
            </div>
          </div>

          {/* 7-Day Date Strip + Showtime Strip */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1">
              {SHOW_DATES.map((d) => {
                const isSelected = d.key === selectedDate;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setSelectedDate(d.key)}
                    className={`flex min-w-[28px] flex-col items-center px-1.5 py-0.5 leading-tight transition ${
                      isSelected
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'bg-white/20 text-slate-100 hover:bg-white/35'
                    }`}
                  >
                    <span className="text-[11px] font-bold">{d.dayNum}</span>
                    <span className="text-[8px] font-medium tracking-wider opacity-80">
                      {d.weekday}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1">
              {activeMovie.showtimes.map((time) => {
                const active = time === selectedShowtime;
                return (
                  <button
                    key={time}
                    type="button"
                    onClick={() => setMovieAndShowtime(activeMovie.id, time)}
                    className={`px-2 py-0.5 text-[10px] font-medium transition ${
                      active
                        ? 'bg-white/95 font-semibold text-slate-950 shadow-sm'
                        : 'bg-white/20 text-slate-100 hover:bg-white/35'
                    }`}
                  >
                    {time}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center: Clean 2-part POV Label + Lock Icon (click lock icon to exit POV) */}
        <div className="flex items-center border border-white/25 bg-[#080d1c]/95 shadow-lg">
          <button
            type="button"
            onClick={handleCenterLabelClick}
            title={
              povInfo
                ? povLocked
                  ? 'Click to center view on screen (Right-click in 3D for Free Mode)'
                  : `Click to re-lock Seat ${povInfo.label} POV`
                : centerSeat
                  ? `Click to enter Seat ${centerSeat.label} POV`
                  : 'Select a seat to preview POV'
            }
            className="cursor-pointer px-3.5 py-1.5 text-xs font-semibold transition hover:bg-white/10"
          >
            {povInfo ? (
              <span className={povLocked ? 'text-cyan-300' : 'text-amber-300'}>
                POV : Seat {povInfo.label}
              </span>
            ) : centerSeat ? (
              <span className="text-cyan-300">
                POV : Seat {centerSeat.label}
              </span>
            ) : (
              <span className="text-slate-200">{activePresetLabel}</span>
            )}
          </button>

          <button
            type="button"
            onClick={handleLockIconClick}
            aria-label={povInfo ? 'Exit Seat POV' : 'Enter Seat POV'}
            title={
              povInfo
                ? 'Click to exit POV'
                : centerSeat
                  ? `Enter Seat ${centerSeat.label} POV`
                  : 'POV Lock'
            }
            className={`flex items-center justify-center border-l border-white/20 px-2.5 py-1.5 transition ${
              povInfo
                ? povLocked
                  ? 'cursor-pointer bg-white/90 hover:bg-cyan-300'
                  : 'cursor-pointer bg-slate-800 hover:bg-slate-700'
                : centerSeat
                  ? 'cursor-pointer bg-white/15 hover:bg-white/25'
                  : 'bg-white/10 opacity-60'
            }`}
          >
            {!isActivePov || povLocked ? (
              <Lock className={`h-4 w-4 ${lockIconColor}`} aria-hidden="true" />
            ) : (
              <Unlock className={`h-4 w-4 ${lockIconColor}`} aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Right: Overview | Screen to Hall | VIP Balcony */}
        <div className="flex items-center border border-white/25 shadow-md">
          {Object.entries(CAMERA_PRESETS).map(([key, preset], idx) => {
            const isActive = !activePovSeat && cameraPreset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCameraPreset(key)}
                className={`px-3 py-1.5 text-xs font-medium transition ${
                  idx > 0 ? 'border-l border-slate-900/20' : ''
                } ${
                  isActive
                    ? 'bg-[#080d1c] text-white'
                    : 'bg-white/80 text-slate-900 hover:bg-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
