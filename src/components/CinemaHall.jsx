import { useEffect, useMemo, useRef } from 'react';
import { CameraControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { CAMERA_PRESETS, MOVIES, parseSeatName } from '../data/movies';
import { getShowtimeKey, useBookingStore } from '../store/useBookingStore';

const MODEL_URL = '/model/neonverse%20hall.glb';
const SCREEN_TARGET = [0, 5.65, -6.6];

const HALL_BOUNDARY = new THREE.Box3(
  new THREE.Vector3(-9.9, 0.5, -6.9),
  new THREE.Vector3(9.9, 10.6, 14.4),
);

function findSeatObject(object) {
  let current = object;
  while (current && (!current.name || !current.name.startsWith('Seat_'))) {
    current = current.parent;
  }
  return current && current.name?.startsWith('Seat_') ? current : null;
}

function createSeatMaterialVariants(baseLeather, basePiping) {
  const makeVariant = (base, overrides) => {
    if (!base) return null;
    const mat = base.clone();
    if (overrides.color) mat.color = new THREE.Color(overrides.color);
    if (overrides.emissive) mat.emissive = new THREE.Color(overrides.emissive);
    if (overrides.emissiveIntensity !== undefined) {
      mat.emissiveIntensity = overrides.emissiveIntensity;
    }
    if (overrides.roughness !== undefined) mat.roughness = overrides.roughness;
    mat.needsUpdate = true;
    return mat;
  };

  return {
    selected: {
      leather: makeVariant(baseLeather, {
        color: '#0c4a6e',
        emissive: '#00f0ff',
        emissiveIntensity: 0.7,
        roughness: 0.34,
      }),
      piping: makeVariant(basePiping, {
        color: '#67e8f9',
        emissive: '#00f0ff',
        emissiveIntensity: 1.5,
      }),
    },
    hovered: {
      leather: makeVariant(baseLeather, {
        color: '#172554',
        emissive: '#38bdf8',
        emissiveIntensity: 0.45,
        roughness: 0.38,
      }),
      piping: makeVariant(basePiping, {
        color: '#93c5fd',
        emissive: '#38bdf8',
        emissiveIntensity: 1.1,
      }),
    },
    booked: {
      leather: makeVariant(baseLeather, {
        color: '#3b1219',
        emissive: '#991b1b',
        emissiveIntensity: 0.22,
        roughness: 0.6,
      }),
      piping: makeVariant(basePiping, {
        color: '#f87171',
        emissive: '#dc2626',
        emissiveIntensity: 0.45,
      }),
    },
  };
}

function applySeatMaterials(seatMap, variants, bookedSet, selectedSet, hoveredSeat) {
  if (!variants) return;
  seatMap.forEach((meshes, seatId) => {
    let stateKey = 'available';
    if (bookedSet.has(seatId)) {
      stateKey = 'booked';
    } else if (selectedSet.has(seatId)) {
      stateKey = 'selected';
    } else if (hoveredSeat === seatId) {
      stateKey = 'hovered';
    }

    for (const { mesh, matName } of meshes) {
      if (stateKey === 'available') {
        mesh.material = mesh.userData.originalMaterial;
        continue;
      }
      const targetVariant = variants[stateKey];
      if (matName === 'Leather_Charcoal' && targetVariant.leather) {
        mesh.material = targetVariant.leather;
      } else if (matName === 'Piping_Stitch' && targetVariant.piping) {
        mesh.material = targetVariant.piping;
      } else {
        mesh.material = mesh.userData.originalMaterial;
      }
    }
  });
}

export default function CinemaHall() {
  const { scene } = useGLTF(MODEL_URL);
  const controlsRef = useRef(null);
  const seatMeshesRef = useRef(new Map());
  const variantsRef = useRef(null);

  const selectedMovieId = useBookingStore((s) => s.selectedMovieId);
  const selectedShowtime = useBookingStore((s) => s.selectedShowtime);
  const selectedSeats = useBookingStore((s) => s.selectedSeats);
  const bookedByShowtime = useBookingStore((s) => s.bookedByShowtime);
  const hoveredSeat = useBookingStore((s) => s.hoveredSeat);
  const activePovSeat = useBookingStore((s) => s.activePovSeat);
  const cameraPreset = useBookingStore((s) => s.cameraPreset);
  const cameraTrigger = useBookingStore((s) => s.cameraTrigger);

  const registerSeats = useBookingStore((s) => s.registerSeats);
  const toggleSeat = useBookingStore((s) => s.toggleSeat);
  const enterSeatPov = useBookingStore((s) => s.enterSeatPov);
  const setHoveredSeat = useBookingStore((s) => s.setHoveredSeat);

  const activeMovie = useMemo(
    () => MOVIES.find((m) => m.id === selectedMovieId) || MOVIES[0],
    [selectedMovieId],
  );

  const bookedSet = useMemo(() => {
    const key = getShowtimeKey(selectedMovieId, selectedShowtime);
    return new Set(bookedByShowtime[key] || []);
  }, [bookedByShowtime, selectedMovieId, selectedShowtime]);

  const selectedSet = useMemo(() => new Set(selectedSeats), [selectedSeats]);

  // Discover all seats in the GLB once, cache original mesh materials, and build state variants
  useEffect(() => {
    scene.updateMatrixWorld(true);
    const seatList = [];
    const seatMap = new Map();
    const worldPos = new THREE.Vector3();
    let sampleLeather = null;
    let samplePiping = null;

    scene.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        if (obj.material.name === 'IMAX_Curved_Screen_Scope') {
          obj.material.emissiveIntensity = 1.35;
        }
        if (obj.material.name === 'Neon_Blue_LED_Core') {
          obj.material.emissiveIntensity = 2.8;
        }
      }

      if (!obj.name || !obj.name.startsWith('Seat_')) return;
      const parsed = parseSeatName(obj.name);
      if (!parsed) return;

      obj.getWorldPosition(worldPos);
      const meshes = [];
      obj.traverse((child) => {
        if (child.isMesh && child.material) {
          if (!child.userData.originalMaterial) {
            child.userData.originalMaterial = child.material;
          }
          const matName = child.userData.originalMaterial.name;
          if (matName === 'Leather_Charcoal' && !sampleLeather) {
            sampleLeather = child.userData.originalMaterial;
          }
          if (matName === 'Piping_Stitch' && !samplePiping) {
            samplePiping = child.userData.originalMaterial;
          }
          meshes.push({ mesh: child, matName });
        }
      });

      seatMap.set(parsed.id, meshes);
      seatList.push({
        ...parsed,
        position: [worldPos.x, worldPos.y, worldPos.z],
      });
    });

    seatMeshesRef.current = seatMap;
    registerSeats(seatList);

    const createdVariants = createSeatMaterialVariants(sampleLeather, samplePiping);
    variantsRef.current = createdVariants;

    return () => {
      Object.values(createdVariants).forEach((pair) => {
        pair.leather?.dispose();
        pair.piping?.dispose();
      });
      variantsRef.current = null;
      document.body.style.cursor = 'auto';
    };
  }, [scene, registerSeats]);

  // Apply visual material state to every seat without mutating shared GLB materials
  useEffect(() => {
    applySeatMaterials(
      seatMeshesRef.current,
      variantsRef.current,
      bookedSet,
      selectedSet,
      hoveredSeat,
    );
  }, [bookedSet, selectedSet, hoveredSeat]);

  // Update pointer cursor cleanly on hover
  useEffect(() => {
    if (!hoveredSeat) {
      document.body.style.cursor = 'auto';
      return;
    }
    document.body.style.cursor = bookedSet.has(hoveredSeat) ? 'not-allowed' : 'pointer';
  }, [hoveredSeat, bookedSet]);

  // Configure camera boundaries once
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.boundaryEnclosesCamera = true;
    controls.setBoundary(HALL_BOUNDARY);
    controls.smoothTime = 0.55;
  }, []);

  // Smooth camera transitions for Seat POV and camera presets
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (activePovSeat) {
      const [x, y, z] = activePovSeat.position;
      // Seated adult eye level (~1.12m above chair base, slightly forward of headrest)
      controls.setLookAt(
        x,
        y + 1.12,
        z - 0.14,
        SCREEN_TARGET[0],
        SCREEN_TARGET[1],
        SCREEN_TARGET[2],
        true,
      );
    } else {
      const preset = CAMERA_PRESETS[cameraPreset] || CAMERA_PRESETS.overview;
      controls.setLookAt(
        preset.position[0],
        preset.position[1],
        preset.position[2],
        preset.target[0],
        preset.target[1],
        preset.target[2],
        true,
      );
    }
  }, [activePovSeat, cameraPreset, cameraTrigger]);

  const handlePointerMove = (e) => {
    e.stopPropagation();
    const seatObj = findSeatObject(e.object);
    const nextId = seatObj ? seatObj.name : null;
    if (nextId !== hoveredSeat) {
      setHoveredSeat(nextId);
    }
  };

  const handleClick = (e) => {
    // Ignore drag-orbit releases so orbiting never triggers accidental seat selection
    if (e.delta > 5) return;
    e.stopPropagation();
    const seatObj = findSeatObject(e.object);
    if (seatObj) {
      toggleSeat(seatObj.name);
    }
  };

  const handleDoubleClick = (e) => {
    if (e.delta > 5) return;
    e.stopPropagation();
    const seatObj = findSeatObject(e.object);
    if (seatObj) {
      enterSeatPov(seatObj.name);
    }
  };

  return (
    <>
      <CameraControls
        ref={controlsRef}
        makeDefault
        minDistance={1.2}
        maxDistance={20.5}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI * 0.58}
        dollySpeed={0.85}
        truckSpeed={0.8}
      />

      {/* Balanced dark-auditorium lighting + dynamic IMAX screen bounce */}
      <ambientLight intensity={0.45} color="#b8d4ff" />
      <hemisphereLight args={['#93c5fd', '#0f172a', 0.95]} />
      <directionalLight position={[0, 10.6, 2.5]} intensity={0.7} color="#e0f2fe" />

      {/* IMAX Screen Bounce Light */}
      <pointLight
        position={[0, 5.6, -4.3]}
        color={activeMovie.screenAccent}
        intensity={42}
        distance={28}
        decay={1.4}
      />

      {/* Overhead Auditorium Downlights */}
      <pointLight position={[-5.4, 10.2, 4.2]} color="#dbeafe" intensity={15} distance={22} decay={1.6} />
      <pointLight position={[5.4, 10.2, 4.2]} color="#dbeafe" intensity={15} distance={22} decay={1.6} />
      <pointLight position={[0, 10.2, 11.4]} color="#c4b5fd" intensity={18} distance={22} decay={1.6} />

      <primitive
        object={scene}
        onPointerMove={handlePointerMove}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
      />
    </>
  );
}

useGLTF.preload(MODEL_URL);
