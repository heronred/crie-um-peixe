import React, { useEffect, useRef, useState } from 'react';
import { CatfishVector } from './CatfishVector';
import { LittleFrogVector } from './LittleFrogVector';
import type { PetState, TimeOfDayInfo } from '../types/pet';

import type { FoodKind } from './FoodMenuModal';

export interface FoodGrain {
  id: number;
  kind: FoodKind;
  x: number;
  y: number;
  vy: number;
}

interface RippleWave {
  id: number;
  x: number;
  y: number;
}

interface FloatingBadge {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

interface BubbleItem {
  id: number;
  left: number;
  size: number;
  dur: number;
  drift: number;
}

interface AquariumSceneProps {
  pet: PetState;
  timeOfDay: TimeOfDayInfo;
  foodGrains: FoodGrain[];
  cleanBurstKey: number;
  medicineBurstKey: number;
  heartBurstKey: number;
  onConsumeGrain: (id: number) => void;
  onTapWater: () => void;
  onTapCatfish: () => void;
}

export const AquariumScene: React.FC<AquariumSceneProps> = ({
  pet,
  timeOfDay,
  foodGrains,
  cleanBurstKey,
  medicineBurstKey,
  heartBurstKey,
  onConsumeGrain,
  onTapWater,
  onTapCatfish,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const fishRef = useRef({
    x: 50,
    y: 54,
    vx: 0,
    vy: 0,
    targetX: 65,
    targetY: 50,
    facingLeft: false,
    tilt: 0,
    lastPick: 0,
  });

  const [fishPos, setFishPos] = useState({
    x: 50,
    y: 54,
    facingLeft: false,
    tilt: 0,
  });

  const frogRef = useRef({
    x: 15,
    y: 21,
    vx: 0,
    vy: 0,
    targetX: 15,
    targetY: 21,
    facingLeft: false,
    tilt: 0,
    isSwimming: false,
    phase: 'top' as 'top' | 'diving' | 'bottom' | 'rising',
    nextPhaseAt: 4200,
  });

  const [frogPos, setFrogPos] = useState({
    x: 15,
    y: 21,
    facingLeft: false,
    tilt: 0,
    isSwimming: false,
  });

  const [isEating, setIsEating] = useState(false);
  const [isExcited, setIsExcited] = useState(false);
  const [ripples, setRipples] = useState<RippleWave[]>([]);
  const [floatingBadges, setFloatingBadges] = useState<FloatingBadge[]>([]);
  const [bubbles, setBubbles] = useState<BubbleItem[]>([]);
  const [showCleanSweep, setShowCleanSweep] = useState(false);

  const grainsRef = useRef(foodGrains);
  grainsRef.current = foodGrains;

  const petStateRef = useRef(pet);
  petStateRef.current = pet;

  const consumeRef = useRef(onConsumeGrain);
  consumeRef.current = onConsumeGrain;

  // Continuous ambient bubbles
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setBubbles((prev) => [
        ...prev.slice(-14),
        {
          id: Date.now() + Math.random(),
          left: 10 + Math.random() * 80,
          size: 5 + Math.random() * 8,
          dur: 3.2 + Math.random() * 2.2,
          drift: (Math.random() - 0.5) * 24,
        },
      ]);
    }, pet.isSleeping ? 1600 : 720);
    return () => window.clearInterval(id);
  }, [pet.isSleeping]);

  // Cleanliness burst animation
  useEffect(() => {
    if (cleanBurstKey === 0) return;
    setShowCleanSweep(true);
    const extra: BubbleItem[] = Array.from({ length: 16 }, (_, i) => ({
      id: Date.now() + i + Math.random(),
      left: 8 + (i * 84) / 16,
      size: 6 + Math.random() * 9,
      dur: 2.1 + Math.random() * 1.4,
      drift: (Math.random() - 0.5) * 26,
    }));
    setBubbles((prev) => [...prev.slice(-6), ...extra]);
    const t = window.setTimeout(() => setShowCleanSweep(false), 1150);
    return () => window.clearTimeout(t);
  }, [cleanBurstKey]);

  // Medicine visual badge
  useEffect(() => {
    if (medicineBurstKey === 0) return;
    setFloatingBadges((prev) => [
      ...prev.slice(-5),
      {
        id: Date.now() + Math.random(),
        x: fishRef.current.x,
        y: Math.max(18, fishRef.current.y - 12),
        text: '+Saúde',
        color: '#6EE7B7',
      },
    ]);
  }, [medicineBurstKey]);

  // Heart burst when Pet button pressed
  useEffect(() => {
    if (heartBurstKey === 0) return;
    setIsExcited(true);
    setFloatingBadges((prev) => [
      ...prev.slice(-5),
      {
        id: Date.now() + Math.random(),
        x: fishRef.current.x,
        y: Math.max(18, fishRef.current.y - 12),
        text: '♥',
        color: '#FB7185',
      },
    ]);
    const t = window.setTimeout(() => setIsExcited(false), 1100);
    return () => window.clearTimeout(t);
  }, [heartBurstKey]);

  // 60fps requestAnimationFrame swimming simulation
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const f = fishRef.current;
      const currentPet = petStateRef.current;
      const grains = grainsRef.current;

      if (currentPet.isDead) {
        f.targetX = 50;
        f.targetY = 26;
      } else if (currentPet.isSleeping) {
        f.targetX = 54;
        f.targetY = 76;
      } else if (grains.length > 0) {
        let nearest = grains[0];
        let bestDist = Infinity;
        for (const g of grains) {
          const d = Math.hypot(g.x - f.x, g.y - f.y);
          if (d < bestDist) {
            bestDist = d;
            nearest = g;
          }
        }
        f.targetX = nearest.x;
        f.targetY = nearest.y;

        if (bestDist < 9) {
          consumeRef.current(nearest.id);
          setIsEating(true);
          if (nearest.kind === 'tilapia') {
            setIsExcited(true);
            window.setTimeout(() => setIsExcited(false), 1100);
          }
          setFloatingBadges((prev) => [
            ...prev.slice(-5),
            {
              id: Date.now() + Math.random(),
              x: nearest.x,
              y: Math.max(16, nearest.y - 6),
              text: nearest.kind === 'tilapia' ? 'nhac! ♥' : 'nhac!',
              color: nearest.kind === 'tilapia' ? '#FDA4AF' : '#FDE68A',
            },
          ]);
          window.setTimeout(() => setIsEating(false), 380);
        }
      } else if (
        now - f.lastPick > 3200 ||
        Math.hypot(f.targetX - f.x, f.targetY - f.y) < 5
      ) {
        f.lastPick = now;
        f.targetX = 18 + Math.random() * 64;
        f.targetY = 28 + Math.random() * 48;
      }

      const dx = f.targetX - f.x;
      const dy = f.targetY - f.y;
      const dist = Math.hypot(dx, dy);
      const maxSpeed = currentPet.isDead
        ? 6
        : currentPet.isSleeping
        ? 9
        : grains.length > 0
        ? 46
        : 18;

      if (dist > 0.6) {
        const dvx = (dx / dist) * Math.min(maxSpeed, dist * 2);
        const dvy = (dy / dist) * Math.min(maxSpeed, dist * 2);
        f.vx += (dvx - f.vx) * Math.min(1, dt * 4.2);
        f.vy += (dvy - f.vy) * Math.min(1, dt * 4.2);
      } else {
        f.vx *= 0.92;
        f.vy *= 0.92;
      }

      f.x = Math.max(12, Math.min(88, f.x + f.vx * dt));
      f.y = Math.max(20, Math.min(80, f.y + f.vy * dt));

      const bob = Math.sin(now * 0.0024) * 1.1;
      if (!currentPet.isDead && Math.abs(f.vx) > 1.2) {
        f.facingLeft = f.vx < 0;
      }

      const speed = Math.hypot(f.vx, f.vy);
      if (speed > 1.5 && !currentPet.isDead) {
        const angle = Math.atan2(f.vy, Math.abs(f.vx)) * (180 / Math.PI);
        f.tilt = Math.max(-18, Math.min(18, angle * 0.55));
      } else {
        f.tilt *= 0.92;
      }

      setFishPos({
        x: f.x,
        y: f.y + bob,
        facingLeft: f.facingLeft,
        tilt: f.tilt,
      });

      // Resident Little Frog scenery cycle (periodically dives & swims to the bottom)
      const fr = frogRef.current;
      if (currentPet.isSleeping || currentPet.isDead) {
        fr.targetX = 24;
        fr.targetY = 83;
      } else if (fr.phase === 'top' && now >= fr.nextPhaseAt) {
        fr.phase = 'diving';
        fr.targetX = 20 + Math.random() * 62;
        fr.targetY = 81 + Math.random() * 5;
      } else if (fr.phase === 'diving' && Math.hypot(fr.targetX - fr.x, fr.targetY - fr.y) < 3.5) {
        fr.phase = 'bottom';
        fr.nextPhaseAt = now + 6000 + Math.random() * 3500;
      } else if (fr.phase === 'bottom' && now >= fr.nextPhaseAt) {
        fr.phase = 'rising';
        fr.targetX = Math.random() < 0.5 ? 12 + Math.random() * 18 : 70 + Math.random() * 18;
        fr.targetY = 20 + Math.random() * 3;
      } else if (fr.phase === 'rising' && Math.hypot(fr.targetX - fr.x, fr.targetY - fr.y) < 3.5) {
        fr.phase = 'top';
        fr.nextPhaseAt = now + 6500 + Math.random() * 4000;
      }

      const fdx = fr.targetX - fr.x;
      const fdy = fr.targetY - fr.y;
      const fdist = Math.hypot(fdx, fdy);
      const frogMaxSpeed = currentPet.isSleeping ? 7 : 13.5;

      if (fdist > 1.2) {
        const dvx = (fdx / fdist) * Math.min(frogMaxSpeed, fdist * 1.8);
        const dvy = (fdy / fdist) * Math.min(frogMaxSpeed, fdist * 1.8);
        fr.vx += (dvx - fr.vx) * Math.min(1, dt * 3.4);
        fr.vy += (dvy - fr.vy) * Math.min(1, dt * 3.4);
      } else {
        fr.vx *= 0.86;
        fr.vy *= 0.86;
      }

      fr.x = Math.max(8, Math.min(92, fr.x + fr.vx * dt));
      fr.y = Math.max(19, Math.min(87, fr.y + fr.vy * dt));

      const frogSpeed = Math.hypot(fr.vx, fr.vy);
      fr.isSwimming = frogSpeed > 2.2;
      if (Math.abs(fr.vx) > 0.8) {
        fr.facingLeft = fr.vx < 0;
      }
      if (fr.isSwimming) {
        const frogAngle = Math.atan2(fr.vy, Math.abs(fr.vx)) * (180 / Math.PI);
        fr.tilt = Math.max(-32, Math.min(32, frogAngle * 0.55));
      } else {
        fr.tilt *= 0.88;
      }

      const frogBob = fr.phase === 'top' && !fr.isSwimming ? Math.sin(now * 0.0028) * 0.7 : 0;
      setFrogPos({
        x: fr.x,
        y: fr.y + frogBob,
        facingLeft: fr.facingLeft,
        tilt: fr.tilt,
        isSwimming: fr.isSwimming,
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleWaterPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pet.isDead) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const xPct = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(22, Math.min(80, ((e.clientY - rect.top) / rect.height) * 100));

    setRipples((prev) => [...prev.slice(-4), { id: Date.now() + Math.random(), x: xPct, y: yPct }]);

    if (!pet.isSleeping) {
      fishRef.current.targetX = xPct;
      fishRef.current.targetY = yPct;
      fishRef.current.lastPick = performance.now();
      onTapWater();
    }
  };

  const handleFishPointer = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (pet.isDead || pet.isSleeping) return;
    setIsExcited(true);
    setFloatingBadges((prev) => [
      ...prev.slice(-5),
      {
        id: Date.now() + Math.random(),
        x: fishRef.current.x,
        y: Math.max(18, fishRef.current.y - 12),
        text: '♥',
        color: '#FB7185',
      },
    ]);
    window.setTimeout(() => setIsExcited(false), 1100);
    onTapCatfish();
  };

  // Dynamic sky & freshwater river gradient for automatic Day/Night cycle
  const skyGradient =
    timeOfDay.phase === 'amanhecer'
      ? 'from-[#E8915A] via-[#F4C995] to-[#87B89F]'
      : timeOfDay.phase === 'dia'
      ? 'from-[#62AEE0] via-[#9CD3E6] to-[#CBEAD7]'
      : timeOfDay.phase === 'entardecer'
      ? 'from-[#44355B] via-[#BA6B57] to-[#E6A165]'
      : 'from-[#07131D] via-[#0B1F26] to-[#112E2D]';

  const waterGradient =
    timeOfDay.phase === 'amanhecer'
      ? 'from-[#2A6856]/90 via-[#1A4B3E]/95 to-[#102E26]'
      : timeOfDay.phase === 'dia'
      ? 'from-[#246F59]/88 via-[#175040]/95 to-[#0E3127]'
      : timeOfDay.phase === 'entardecer'
      ? 'from-[#415345]/90 via-[#243931]/95 to-[#13221D]'
      : 'from-[#0D2522]/95 via-[#081A18]/98 to-[#05100E]';

  // Water gets visibly murkier/brown-green as cleanliness drops
  const dirtOpacity = Math.max(0, (85 - pet.cleanliness) / 115);

  const celestialX = 14 + timeOfDay.celestialProgress * 72;
  const celestialY = 28 - Math.sin(timeOfDay.celestialProgress * Math.PI) * 18;

  const isSick = pet.health < 50 && !pet.isDead;
  const isHungry = pet.hunger < 35 && !pet.isDead && !pet.isSleeping;

  return (
    <div
      ref={containerRef}
      onPointerDown={handleWaterPointer}
      style={{ touchAction: 'manipulation' }}
      className="relative flex-1 min-h-[320px] w-full rounded-3xl overflow-hidden border border-emerald-300/20 shadow-[0_0_36px_rgba(28,125,94,0.22)] select-none cursor-pointer bg-[#0D2820]"
    >
      {/* Sky & Distant Riverbank Horizon Band (Top 18%) */}
      <div
        className={`absolute top-0 inset-x-0 h-[18%] bg-gradient-to-b ${skyGradient} transition-colors duration-1000 pointer-events-none`}
      >
        {/* Night stars */}
        {timeOfDay.isNight && (
          <svg viewBox="0 0 360 80" className="w-full h-full opacity-75">
            <circle cx="45" cy="18" r="1.3" fill="#FFF" />
            <circle cx="95" cy="30" r="1" fill="#FFF" />
            <circle cx="155" cy="14" r="1.4" fill="#FFF" />
            <circle cx="235" cy="24" r="1.1" fill="#FFF" />
            <circle cx="305" cy="16" r="1.5" fill="#FFF" />
          </svg>
        )}

        {/* Sun or Moon */}
        <div
          style={{ left: `${celestialX}%`, top: `${celestialY}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-1000"
        >
          {timeOfDay.isNight ? (
            <svg width="26" height="26" viewBox="0 0 28 28">
              <path
                d="M17 4a10 10 0 1 0 7 17A9 9 0 0 1 17 4z"
                fill="#FDE68A"
              />
            </svg>
          ) : (
            <div className="w-7 h-7 rounded-full bg-[#FDE047] shadow-[0_0_18px_rgba(253,224,71,0.85)]" />
          )}
        </div>

        {/* Distant Lush Riverbank & Cattail Reeds Silhouette */}
        <svg
          viewBox="0 0 400 60"
          preserveAspectRatio="none"
          className="absolute bottom-0 inset-x-0 w-full h-8 pointer-events-none"
        >
          <path
            d="M 0 60 L 0 44 Q 40 34, 95 45 T 205 42 T 320 40 Q 365 35, 400 44 L 400 60 Z"
            fill={timeOfDay.isNight ? '#0B1E19' : '#1E4631'}
            opacity="0.72"
          />
          {/* Cattails (Taboas) on Left & Right Riverbank */}
          <g stroke={timeOfDay.isNight ? '#112922' : '#245238'} strokeWidth="2" strokeLinecap="round">
            <line x1="22" y1="60" x2="18" y2="26" />
            <line x1="30" y1="60" x2="34" y2="22" />
            <line x1="368" y1="60" x2="362" y2="24" />
            <line x1="378" y1="60" x2="383" y2="28" />
          </g>
          <rect x="31.5" y="21" width="4" height="10" rx="2" fill={timeOfDay.isNight ? '#241B14' : '#5E3D26'} />
          <rect x="360.5" y="23" width="4" height="10" rx="2" fill={timeOfDay.isNight ? '#241B14' : '#5E3D26'} />
        </svg>
      </div>

      {/* Main River Water Body (Bottom 82%) */}
      <div
        className={`absolute bottom-0 inset-x-0 h-[82%] bg-gradient-to-b ${waterGradient} transition-colors duration-1000 pointer-events-none`}
      />

      {/* River Current Shimmer */}
      <svg
        viewBox="0 0 400 20"
        preserveAspectRatio="none"
        className="absolute top-[16.5%] inset-x-0 w-full h-4 pointer-events-none opacity-60"
      >
        <path
          d="M0 10 Q 50 3, 100 10 T 200 10 T 300 10 T 400 10 L 400 20 L 0 20 Z"
          fill="#A7F3D0"
          fillOpacity="0.28"
        />
      </svg>

      {/* Warm Canopy-Filtered Sunbeams into the River */}
      {!timeOfDay.isNight && !pet.isSleeping && (
        <svg
          viewBox="0 0 400 260"
          preserveAspectRatio="none"
          className="absolute bottom-0 inset-x-0 w-full h-[82%] pointer-events-none opacity-30"
        >
          <polygon points="70,0 124,0 172,240 96,240" fill="url(#riverRayGrad)" />
          <polygon points="215,0 278,0 328,240 248,240" fill="url(#riverRayGrad)" />
          <defs>
            <linearGradient id="riverRayGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ECFCCB" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#ECFCCB" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>
      )}

      {/* Murky Silt/Algae Overlay when Cleanliness drops */}
      {dirtOpacity > 0.02 && (
        <div
          className="absolute bottom-0 inset-x-0 h-[82%] pointer-events-none transition-opacity duration-500"
          style={{
            background:
              'linear-gradient(180deg, rgba(102, 114, 52, 0.56) 0%, rgba(74, 72, 36, 0.74) 100%)',
            opacity: dirtOpacity,
          }}
        />
      )}

      {/* Lamp Off Darkness Overlay */}
      {pet.isSleeping && (
        <div className="absolute inset-0 bg-[#030B0C]/62 pointer-events-none transition-opacity duration-500" />
      )}

      {/* Clean Sweep Wave */}
      {showCleanSweep && (
        <div className="absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-emerald-200/45 to-transparent pointer-events-none animate-clean-sweep z-20" />
      )}

      {/* Riverbed Scenery: Distant Rocks, Submerged Driftwood, Freshwater Reeds & Gravel Floor */}
      <svg
        viewBox="0 0 400 260"
        preserveAspectRatio="none"
        className="absolute bottom-0 inset-x-0 w-full h-[82%] pointer-events-none"
      >
        {/* Distant background submerged river rock ridges */}
        <g opacity="0.28" fill="#0A241E">
          <path d="M 95 232 Q 130 184, 175 210 T 250 232 Z" />
          <path d="M 240 232 Q 280 176, 326 208 L 352 236 Z" />
        </g>

        {/* Submerged Driftwood Root / Tronco de Rio on Left */}
        <g>
          <path
            d="M 10 235 C 24 205, 58 188, 108 198 C 122 201, 134 212, 144 226 L 120 234 C 98 220, 68 214, 42 238 Z"
            fill="#4E3524"
            stroke="#2B1C12"
            strokeWidth="2.2"
          />
          <path
            d="M 48 202 C 58 184, 74 174, 86 172 C 78 184, 72 194, 74 204 Z"
            fill="#5C402C"
            stroke="#2B1C12"
            strokeWidth="1.8"
          />
          {/* Bark grain lines & river moss patch */}
          <path d="M 38 214 Q 68 204, 102 210" stroke="#2B1C12" strokeWidth="1.3" fill="none" opacity="0.6" />
          <path d="M 52 222 Q 82 214, 114 222" stroke="#2B1C12" strokeWidth="1.2" fill="none" opacity="0.55" />
          <ellipse cx="78" cy="196" rx="16" ry="4.5" fill="#3D7040" opacity="0.9" />
          <ellipse cx="96" cy="201" rx="11" ry="3.5" fill="#4B834D" opacity="0.85" />
        </g>

        {/* Left Freshwater Vallisneria & Elodea Reeds */}
        <g className="animate-plant" style={{ ['--sway-dur' as string]: '4.4s' }}>
          <path d="M 24 238 Q 12 175, 28 122 Q 36 175, 34 238 Z" fill="#236E47" />
          <path d="M 38 240 Q 48 168, 38 110 Q 26 172, 30 240 Z" fill="#2E8B57" />
          <path d="M 52 236 Q 66 184, 56 142 Q 44 188, 46 236 Z" fill="#27794D" />
        </g>

        {/* Right River Reeds & Broad Amazon Sword Leaves */}
        <g className="animate-plant" style={{ ['--sway-dur' as string]: '5.1s' }}>
          <path d="M 336 240 Q 322 184, 340 132 Q 348 184, 345 240 Z" fill="#1F6642" />
          <path d="M 352 240 Q 368 176, 358 118 Q 342 180, 346 240 Z" fill="#2E8B57" />
          <path d="M 368 242 Q 382 192, 372 148 Q 360 192, 362 242 Z" fill="#24744B" />
          <ellipse cx="326" cy="202" rx="14" ry="7.5" transform="rotate(-24 326 202)" fill="#389861" />
          <ellipse cx="366" cy="196" rx="13" ry="7" transform="rotate(20 366 196)" fill="#297B4D" />
        </g>

        {/* Silty Riverbed & Dark Natural Gravel Floor */}
        <path
          d="M 0 226 Q 95 216, 205 225 T 400 220 L 400 260 L 0 260 Z"
          fill="#6C573E"
        />
        <path
          d="M 0 240 Q 130 232, 260 241 T 400 236 L 400 260 L 0 260 Z"
          fill="#52412D"
        />

        {/* Smooth Mossy River Boulders & Pebbles */}
        <g>
          <ellipse cx="48" cy="238" rx="18" ry="8" fill="#5B584E" stroke="#302E28" strokeWidth="1.5" />
          <ellipse cx="46" cy="233" rx="11" ry="3" fill="#467844" opacity="0.85" />
          <ellipse cx="78" cy="245" rx="12" ry="5.5" fill="#6D695E" />
          <ellipse cx="182" cy="244" rx="14" ry="5.5" fill="#555248" />
          <ellipse cx="294" cy="238" rx="22" ry="9" fill="#5D5A50" stroke="#302E28" strokeWidth="1.5" />
          <ellipse cx="290" cy="232" rx="13" ry="3.2" fill="#497D46" opacity="0.85" />
          <ellipse cx="328" cy="245" rx="14" ry="5.5" fill="#48453E" />
        </g>

        {/* Fallen Submerged River Leaves & Fine Gravel Specks */}
        <ellipse cx="146" cy="239" rx="9" ry="3.2" transform="rotate(-10 146 239)" fill="#7A4F2B" />
        <ellipse cx="236" cy="242" rx="8" ry="2.8" transform="rotate(12 236 242)" fill="#6B4223" />
        <g fill="#857054" opacity="0.75">
          <circle cx="112" cy="245" r="2" />
          <circle cx="126" cy="249" r="1.5" />
          <circle cx="164" cy="248" r="2" />
          <circle cx="208" cy="246" r="1.8" />
          <circle cx="258" cy="249" r="2.1" />
          <circle cx="354" cy="248" r="1.7" />
        </g>
      </svg>

      {/* Subtle Glass Reflection Rim */}
      <div className="absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/15 pointer-events-none z-20" />

      {/* Ambient Rising Bubbles */}
      {bubbles.map((b) => (
        <span
          key={b.id}
          style={{
            left: `${b.left}%`,
            bottom: '9%',
            width: `${b.size}px`,
            height: `${b.size}px`,
            ['--dur' as string]: `${b.dur}s`,
            ['--drift-x' as string]: `${b.drift}px`,
          }}
          className="absolute rounded-full border border-white/60 bg-white/15 pointer-events-none animate-bubble"
        />
      ))}

      {/* Food Grains (Ração pellets or Filézinho de Tilápia) */}
      {foodGrains.map((g) =>
        g.kind === 'tilapia' ? (
          <div
            key={g.id}
            style={{ left: `${g.x}%`, top: `${g.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-5 pointer-events-none z-10 drop-shadow"
          >
            <svg viewBox="0 0 72 52" className="w-full h-full" fill="none">
              <path
                d="M 10 32 C 12 20, 26 12, 44 14 C 55 15, 62 21, 61 28 C 60 36, 48 40, 32 40 C 19 40, 9 37, 10 32 Z"
                fill="#F6B8A4"
                stroke="#1E180F"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <path
                d="M 15 31 C 20 22, 33 17, 48 19 C 54 20, 56 24, 54 29 C 50 34, 36 36, 22 35 Z"
                fill="#FDE2D8"
                opacity="0.7"
              />
              <g stroke="#E07D67" strokeWidth="1.6" strokeLinecap="round" opacity="0.85">
                <path d="M 22 22 C 25 27, 25 32, 23 36" />
                <path d="M 31 18 C 35 24, 35 31, 32 36" />
                <path d="M 41 18 C 44 23, 44 30, 41 35" />
              </g>
            </svg>
          </div>
        ) : (
          <div
            key={g.id}
            style={{ left: `${g.x}%`, top: `${g.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#C76528] border border-[#F5C58E] shadow-sm pointer-events-none z-10"
          />
        )
      )}

      {/* Circular Glass Tap Ripples */}
      {ripples.map((r) => (
        <span
          key={r.id}
          style={{ left: `${r.x}%`, top: `${r.y}%` }}
          className="absolute w-10 h-10 rounded-full border-2 border-white/65 pointer-events-none animate-ripple z-10"
        />
      ))}

      {/* Small Resident Frog in Scenery (periodically swims to the bottom) */}
      <div
        style={{ left: `${frogPos.x}%`, top: `${frogPos.y}%` }}
        className="absolute -translate-x-1/2 -translate-y-1/2 z-[5] pointer-events-none"
      >
        <LittleFrogVector
          facingLeft={frogPos.facingLeft}
          tiltDeg={frogPos.tilt}
          isSwimming={frogPos.isSwimming}
          isSleeping={pet.isSleeping}
        />
      </div>

      {/* Swimming Vector Catfish */}
      <div
        style={{ left: `${fishPos.x}%`, top: `${fishPos.y}%` }}
        className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
      >
        <CatfishVector
          stage={pet.stage}
          isSleeping={pet.isSleeping}
          isSick={isSick}
          isHungry={isHungry}
          isDead={pet.isDead}
          isEating={isEating}
          isExcited={isExcited}
          facingLeft={fishPos.facingLeft}
          tiltDeg={fishPos.tilt}
          onTapFish={handleFishPointer}
        />

        {pet.isSleeping && !pet.isDead && (
          <div className="absolute -top-4 right-2 text-xs font-bold text-sky-200 pointer-events-none animate-pulse">
            Zzz
          </div>
        )}
      </div>

      {/* Floating Hearts / Nhac / +Saúde Badges */}
      {floatingBadges.map((b) => (
        <div
          key={b.id}
          style={{ left: `${b.x}%`, top: `${b.y}%`, color: b.color }}
          className="absolute z-20 pointer-events-none animate-float-up font-display font-bold text-base drop-shadow"
        >
          {b.text}
        </div>
      ))}

      {/* Subtle Phase & Health Overlay Indicator inside Tank */}
      <div className="absolute top-2.5 left-3 right-3 z-20 flex items-center justify-between text-[11px] font-semibold text-white/90 pointer-events-none">
        <span className="bg-[#061822]/45 backdrop-blur-sm px-2.5 py-1 rounded-lg">
          {timeOfDay.label}
          {pet.isSleeping ? ' · Luz apagada' : ''}
        </span>
        {isSick && (
          <span className="bg-[#14532D]/85 text-[#BBF7D0] px-2.5 py-1 rounded-lg">
            Doente — precisa de remédio
          </span>
        )}
      </div>
    </div>
  );
};
