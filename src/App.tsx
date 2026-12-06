import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Flame,
  Hand,
  Megaphone,
  Music,
  Smartphone,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MiniMap } from './components/MiniMap';
import { VicePhoneModal } from './components/VicePhoneModal';
import { VexorEngine } from './game/VexorEngine';
import { HudSnapshot, RadioStation, WeaponKind } from './game/types';

const RADIO_TRACKS: ReadonlyArray<{
  id: RadioStation;
  title: string;
  subtitle: string;
}> = [
  { id: 'tiptip', title: 'Tip Tip Barsa Pani', subtitle: 'Instrumental Remix' },
  { id: 'eastduo', title: 'East Duo Ringtone', subtitle: 'Coastal Melodies' },
  { id: 'off', title: 'Radio Off', subtitle: 'Ambient Street Audio' },
];

const INITIAL_HUD: HudSnapshot = {
  hp: 100,
  cash: 1000,
  speedKmh: 0,
  inCar: false,
  drifting: false,
  vehicleKind: null,
  vehicleLabel: null,
  nearbyVehicleKind: null,
  nearbyVehicleLabel: null,
  nearbyIsHijack: false,
  equippedWeapon: 'fist',
  aimTargetLocked: false,
  isSwimming: false,
  altitudeMeters: 0,
  running: false,
  dead: false,
  deathReason: '',
  wantedLevel: 0,
  wantedCooling: false,
  activePoliceCount: 0,
  activePoliceCars: 0,
  cameraPreset: 'Standard',
  timeMode: 'auto',
  timeLabel: 'DAY 08:00',
  isSunset: false,
  nightLevel: 0,
  missionActive: false,
  missionTitle: 'Coastal Boulevard',
  missionSubtitle: 'Drive cars/bikes, fly the chopper, or open Phone (P) for jobs',
  missionTarget: null,
  radioStation: 'off',
  damagePulse: 0,
  district: 'North Marine Boulevard',
  playerPos: { x: -9.5, z: -42, yaw: 0 },
  radarBlips: [],
  webglError: null,
};

interface DriveControlState {
  left: boolean;
  right: boolean;
  gas: boolean;
  back: boolean;
  up: boolean;
  down: boolean;
}

function PistolIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 8h15l2 2.2V12h-8l-1.3 2H9l-1.5 6H4.2l1.6-7H3V8Z" />
      <path d="M10.5 12v2.2a1.3 1.3 0 0 0 1.3 1.3h1.2" />
    </svg>
  );
}

function SmgIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M2 9h14l2 1.5h4v2h-4l-1.5 1.5H12v4.5H9.5V14H7l-1.2 4.5H3.5L5 13H2V9Z" />
      <path d="M9 9V6.5h4V9" />
    </svg>
  );
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VexorEngine | null>(null);

  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [weaponMenuOpen, setWeaponMenuOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [radioOpen, setRadioOpen] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [driveUi, setDriveUi] = useState<DriveControlState>({
    left: false,
    right: false,
    gas: false,
    back: false,
    up: false,
    down: false,
  });
  const [hornUi, setHornUi] = useState(false);
  const [driftUi, setDriftUi] = useState(false);
  const [aimPos, setAimPos] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.4 });

  const joyActiveRef = useRef(false);
  const aimDraggingRef = useRef(false);
  const driveRef = useRef<DriveControlState>({
    left: false,
    right: false,
    gas: false,
    back: false,
    up: false,
    down: false,
  });
  const lookDragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const engine = new VexorEngine(mount, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const syncDriveControls = useCallback((next: DriveControlState) => {
    driveRef.current = next;
    setDriveUi(next);
    const steer = (next.right ? 1 : 0) - (next.left ? 1 : 0);
    const throttle = next.gas ? 1 : 0;
    const brake = next.back ? 1 : 0;
    const heliClimb = (next.up ? 1 : 0) - (next.down ? 1 : 0);
    engineRef.current?.setDriveControls(steer, throttle, brake, heliClimb);
  }, []);

  const setDriveKey = useCallback(
    (key: keyof DriveControlState, pressed: boolean) => {
      if (driveRef.current[key] === pressed) return;
      syncDriveControls({ ...driveRef.current, [key]: pressed });
    },
    [syncDriveControls]
  );

  const resetAllDriveControls = useCallback(() => {
    const cleared: DriveControlState = {
      left: false,
      right: false,
      gas: false,
      back: false,
      up: false,
      down: false,
    };
    driveRef.current = cleared;
    setDriveUi(cleared);
    setHornUi(false);
    setDriftUi(false);
    engineRef.current?.setDriveControls(0, 0, 0, 0);
    engineRef.current?.setHorn(false);
    engineRef.current?.setDrifting(false);
    engineRef.current?.setFireHeld(false);
  }, []);

  // Reset drive pedals, horn, and aim dot if player enters vehicle or gets knocked out
  useEffect(() => {
    if (!hud.inCar || hud.dead) {
      resetAllDriveControls();
    }
    if (hud.inCar || hud.dead || hud.isSwimming) {
      setWeaponMenuOpen(false);
      engineRef.current?.setFireHeld(false);
    }
    if (hud.dead) {
      setPhoneOpen(false);
      setRadioOpen(false);
    }
    if (hud.inCar || hud.dead) {
      aimDraggingRef.current = false;
      setAimPos({ x: 0.5, y: 0.4 });
      engineRef.current?.setAimPoint(0.5, 0.4);
    }
  }, [hud.inCar, hud.dead, hud.isSwimming, resetAllDriveControls]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'u' && started) {
        setControlsCollapsed((prev) => !prev);
      }
      if (k === 'p' && started && !hud.dead) {
        setPhoneOpen((prev) => !prev);
        setRadioOpen(false);
      }
      if (e.key === 'Escape') {
        setPhoneOpen(false);
        setRadioOpen(false);
      }
      if (k === 'h' && started && hud.inCar && !hud.dead) {
        setHornUi(true);
      }
      if (e.key === ' ' && started && hud.inCar && !hud.dead) {
        setDriftUi(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h') {
        setHornUi(false);
      }
      if (e.key === ' ') {
        setDriftUi(false);
      }
    };
    const onBlur = () => {
      resetAllDriveControls();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [started, hud.inCar, hud.dead, resetAllDriveControls]);

  const handleStart = useCallback(() => {
    engineRef.current?.start();
    setStarted(true);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleSelectWeapon = useCallback((weapon: WeaponKind) => {
    engineRef.current?.setWeapon(weapon);
    setWeaponMenuOpen(false);
  }, []);

  const updateJoystick = useCallback((el: HTMLDivElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    let dx = clientX - rect.left - rect.width / 2;
    let dy = clientY - rect.top - rect.height / 2;
    const maxRadius = rect.width * 0.34;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    engineRef.current?.setJoystick(dx / maxRadius, dy / maxRadius);
  }, []);

  const resetJoystick = useCallback(() => {
    joyActiveRef.current = false;
    setKnobOffset({ x: 0, y: 0 });
    engineRef.current?.setJoystick(0, 0);
  }, []);

  const handleLookDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    lookDragRef.current = { active: true, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const handleLookMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!lookDragRef.current.active) return;
    const dx = e.clientX - lookDragRef.current.x;
    const dy = e.clientY - lookDragRef.current.y;
    lookDragRef.current.x = e.clientX;
    lookDragRef.current.y = e.clientY;
    engineRef.current?.rotateCamera(dx * 0.0055, dy * 0.0042);
  }, []);

  const handleLookEnd = useCallback(() => {
    lookDragRef.current.active = false;
  }, []);

  const handleWheelZoom = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    engineRef.current?.zoomCamera(e.deltaY * 0.006);
  }, []);

  const handleHornPress = useCallback((active: boolean) => {
    setHornUi(active);
    engineRef.current?.setHorn(active);
  }, []);

  const handleDriftPress = useCallback((active: boolean) => {
    setDriftUi(active);
    engineRef.current?.setDrifting(active);
  }, []);

  const updateAimFromPointer = useCallback((clientX: number, clientY: number) => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    const nx = Math.min(0.94, Math.max(0.06, clientX / w));
    const ny = Math.min(0.82, Math.max(0.1, clientY / h));
    setAimPos({ x: nx, y: ny });
    engineRef.current?.setAimPoint(nx, ny);
  }, []);

  const hpStatusText = hud.hp < 30 ? 'Critical' : hud.hp < 60 ? 'Caution' : 'Nominal';
  const hpBarColor =
    hud.hp < 30 ? 'bg-red-500' : hud.hp < 60 ? 'bg-amber-400' : 'bg-emerald-400';

  const wantedDetailText =
    hud.wantedLevel <= 2
      ? `${hud.activePoliceCount} Armed Officer${hud.activePoliceCount === 1 ? '' : 's'}`
      : hud.wantedLevel === 5
        ? `Chopper + ${hud.activePoliceCars} Cruisers`
        : `${hud.activePoliceCars} Cruiser${hud.activePoliceCars === 1 ? '' : 's'} · ${hud.activePoliceCount} Police`;

  const nearbyActionText = hud.nearbyIsHijack
    ? `Hijack ${hud.nearbyVehicleLabel}`
    : hud.nearbyVehicleKind === 'train'
      ? `Board ${hud.nearbyVehicleLabel}`
      : hud.nearbyVehicleKind === 'helicopter'
        ? `Fly ${hud.nearbyVehicleLabel}`
        : hud.nearbyVehicleKind === 'boat'
          ? `Sail ${hud.nearbyVehicleLabel}`
          : hud.nearbyVehicleKind === 'bike'
            ? `Ride ${hud.nearbyVehicleLabel}`
            : hud.nearbyVehicleKind === 'supercar'
              ? `Drive ${hud.nearbyVehicleLabel}`
              : null;

  const exitVehicleLabel =
    hud.vehicleKind === 'train'
      ? 'Exit Train'
      : hud.vehicleKind === 'helicopter'
        ? 'Exit Chopper'
        : hud.vehicleKind === 'boat'
          ? 'Exit Boat'
          : hud.vehicleKind === 'bike'
            ? 'Exit Bike'
            : 'Exit Car';

  const isTrain = hud.vehicleKind === 'train';
  const isHeli = hud.vehicleKind === 'helicopter';
  const isBoat = hud.vehicleKind === 'boat';
  const isSmg = hud.equippedWeapon === 'smg';
  const isPistol = hud.equippedWeapon === 'pistol';
  const isGun = isPistol || isSmg;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#06131d]">
      {/* Isolated 3D WebGL viewport container */}
      <div ref={mountRef} className="fixed inset-0 z-0" aria-label="Vexor City 3D viewport" />

      {/* Radial damage feedback vignette */}
      <div
        className="fixed inset-0 z-[1] pointer-events-none transition-opacity duration-150"
        style={{
          opacity: hud.damagePulse,
          background:
            'radial-gradient(ellipse at center, transparent 42%, rgba(210, 24, 24, 0.85) 120%)',
        }}
      />

      {/* Drag-to-look & scroll-zoom interactive area */}
      {started && !hud.dead && (
        <div
          className="fixed inset-0 z-[2] touch-none cursor-grab active:cursor-grabbing"
          onPointerDown={handleLookDown}
          onPointerMove={handleLookMove}
          onPointerUp={handleLookEnd}
          onPointerCancel={handleLookEnd}
          onLostPointerCapture={handleLookEnd}
          onWheel={handleWheelZoom}
        />
      )}

      {/* Draggable Gun Aim Reticle — drag dot anywhere to aim toward enemies, cars & choppers */}
      {started && !hud.dead && !hud.inCar && !hud.isSwimming && isGun && (
        <div
          role="slider"
          aria-label="Draggable gun aim reticle"
          aria-valuenow={Math.round(aimPos.x * 100)}
          onPointerDown={(e) => {
            e.stopPropagation();
            aimDraggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateAimFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!aimDraggingRef.current) return;
            e.stopPropagation();
            updateAimFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            aimDraggingRef.current = false;
          }}
          onPointerCancel={() => {
            aimDraggingRef.current = false;
          }}
          onLostPointerCapture={() => {
            aimDraggingRef.current = false;
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            setAimPos({ x: 0.5, y: 0.4 });
            engineRef.current?.setAimPoint(0.5, 0.4);
          }}
          className="fixed z-[8] -translate-x-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center touch-none cursor-move select-none"
          style={{ left: `${aimPos.x * 100}%`, top: `${aimPos.y * 100}%` }}
        >
          <div
            className={`relative w-7 h-7 rounded-full border-2 flex items-center justify-center transition-transform duration-100 ${
              hud.aimTargetLocked
                ? 'border-rose-400 bg-rose-500/20 scale-115 shadow-[0_0_12px_rgba(251,113,133,0.75)]'
                : 'border-amber-300/90 bg-black/20 shadow-md'
            }`}
          >
            <div
              className={`w-2 h-2 rounded-full ${
                hud.aimTargetLocked ? 'bg-rose-400' : 'bg-rose-500'
              }`}
            />
          </div>
        </div>
      )}

      {/* Top Floating HUD */}
      <header className="fixed top-2.5 left-2.5 right-2.5 sm:top-3 sm:left-3 sm:right-3 z-10 flex items-start justify-between gap-2 sm:gap-4 pointer-events-none">
        {/* Left: Brand, Health & Coastal Mini-Map */}
        <div className="flex flex-col gap-1.5 sm:gap-2 min-w-0 flex-1 max-w-[195px] sm:max-w-[290px] pointer-events-none">
          <div className="bg-[#06131d]/88 border border-white/15 rounded-xl px-2.5 py-2 sm:px-3.5 sm:py-2.5 shadow-lg">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap">
                Vexor City
              </span>
              <span className="text-[11px] sm:text-xs text-cyan-300/90 font-medium truncate">
                {hud.district}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 leading-snug line-clamp-2">
              {hud.missionTitle} · {hud.missionSubtitle}
            </p>
          </div>

          {started && (
            <div className="flex items-start gap-2">
              <MiniMap
                playerPos={hud.playerPos}
                radarBlips={hud.radarBlips}
                missionTarget={hud.missionTarget}
                wantedLevel={hud.wantedLevel}
              />

              <div className="bg-[#06131d]/88 border border-white/15 rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 w-[108px] sm:w-[152px] shadow-lg">
                <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-medium text-slate-200">
                  <span className="truncate">{hpStatusText}</span>
                  <span className="font-mono-tabular font-semibold text-white">{hud.hp}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full rounded-full bg-slate-700/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${hpBarColor}`}
                    style={{ width: `${hud.hp}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px] sm:text-[11px] font-mono-tabular font-bold text-emerald-300">
                  <span>CASH</span>
                  <span>${hud.cash.toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Time, Speed/Altitude, Phone, Audio & 3-Weapon Circle Selector */}
        <div className="flex flex-col items-end gap-1.5 sm:gap-2 shrink-0 pointer-events-auto">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="bg-[#06131d]/88 border border-white/15 rounded-xl px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-right shadow-lg">
              <div className="font-mono-tabular text-[11px] sm:text-xs font-semibold text-amber-200 whitespace-nowrap">
                {hud.timeLabel}
              </div>
              <div className="font-mono-tabular text-xs sm:text-sm font-semibold text-white whitespace-nowrap mt-0.5">
                {hud.speedKmh} km/h
                {isHeli && (
                  <span className="text-cyan-300 text-[11px] ml-1.5">
                    · ALT {hud.altitudeMeters}m
                  </span>
                )}
                {hud.drifting && (
                  <span className="text-fuchsia-300 text-[10px] ml-1.5 font-bold">DRIFT</span>
                )}
              </div>
            </div>

            {started && !hud.dead && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setRadioOpen((prev) => !prev);
                    setWeaponMenuOpen(false);
                  }}
                  aria-label="Open Radio Box"
                  aria-expanded={radioOpen}
                  className={`relative h-9 w-9 sm:h-11 sm:w-11 shrink-0 flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                    hud.radioStation !== 'off'
                      ? 'bg-fuchsia-500/90 border-fuchsia-200 text-slate-950 shadow-lg'
                      : 'bg-[#06131d]/88 border-fuchsia-400/40 text-fuchsia-300 hover:bg-[#1a132c]'
                  }`}
                >
                  <Music className="w-4 h-4" />
                  {hud.radioStation !== 'off' && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-[#06131d]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setPhoneOpen((prev) => !prev);
                    setRadioOpen(false);
                  }}
                  aria-label="Open Vice Phone"
                  className={`h-9 w-9 sm:h-11 sm:w-11 shrink-0 flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                    hud.missionActive
                      ? 'bg-amber-500/90 border-amber-200 text-slate-950'
                      : 'bg-[#06131d]/88 border-cyan-400/40 text-cyan-300 hover:bg-[#0c2334]'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                handleToggleMute();
              }}
              aria-label={muted ? 'Unmute coastal audio' : 'Mute coastal audio'}
              className="h-9 w-9 sm:h-11 sm:w-11 shrink-0 flex items-center justify-center rounded-xl bg-[#06131d]/88 border border-white/15 text-slate-100 hover:bg-[#0c2334] focus-visible:outline-2 focus-visible:outline-cyan-400 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Floating Radio Box Song Selector */}
          {started && !hud.dead && radioOpen && (
            <div
              className="w-[228px] sm:w-[248px] rounded-2xl bg-[#06131d]/95 border border-fuchsia-400/45 p-2.5 shadow-2xl text-white"
              role="region"
              aria-label="Coastal Radio Box"
            >
              <div className="flex items-center justify-between pb-1.5 border-b border-white/10">
                <div className="flex items-center gap-1.5 text-xs font-bold text-fuchsia-300">
                  <Music className="w-3.5 h-3.5" />
                  <span>Radio Box · FM</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRadioOpen(false)}
                  aria-label="Close Radio Box"
                  className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="mt-2 flex flex-col gap-1">
                {RADIO_TRACKS.map((track) => {
                  const active = hud.radioStation === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        engineRef.current?.setRadioStation(track.id);
                      }}
                      className={`w-full rounded-xl px-2.5 py-1.5 text-left border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-fuchsia-500 border-fuchsia-200 text-slate-950'
                          : 'bg-slate-800/85 border-white/10 text-slate-100 hover:bg-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold truncate">{track.title}</div>
                        <div
                          className={`text-[9px] truncate ${
                            active ? 'text-slate-900/80 font-semibold' : 'text-slate-400'
                          }`}
                        >
                          {track.subtitle}
                        </div>
                      </div>
                      {active && (
                        <span className="text-[9px] font-extrabold uppercase tracking-wider shrink-0">
                          ON
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Top-Right Weapon Circle Selector (Fist / Pistol / SMG) */}
          {started && !hud.dead && !hud.inCar && !hud.isSwimming && (
            <div className="flex items-center gap-2">
              {weaponMenuOpen && (
                <div
                  className="flex items-center gap-1.5 bg-[#06131d]/92 border border-white/15 rounded-full px-2 py-1 shadow-xl"
                  role="group"
                  aria-label="Choose weapon"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleSelectWeapon('fist');
                    }}
                    className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                      !isGun
                        ? 'bg-cyan-500 border-cyan-200 text-slate-950'
                        : 'bg-slate-800/90 border-white/15 text-slate-100 hover:bg-slate-700'
                    }`}
                  >
                    <Hand className="w-4 h-4" />
                    <span className="text-[9px] font-bold leading-none">FIST</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleSelectWeapon('pistol');
                    }}
                    className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                      isPistol
                        ? 'bg-amber-400 border-amber-100 text-slate-950'
                        : 'bg-slate-800/90 border-white/15 text-slate-100 hover:bg-slate-700'
                    }`}
                  >
                    <PistolIcon className="w-4 h-4" />
                    <span className="text-[9px] font-bold leading-none">PISTOL</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleSelectWeapon('smg');
                    }}
                    className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                      isSmg
                        ? 'bg-fuchsia-400 border-fuchsia-100 text-slate-950'
                        : 'bg-slate-800/90 border-white/15 text-slate-100 hover:bg-slate-700'
                    }`}
                  >
                    <SmgIcon className="w-4 h-4" />
                    <span className="text-[9px] font-bold leading-none">SMG</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setWeaponMenuOpen((prev) => !prev);
                }}
                aria-label={`Weapon selector: ${isSmg ? 'SMG' : isPistol ? 'Pistol' : 'Fist'} equipped`}
                aria-expanded={weaponMenuOpen}
                className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full border-2 flex flex-col items-center justify-center gap-0.5 shadow-xl cursor-pointer transition-colors ${
                  isSmg
                    ? 'bg-[#200c24]/95 border-fuchsia-400 text-fuchsia-200 hover:bg-[#311238]'
                    : isPistol
                      ? 'bg-[#1a1308]/95 border-amber-400 text-amber-200 hover:bg-[#2a1f0c]'
                      : 'bg-[#06131d]/92 border-cyan-400/80 text-cyan-200 hover:bg-[#0d2538]'
                }`}
              >
                {isSmg ? (
                  <SmgIcon className="w-5 h-5" />
                ) : isPistol ? (
                  <PistolIcon className="w-5 h-5" />
                ) : (
                  <Hand className="w-5 h-5" />
                )}
                <span className="text-[9px] font-bold tracking-wider leading-none">
                  {isSmg ? 'SMG' : isPistol ? 'PISTOL' : 'FIST'}
                </span>
              </button>
            </div>
          )}

          {started && hud.wantedLevel > 0 && (
            <div className="bg-[#06131d]/92 border border-amber-400/45 rounded-xl px-2.5 py-1.5 sm:px-3.5 sm:py-2 shadow-lg text-right">
              <div className="flex items-center justify-end gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                      star <= hud.wantedLevel
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
              <div className="text-[10px] sm:text-[11px] font-medium text-amber-200 mt-1 whitespace-nowrap">
                {hud.wantedCooling ? `Evading · ${wantedDetailText}` : wantedDetailText}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Active Gameplay Controls: Balanced Non-Overlapping Mobile + Desktop Layout */}
      {started && !hud.dead && (
        <div className="fixed inset-x-0 bottom-0 z-10 px-2.5 pb-3 sm:px-4 sm:pb-4 pointer-events-none flex flex-col items-center gap-2">
          {controlsCollapsed ? (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setControlsCollapsed(false);
              }}
              className="pointer-events-auto px-3.5 py-1.5 rounded-xl bg-[#06131d]/90 border border-white/15 text-xs font-medium text-slate-100 hover:text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-lg"
            >
              <ChevronUp className="w-3.5 h-3.5" />
              Show Controls
            </button>
          ) : hud.inCar ? (
            /* VEHICLE DRIVING / FLYING / SAILING MODE */
            <div className="w-full flex flex-col gap-2">
              {/* Mobile/Portrait: Centered utility row safely ABOVE pedals */}
              <div className="flex md:hidden justify-center w-full">
                <div className="pointer-events-auto bg-[#06131d]/92 border border-white/15 rounded-2xl px-2 py-1.5 flex items-center gap-1.5 shadow-xl">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      engineRef.current?.toggleVehicle();
                    }}
                    className="h-9 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 border border-amber-300 text-xs font-bold text-slate-950 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    {exitVehicleLabel}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      engineRef.current?.cycleCameraPreset();
                    }}
                    className="h-9 px-2.5 rounded-xl bg-slate-800/95 hover:bg-slate-700 border border-white/15 text-xs font-semibold text-slate-100 whitespace-nowrap cursor-pointer transition-colors"
                  >
                    Cam: {hud.cameraPreset}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setControlsCollapsed(true);
                    }}
                    aria-label="Hide controls"
                    className="h-9 px-2.5 rounded-xl bg-slate-800/95 hover:bg-slate-700 border border-white/15 text-[11px] font-medium text-slate-200 flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                    Hide
                  </button>
                </div>
              </div>

              {/* Bottom Thumb Row: Left Steering | (Desktop Center Dock) | Right Controls */}
              <div className="w-full flex items-end justify-between gap-1.5">
                {/* Left Thumb: Left / Right Steer (or Rail Track badge on Dehri Express) */}
                {isTrain ? (
                  <div className="pointer-events-auto px-3 py-2 rounded-2xl bg-[#06131d]/88 border border-amber-400/40 text-amber-200 shadow-lg shrink-0">
                    <div className="text-[10px] sm:text-xs font-bold tracking-wider uppercase">
                      Rail Track
                    </div>
                    <div className="text-[9px] sm:text-[10px] text-slate-300">
                      Dehri Express
                    </div>
                  </div>
                ) : (
                  <div className="pointer-events-auto flex items-center gap-1 sm:gap-2.5 shrink-0">
                    <button
                      type="button"
                      aria-label="Steer Left"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        e.currentTarget.blur();
                        setDriveKey('left', true);
                      }}
                      onPointerUp={() => setDriveKey('left', false)}
                      onPointerCancel={() => setDriveKey('left', false)}
                      onLostPointerCapture={() => setDriveKey('left', false)}
                      className={`${
                        isHeli ? 'w-[52px] h-[56px]' : 'w-[58px] h-[58px]'
                      } sm:w-[68px] sm:h-[68px] rounded-2xl border flex flex-col items-center justify-center gap-0.5 touch-none select-none cursor-pointer transition-colors shadow-lg ${
                        driveUi.left
                          ? 'bg-cyan-500 border-cyan-200 text-slate-950'
                          : 'bg-[#06131d]/88 border-white/20 text-white hover:bg-[#0d2538]'
                      }`}
                    >
                      <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                      <span className="text-[10px] font-semibold tracking-wide">LEFT</span>
                    </button>

                    <button
                      type="button"
                      aria-label="Steer Right"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        e.currentTarget.blur();
                        setDriveKey('right', true);
                      }}
                      onPointerUp={() => setDriveKey('right', false)}
                      onPointerCancel={() => setDriveKey('right', false)}
                      onLostPointerCapture={() => setDriveKey('right', false)}
                      className={`${
                        isHeli ? 'w-[52px] h-[56px]' : 'w-[58px] h-[58px]'
                      } sm:w-[68px] sm:h-[68px] rounded-2xl border flex flex-col items-center justify-center gap-0.5 touch-none select-none cursor-pointer transition-colors shadow-lg ${
                        driveUi.right
                          ? 'bg-cyan-500 border-cyan-200 text-slate-950'
                          : 'bg-[#06131d]/88 border-white/20 text-white hover:bg-[#0d2538]'
                      }`}
                    >
                      <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6" />
                      <span className="text-[10px] font-semibold tracking-wide">RIGHT</span>
                    </button>
                  </div>
                )}

                {/* Desktop Center Bar */}
                <div className="hidden md:flex flex-col items-center gap-1.5 pointer-events-auto">
                  <div className="bg-[#06131d]/90 border border-white/15 rounded-2xl px-3 py-2 flex flex-col items-center gap-1.5 shadow-xl">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1.5 rounded-xl bg-slate-800/80 border border-white/10 text-xs font-semibold text-cyan-300 whitespace-nowrap">
                        {hud.vehicleLabel || 'Vehicle'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          engineRef.current?.toggleVehicle();
                        }}
                        className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 border border-amber-300 text-xs font-bold text-slate-950 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        {exitVehicleLabel}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          engineRef.current?.cycleCameraPreset();
                        }}
                        className="h-10 px-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-xs font-semibold text-slate-100 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        Cam: {hud.cameraPreset}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setControlsCollapsed(true);
                        }}
                        className="h-10 px-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-xs font-medium text-slate-300 flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                        Hide
                      </button>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-300 whitespace-nowrap">
                      <span>
                        W/S{' '}
                        {isHeli
                          ? 'Forward/Back'
                          : isTrain
                            ? 'Throttle & Reverse'
                            : 'Accel & Back'}
                      </span>
                      {!isTrain && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>A/D Steer</span>
                        </>
                      )}
                      {isHeli ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Space/Shift Up/Down</span>
                        </>
                      ) : !isBoat && !isTrain ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Space Drift</span>
                        </>
                      ) : null}
                      <span aria-hidden="true">·</span>
                      <span>H {isBoat ? 'Foghorn' : isTrain ? 'Train Horn' : 'Horn'}</span>
                      <span aria-hidden="true">·</span>
                      <span>P Phone</span>
                      <span aria-hidden="true">·</span>
                      <span>E Exit</span>
                    </div>
                  </div>
                </div>

                {/* Right Thumb: Drift + Horn + (Heli Up/Down) + Back + Accelerate */}
                <div className="pointer-events-auto flex items-end gap-1 sm:gap-2 shrink-0">
                  {!isHeli && !isBoat && !isTrain && (
                    <button
                      type="button"
                      aria-label="Handbrake Drift"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        e.currentTarget.blur();
                        handleDriftPress(true);
                      }}
                      onPointerUp={() => handleDriftPress(false)}
                      onPointerCancel={() => handleDriftPress(false)}
                      onLostPointerCapture={() => handleDriftPress(false)}
                      className={`w-[44px] h-[48px] sm:w-[58px] sm:h-[58px] rounded-2xl border flex flex-col items-center justify-center gap-0.5 touch-none select-none cursor-pointer transition-colors shadow-lg ${
                        driftUi || hud.drifting
                          ? 'bg-fuchsia-500 border-fuchsia-200 text-slate-950'
                          : 'bg-[#06131d]/88 border-fuchsia-300/35 text-fuchsia-200 hover:bg-[#1a132a]'
                      }`}
                    >
                      <Flame className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span className="text-[8px] sm:text-[10px] font-semibold">DRIFT</span>
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label="Vehicle Horn"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      e.currentTarget.blur();
                      handleHornPress(true);
                    }}
                    onPointerUp={() => handleHornPress(false)}
                    onPointerCancel={() => handleHornPress(false)}
                    onLostPointerCapture={() => handleHornPress(false)}
                    className={`${
                      isHeli ? 'w-[40px] h-[44px]' : 'w-[44px] h-[48px]'
                    } sm:w-[58px] sm:h-[58px] rounded-2xl border flex flex-col items-center justify-center gap-0.5 touch-none select-none cursor-pointer transition-colors shadow-lg ${
                      hornUi
                        ? 'bg-amber-400 border-amber-100 text-slate-950'
                        : 'bg-[#06131d]/88 border-amber-300/35 text-amber-200 hover:bg-[#0f293d]'
                    }`}
                  >
                    <Megaphone className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="text-[8px] sm:text-[10px] font-semibold">HORN</span>
                  </button>

                  {isHeli && (
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        aria-label="Climb Up"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          e.currentTarget.blur();
                          setDriveKey('up', true);
                        }}
                        onPointerUp={() => setDriveKey('up', false)}
                        onPointerCancel={() => setDriveKey('up', false)}
                        onLostPointerCapture={() => setDriveKey('up', false)}
                        className={`w-[48px] h-[36px] sm:w-[62px] sm:h-[42px] rounded-xl border flex items-center justify-center gap-0.5 touch-none select-none cursor-pointer transition-colors shadow-lg ${
                          driveUi.up
                            ? 'bg-cyan-400 border-cyan-100 text-slate-950'
                            : 'bg-cyan-600/90 border-cyan-300/50 text-white hover:bg-cyan-500'
                        }`}
                      >
                        <ChevronUp className="w-4 h-4" />
                        <span className="text-[9px] sm:text-[10px] font-bold">UP</span>
                      </button>

                      <button
                        type="button"
                        aria-label="Descend"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          e.currentTarget.blur();
                          setDriveKey('down', true);
                        }}
                        onPointerUp={() => setDriveKey('down', false)}
                        onPointerCancel={() => setDriveKey('down', false)}
                        onLostPointerCapture={() => setDriveKey('down', false)}
                        className={`w-[48px] h-[36px] sm:w-[62px] sm:h-[42px] rounded-xl border flex items-center justify-center gap-0.5 touch-none select-none cursor-pointer transition-colors shadow-lg ${
                          driveUi.down
                            ? 'bg-amber-400 border-amber-100 text-slate-950'
                            : 'bg-[#06131d]/90 border-white/20 text-slate-100 hover:bg-[#0d2538]'
                        }`}
                      >
                        <ChevronDown className="w-4 h-4" />
                        <span className="text-[9px] sm:text-[10px] font-bold">DN</span>
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    aria-label="Brake or Reverse"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      e.currentTarget.blur();
                      setDriveKey('back', true);
                    }}
                    onPointerUp={() => setDriveKey('back', false)}
                    onPointerCancel={() => setDriveKey('back', false)}
                    onLostPointerCapture={() => setDriveKey('back', false)}
                    className={`${
                      isHeli ? 'w-[46px] h-[58px]' : 'w-[54px] h-[60px]'
                    } sm:w-[66px] sm:h-[72px] rounded-2xl border flex flex-col items-center justify-center gap-0.5 sm:gap-1 touch-none select-none cursor-pointer transition-colors shadow-lg ${
                      driveUi.back
                        ? 'bg-rose-500 border-rose-200 text-white'
                        : 'bg-[#06131d]/88 border-rose-300/35 text-rose-100 hover:bg-[#1a1828]'
                    }`}
                  >
                    <ArrowDown className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="text-[9px] sm:text-[10px] font-bold tracking-wide">BACK</span>
                  </button>

                  <button
                    type="button"
                    aria-label="Accelerate"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      e.currentTarget.blur();
                      setDriveKey('gas', true);
                    }}
                    onPointerUp={() => setDriveKey('gas', false)}
                    onPointerCancel={() => setDriveKey('gas', false)}
                    onLostPointerCapture={() => setDriveKey('gas', false)}
                    className={`${
                      isHeli ? 'w-[54px] h-[72px]' : 'w-[62px] h-[72px]'
                    } sm:w-[76px] sm:h-[88px] rounded-2xl border flex flex-col items-center justify-center gap-1 touch-none select-none cursor-pointer transition-colors shadow-xl ${
                      driveUi.gas
                        ? 'bg-emerald-400 border-emerald-100 text-slate-950'
                        : 'bg-emerald-600/95 border-emerald-300/50 text-white hover:bg-emerald-500'
                    }`}
                  >
                    <ArrowUp className="w-5 h-5 sm:w-6 sm:h-6" />
                    <span className="text-[10px] sm:text-[11px] font-bold tracking-wide">
                      {isHeli ? 'FLY' : 'ACCEL'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* ON-FOOT MODE */
            <div className="w-full flex flex-col gap-2">
              {/* Nearby Vehicle Prompt Bar (Mobile: above thumb zone; Desktop: inside bottom center bar) */}
              {nearbyActionText && (
                <div className="flex md:hidden justify-center w-full">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      engineRef.current?.toggleVehicle();
                    }}
                    className="pointer-events-auto h-10 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:bg-cyan-600 border border-cyan-200 text-xs font-bold text-slate-950 whitespace-nowrap cursor-pointer transition-colors shadow-xl"
                  >
                    {nearbyActionText} (E)
                  </button>
                </div>
              )}

              <div className="w-full flex items-end justify-between gap-2">
                {/* Left Thumb: Virtual Analog Joystick */}
                <div
                  role="slider"
                  aria-label="Movement joystick"
                  aria-valuemin={-1}
                  aria-valuemax={1}
                  aria-valuenow={Math.round(knobOffset.x)}
                  onPointerDown={(e) => {
                    joyActiveRef.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    updateJoystick(e.currentTarget, e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (joyActiveRef.current) {
                      updateJoystick(e.currentTarget, e.clientX, e.clientY);
                    }
                  }}
                  onPointerUp={resetJoystick}
                  onPointerCancel={resetJoystick}
                  className="pointer-events-auto w-[108px] h-[108px] sm:w-[124px] sm:h-[124px] shrink-0 rounded-full bg-[#06131d]/65 border border-cyan-200/35 touch-none flex items-center justify-center shadow-lg"
                >
                  <div
                    className="w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-cyan-400/75 border-2 border-cyan-100 shadow-md pointer-events-none"
                    style={{
                      transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
                    }}
                  />
                </div>

                {/* Desktop Center Action Dock */}
                <div className="hidden md:flex flex-col items-center gap-1.5 pointer-events-auto">
                  <div className="bg-[#06131d]/90 border border-white/15 rounded-2xl px-3 py-2 flex flex-col items-center gap-1.5 shadow-xl">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.blur();
                          engineRef.current?.requestJump();
                        }}
                        className="min-w-[64px] h-11 px-4 rounded-xl bg-slate-800/90 hover:bg-slate-700 active:bg-cyan-700 border border-white/15 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        Jump
                      </button>
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          e.currentTarget.blur();
                          engineRef.current?.setRunning(true);
                        }}
                        onPointerUp={() => engineRef.current?.setRunning(false)}
                        onPointerCancel={() => engineRef.current?.setRunning(false)}
                        onLostPointerCapture={() => engineRef.current?.setRunning(false)}
                        className={`min-w-[64px] h-11 px-4 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          hud.running
                            ? 'bg-cyan-600 border-cyan-300 text-white'
                            : 'bg-slate-800/90 hover:bg-slate-700 border-white/15 text-white'
                        }`}
                      >
                        {hud.isSwimming ? 'Swim Fast' : 'Run'}
                      </button>
                      {!hud.isSwimming && (
                        <button
                          type="button"
                          onPointerDown={(e) => {
                            e.currentTarget.setPointerCapture(e.pointerId);
                            e.currentTarget.blur();
                            engineRef.current?.setFireHeld(true);
                          }}
                          onPointerUp={() => engineRef.current?.setFireHeld(false)}
                          onPointerCancel={() => engineRef.current?.setFireHeld(false)}
                          onLostPointerCapture={() => engineRef.current?.setFireHeld(false)}
                          className={`min-w-[74px] h-11 px-3.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${
                            isGun
                              ? 'bg-rose-600 hover:bg-rose-500 active:bg-rose-700 border-rose-300/70 text-white shadow-lg'
                              : 'bg-slate-800/90 hover:bg-slate-700 active:bg-rose-700 border-white/15 text-white'
                          }`}
                        >
                          {isGun && <Crosshair className="w-3.5 h-3.5" />}
                          {isGun ? 'FIRE' : 'Strike'}
                        </button>
                      )}
                      {nearbyActionText && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            engineRef.current?.toggleVehicle();
                          }}
                          className={`min-w-[116px] h-11 px-4 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-lg ${
                            hud.nearbyIsHijack
                              ? 'bg-amber-400 hover:bg-amber-300 border-amber-200 text-slate-950'
                              : 'bg-cyan-500 hover:bg-cyan-400 active:bg-cyan-600 border-cyan-200 text-slate-950'
                          }`}
                        >
                          {nearbyActionText} (E)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          engineRef.current?.cycleCameraPreset();
                        }}
                        className="min-w-[74px] h-11 px-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-xs font-semibold text-slate-100 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        Cam: {hud.cameraPreset}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setControlsCollapsed(true);
                        }}
                        className="h-11 px-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-white/15 text-xs font-medium text-slate-300 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                        Hide
                      </button>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-slate-300 whitespace-nowrap">
                      <span>{hud.isSwimming ? 'WASD Swim' : 'WASD Move'}</span>
                      <span aria-hidden="true">·</span>
                      <span>Drag Look</span>
                      <span aria-hidden="true">·</span>
                      <span>{hud.isSwimming ? 'Shift Swim Fast' : 'Shift Run'}</span>
                      {!hud.isSwimming && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{isGun ? 'Drag Dot + F Fire' : 'F Strike'}</span>
                          <span aria-hidden="true">·</span>
                          <span>1/2/3 Weapon</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>P Phone</span>
                      <span aria-hidden="true">·</span>
                      <span>E Board / Hijack</span>
                    </div>
                  </div>
                </div>

                {/* Mobile Right Thumb Cluster: Compact 2x2 grid (Zero overlap with left joystick) */}
                <div className="pointer-events-auto flex md:hidden flex-col items-end gap-1.5 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        engineRef.current?.cycleCameraPreset();
                      }}
                      className="h-9 px-2.5 rounded-xl bg-[#06131d]/88 border border-white/15 text-[11px] font-semibold text-slate-100 whitespace-nowrap cursor-pointer"
                    >
                      Cam: {hud.cameraPreset}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setControlsCollapsed(true);
                      }}
                      className="h-9 px-2.5 rounded-xl bg-[#06131d]/88 border border-white/15 text-[11px] font-medium text-slate-300 flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                      Hide
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {!hud.isSwimming && (
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId);
                          e.currentTarget.blur();
                          engineRef.current?.setFireHeld(true);
                        }}
                        onPointerUp={() => engineRef.current?.setFireHeld(false)}
                        onPointerCancel={() => engineRef.current?.setFireHeld(false)}
                        onLostPointerCapture={() => engineRef.current?.setFireHeld(false)}
                        className={`w-[66px] h-11 rounded-xl border text-xs font-bold cursor-pointer flex items-center justify-center gap-1 touch-none select-none ${
                          isGun
                            ? 'bg-rose-600 active:bg-rose-500 border-rose-300/70 text-white'
                            : 'bg-[#06131d]/88 active:bg-rose-700 border-white/20 text-white font-semibold'
                        }`}
                      >
                        {isGun && <Crosshair className="w-3.5 h-3.5" />}
                        {isGun ? 'FIRE' : 'Strike'}
                      </button>
                    )}
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        e.currentTarget.blur();
                        engineRef.current?.setRunning(true);
                      }}
                      onPointerUp={() => engineRef.current?.setRunning(false)}
                      onPointerCancel={() => engineRef.current?.setRunning(false)}
                      onLostPointerCapture={() => engineRef.current?.setRunning(false)}
                      className={`${
                        hud.isSwimming ? 'col-span-2 px-4' : 'w-[66px]'
                      } h-11 rounded-xl border text-xs font-semibold cursor-pointer ${
                        hud.running
                          ? 'bg-cyan-600 border-cyan-300 text-white'
                          : 'bg-[#06131d]/88 border-white/20 text-white'
                      }`}
                    >
                      {hud.isSwimming ? 'Swim Fast' : 'Run'}
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        e.currentTarget.blur();
                        engineRef.current?.requestJump();
                      }}
                      className="col-span-2 h-11 rounded-xl bg-cyan-600/90 active:bg-cyan-500 border border-cyan-300/50 text-xs font-bold text-white cursor-pointer"
                    >
                      {hud.isSwimming ? 'Hop Shore' : 'Jump'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Knocked Out / Respawn Overlay */}
      {started && hud.dead && !hud.webglError && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-red-950/35 p-4">
          <div className="w-full max-w-[360px] rounded-2xl bg-[#071a29]/95 border border-red-400/40 p-6 text-center shadow-2xl">
            <p className="text-xs font-medium text-red-300 tracking-wide">
              Health Depleted
            </p>
            <h2 className="font-display text-3xl font-extrabold text-white tracking-tight mt-1">
              Knocked Out
            </h2>
            <p className="mt-2.5 text-sm text-slate-200 leading-relaxed">
              {hud.deathReason || 'Hit by coastal traffic on the boulevard.'}
            </p>
            <button
              type="button"
              onClick={() => engineRef.current?.respawn()}
              className="mt-5 w-full py-3 px-6 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:bg-cyan-600 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              Respawn on Promenade
            </button>
            <p className="mt-2 text-[11px] text-slate-400">
              Press Space or Enter to respawn
            </p>
          </div>
        </div>
      )}

      {/* Start Overlay or WebGL Error Fallback */}
      {(!started || hud.webglError) && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#040e16]/72 p-4">
          <div className="w-full max-w-[400px] rounded-2xl bg-[#071a29] border border-cyan-300/30 p-7 text-center shadow-2xl">
            {hud.webglError ? (
              <>
                <h1 className="font-display text-2xl font-bold text-white tracking-tight">
                  WebGL Unavailable
                </h1>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">{hud.webglError}</p>
              </>
            ) : (
              <>
                <p className="text-xs font-medium text-cyan-300 tracking-wide">
                  Indian Coastal Open World
                </p>
                <h1 className="font-display text-4xl font-extrabold text-white tracking-tight mt-1">
                  Vexor <span className="text-cyan-400">City</span>
                </h1>
                <p className="mt-3 text-sm text-slate-200 leading-relaxed">
                  Drive or hijack cars, drift coastal corners, fly the seaside chopper, sail
                  boats, complete cash missions, and survive armed 5-star police pursuits into neon
                  nightfall.
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  Weapon Circle equips Fist, Pistol, or auto-fire SMG · Open Vice Phone (P) for jobs,
                  valet drops &amp; radio
                </p>
                <button
                  type="button"
                  onClick={handleStart}
                  className="mt-6 w-full py-3 px-6 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:bg-cyan-600 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
                >
                  Enter City
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* In-Game Vice Phone Overlay */}
      {phoneOpen && started && !hud.dead && (
        <VicePhoneModal
          cash={hud.cash}
          wantedLevel={hud.wantedLevel}
          missionActive={hud.missionActive}
          missionTitle={hud.missionTitle}
          radioStation={hud.radioStation}
          timeMode={hud.timeMode}
          onClose={() => setPhoneOpen(false)}
          onStartOrCycleMission={() => engineRef.current?.startOrCycleMission()}
          onCancelMission={() => engineRef.current?.cancelMission()}
          onDeliverVehicle={(kind) => engineRef.current?.deliverVehicleToPlayer(kind)}
          onBribePolice={() => engineRef.current?.bribePolice()}
          onSelectRadio={(station) => engineRef.current?.setRadioStation(station)}
          onSelectTimeMode={(mode) => engineRef.current?.setTimeMode(mode)}
        />
      )}
    </div>
  );
}
