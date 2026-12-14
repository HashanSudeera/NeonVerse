import { useEffect, useMemo, useRef } from 'react';
import { CameraControls, CameraControlsImpl, useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CAMERA_PRESETS, MOVIES, parseSeatName } from '../data/movies';
import { getShowtimeKey, useBookingStore } from '../store/useBookingStore';

const MODEL_URL = '/model/neonverse%20hall.glb';
const SCREEN_TARGET = [0, 5.65, -6.6];
const SCREEN_ASPECT = 19.4 / 9.6;
const SLIDE_DURATION_MS = 10000;
const SLIDE_FADE_MS = 800;

function computeCoverScale(imgWidth, imgHeight) {
  const imgAspect = imgWidth && imgHeight ? imgWidth / imgHeight : SCREEN_ASPECT;
  if (imgAspect < SCREEN_ASPECT) {
    return new THREE.Vector2(1, imgAspect / SCREEN_ASPECT);
  }
  return new THREE.Vector2(SCREEN_ASPECT / imgAspect, 1);
}

function createScreenSlideShaderMaterial(initialTexture, initialScale) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexA: { value: initialTexture },
      uTexB: { value: initialTexture },
      uScaleA: { value: initialScale.clone() },
      uScaleB: { value: initialScale.clone() },
      uMix: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexA;
      uniform sampler2D uTexB;
      uniform vec2 uScaleA;
      uniform vec2 uScaleB;
      uniform float uMix;
      varying vec2 vUv;

      void main() {
        vec2 uvA = (vUv - 0.5) * uScaleA + 0.5;
        vec2 uvB = (vUv - 0.5) * uScaleB + 0.5;
        vec4 colA = texture2D(uTexA, uvA);
        vec4 colB = texture2D(uTexB, uvB);
        vec4 color = mix(colA, colB, uMix);

        float dist = distance(vUv, vec2(0.5));
        float vig = smoothstep(0.76, 0.34, dist);
        color.rgb *= mix(0.62, 1.06, vig);

        gl_FragColor = color;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    toneMapped: true,
  });
}

function createSlideTexture(image) {
  const texture = new THREE.Texture(image);
  // glTF uses top-left UV origin (v=0 at top, v=1 at bottom)
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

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

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = text.split(/\s+/);
  let line = '';
  let lineCount = 0;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y + lineCount * lineHeight);
      line = words[i];
      lineCount += 1;
      if (lineCount >= maxLines) break;
    } else {
      line = testLine;
    }
  }
  if (line && lineCount < maxLines) {
    ctx.fillText(line, x, y + lineCount * lineHeight);
  }
}

function createScreenPosterTexture(movie, img) {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Deep cinema base
  ctx.fillStyle = '#050814';
  ctx.fillRect(0, 0, width, height);

  // Atmospheric wide backdrop from poster image
  const imgAspect = img.naturalWidth / img.naturalHeight || 2 / 3;
  const canvasAspect = width / height;
  let drawW = width;
  let drawH = height;
  let drawX = 0;
  let drawY = 0;
  if (imgAspect > canvasAspect) {
    drawW = height * imgAspect;
    drawX = (width - drawW) / 2;
  } else {
    drawH = width / imgAspect;
    drawY = (height - drawH) * 0.3;
  }

  ctx.save();
  ctx.globalAlpha = 0.36;
  ctx.filter = 'blur(18px) saturate(1.15)';
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();

  // Cinematic vignette overlay for legible title & depth
  const grad = ctx.createLinearGradient(0, 0, width, 0);
  grad.addColorStop(0, 'rgba(5, 8, 20, 0.85)');
  grad.addColorStop(0.35, 'rgba(5, 8, 20, 0.45)');
  grad.addColorStop(0.65, 'rgba(5, 8, 20, 0.78)');
  grad.addColorStop(1, 'rgba(5, 8, 20, 0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Crisp 2:3 Hero Poster Frame on left-center
  const posterH = 840;
  const posterW = Math.round(posterH * imgAspect);
  const posterX = 240;
  const posterY = (height - posterH) / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 16;
  ctx.drawImage(img, posterX, posterY, posterW, posterH);
  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(posterX, posterY, posterW, posterH);

  // Right-side film title & credits
  const textX = posterX + posterW + 96;
  const textMaxW = width - textX - 180;

  ctx.fillStyle = '#22d3ee';
  ctx.font = '600 22px "Sora", sans-serif';
  ctx.fillText(`NEONVERSE CINEMA  •  ${movie.format.toUpperCase()}`, textX, 300);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 84px "Orbitron", "Sora", sans-serif';
  ctx.fillText(movie.title.toUpperCase(), textX, 405);

  ctx.fillStyle = '#fdba74';
  ctx.font = '600 26px "Sora", sans-serif';
  ctx.fillText(
    `A FILM BY ${movie.director.toUpperCase()}  •  ${movie.genre.toUpperCase()}`,
    textX,
    465,
  );

  if (movie.synopsis) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
    ctx.font = '400 25px "Sora", sans-serif';
    wrapCanvasText(ctx, movie.synopsis, textX, 540, textMaxW, 38, 3);
  }

  // Sharp Cyan Badge
  const badgeY = 700;
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(textX, badgeY, 470, 52);
  ctx.fillStyle = '#050814';
  ctx.font = '700 20px "Sora", sans-serif';
  ctx.fillText('NOW SHOWING  •  PICK YOUR SEAT POV', textX + 24, badgeY + 33);

  const texture = new THREE.CanvasTexture(canvas);
  // glTF uses top-left UV origin (v=0 at top, v=1 at bottom)
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function applySingleSeatMaterial(meshes, seatId, variants, bookedSet, selectedSet, hoveredSeat) {
  if (!variants || !meshes) return;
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
}

function applyAllSeatMaterials(seatMap, variants, bookedSet, selectedSet, hoveredSeat) {
  if (!variants) return;
  seatMap.forEach((meshes, seatId) => {
    applySingleSeatMaterial(meshes, seatId, variants, bookedSet, selectedSet, hoveredSeat);
  });
}

function configureFreeControls(controls) {
  controls.minDistance = 0.25;
  controls.maxDistance = 20.5;
  controls.minPolarAngle = 0.2;
  controls.maxPolarAngle = Math.PI * 0.58;
  controls.azimuthRotateSpeed = 1.0;
  controls.polarRotateSpeed = 1.0;
  controls.mouseButtons.left = CameraControlsImpl.ACTION.ROTATE;
  controls.mouseButtons.right = CameraControlsImpl.ACTION.TRUCK;
  controls.mouseButtons.wheel = CameraControlsImpl.ACTION.DOLLY;
  controls.touches.two = CameraControlsImpl.ACTION.TOUCH_DOLLY_TRUCK;
}

function configureLockedPovControls(controls) {
  controls.minDistance = 0.02;
  controls.maxDistance = 0.02;
  controls.minPolarAngle = 0.65;
  controls.maxPolarAngle = Math.PI * 0.68;
  controls.azimuthRotateSpeed = 0.55;
  controls.polarRotateSpeed = 0.45;
  controls.mouseButtons.left = CameraControlsImpl.ACTION.ROTATE;
  controls.mouseButtons.right = CameraControlsImpl.ACTION.NONE;
  controls.mouseButtons.wheel = CameraControlsImpl.ACTION.NONE;
  controls.touches.two = CameraControlsImpl.ACTION.NONE;
}

export default function CinemaHall() {
  const { scene } = useGLTF(MODEL_URL);
  const gl = useThree((s) => s.gl);
  const controlsRef = useRef(null);
  const seatMeshesRef = useRef(new Map());
  const variantsRef = useRef(null);
  const wasLockedRef = useRef(false);
  const isFirstMountRef = useRef(true);
  const lastCenterTriggerRef = useRef(0);
  const screenMeshRef = useRef(null);
  const screenMatRef = useRef(null);
  const screenOrigRef = useRef(null);
  const slideshowRef = useRef(null);
  const hallLightMatsRef = useRef(new Map());
  const prevHoveredRef = useRef(null);
  const bookedSetRef = useRef(new Set());
  const selectedSetRef = useRef(new Set());

  const selectedMovieId = useBookingStore((s) => s.selectedMovieId);
  const selectedDate = useBookingStore((s) => s.selectedDate);
  const selectedShowtime = useBookingStore((s) => s.selectedShowtime);
  const selectedSeats = useBookingStore((s) => s.selectedSeats);
  const bookedByShowtime = useBookingStore((s) => s.bookedByShowtime);
  const hoveredSeat = useBookingStore((s) => s.hoveredSeat);
  const activePovSeat = useBookingStore((s) => s.activePovSeat);
  const povLocked = useBookingStore((s) => s.povLocked);
  const cameraPreset = useBookingStore((s) => s.cameraPreset);
  const cameraTrigger = useBookingStore((s) => s.cameraTrigger);
  const centerPovTrigger = useBookingStore((s) => s.centerPovTrigger);

  const registerSeats = useBookingStore((s) => s.registerSeats);
  const toggleSeat = useBookingStore((s) => s.toggleSeat);
  const enterSeatPov = useBookingStore((s) => s.enterSeatPov);
  const setHoveredSeat = useBookingStore((s) => s.setHoveredSeat);

  const activeMovie = useMemo(
    () => MOVIES.find((m) => m.id === selectedMovieId) || MOVIES[0],
    [selectedMovieId],
  );

  const bookedSet = useMemo(() => {
    const key = getShowtimeKey(selectedMovieId, selectedDate, selectedShowtime);
    return new Set(bookedByShowtime[key] || []);
  }, [bookedByShowtime, selectedMovieId, selectedDate, selectedShowtime]);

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
          if (!screenOrigRef.current) {
            screenOrigRef.current = {
              material: obj.material,
              map: obj.material.map,
              emissiveMap: obj.material.emissiveMap,
              emissive: obj.material.emissive.clone(),
              emissiveIntensity: 1.35,
            };
          }
          screenMeshRef.current = obj;
          screenMatRef.current = obj.material;
          obj.material.emissiveIntensity = 1.35;
        }
        if (obj.material.name === 'Neon_Blue_LED_Core') {
          obj.material.emissiveIntensity = 2.8;
        }
        if (
          (obj.material.name === 'Neon_Blue_LED_Core' ||
            obj.material.name === 'Neon_Blue_LED_Glow' ||
            obj.material.name === 'Ceiling_Downlight_Emissive') &&
          !hallLightMatsRef.current.has(obj.material)
        ) {
          hallLightMatsRef.current.set(obj.material, {
            name: obj.material.name,
            color: obj.material.color.clone(),
            emissive: obj.material.emissive.clone(),
            emissiveIntensity: obj.material.emissiveIntensity,
          });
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

  // Update 3D IMAX Screen texture: zero-lag GPU ShaderMaterial 10s slideshow, poster fallback, or GLB default
  useEffect(() => {
    const screenMesh = screenMeshRef.current;
    const mat = screenMatRef.current;
    const orig = screenOrigRef.current;
    if (!screenMesh || !mat || !orig) return undefined;

    let cancelled = false;
    let generatedTexture = null;
    let slideShaderMat = null;
    let intervalId = null;
    const slideEntries = [];

    const restoreDefaultScreen = () => {
      screenMesh.material = orig.material;
      mat.map = orig.map;
      mat.emissiveMap = orig.emissiveMap;
      mat.emissive.copy(orig.emissive);
      mat.emissiveIntensity = orig.emissiveIntensity;
      mat.needsUpdate = true;
    };

    if (activeMovie.screenSlides && activeMovie.screenSlides.length > 0) {
      const totalSlides = activeMovie.screenSlides.length;
      slideEntries.length = totalSlides;
      slideEntries.fill(null);

      const state = {
        shaderMat: null,
        slides: slideEntries,
        currentIndex: 0,
        fadeStart: 0,
        fading: false,
      };
      slideshowRef.current = state;

      activeMovie.screenSlides.forEach((src, index) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = src;

        const prepareSlide = async () => {
          try {
            if (img.decode) {
              await img.decode();
            } else {
              await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
              });
            }
          } catch {
            return;
          }
          if (cancelled) return;

          const tex = createSlideTexture(img);
          const scale = computeCoverScale(img.naturalWidth, img.naturalHeight);
          // Pre-upload texture to GPU VRAM on load so slide transitions do 0 texture uploads
          gl.initTexture(tex);
          slideEntries[index] = { tex, scale };

          if (!state.shaderMat && index === 0) {
            slideShaderMat = createScreenSlideShaderMaterial(tex, scale);
            state.shaderMat = slideShaderMat;
            screenMesh.material = slideShaderMat;

            intervalId = window.setInterval(() => {
              if (cancelled || !state.shaderMat) return;
              for (let offset = 1; offset <= totalSlides; offset += 1) {
                const candidate = (state.currentIndex + offset) % totalSlides;
                if (slideEntries[candidate] && candidate !== state.currentIndex) {
                  const prevEntry = slideEntries[state.currentIndex];
                  const nextEntry = slideEntries[candidate];
                  if (prevEntry) {
                    state.shaderMat.uniforms.uTexA.value = prevEntry.tex;
                    state.shaderMat.uniforms.uScaleA.value.copy(prevEntry.scale);
                  }
                  state.shaderMat.uniforms.uTexB.value = nextEntry.tex;
                  state.shaderMat.uniforms.uScaleB.value.copy(nextEntry.scale);
                  state.shaderMat.uniforms.uMix.value = 0;
                  state.currentIndex = candidate;
                  state.fadeStart = performance.now();
                  state.fading = true;
                  break;
                }
              }
            }, SLIDE_DURATION_MS);
          }
        };

        prepareSlide();
      });

      return () => {
        cancelled = true;
        if (intervalId !== null) window.clearInterval(intervalId);
        slideshowRef.current = null;
        restoreDefaultScreen();
        slideShaderMat?.dispose();
        slideEntries.forEach((entry) => entry?.tex?.dispose());
      };
    }

    if (!activeMovie.posterImage) {
      restoreDefaultScreen();
      return undefined;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      if (cancelled) return;
      if (document.fonts?.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // Proceed with fallback fonts if font loading throws
        }
      }
      if (cancelled) return;
      generatedTexture = createScreenPosterTexture(activeMovie, img);
      mat.map = generatedTexture;
      mat.emissiveMap = generatedTexture;
      mat.emissive.set('#ffffff');
      mat.emissiveIntensity = 1.05;
      mat.needsUpdate = true;
    };
    img.src = activeMovie.posterImage;

    return () => {
      cancelled = true;
      if (generatedTexture) {
        restoreDefaultScreen();
        generatedTexture.dispose();
      }
    };
  }, [activeMovie, gl]);

  // Smooth GPU-only crossfade updates (changes a single float uniform; 0 texture uploads)
  useFrame(() => {
    const s = slideshowRef.current;
    if (!s || !s.fading || !s.shaderMat) return;
    const t = Math.min(1, (performance.now() - s.fadeStart) / SLIDE_FADE_MS);
    const eased = t * t * (3 - 2 * t);
    s.shaderMat.uniforms.uMix.value = eased;
    if (t >= 1) {
      s.fading = false;
    }
  });

  // Theme GLB hall LEDs & downlights to match the selected movie vibe (e.g. green for Doomsday)
  useEffect(() => {
    const theme = activeMovie.hallTheme;
    hallLightMatsRef.current.forEach((orig, mat) => {
      if (!theme) {
        mat.color.copy(orig.color);
        mat.emissive.copy(orig.emissive);
        mat.emissiveIntensity = orig.emissiveIntensity;
      } else if (orig.name === 'Neon_Blue_LED_Core') {
        mat.color.set(theme.ledCoreColor);
        mat.emissive.set(theme.ledCoreEmissive);
        mat.emissiveIntensity = theme.ledCoreIntensity;
      } else if (orig.name === 'Neon_Blue_LED_Glow') {
        mat.color.set(theme.ledGlowColor);
        mat.emissive.set(theme.ledGlowEmissive);
        mat.emissiveIntensity = theme.ledGlowIntensity;
      } else if (orig.name === 'Ceiling_Downlight_Emissive') {
        mat.emissive.set(theme.ceilingEmissive);
        mat.emissiveIntensity = theme.ceilingIntensity;
      }
      mat.needsUpdate = true;
    });
  }, [activeMovie]);

  // Apply booked/selected materials across seats when selection/booking changes
  useEffect(() => {
    bookedSetRef.current = bookedSet;
    selectedSetRef.current = selectedSet;
    applyAllSeatMaterials(
      seatMeshesRef.current,
      variantsRef.current,
      bookedSet,
      selectedSet,
      prevHoveredRef.current,
    );
  }, [bookedSet, selectedSet]);

  // Incremental hover update: touch only the 2 seats whose hover state changed
  useEffect(() => {
    const prevId = prevHoveredRef.current;
    prevHoveredRef.current = hoveredSeat;
    if (prevId) {
      applySingleSeatMaterial(
        seatMeshesRef.current.get(prevId),
        prevId,
        variantsRef.current,
        bookedSetRef.current,
        selectedSetRef.current,
        hoveredSeat,
      );
    }
    if (hoveredSeat && hoveredSeat !== prevId) {
      applySingleSeatMaterial(
        seatMeshesRef.current.get(hoveredSeat),
        hoveredSeat,
        variantsRef.current,
        bookedSetRef.current,
        selectedSetRef.current,
        hoveredSeat,
      );
    }
  }, [hoveredSeat]);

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
    configureFreeControls(controls);
  }, []);

  // Smooth camera transitions for Locked Seat POV, Free Mode unlock, and presets
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return undefined;

    let cancelled = false;
    const isFirstMount = isFirstMountRef.current;
    isFirstMountRef.current = false;

    if (activePovSeat && povLocked) {
      const alreadyLockedInPov = wasLockedRef.current;
      wasLockedRef.current = true;
      const [x, y, z] = activePovSeat.position;
      // Seated adult eye level (~1.12m above chair base, slightly forward of headrest)
      const eye = new THREE.Vector3(x, y + 1.12, z - 0.14);

      if (alreadyLockedInPov) {
        // Already in Locked Seat POV: slide smoothly to the new chair WITHOUT rotating the camera
        const curPos = new THREE.Vector3();
        const curTgt = new THREE.Vector3();
        controls.getPosition(curPos);
        controls.getTarget(curTgt);
        const forward = curTgt.sub(curPos);
        if (forward.lengthSq() < 1e-8) {
          forward.set(0, 0, -1);
        } else {
          forward.normalize();
        }
        const nextPivot = eye.clone().addScaledVector(forward, 0.02);

        configureLockedPovControls(controls);
        controls.setLookAt(
          eye.x,
          eye.y,
          eye.z,
          nextPivot.x,
          nextPivot.y,
          nextPivot.z,
          true,
        );
      } else {
        // Flying in from Overview or Free Mode: sweep to seat facing the IMAX screen, then lock
        const screenTarget = new THREE.Vector3(...SCREEN_TARGET);
        const dir = screenTarget.clone().sub(eye).normalize();
        const pivot = eye.clone().addScaledVector(dir, 0.02);

        controls.minDistance = 0.02;
        controls.maxDistance = 22;
        controls.minPolarAngle = 0.2;
        controls.maxPolarAngle = Math.PI * 0.68;
        controls.mouseButtons.right = CameraControlsImpl.ACTION.NONE;
        controls.mouseButtons.wheel = CameraControlsImpl.ACTION.NONE;
        controls.touches.two = CameraControlsImpl.ACTION.NONE;

        controls
          .setLookAt(
            eye.x,
            eye.y,
            eye.z,
            screenTarget.x,
            screenTarget.y,
            screenTarget.z,
            true,
          )
          .then(() => {
            if (cancelled) return;
            // Lock camera position at seat eye point for in-place left/right/up/down look-around
            configureLockedPovControls(controls);
            controls.setLookAt(eye.x, eye.y, eye.z, pivot.x, pivot.y, pivot.z, false);
          });
      }
    } else if (activePovSeat && !povLocked) {
      // Unlocked from Locked Seat POV into Free Mode without moving camera
      const wasLocked = wasLockedRef.current;
      wasLockedRef.current = false;
      configureFreeControls(controls);

      if (wasLocked) {
        const pos = new THREE.Vector3();
        const tgt = new THREE.Vector3();
        controls.getPosition(pos);
        controls.getTarget(tgt);
        const forward = tgt.sub(pos).normalize();
        if (forward.lengthSq() < 0.0001) forward.set(0, 0, -1);
        const freeTarget = pos
          .clone()
          .addScaledVector(forward, 3.0)
          .clamp(HALL_BOUNDARY.min, HALL_BOUNDARY.max);
        controls.setLookAt(
          pos.x,
          pos.y,
          pos.z,
          freeTarget.x,
          freeTarget.y,
          freeTarget.z,
          false,
        );
      }
    } else {
      wasLockedRef.current = false;
      configureFreeControls(controls);
      const preset = CAMERA_PRESETS[cameraPreset] || CAMERA_PRESETS.overview;
      controls.setLookAt(
        preset.position[0],
        preset.position[1],
        preset.position[2],
        preset.target[0],
        preset.target[1],
        preset.target[2],
        !isFirstMount,
      );
    }

    return () => {
      cancelled = true;
    };
  }, [activePovSeat, povLocked, cameraPreset, cameraTrigger]);

  // Re-center locked POV view straight toward the IMAX screen when requested
  useEffect(() => {
    if (centerPovTrigger === 0 || centerPovTrigger === lastCenterTriggerRef.current) {
      return;
    }
    lastCenterTriggerRef.current = centerPovTrigger;
    const controls = controlsRef.current;
    if (!controls || !activePovSeat || !povLocked) return;
    const [x, y, z] = activePovSeat.position;
    const eye = new THREE.Vector3(x, y + 1.12, z - 0.14);
    const dir = new THREE.Vector3(...SCREEN_TARGET).sub(eye).normalize();
    const pivot = eye.clone().addScaledVector(dir, 0.02);
    configureLockedPovControls(controls);
    controls.setLookAt(eye.x, eye.y, eye.z, pivot.x, pivot.y, pivot.z, true);
  }, [centerPovTrigger, activePovSeat, povLocked]);

  const handlePointerMove = (e) => {
    e.stopPropagation();
    if (
      controlsRef.current &&
      controlsRef.current.currentAction !== CameraControlsImpl.ACTION.NONE
    ) {
      return;
    }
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

  const theme = activeMovie.hallTheme;

  return (
    <>
      <CameraControls
        ref={controlsRef}
        makeDefault
        dollySpeed={0.85}
        truckSpeed={0.8}
      />

      {/* Balanced dark-auditorium lighting + dynamic movie vibe & screen bounce */}
      <ambientLight
        intensity={theme?.ambientIntensity ?? 0.45}
        color={theme?.ambientColor ?? '#b8d4ff'}
      />
      <hemisphereLight
        args={[
          theme?.hemiSkyColor ?? '#93c5fd',
          theme?.hemiGroundColor ?? '#0f172a',
          0.95,
        ]}
      />
      <directionalLight
        position={[0, 10.6, 2.5]}
        intensity={0.7}
        color={theme?.dirColor ?? '#e0f2fe'}
      />

      {/* IMAX Screen Bounce Light */}
      <pointLight
        position={[0, 5.6, -4.3]}
        color={activeMovie.screenAccent}
        intensity={theme?.screenLightIntensity ?? 42}
        distance={28}
        decay={1.4}
      />

      {/* Overhead Auditorium Downlights (2 balanced point lights for lean shader passes) */}
      <pointLight
        position={[0, 10.2, 4.2]}
        color={theme?.downlightColor ?? '#dbeafe'}
        intensity={(theme?.downlightIntensity ?? 15) * 1.45}
        distance={26}
        decay={1.5}
      />
      <pointLight
        position={[0, 10.2, 11.4]}
        color={theme?.backLightColor ?? '#c4b5fd'}
        intensity={theme?.backLightIntensity ?? 18}
        distance={22}
        decay={1.6}
      />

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
