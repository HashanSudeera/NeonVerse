import { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { MOVIES } from '../data/movies';
import CinemaHall from './CinemaHall';
import ErrorBoundary from './ErrorBoundary';
import { useBookingStore } from '../store/useBookingStore';

function LoadingOverlay() {
  const { active, progress } = useProgress();
  if (!active) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#050814]/85 backdrop-blur-md">
      <div className="flex flex-col items-center gap-4 border border-sky-400/25 bg-slate-950/80 px-8 py-6 shadow-2xl">
        <div className="h-10 w-10 animate-spin border-2 border-sky-400/20 border-t-cyan-400" />
        <div className="text-center">
          <p className="text-sm font-semibold tracking-wide text-slate-100">
            Loading NeonVerse IMAX Hall
          </p>
          <p className="mt-1 font-mono text-xs text-cyan-300">
            {Math.round(progress)}%
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SceneCanvas() {
  const selectedMovieId = useBookingStore((s) => s.selectedMovieId);
  const setHoveredSeat = useBookingStore((s) => s.setHoveredSeat);
  const povLocked = useBookingStore((s) => s.povLocked);
  const unlockPov = useBookingStore((s) => s.unlockPov);

  const activeMovie = useMemo(
    () => MOVIES.find((m) => m.id === selectedMovieId) || MOVIES[0],
    [selectedMovieId],
  );
  const bgColor = activeMovie.hallTheme?.fogColor || '#050814';

  const handleContextMenu = (e) => {
    e.preventDefault();
    if (povLocked) {
      unlockPov();
    }
  };

  return (
    <ErrorBoundary>
      <div
        className="relative h-full w-full"
        onPointerLeave={() => setHoveredSeat(null)}
        onContextMenu={handleContextMenu}
      >
        <Canvas
          camera={{ position: [0, 8.2, 14.4], fov: 56, near: 0.1, far: 120 }}
          dpr={[1, 1.5]}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.2,
          }}
        >
          <color attach="background" args={[bgColor]} />
          <fog attach="fog" args={[bgColor, 24, 48]} />
          <Suspense fallback={null}>
            <CinemaHall />
          </Suspense>
        </Canvas>
        <LoadingOverlay />
      </div>
    </ErrorBoundary>
  );
}
