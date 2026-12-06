export type CameraPreset = 'Standard' | 'Wide' | 'Close' | 'Hood';
export type VehicleKind = 'supercar' | 'bike' | 'helicopter' | 'boat' | 'train';
export type WeaponKind = 'fist' | 'pistol' | 'smg';
export type RadioStation = 'off' | 'tiptip' | 'eastduo';
export type TimeMode = 'auto' | 'day' | 'sunset' | 'night';

export interface RadarBlip {
  x: number;
  z: number;
  kind: 'vehicle' | 'boat' | 'heli' | 'police' | 'mission' | 'pickup' | 'train';
}

export interface HudSnapshot {
  hp: number;
  cash: number;
  speedKmh: number;
  inCar: boolean;
  drifting: boolean;
  vehicleKind: VehicleKind | null;
  vehicleLabel: string | null;
  nearbyVehicleKind: VehicleKind | null;
  nearbyVehicleLabel: string | null;
  nearbyIsHijack: boolean;
  equippedWeapon: WeaponKind;
  aimTargetLocked: boolean;
  isSwimming: boolean;
  altitudeMeters: number;
  running: boolean;
  dead: boolean;
  deathReason: string;
  wantedLevel: number; // 0 to 5
  wantedCooling: boolean;
  activePoliceCount: number;
  activePoliceCars: number;
  cameraPreset: CameraPreset;
  timeLabel: string;
  timeMode: TimeMode;
  isSunset: boolean;
  nightLevel: number; // 0 daytime .. 1 night
  missionActive: boolean;
  missionTitle: string;
  missionSubtitle: string;
  missionTarget: { x: number; z: number; label: string } | null;
  radioStation: RadioStation;
  damagePulse: number;
  district: string;
  playerPos: { x: number; z: number; yaw: number };
  radarBlips: RadarBlip[];
  webglError: string | null;
}

export interface ControlInput {
  joyX: number;
  joyY: number;
  running: boolean;
  jumpRequested: boolean;
  toggleCarRequested: boolean;
  driveSteer: number;
  driveThrottle: number;
  driveBrake: number;
  heliClimb: number;
  drifting: boolean;
}
