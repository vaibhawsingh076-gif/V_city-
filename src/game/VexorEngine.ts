import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { CoastalAudio, TrafficAudioKind } from './audio';
import {
  animateHumanRig,
  BikeRig,
  BoatVehicleRig,
  CarRig,
  createBikeModel,
  createBoatModel,
  createCarModel,
  createCheckpointBeacon,
  createCloudLayer,
  createCoastalJetty,
  createDehriRailwayStation,
  createDehriTrainModel,
  createHelipad,
  createHumanRig,
  createIndianFlagBoatModel,
  createLandmarkBuilding,
  createLeafyTree,
  createModernTower,
  createMountainRange,
  createOldHeritageBuilding,
  createPalmTree,
  createPickupModel,
  createPoliceHelicopterModel,
  createRedHelicopterModel,
  createRiverBridge,
  createSeasideSignpost,
  createSkyDome,
  createSupercarModel,
  createTrafficSignalGantry,
  DehriTrainRig,
  HelicopterRig,
  HumanRig,
  PoliceHelicopterRig,
  SkyDomeHandle,
  TrafficSignalRig,
} from './models';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  CameraPreset,
  ControlInput,
  HudSnapshot,
  RadarBlip,
  RadioStation,
  TimeMode,
  VehicleKind,
  WeaponKind,
} from './types';

interface WorldVehicle {
  id: number;
  kind: VehicleKind;
  label: string;
  rig: CarRig | BikeRig | HelicopterRig | BoatVehicleRig | THREE.Group;
  tiltNode: THREE.Object3D;
  x: number;
  z: number;
  y: number;
  homeX: number;
  homeZ: number;
  homeYaw: number;
  yaw: number;
  maxSpeed: number;
  turnRate: number;
  hp: number;
  maxHp: number;
  smoking: boolean;
  destroyed: boolean;
  respawnTimer: number;
  aiCruise?: {
    axis: 'z' | 'x';
    dir: 1 | -1;
    speed: number;
    phase: number;
  };
}

interface TrafficCar {
  rig: CarRig;
  audioKind: TrafficAudioKind;
  baseColor: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  laneCoord: number;
  axis: 'z' | 'x';
  dir: 1 | -1;
  cruiseSpeed: number;
  currentSpeed: number;
  stunTimer: number;
  hp: number;
  smoking: boolean;
  destroyed: boolean;
  hijacked?: boolean;
  respawnTimer: number;
}

interface PoliceCarUnit {
  rig: CarRig;
  active: boolean;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  speed: number;
  ramCooldown: number;
  hp: number;
  smoking: boolean;
  destroyed: boolean;
  respawnTimer: number;
}

interface FxParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  growRate: number;
}

interface BulletTracer {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

interface PoliceOfficerUnit {
  rig: HumanRig;
  active: boolean;
  x: number;
  z: number;
  yaw: number;
  phase: number;
  hitCooldown: number;
  shootCooldown: number;
}

interface WorldPickup {
  id: number;
  kind: 'cash' | 'medkit';
  mesh: THREE.Group;
  x: number;
  z: number;
  active: boolean;
  respawnTimer: number;
}

interface MissionStep {
  x: number;
  z: number;
  radius: number;
  label: string;
}

interface MissionDef {
  title: string;
  reward: number;
  steps: MissionStep[];
}

const COASTAL_MISSIONS: MissionDef[] = [
  {
    title: 'Boulevard Grand Prix',
    reward: 900,
    steps: [
      { x: 0, z: -135, radius: 7.5, label: 'Hit North Marine Speedtrap' },
      { x: -10, z: -64, radius: 7.5, label: 'Corner by City Hospital' },
      { x: 0, z: 75, radius: 8.5, label: 'Cross River Bridge to Finish' },
    ],
  },
  {
    title: 'Arabian Sea Smuggler',
    reward: 1100,
    steps: [
      { x: 35, z: -14, radius: 9.0, label: 'Board Coastal Boat at Jetty' },
      { x: 68, z: 120, radius: 11.5, label: 'Collect South Harbor Crate' },
      { x: 52, z: -140, radius: 11.5, label: 'Deliver Cargo to North Cove' },
    ],
  },
  {
    title: 'Summit Chopper Patrol',
    reward: 1200,
    steps: [
      { x: 21, z: -34, radius: 9.5, label: 'Lift off from Seaside Helipad' },
      { x: -78, z: -155, radius: 13.0, label: 'Fly over Mountain Ridge HQ' },
      { x: 55, z: 45, radius: 13.0, label: 'Sweep Outer Harbor Airspace' },
    ],
  },
  {
    title: 'Vexor Heat Escape',
    reward: 1000,
    steps: [
      { x: -68, z: -85, radius: 7.5, label: 'Pick up Heritage Quarter Case' },
      { x: -14, z: 66, radius: 7.5, label: 'Drop at Coastal Bank Plaza' },
      { x: -10, z: -185, radius: 8.5, label: 'Reach North Safehouse' },
    ],
  },
];

interface Pedestrian {
  rig: HumanRig;
  x: number;
  z: number;
  y: number;
  vy: number;
  kvx: number;
  kvz: number;
  yaw: number;
  laneX: number;
  dir: 1 | -1;
  phase: number;
  speed: number;
  alive: boolean;
  fallenAmount: number;
  respawnTimer: number;
}

interface BuildingCollider {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

interface TrunkCollider {
  x: number;
  z: number;
  radius: number;
}

const CAMERA_PRESETS: CameraPreset[] = ['Standard', 'Wide', 'Close', 'Hood'];
const RIVER_MIN_Z = 16;
const RIVER_MAX_Z = 44;

function getSeaWaveHeight(wx: number, wz: number, t: number): number {
  const shoreDamp = THREE.MathUtils.clamp((wx - 24.0) / 8.0, 0.15, 1.0);
  const w1 = Math.sin(wx * 0.14 + t * 1.9 + wz * 0.04) * 0.24;
  const w2 = Math.sin(wz * 0.11 - t * 1.55) * 0.16;
  const w3 = Math.cos((wx - wz) * 0.22 + t * 2.35) * 0.11;
  return (w1 + w2 + w3) * shoreDamp;
}

function approachValue(current: number, target: number, maxStep: number): number {
  const diff = target - current;
  if (Math.abs(diff) <= maxStep) return target;
  return current + Math.sign(diff) * maxStep;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function wrapAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export class VexorEngine {
  private container: HTMLElement;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private audio = new CoastalAudio();

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet | null = null;
  private envMap: THREE.Texture | null = null;
  private isSoftwareGl = false;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private skyDome: SkyDomeHandle | null = null;
  private clouds: THREE.Group[] = [];
  private cloudMat: THREE.MeshStandardMaterial | null = null;
  private streetGlowMat: THREE.MeshBasicMaterial | null = null;
  private streetGlowMeshes: THREE.Mesh[] = [];
  private headlightBeamMats: THREE.MeshBasicMaterial[] = [];
  private headlightBeamMeshes: THREE.Mesh[] = [];

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;

  private playerRig: HumanRig | null = null;
  private worldVehicles: WorldVehicle[] = [];
  private activeVehicle: WorldVehicle | null = null;
  private nearbyVehicle: WorldVehicle | null = null;
  private nearbyTrafficCar: TrafficCar | null = null;
  private hijackedVehicleId = 500;

  private trafficCars: TrafficCar[] = [];
  private policeCars: PoliceCarUnit[] = [];
  private policeOfficers: PoliceOfficerUnit[] = [];
  private pedestrians: Pedestrian[] = [];
  private pickups: WorldPickup[] = [];
  private neonMats: THREE.MeshStandardMaterial[] = [];
  private buildingWindowMats: THREE.MeshStandardMaterial[] = [];
  private trafficSignals: TrafficSignalRig[] = [];
  private dehriTrain: {
    rig: DehriTrainRig;
    z: number;
    speed: number;
    dir: 1 | -1;
    stopTimer: number;
    hasStoppedThisRun: boolean;
    hornPlayed: boolean;
    vehicleRef: WorldVehicle;
  } | null = null;
  private checkpointBeacon: {
    group: THREE.Group;
    beamMat: THREE.MeshBasicMaterial;
    ring: THREE.Mesh;
  } | null = null;
  private policeHeli: {
    rig: PoliceHelicopterRig;
    active: boolean;
    x: number;
    y: number;
    z: number;
    yaw: number;
    hp: number;
    destroyed: boolean;
    shootCooldown: number;
    orbitAngle: number;
  } | null = null;
  private palmCrowns: THREE.Object3D[] = [];
  private waveLines: THREE.Mesh[] = [];
  private buildingColliders: BuildingCollider[] = [];
  private trunkColliders: TrunkCollider[] = [];
  private fxParticles: FxParticle[] = [];
  private bulletTracers: BulletTracer[] = [];
  private seaMat: THREE.MeshPhysicalMaterial | null = null;
  private seaUniforms = { uSeaTime: { value: 0 } };
  private raycaster = new THREE.Raycaster();

  private started = false;
  private disposed = false;
  private contextLost = false;
  private frameId = 0;
  private lastTime = performance.now();
  private simClock = 0;
  private hudEmitTimer = 0;
  private currentSpeedKmh = 0;
  private hornActive = false;
  private equippedWeapon: WeaponKind = 'fist';
  private fireHeld = false;
  private radioStation: RadioStation = 'off';
  private timeMode: TimeMode = 'auto';
  private cash = 1000;
  private nightLevel = 0;
  private driftingNow = false;
  private driftSmokeTimer = 0;
  private activeMissionIdx: number | null = null;
  private missionStepIdx = 0;
  private lastMissionCycleIdx = -1;
  private aimScreenX = 0.5;
  private aimScreenY = 0.4;
  private aimTargetLocked = false;
  private aimTimer = 0;
  private fireCooldown = 0;
  private smokeEmitTimer = 0;
  private swimSplashTimer = 0;

  private player = {
    x: -9.5,
    z: -42,
    heliY: 0,
    heliVy: 0,
    vx: 0,
    vz: 0,
    carSpeed: 0,
    carRoll: 0,
    carPitch: 0,
    kvx: 0,
    kvz: 0,
    yaw: 0,
    walk: 0,
    jump: 0,
    vy: 0,
    isSwimming: false,
    hp: 100,
    dead: false,
    deathReason: '',
    fallenAmount: 0,
    lastHit: -99,
    invuln: 0,
  };

  private wantedLevel = 0;
  private crimeCount = 0;
  private evadeTimer = 0;
  private wantedCooling = false;

  private camYaw = 0;
  private camYawTarget = 0;
  private camPitch = 0.22;
  private camPitchTarget = 0.22;
  private camZoomOffset = 0;
  private cameraPresetIndex = 0;
  private manualLookCooldown = 0;
  private camPosCurrent = new THREE.Vector3(-9.5, 4.2, -33.5);
  private camTargetCurrent = new THREE.Vector3(-9.5, 1.5, -48);
  private currentFov = 60;
  private shakeIntensity = 0;
  private damagePulse = 0;
  private missionTitle = 'Coastal Boulevard';
  private missionSubtitle = 'Drive roadside cars/bikes, fly the seaside chopper, or open Phone (P) for jobs';

  private keys: Record<string, boolean> = {};
  private input: ControlInput = {
    joyX: 0,
    joyY: 0,
    running: false,
    jumpRequested: false,
    toggleCarRequested: false,
    driveSteer: 0,
    driveThrottle: 0,
    driveBrake: 0,
    heliClimb: 0,
    drifting: false,
  };

  private readonly _camDesired = new THREE.Vector3();
  private readonly _targetDesired = new THREE.Vector3();
  private readonly _camDelta = new THREE.Vector3();
  private readonly _aimNdc = new THREE.Vector2();
  private readonly _aimCand = new THREE.Vector3();
  private readonly _aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.9);
  private readonly _aimPlaneHit = new THREE.Vector3();
  private readonly _skyDay = new THREE.Color(0x6ebad4);
  private readonly _skySunset = new THREE.Color(0xd88356);
  private readonly _skyNight = new THREE.Color(0x050c18);
  private readonly _skyColor = new THREE.Color();
  private readonly _sunDay = new THREE.Color(0xfff4de);
  private readonly _sunSunset = new THREE.Color(0xff9f63);
  private readonly _sunNight = new THREE.Color(0x526fa3);
  private readonly _sunColor = new THREE.Color();
  private readonly _hemiSkyDay = new THREE.Color(0x8cd3eb);
  private readonly _hemiSkySunset = new THREE.Color(0xf2a579);
  private readonly _hemiSkyNight = new THREE.Color(0x274066);
  private readonly _zenithDay = new THREE.Color(0x1b6eb5);
  private readonly _zenithSunset = new THREE.Color(0x4d3369);
  private readonly _zenithNight = new THREE.Color(0x050b18);
  private readonly _zenithColor = new THREE.Color();
  private readonly _glowDay = new THREE.Color(0xffe6b3);
  private readonly _glowSunset = new THREE.Color(0xff7f36);
  private readonly _glowNight = new THREE.Color(0x7aa2e3);
  private readonly _cloudDay = new THREE.Color(0xf8fafc);
  private readonly _cloudSunset = new THREE.Color(0xffb58a);
  private readonly _cloudNight = new THREE.Color(0x364763);
  private readonly _sunDirVec = new THREE.Vector3();

  constructor(container: HTMLElement, onHudUpdate: (hud: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    try {
      const saved = window.localStorage.getItem('vexor_cash');
      if (saved !== null) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed >= 0) {
          this.cash = Math.round(parsed);
        }
      }
    } catch {
      // Ignore storage access restrictions
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      60,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.15,
      680
    );

    this.fog = new THREE.FogExp2(0x6ebad4, 0.0028);
    this.scene.fog = this.fog;
    this.scene.background = this._skyDay.clone();

    this.hemiLight = new THREE.HemisphereLight(0x8cd3eb, 0x4c4a3c, 0.72);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4de, 1.85);
    this.sunLight.position.set(42, 65, 28);
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 180;
    const d = 56;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.initRendererAndWorld();
  }

  private initRendererAndWorld(): void {
    this.isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.emitHud(0, 'WebGL is unavailable in this browser. Enable hardware acceleration to play.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight
    );
    renderer.shadowMap.enabled = !this.isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.sunLight.castShadow = !this.isSoftwareGl;

    renderer.domElement.tabIndex = -1;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.outline = 'none';
    this.container.appendChild(renderer.domElement);
    this.renderer = renderer;

    renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    this.envMap = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMap;
    pmremGenerator.dispose();

    this.textures = createProceduralTextures(renderer);
    this.buildCoastalWorld();

    if (!this.isSoftwareGl) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.composer = new EffectComposer(renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.18, 0.28, 1.18);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
      renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);

    this.emitHud(0, null);
    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  private buildCoastalWorld(): void {
    if (!this.textures) return;
    const tex = this.textures;

    // Atmospheric procedural sky dome + high drifting coastal cumulus clouds
    this.skyDome = createSkyDome();
    this.scene.add(this.skyDome.mesh);
    const cloudBundle = createCloudLayer();
    this.cloudMat = cloudBundle.mat;
    this.clouds = cloudBundle.clouds;
    this.clouds.forEach((c) => this.scene.add(c));

    const landMat = new THREE.MeshStandardMaterial({
      color: 0x3b5c3e,
      roughness: 0.92,
      metalness: 0.02,
    });
    const northLand = new THREE.Mesh(new THREE.PlaneGeometry(360, 340), landMat);
    northLand.rotation.x = -Math.PI / 2;
    northLand.position.set(-154, -0.14, -154);
    northLand.receiveShadow = true;
    this.scene.add(northLand);

    const southLand = new THREE.Mesh(new THREE.PlaneGeometry(360, 340), landMat);
    southLand.rotation.x = -Math.PI / 2;
    southLand.position.set(-154, -0.14, 214);
    southLand.receiveShadow = true;
    this.scene.add(southLand);

    const riverMat = new THREE.MeshStandardMaterial({
      map: tex.river,
      color: 0x0f7d8a,
      roughness: 0.16,
      metalness: 0.35,
      envMapIntensity: 1.25,
    });
    const river = new THREE.Mesh(new THREE.PlaneGeometry(360, 30), riverMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(-152, -0.22, 30);
    this.scene.add(river);

    const bankMat = new THREE.MeshStandardMaterial({ color: 0x878378, roughness: 0.85 });
    for (const bz of [15.5, 44.5]) {
      const bankWW = new THREE.Mesh(new THREE.BoxGeometry(64, 0.8, 1.2), bankMat);
      bankWW.position.set(-145, 0.25, bz);
      this.scene.add(bankWW);

      const bankWE = new THREE.Mesh(new THREE.BoxGeometry(28, 0.8, 1.2), bankMat);
      bankWE.position.set(-90, 0.25, bz);
      this.scene.add(bankWE);

      const bankMid = new THREE.Mesh(new THREE.BoxGeometry(51, 0.8, 1.2), bankMat);
      bankMid.position.set(-34, 0.25, bz);
      this.scene.add(bankMid);

      const bankE = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 1.2), bankMat);
      bankE.position.set(16.5, 0.25, bz);
      this.scene.add(bankE);
    }

    // Coastal damp-puddle reflective asphalt (subdued night reflection so puddles never blow out)
    const roadMat = new THREE.MeshPhysicalMaterial({
      map: tex.asphalt,
      roughnessMap: tex.asphaltRoughness,
      roughness: 0.96,
      metalness: 0.06,
      clearcoat: 0.18,
      clearcoatRoughness: 0.28,
      envMapIntensity: 0.85,
    });
    const sideMat = new THREE.MeshStandardMaterial({
      map: tex.sidewalk,
      roughness: 0.78,
      metalness: 0.04,
    });

    for (const roadX of [0, -68]) {
      const northRoad = new THREE.Mesh(new THREE.PlaneGeometry(16, 296), roadMat);
      northRoad.rotation.x = -Math.PI / 2;
      northRoad.position.set(roadX, 0, -132);
      northRoad.receiveShadow = true;
      this.scene.add(northRoad);

      const southRoad = new THREE.Mesh(new THREE.PlaneGeometry(16, 256), roadMat);
      southRoad.rotation.x = -Math.PI / 2;
      southRoad.position.set(roadX, 0, 172);
      southRoad.receiveShadow = true;
      this.scene.add(southRoad);

      for (const sx of [-10, 10]) {
        const swN = new THREE.Mesh(new THREE.BoxGeometry(4, 0.14, 296), sideMat);
        swN.position.set(roadX + sx, 0.02, -132);
        swN.receiveShadow = true;
        this.scene.add(swN);

        const swS = new THREE.Mesh(new THREE.BoxGeometry(4, 0.14, 256), sideMat);
        swS.position.set(roadX + sx, 0.02, 172);
        swS.receiveShadow = true;
        this.scene.add(swS);
      }
    }

    const crossRoadMat = new THREE.MeshStandardMaterial({
      color: 0x262c31,
      roughness: 0.84,
      metalness: 0.05,
    });
    for (const cz of [-180, -90, 90, 180]) {
      const cross = new THREE.Mesh(new THREE.PlaneGeometry(132, 14), crossRoadMat);
      cross.rotation.x = -Math.PI / 2;
      cross.position.set(-58, 0.015, cz);
      cross.receiveShadow = true;
      this.scene.add(cross);

      for (const sz of [-8.5, 8.5]) {
        const swC = new THREE.Mesh(new THREE.BoxGeometry(52, 0.14, 3), sideMat);
        swC.position.set(-34, 0.02, cz + sz);
        swC.receiveShadow = true;
        this.scene.add(swC);
      }
    }

    this.scene.add(createRiverBridge(0, 30, 16, 30));
    this.scene.add(createRiverBridge(-68, 30, 16, 30));

    const dashGeo = new THREE.PlaneGeometry(0.24, 4.4);
    dashGeo.rotateX(-Math.PI / 2);
    const dashMat = new THREE.MeshStandardMaterial({
      color: 0xf4f7fa,
      roughness: 0.65,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const dashCoords: Array<[number, number, number]> = [];
    for (const rx of [0, -68]) {
      for (let z = -264; z <= 264; z += 12) {
        if (
          Math.abs(z - -180) < 9 ||
          Math.abs(z - -90) < 9 ||
          Math.abs(z - 90) < 9 ||
          Math.abs(z - 180) < 9
        ) {
          continue;
        }
        const y = z >= 14 && z <= 46 ? 0.115 : 0.025;
        dashCoords.push([rx, y, z]);
      }
    }
    const dashes = new THREE.InstancedMesh(dashGeo, dashMat, dashCoords.length);
    const dummy = new THREE.Object3D();
    dashCoords.forEach(([dx, dy, dz], idx) => {
      dummy.position.set(dx, dy, dz);
      dummy.updateMatrix();
      dashes.setMatrixAt(idx, dummy.matrix);
    });
    dashes.instanceMatrix.needsUpdate = true;
    dashes.computeBoundingSphere();
    this.scene.add(dashes);

    // Alternating Black-and-White Indian Coastal Curbstones along Coastal Blvd & Heritage Ave
    const curbGeo = new THREE.BoxGeometry(0.36, 0.16, 1.25);
    const whiteCurbMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
    const blackCurbMat = new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.8 });
    const whiteCurbs: Array<[number, number]> = [];
    const blackCurbs: Array<[number, number]> = [];
    let curbParity = 0;
    for (const rx of [0, -68]) {
      for (let cz = -264; cz <= 264; cz += 1.28) {
        if (cz >= 13 && cz <= 47) continue;
        if (
          Math.abs(cz - -180) < 8.4 ||
          Math.abs(cz - -90) < 8.4 ||
          Math.abs(cz - 90) < 8.4 ||
          Math.abs(cz - 180) < 8.4
        ) {
          continue;
        }
        // Leave opening at Heritage Ave east-to-west Dehri Station Forecourt
        if (rx === -68 && cz >= -33 && cz <= -11) continue;
        const target = curbParity % 2 === 0 ? whiteCurbs : blackCurbs;
        target.push([rx - 8.14, cz]);
        target.push([rx + 8.14, cz]);
        curbParity++;
      }
    }
    const whiteCurbInst = new THREE.InstancedMesh(curbGeo, whiteCurbMat, whiteCurbs.length);
    const blackCurbInst = new THREE.InstancedMesh(curbGeo, blackCurbMat, blackCurbs.length);
    whiteCurbs.forEach(([cx, cz], i) => {
      dummy.position.set(cx, 0.08, cz);
      dummy.updateMatrix();
      whiteCurbInst.setMatrixAt(i, dummy.matrix);
    });
    blackCurbs.forEach(([cx, cz], i) => {
      dummy.position.set(cx, 0.08, cz);
      dummy.updateMatrix();
      blackCurbInst.setMatrixAt(i, dummy.matrix);
    });
    whiteCurbInst.instanceMatrix.needsUpdate = true;
    blackCurbInst.instanceMatrix.needsUpdate = true;
    whiteCurbInst.receiveShadow = true;
    blackCurbInst.receiveShadow = true;
    this.scene.add(whiteCurbInst);
    this.scene.add(blackCurbInst);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xc5bca9, roughness: 0.8 });
    // Leave clean coastal openings at z = -39..-29 (Helipad walkway) and z = -19..-9 (Coastal Jetty)
    const seawallSegments: Array<[number, number]> = [
      [-279, 240], // -279 .. -39
      [-24, 10],   // -29 .. -19
      [3, 18],     // -9 .. +15
      [172, 254],  // +45 .. +299
    ];
    for (const [zPos, len] of seawallSegments) {
      const seawall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.62, len), wallMat);
      seawall.position.set(12.2, 0.25, zPos);
      seawall.receiveShadow = true;
      this.scene.add(seawall);
    }

    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.78,
      roughness: 0.34,
    });
    // Streetlamps stay strictly OFF (0 emissive) in Daytime and burn brightly at Night
    const lampGlowMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4eb,
      emissive: 0xffc66b,
      emissiveIntensity: 0,
      roughness: 0.25,
    });
    this.neonMats.push(lampGlowMat);
    this.streetGlowMat = new THREE.MeshBasicMaterial({
      map: tex.lightPool,
      color: 0xffc066,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const poolGeo = new THREE.PlaneGeometry(4.8, 4.8);
    poolGeo.rotateX(-Math.PI / 2);

    for (let z = -220; z <= 220; z += 36) {
      if (z >= 10 && z <= 50) continue;
      for (const roadX of [0, -68]) {
        for (const side of [-1, 1]) {
          if (roadX === -68 && side === -1 && z >= -42 && z <= -4) continue;
          const lx = roadX + side * 8.4;
          const poleGroup = new THREE.Group();
          poleGroup.position.set(lx, 0.08, z);

          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.8, 8), poleMat);
          shaft.position.y = 2.4;
          poleGroup.add(shaft);

          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.08), poleMat);
          arm.position.set(-side * 0.45, 4.72, 0);
          poleGroup.add(arm);

          const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.22), lampGlowMat);
          head.position.set(-side * 0.82, 4.65, 0);
          poleGroup.add(head);

          this.scene.add(poleGroup);
          this.trunkColliders.push({ x: lx, z, radius: 0.22 });

          const glowPool = new THREE.Mesh(poolGeo, this.streetGlowMat);
          glowPool.position.set(lx - side * 1.15, 0.035, z);
          glowPool.visible = false;
          this.scene.add(glowPool);
          this.streetGlowMeshes.push(glowPool);
        }
      }
    }

    // Coastal Boulevard & Heritage Ave traffic signal gantries (always active & glowing Day + Night)
    const sigSpecs: Array<[number, number, 1 | -1, number]> = [
      [9.1, -187.8, 1, 0],
      [-9.1, -172.2, -1, 0],
      [9.1, -97.8, 1, 7],
      [-9.1, -82.2, -1, 7],
      [9.1, 82.2, 1, 2],
      [-9.1, 97.8, -1, 2],
      [9.1, 172.2, 1, 9],
      [-9.1, 187.8, -1, 9],
      [-58.9, -97.8, 1, 4],
      [-77.1, -82.2, -1, 4],
      [-58.9, 82.2, 1, 10],
      [-77.1, 97.8, -1, 10],
    ];
    for (const [sx, sz, dirSign, phaseOff] of sigSpecs) {
      const sig = createTrafficSignalGantry(sx, sz, dirSign, phaseOff);
      this.scene.add(sig.group);
      this.trafficSignals.push(sig);
    }

    const sandMat = new THREE.MeshStandardMaterial({
      map: tex.sand,
      roughness: 0.9,
      metalness: 0.02,
    });
    const beachN = new THREE.Mesh(new THREE.PlaneGeometry(18, 296), sandMat);
    beachN.rotation.x = -Math.PI / 2;
    beachN.position.set(21, -0.06, -132);
    beachN.receiveShadow = true;
    this.scene.add(beachN);

    const beachS = new THREE.Mesh(new THREE.PlaneGeometry(18, 256), sandMat);
    beachS.rotation.x = -Math.PI / 2;
    beachS.position.set(21, -0.06, 172);
    beachS.receiveShadow = true;
    this.scene.add(beachS);

    // 3D Animated Ocean Surface with real up-and-down wave mesh, flowing water & sun specular shine
    const seaMat = new THREE.MeshPhysicalMaterial({
      map: tex.sea,
      color: 0x0b779b,
      roughness: 0.08,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.75,
    });
    seaMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSeaTime = this.seaUniforms.uSeaTime;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uSeaTime;
          varying float vWaveH;
          varying float vWorldX;
          varying float vWorldZ;
          float calcSeaWave(float wx, float wz, float t) {
            float shore = clamp((wx - 24.0) / 8.0, 0.15, 1.0);
            float h = sin(wx * 0.14 + t * 1.9 + wz * 0.04) * 0.24
                    + sin(wz * 0.11 - t * 1.55) * 0.16
                    + cos((wx - wz) * 0.22 + t * 2.35) * 0.11;
            return h * shore;
          }`
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
          float wxN = position.x + 204.0;
          float wzN = position.z;
          float eps = 0.35;
          float hC = calcSeaWave(wxN, wzN, uSeaTime);
          float hX = calcSeaWave(wxN + eps, wzN, uSeaTime);
          float hZ = calcSeaWave(wxN, wzN + eps, uSeaTime);
          objectNormal = normalize(vec3((hC - hX) / eps, 1.0, (hC - hZ) / eps));`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float wxV = position.x + 204.0;
          float wzV = position.z;
          float waveH = calcSeaWave(wxV, wzV, uSeaTime);
          transformed.y += waveH;
          vWaveH = waveH;
          vWorldX = wxV;
          vWorldZ = wzV;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uSeaTime;
          varying float vWaveH;
          varying float vWorldX;
          varying float vWorldZ;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float crest = smoothstep(-0.24, 0.34, vWaveH);
          vec3 troughCol = vec3(0.03, 0.29, 0.44);
          vec3 crestCol = vec3(0.09, 0.62, 0.74);
          diffuseColor.rgb = mix(diffuseColor.rgb * 0.45 + troughCol * 0.55, crestCol, crest * 0.78);
          float flow = sin(vWorldX * 0.8 + uSeaTime * 3.1 + sin(vWorldZ * 0.3) * 2.0) *
                       cos(vWorldZ * 0.5 - uSeaTime * 2.0);
          diffuseColor.rgb += vec3(0.07, 0.16, 0.19) * smoothstep(0.3, 0.95, flow);
          float surfBand = 1.0 - smoothstep(25.2, 32.0, vWorldX);
          float surfWave = smoothstep(0.22, 0.88, sin(vWorldX * 1.35 + uSeaTime * 2.8 + vWorldZ * 0.16));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.97, 1.0), surfBand * (0.3 + 0.5 * surfWave));`
        );
    };
    this.seaMat = seaMat;

    const seaGeo = new THREE.PlaneGeometry(360, 740, 84, 140);
    seaGeo.rotateX(-Math.PI / 2);
    const sea = new THREE.Mesh(seaGeo, this.seaMat);
    sea.position.set(204, -0.18, 0);
    sea.receiveShadow = true;
    this.scene.add(sea);

    const waveMat = new THREE.MeshBasicMaterial({
      color: 0xc2f2fa,
      transparent: true,
      opacity: 0.44,
    });
    for (let i = 0; i < 20; i++) {
      const wave = new THREE.Mesh(new THREE.PlaneGeometry(18, 0.45), waveMat);
      wave.rotation.x = -Math.PI / 2;
      wave.position.set(32 + (i % 3) * 14, -0.05, -225 + i * 24);
      wave.userData.baseX = wave.position.x;
      wave.userData.phase = i * 0.7;
      this.scene.add(wave);
      this.waveLines.push(wave);
    }

    // Large 3D Snow-Capped & Grass-Base Coastal Mountains on Western & Northern Horizon (west of Dehri Railway)
    this.scene.add(createMountainRange(-222, 0, 185, 620));
    this.scene.add(createMountainRange(-75, -345, 230, 155));

    // Dehri Railway Corridor (x = -108): Ballast, Instanced Concrete Sleepers, Twin Steel Rails, OHE Catenary & River Rail Bridge
    const railX = -108;
    const ballastMat = new THREE.MeshStandardMaterial({ map: tex.ballast, roughness: 0.94 });
    const ballastN = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 286), ballastMat);
    ballastN.rotation.x = -Math.PI / 2;
    ballastN.position.set(railX, 0.03, -127);
    ballastN.receiveShadow = true;
    this.scene.add(ballastN);

    const ballastS = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 226), ballastMat);
    ballastS.rotation.x = -Math.PI / 2;
    ballastS.position.set(railX, 0.03, 157);
    ballastS.receiveShadow = true;
    this.scene.add(ballastS);

    const railBridgeMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.42 });
    const railBridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.48, 31), railBridgeMat);
    railBridgeDeck.position.set(railX, -0.14, 30);
    railBridgeDeck.receiveShadow = true;
    this.scene.add(railBridgeDeck);
    for (const side of [-1, 1]) {
      const girder = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.55, 31), railBridgeMat);
      girder.position.set(railX + side * 2.55, 0.75, 30);
      girder.castShadow = true;
      this.scene.add(girder);
    }

    const sleeperGeo = new THREE.BoxGeometry(2.75, 0.12, 0.24);
    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.88 });
    const sleeperZs: number[] = [];
    for (let sz = -268; sz <= 268; sz += 0.96) {
      sleeperZs.push(sz);
    }
    const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperZs.length);
    sleeperZs.forEach((sz, idx) => {
      dummy.position.set(railX, 0.09, sz);
      dummy.updateMatrix();
      sleeperInst.setMatrixAt(idx, dummy.matrix);
    });
    sleeperInst.instanceMatrix.needsUpdate = true;
    sleeperInst.receiveShadow = true;
    this.scene.add(sleeperInst);

    const steelRailMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.22 });
    for (const rxOff of [-0.84, 0.84]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 540), steelRailMat);
      rail.position.set(railX + rxOff, 0.2, 0);
      this.scene.add(rail);
    }

    // OHE Electrification Gantries & Overhead Catenary Wire
    const oheMastMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.82, roughness: 0.35 });
    for (let oz = -252; oz <= 252; oz += 36) {
      if (
        Math.abs(oz - -180) < 12 ||
        Math.abs(oz - -90) < 12 ||
        Math.abs(oz - 90) < 12 ||
        Math.abs(oz - 180) < 12
      ) {
        continue;
      }
      for (const side of [-1, 1]) {
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.8, 0.18), oheMastMat);
        mast.position.set(railX + side * 2.75, 2.9, oz);
        this.scene.add(mast);
      }
      const boom = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.14, 0.14), oheMastMat);
      boom.position.set(railX, 5.65, oz);
      this.scene.add(boom);
    }
    const catenaryWire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 540, 6),
      new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.75, roughness: 0.3 })
    );
    catenaryWire.rotation.x = Math.PI / 2;
    catenaryWire.position.set(railX, 5.45, 0);
    this.scene.add(catenaryWire);

    // Dehri Railway Station Platform + Approach Forecourt connecting Heritage Ave -> Station
    const forecourt = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), crossRoadMat);
    forecourt.rotation.x = -Math.PI / 2;
    forecourt.position.set(-86, 0.015, -22);
    forecourt.receiveShadow = true;
    this.scene.add(forecourt);

    const dehriStation = createDehriRailwayStation(-100.5, -22, tex.dehriSign, tex.sidewalk);
    this.scene.add(dehriStation.group);
    for (const mat of dehriStation.nightLightMats) {
      this.neonMats.push(mat);
    }
    this.buildingColliders.push({ x: -98.4, z: -30, halfW: 1.5, halfD: 3.4 });

    // High-Graphic Indian Express Train on Dehri Track (arrives Southbound into Dehri Station)
    const trainRig = createDehriTrainModel(
      tex.coachSide,
      tex.coachEmissive,
      tex.lightPool,
      !this.isSoftwareGl
    );
    trainRig.root.position.set(railX, 0.24, -68);
    trainRig.root.rotation.y = Math.PI;
    this.scene.add(trainRig.root);
    for (const mat of trainRig.nightLightMats) {
      this.neonMats.push(mat);
    }
    if (trainRig.headlightBeamMat) this.headlightBeamMats.push(trainRig.headlightBeamMat);
    if (trainRig.headlightBeamMesh) this.headlightBeamMeshes.push(trainRig.headlightBeamMesh);

    const trainVehicle: WorldVehicle = {
      id: 95,
      kind: 'train',
      label: 'Dehri Express Train',
      rig: trainRig.root,
      tiltNode: trainRig.chassis,
      x: railX,
      z: -68,
      y: 0.24,
      homeX: railX,
      homeZ: -68,
      homeYaw: Math.PI,
      yaw: Math.PI,
      maxSpeed: 26,
      turnRate: 0,
      hp: 99,
      maxHp: 99,
      smoking: false,
      destroyed: false,
      respawnTimer: 0,
    };
    this.worldVehicles.push(trainVehicle);
    this.dehriTrain = {
      rig: trainRig,
      z: -68,
      speed: 14.5,
      dir: 1,
      stopTimer: 0,
      hasStoppedThisRun: false,
      hornPlayed: false,
      vehicleRef: trainVehicle,
    };

    // All Coastal Boats on Sea & River Mouth are Driveable/Boardable!
    const boatSpecs: Array<{
      label: string;
      x: number;
      z: number;
      hull: number;
      cabin: number;
      scale: number;
      trawler: boolean;
      dir: 1 | -1;
      speed: number;
      axis: 'z' | 'x';
    }> = [
      { label: 'Goan Red Trawler', x: 42, z: -200, hull: 0xc93b2b, cabin: 0xf4f1ea, scale: 1.0, trawler: true, dir: 1, speed: 4.2, axis: 'z' },
      { label: 'Arabian Speedboat', x: 58, z: -130, hull: 0xf1f5f9, cabin: 0x0e7490, scale: 0.85, trawler: false, dir: -1, speed: 6.4, axis: 'z' },
      { label: 'Konkan Blue Trawler', x: 46, z: -70, hull: 0x1d4ed8, cabin: 0xf8fafc, scale: 1.15, trawler: true, dir: 1, speed: 3.8, axis: 'z' },
      { label: 'Vexor Harbor Yacht', x: 74, z: -20, hull: 0xf8fafc, cabin: 0x1e293b, scale: 1.25, trawler: false, dir: -1, speed: 5.2, axis: 'z' },
      { label: 'Malabar Amber Boat', x: 52, z: 65, hull: 0xd97706, cabin: 0xfef3c7, scale: 0.95, trawler: true, dir: 1, speed: 4.5, axis: 'z' },
      { label: 'Emerald Sea Cruiser', x: 86, z: 120, hull: 0x0f766e, cabin: 0xf8fafc, scale: 1.1, trawler: true, dir: -1, speed: 4.1, axis: 'z' },
      { label: 'Crimson Jet Boat', x: 64, z: 190, hull: 0xf1f5f9, cabin: 0xdc2626, scale: 0.9, trawler: false, dir: 1, speed: 7.0, axis: 'z' },
      { label: 'Offshore Express', x: 105, z: -170, hull: 0x334155, cabin: 0xf8fafc, scale: 1.4, trawler: false, dir: 1, speed: 5.5, axis: 'z' },
      { label: 'Saffron Fishing Boat', x: 118, z: -40, hull: 0xb45309, cabin: 0xfef9c3, scale: 1.2, trawler: true, dir: -1, speed: 3.6, axis: 'z' },
      { label: 'Marine Sky Boat', x: 96, z: 10, hull: 0x0284c7, cabin: 0xffffff, scale: 1.0, trawler: false, dir: 1, speed: 6.2, axis: 'z' },
      { label: 'Oceanic White Yacht', x: 132, z: 95, hull: 0xe2e8f0, cabin: 0x0f172a, scale: 1.45, trawler: false, dir: -1, speed: 5.0, axis: 'z' },
      { label: 'Maroon Coastal Boat', x: 112, z: 210, hull: 0x991b1b, cabin: 0xfafaf9, scale: 1.05, trawler: true, dir: 1, speed: 4.0, axis: 'z' },
      { label: 'Wave Runner Boat', x: 40, z: 145, hull: 0x2563eb, cabin: 0xffffff, scale: 0.85, trawler: false, dir: -1, speed: 5.8, axis: 'z' },
      { label: 'Jade Harbor Trawler', x: 78, z: -220, hull: 0x059669, cabin: 0xf8fafc, scale: 1.0, trawler: true, dir: 1, speed: 4.4, axis: 'z' },
      { label: 'Shoreline Patrol Boat', x: 35, z: 24, hull: 0xe11d48, cabin: 0xffffff, scale: 0.78, trawler: false, dir: 1, speed: 3.2, axis: 'x' },
      { label: 'Golden Bay Boat', x: 52, z: 35, hull: 0xca8a04, cabin: 0xfef9c3, scale: 0.9, trawler: true, dir: -1, speed: 2.8, axis: 'x' },
    ];

    for (let i = 0; i < boatSpecs.length; i++) {
      const b = boatSpecs[i];
      const group = createBoatModel(b.hull, b.cabin, b.scale, b.trawler);
      const yaw =
        b.axis === 'z'
          ? b.dir === 1
            ? Math.PI
            : 0
          : b.dir === 1
            ? -Math.PI / 2
            : Math.PI / 2;
      group.position.set(b.x, -0.15, b.z);
      group.rotation.y = yaw;
      this.scene.add(group);
      this.worldVehicles.push({
        id: 200 + i,
        kind: 'boat',
        label: b.label,
        rig: group,
        tiltNode: group,
        x: b.x,
        z: b.z,
        y: -0.15,
        homeX: b.x,
        homeZ: b.z,
        homeYaw: yaw,
        yaw,
        maxSpeed: b.trawler ? 16.5 : 21.0,
        turnRate: 1.9,
        hp: 4,
        maxHp: 4,
        smoking: false,
        destroyed: false,
        respawnTimer: 0,
        aiCruise: {
          axis: b.axis,
          dir: b.dir,
          speed: b.speed,
          phase: i * 0.85,
        },
      });
    }

    // Civic Landmarks: City Hospital, Coastal Bank, Police HQ
    const hospital = createLandmarkBuilding('hospital', -32, -64, tex.hospitalSign);
    this.scene.add(hospital.group);
    this.buildingColliders.push({
      x: -32,
      z: -64,
      halfW: hospital.w * 0.5 + 0.5,
      halfD: hospital.d * 0.5 + 0.5,
    });

    const bank = createLandmarkBuilding('bank', -32, 66, tex.bankSign);
    this.scene.add(bank.group);
    this.buildingColliders.push({
      x: -32,
      z: 66,
      halfW: bank.w * 0.5 + 0.5,
      halfD: bank.d * 0.5 + 0.5,
    });

    const policeHQ = createLandmarkBuilding('police', -32, -154, tex.policeSign);
    this.scene.add(policeHQ.group);
    this.buildingColliders.push({
      x: -32,
      z: -154,
      halfW: policeHQ.w * 0.5 + 0.5,
      halfD: policeHQ.d * 0.5 + 0.5,
    });

    const isClearOfRoadsAndLandmarks = (z: number) => {
      if (z >= 4 && z <= 56) return false;
      if (
        Math.abs(z - -180) < 16 ||
        Math.abs(z - -90) < 16 ||
        Math.abs(z - 90) < 16 ||
        Math.abs(z - 180) < 16
      ) {
        return false;
      }
      return true;
    };

    for (let z = -236; z <= 236; z += 24) {
      if (!isClearOfRoadsAndLandmarks(z)) continue;

      const nearLandmark =
        Math.abs(z - -64) < 18 || Math.abs(z - 66) < 18 || Math.abs(z - -154) < 18;
      if (!nearLandmark) {
        const w = 9 + (Math.abs(z * 13) % 4);
        const h = 15 + (Math.abs(z * 29) % 18);
        const d = 10 + (Math.abs(z * 11) % 4);
        const bx = -22;
        const mIdx = Math.abs(z) % tex.modernFacades.length;
        const modern = createModernTower(
          bx,
          z,
          w,
          h,
          d,
          tex.modernFacades[mIdx],
          tex.modernEmissives[mIdx]
        );
        if (modern.userData.neonMat) {
          this.neonMats.push(modern.userData.neonMat as THREE.MeshStandardMaterial);
        }
        if (modern.userData.windowMat) {
          this.buildingWindowMats.push(modern.userData.windowMat as THREE.MeshStandardMaterial);
        }
        this.scene.add(modern);
        this.buildingColliders.push({ x: bx, z, halfW: w * 0.5 + 0.4, halfD: d * 0.5 + 0.4 });
      }

      for (const hx of [-48, -90]) {
        // Leave open approach forecourt directly in front of Dehri Railway Station (-100.5, -22)
        if (hx === -90 && z >= -48 && z <= 12) continue;
        const hw = 9 + (Math.abs(z + hx) % 4);
        const hh = 7 + (Math.abs(z * 7 + hx) % 5);
        const hd = 10 + (Math.abs(z * 3 + hx) % 4);
        const hIdx = Math.abs(z + hx) % tex.heritageFacades.length;
        const oldBldg = createOldHeritageBuilding(
          hx,
          z,
          hw,
          hh,
          hd,
          tex.heritageFacades[hIdx],
          tex.heritageEmissives[hIdx]
        );
        if (oldBldg.userData.windowMat) {
          this.buildingWindowMats.push(oldBldg.userData.windowMat as THREE.MeshStandardMaterial);
        }
        this.scene.add(oldBldg);
        this.buildingColliders.push({
          x: hx,
          z,
          halfW: hw * 0.5 + 0.4,
          halfD: hd * 0.5 + 0.4,
        });
      }
    }

    // Coastal Boulevard Palms + Shady Roadside Leafy Trees matching Indian coastal avenue photo
    for (let z = -234; z <= 234; z += 18) {
      if (z >= 10 && z <= 50) continue;
      for (const side of [-1, 1]) {
        const px = side * 12.6;
        const scale = 0.88 + ((Math.abs(z + side * 7) % 5) * 0.06);
        if (Math.abs(z) % 36 === 0 && side === -1) {
          const leafy = createLeafyTree(-10.8, z, scale * 0.95);
          this.scene.add(leafy);
          this.trunkColliders.push({ x: -10.8, z, radius: 0.34 });
        } else {
          const palm = createPalmTree(px, z, scale);
          this.scene.add(palm);
          this.trunkColliders.push({ x: px, z, radius: 0.36 });
          if (palm.children[1]) {
            this.palmCrowns.push(palm.children[1]);
          }
        }
      }
    }
    // Heritage Ave & Seaside Road shade trees + blue bilingual "BEACH CITY / SEASIDE ROAD" signs
    for (let z = -216; z <= 216; z += 36) {
      if (z >= 4 && z <= 54) continue;
      if (z >= -48 && z <= 12) continue;
      const leafyH = createLeafyTree(-78.5, z, 0.95);
      this.scene.add(leafyH);
      this.trunkColliders.push({ x: -78.5, z, radius: 0.34 });
    }
    this.scene.add(createSeasideSignpost(-10.8, -50, tex.seasideSign, Math.PI / 2));
    this.scene.add(createSeasideSignpost(10.6, -62, tex.seasideSign, -Math.PI / 2));
    this.scene.add(createSeasideSignpost(-58.2, -52, tex.seasideSign, -Math.PI / 2));
    this.scene.add(createSeasideSignpost(-78.5, -38, tex.seasideSign, Math.PI / 2));

    // Parked Roadside Supercars & Sportbikes along footpaths & civic plazas
    const parkedSpecs: Array<{
      kind: VehicleKind;
      label: string;
      x: number;
      z: number;
      yaw: number;
      paint: number;
      stripe: number;
    }> = [
      // Right next to player start (-9.5, -42)
      { kind: 'supercar', label: 'Apex GT Supercar', x: -6.9, z: -34, yaw: 0, paint: 0xdc2626, stripe: 0xf8fafc },
      { kind: 'bike', label: 'Vexor Sportbike', x: -7.2, z: -48, yaw: 0, paint: 0xf97316, stripe: 0x111827 },
      // East footpath seaside
      { kind: 'supercar', label: 'Vortex Cyan GT', x: 6.9, z: -55, yaw: Math.PI, paint: 0x06b6d4, stripe: 0x0f172a },
      { kind: 'bike', label: 'Coastal Ninja Bike', x: 7.2, z: -18, yaw: Math.PI, paint: 0x2563eb, stripe: 0xffffff },
      // City Hospital Plaza
      { kind: 'supercar', label: 'Solaris Yellow GT', x: -13.5, z: -68, yaw: -Math.PI / 2, paint: 0xeab308, stripe: 0x18181b },
      { kind: 'bike', label: 'Crimson Streetbike', x: -13.5, z: -58, yaw: -Math.PI / 2, paint: 0xe11d48, stripe: 0xffffff },
      // Police HQ Plaza
      { kind: 'supercar', label: 'Obsidian Interceptor', x: -13.5, z: -152, yaw: -Math.PI / 2, paint: 0x0f172a, stripe: 0x38bdf8 },
      // Coastal Bank Plaza (south of river)
      { kind: 'supercar', label: 'Emerald Monaco GT', x: -13.5, z: 66, yaw: -Math.PI / 2, paint: 0x10b981, stripe: 0xfef08a },
      { kind: 'bike', label: 'Gold Rush Bike', x: 6.9, z: 72, yaw: Math.PI, paint: 0xf59e0b, stripe: 0x111827 },
      // South Harbor Boulevard
      { kind: 'supercar', label: 'Pearl Phantom GT', x: -6.9, z: 132, yaw: 0, paint: 0xf1f5f9, stripe: 0xdc2626 },
      { kind: 'bike', label: 'Teal Cruiser Bike', x: -7.2, z: 162, yaw: 0, paint: 0x0d9488, stripe: 0xffffff },
      // Old Heritage Quarter (Heritage Ave)
      { kind: 'supercar', label: 'Cobalt Turbo GT', x: -61.1, z: -72, yaw: Math.PI, paint: 0x2563eb, stripe: 0xf8fafc },
      { kind: 'bike', label: 'Heritage Cafe Bike', x: -74.8, z: -115, yaw: 0, paint: 0xb91c1c, stripe: 0xfef3c7 },
      { kind: 'supercar', label: 'Sunset Orange GT', x: -61.1, z: 112, yaw: Math.PI, paint: 0xea580c, stripe: 0x18181b },
    ];

    parkedSpecs.forEach((spec, idx) => {
      const rig =
        spec.kind === 'supercar'
          ? createSupercarModel(spec.paint, spec.stripe, tex.contactShadow, true, tex.lightPool)
          : createBikeModel(spec.paint, tex.contactShadow, true);
      if ('lightMats' in rig && rig.lightMats) {
        for (const lm of rig.lightMats) this.neonMats.push(lm);
      }
      if ('headlightBeamMat' in rig && rig.headlightBeamMat) {
        this.headlightBeamMats.push(rig.headlightBeamMat);
      }
      if ('headlightBeamMesh' in rig && rig.headlightBeamMesh) {
        this.headlightBeamMeshes.push(rig.headlightBeamMesh);
      }
      rig.root.position.set(spec.x, 0, spec.z);
      rig.root.rotation.y = spec.yaw;
      this.scene.add(rig.root);
      this.worldVehicles.push({
        id: idx,
        kind: spec.kind,
        label: spec.label,
        rig,
        tiltNode: rig.chassis,
        x: spec.x,
        z: spec.z,
        y: 0,
        homeX: spec.x,
        homeZ: spec.z,
        homeYaw: spec.yaw,
        yaw: spec.yaw,
        maxSpeed: spec.kind === 'supercar' ? 21.5 : 18.5,
        turnRate: spec.kind === 'supercar' ? 2.3 : 2.9,
        hp: 2,
        maxHp: 2,
        smoking: false,
        destroyed: false,
        respawnTimer: 0,
      });
    });

    // Seaside Helipad + Flyable Red Coastal Helicopter at (21, -34)
    const helipad = createHelipad(21, -34, tex.helipad);
    this.scene.add(helipad);
    const heliRig = createRedHelicopterModel(tex.contactShadow, !this.isSoftwareGl);
    heliRig.root.position.set(21, 0.17, -34);
    heliRig.root.rotation.y = -Math.PI / 2;
    this.scene.add(heliRig.root);
    this.worldVehicles.push({
      id: 90,
      kind: 'helicopter',
      label: 'Red Coastal Chopper',
      rig: heliRig,
      tiltNode: heliRig.chassis,
      x: 21,
      z: -34,
      y: 0.17,
      homeX: 21,
      homeZ: -34,
      homeYaw: -Math.PI / 2,
      yaw: -Math.PI / 2,
      maxSpeed: 28,
      turnRate: 2.25,
      hp: 4,
      maxHp: 4,
      smoking: false,
      destroyed: false,
      respawnTimer: 0,
    });

    // Coastal Wooden Jetty + Classic Indian Flag Boat moored at (36.5, -14)
    const jetty = createCoastalJetty(13.5, -14, 20.5);
    this.scene.add(jetty);
    const boatRig = createIndianFlagBoatModel(tex.indianFlag, tex.contactShadow, !this.isSoftwareGl);
    boatRig.root.position.set(36.8, -0.14, -14);
    boatRig.root.rotation.y = -Math.PI / 2;
    this.scene.add(boatRig.root);
    this.worldVehicles.push({
      id: 91,
      kind: 'boat',
      label: 'Indian Coastal Cruiser',
      rig: boatRig,
      tiltNode: boatRig.chassis,
      x: 36.8,
      z: -14,
      y: -0.14,
      homeX: 36.8,
      homeZ: -14,
      homeYaw: -Math.PI / 2,
      yaw: -Math.PI / 2,
      maxSpeed: 19.5,
      turnRate: 1.95,
      hp: 4,
      maxHp: 4,
      smoking: false,
      destroyed: false,
      respawnTimer: 0,
    });

    // Traffic Cars (with varied car types & audio tones)
    const carPalette = [0xc92a2a, 0x1c5aa6, 0xe0a82e, 0xdbe3e6];
    const audioKinds: TrafficAudioKind[] = ['sport', 'sedan', 'suv', 'sedan'];
    for (let i = 0; i < 10; i++) {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneIdx = Math.floor(i / 2);
      const laneX = dir === 1 ? -3.6 : 3.6;
      const z = -210 + laneIdx * 96 + (dir === -1 ? 45 : 0);
      const yaw = dir === 1 ? Math.PI : 0;
      const baseColor = carPalette[i % carPalette.length];
      const rig = createCarModel(baseColor, tex.contactShadow, !this.isSoftwareGl, false, tex.lightPool);
      if (rig.lightMats) for (const lm of rig.lightMats) this.neonMats.push(lm);
      if (rig.headlightBeamMat) this.headlightBeamMats.push(rig.headlightBeamMat);
      if (rig.headlightBeamMesh) this.headlightBeamMeshes.push(rig.headlightBeamMesh);
      rig.root.position.set(laneX, 0, z);
      rig.root.rotation.y = yaw;
      this.scene.add(rig.root);
      const cruise = 8.4 + (laneIdx % 2) * 0.6;
      this.trafficCars.push({
        rig,
        audioKind: audioKinds[i % audioKinds.length],
        baseColor,
        x: laneX,
        z,
        vx: 0,
        vz: dir * cruise,
        yaw,
        laneCoord: laneX,
        axis: 'z',
        dir,
        cruiseSpeed: cruise,
        currentSpeed: cruise,
        stunTimer: 0,
        hp: 2,
        smoking: false,
        destroyed: false,
        respawnTimer: 0,
      });
    }

    for (let i = 0; i < 6; i++) {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneIdx = Math.floor(i / 2);
      const laneX = -68 + (dir === 1 ? -3.6 : 3.6);
      const z = -190 + laneIdx * 145 + (dir === -1 ? 65 : 0);
      const yaw = dir === 1 ? Math.PI : 0;
      const baseColor = carPalette[(i + 1) % carPalette.length];
      const rig = createCarModel(baseColor, tex.contactShadow, !this.isSoftwareGl, false, tex.lightPool);
      if (rig.lightMats) for (const lm of rig.lightMats) this.neonMats.push(lm);
      if (rig.headlightBeamMat) this.headlightBeamMats.push(rig.headlightBeamMat);
      if (rig.headlightBeamMesh) this.headlightBeamMeshes.push(rig.headlightBeamMesh);
      rig.root.position.set(laneX, 0, z);
      rig.root.rotation.y = yaw;
      this.scene.add(rig.root);
      const cruise = 7.8;
      this.trafficCars.push({
        rig,
        audioKind: audioKinds[(i + 1) % audioKinds.length],
        baseColor,
        x: laneX,
        z,
        vx: 0,
        vz: dir * cruise,
        yaw,
        laneCoord: laneX,
        axis: 'z',
        dir,
        cruiseSpeed: cruise,
        currentSpeed: cruise,
        stunTimer: 0,
        hp: 2,
        smoking: false,
        destroyed: false,
        respawnTimer: 0,
      });
    }

    // Pool of 5 Police Cruisers (active only at Wanted 3★, 4★, 5★)
    for (let i = 0; i < 5; i++) {
      const rig = createCarModel(0x101c2c, tex.contactShadow, !this.isSoftwareGl, true, tex.lightPool);
      if (rig.lightMats) for (const lm of rig.lightMats) this.neonMats.push(lm);
      if (rig.headlightBeamMat) this.headlightBeamMats.push(rig.headlightBeamMat);
      if (rig.headlightBeamMesh) this.headlightBeamMeshes.push(rig.headlightBeamMesh);
      rig.root.visible = false;
      this.scene.add(rig.root);
      this.policeCars.push({
        rig,
        active: false,
        x: -32,
        z: -154,
        vx: 0,
        vz: 0,
        yaw: 0,
        speed: 0,
        ramCooldown: 0,
        hp: 2,
        smoking: false,
        destroyed: false,
        respawnTimer: 0,
      });
    }

    // Pool of 3 On-Foot Police Officers (active at Wanted 1★, 2★, and supporting 3★–5★)
    for (let i = 0; i < 3; i++) {
      const rig = createHumanRig(0x284366, tex.contactShadow, !this.isSoftwareGl, true);
      rig.root.visible = false;
      this.scene.add(rig.root);
      this.policeOfficers.push({
        rig,
        active: false,
        x: -10,
        z: -60,
        yaw: 0,
        phase: i * 1.1,
        hitCooldown: 0,
        shootCooldown: 1.4 + i * 0.45,
      });
    }

    // 5-Star Tactical Police Helicopter (hidden until 5★ wanted level)
    const pHeliRig = createPoliceHelicopterModel(tex.contactShadow, !this.isSoftwareGl);
    pHeliRig.root.visible = false;
    this.scene.add(pHeliRig.root);
    this.policeHeli = {
      rig: pHeliRig,
      active: false,
      x: 20,
      y: 22,
      z: -160,
      yaw: 0,
      hp: 6,
      destroyed: false,
      shootCooldown: 2.4,
      orbitAngle: 0,
    };

    // Street Cash ($) & Medkit (+) Pickups across sidewalks, plazas & pier
    const pickupSpecs: Array<{ kind: 'cash' | 'medkit'; x: number; z: number }> = [
      { kind: 'cash', x: 8.5, z: -32 },
      { kind: 'medkit', x: -12.5, z: -64 },
      { kind: 'cash', x: 13.5, z: -14 },
      { kind: 'cash', x: -8.5, z: -118 },
      { kind: 'medkit', x: -12.5, z: -154 },
      { kind: 'cash', x: -60.5, z: -76 },
      { kind: 'cash', x: -12.5, z: 66 },
      { kind: 'medkit', x: 8.5, z: 112 },
      { kind: 'cash', x: -75.5, z: 95 },
      { kind: 'medkit', x: -8.5, z: 175 },
    ];
    pickupSpecs.forEach((ps, idx) => {
      const mesh = createPickupModel(ps.kind);
      mesh.position.set(ps.x, 0.04, ps.z);
      this.scene.add(mesh);
      this.pickups.push({
        id: idx,
        kind: ps.kind,
        mesh,
        x: ps.x,
        z: ps.z,
        active: true,
        respawnTimer: 0,
      });
    });

    // Mission Checkpoint Sky Beacon
    this.checkpointBeacon = createCheckpointBeacon();
    this.checkpointBeacon.group.visible = false;
    this.scene.add(this.checkpointBeacon.group);

    // Pedestrians
    const outfitPalette = [0xc9643b, 0x2a8c82, 0xd49b38, 0x6f4e96, 0x3b6ea5];
    for (let i = 0; i < 24; i++) {
      const avenue = i < 16 ? 0 : -68;
      const side = i % 2 === 0 ? -1 : 1;
      const curbOffset = i % 4 === 0 ? 7.9 : 9.6 + (i % 3) * 0.55;
      const px = avenue + side * curbOffset;
      let pz = -205 + (i % 16) * 26;
      if (pz >= 12 && pz <= 48) pz = -55;
      const dir: 1 | -1 = i % 3 === 0 ? -1 : 1;
      const rig = createHumanRig(
        outfitPalette[i % outfitPalette.length],
        tex.contactShadow,
        !this.isSoftwareGl
      );
      rig.root.position.set(px, 0, pz);
      rig.root.rotation.y = dir === 1 ? Math.PI : 0;
      this.scene.add(rig.root);
      this.pedestrians.push({
        rig,
        x: px,
        z: pz,
        y: 0,
        vy: 0,
        kvx: 0,
        kvz: 0,
        yaw: dir === 1 ? Math.PI : 0,
        laneX: px,
        dir,
        phase: i * 0.9,
        speed: 1.55 + (i % 3) * 0.3,
        alive: true,
        fallenAmount: 0,
        respawnTimer: 0,
      });
    }

    // Player Character Rig
    this.playerRig = createHumanRig(0x0b84a8, tex.contactShadow, true);
    this.playerRig.root.position.set(this.player.x, 0, this.player.z);
    this.scene.add(this.playerRig.root);
  }

  public start(): void {
    this.started = true;
    this.camYaw = 0;
    this.camYawTarget = 0;
    this.camPitch = 0.22;
    this.camPitchTarget = 0.22;
    this.audio.init();
    window.focus();
    this.renderer?.domElement.focus();
  }

  public respawn(): void {
    if (!this.player.dead) return;
    this.player.dead = false;
    this.player.deathReason = '';
    this.player.fallenAmount = 0;
    this.player.hp = 100;

    if (this.activeVehicle) {
      this.activeVehicle = null;
    }

    this.player.x = -10.5;
    this.player.z = -64;
    this.player.vx = 0;
    this.player.vz = 0;
    this.player.carSpeed = 0;
    this.player.kvx = 0;
    this.player.kvz = 0;
    this.player.jump = 0;
    this.player.vy = 0;
    this.player.isSwimming = false;
    this.player.invuln = 2.0;
    this.damagePulse = 0;
    this.aimScreenX = 0.5;
    this.aimScreenY = 0.4;
    this.aimTargetLocked = false;
    this.setHorn(false);
    this.clearWantedLevel();
    this.camYawTarget = -this.player.yaw;
    this.missionTitle = 'City Hospital';
    this.missionSubtitle = 'Discharged safely · grab a parked supercar or bike';
    window.focus();
    this.renderer?.domElement.focus();
    this.emitHud(0, null);
  }

  private addCash(delta: number): void {
    this.cash = Math.max(0, Math.round(this.cash + delta));
    try {
      window.localStorage.setItem('vexor_cash', String(this.cash));
    } catch {
      // Ignore storage access errors
    }
  }

  private clearWantedLevel(): void {
    this.wantedLevel = 0;
    this.crimeCount = 0;
    this.evadeTimer = 0;
    this.wantedCooling = false;
    for (const unit of this.policeCars) {
      unit.active = false;
      unit.rig.root.visible = false;
    }
    for (const officer of this.policeOfficers) {
      officer.active = false;
      officer.rig.root.visible = false;
    }
    if (this.policeHeli) {
      this.policeHeli.active = false;
      this.policeHeli.rig.root.visible = false;
    }
  }

  private registerCrime(weight = 1): void {
    this.crimeCount += weight;
    this.evadeTimer = 0;
    this.wantedCooling = false;

    const newStars =
      this.crimeCount >= 7
        ? 5
        : this.crimeCount >= 5
        ? 4
        : this.crimeCount >= 3
        ? 3
        : this.crimeCount >= 2
        ? 2
        : 1;

    this.wantedLevel = Math.max(this.wantedLevel, newStars);
    // Always sync so destroyed cruisers or knocked-out officers respawn immediately
    this.syncPoliceToWantedLevel();

    if (this.activeMissionIdx === null) {
      if (this.wantedLevel <= 2) {
        this.missionTitle = `Wanted · ${this.wantedLevel} Star${this.wantedLevel > 1 ? 's' : ''}`;
        this.missionSubtitle = 'Armed officers responding — outrun them to clear heat';
      } else {
        this.missionTitle = `Wanted · ${this.wantedLevel} Stars`;
        this.missionSubtitle =
          this.wantedLevel === 5
            ? '5-Star Tactical Police Chopper & cruisers in pursuit!'
            : 'Police cruisers pursuing — escape fast!';
      }
    }
  }

  private spawnOfficerNearPlayer(o: PoliceOfficerUnit, slotIndex: number, total: number): void {
    o.active = true;
    o.rig.root.visible = true;
    o.hitCooldown = 0;
    const angle = (slotIndex / Math.max(1, total)) * Math.PI * 2 + 0.55;
    const dist = 14.5 + slotIndex * 3.2;
    const maxLandX = this.player.x > 26 ? 28.5 : 25.5;
    o.x = THREE.MathUtils.clamp(this.player.x + Math.cos(angle) * dist, -110, maxLandX);
    let oz = THREE.MathUtils.clamp(this.player.z + Math.sin(angle) * dist, -230, 230);
    if (oz >= RIVER_MIN_Z - 3 && oz <= RIVER_MAX_Z + 3) {
      oz = this.player.z < 30 ? RIVER_MIN_Z - 6 : RIVER_MAX_Z + 6;
    }
    o.z = oz;
    this.clampEntityStaticWorld(o, 0.55);
    o.yaw = Math.atan2(-(this.player.x - o.x), -(this.player.z - o.z));
    o.rig.root.position.set(o.x, 0, o.z);
    o.rig.root.rotation.y = o.yaw;
  }

  private spawnPoliceCarNearPlayer(unit: PoliceCarUnit, slotIndex: number): void {
    unit.active = true;
    unit.destroyed = false;
    unit.smoking = false;
    unit.hp = 2;
    if (unit.rig.bodyMat) unit.rig.bodyMat.color.setHex(0x101c2c);
    unit.rig.root.visible = true;
    unit.speed = 12.5;
    unit.vx = 0;
    unit.vz = 0;
    unit.ramCooldown = 0;

    const onHeritage = this.player.x < -34;
    const roadX = onHeritage ? -68 : 0;
    const spawnAhead = slotIndex % 2 === 0 ? -1 : 1;
    let sz = THREE.MathUtils.clamp(
      this.player.z + spawnAhead * (26 + slotIndex * 7.5),
      -230,
      230
    );
    if (sz >= RIVER_MIN_Z - 4 && sz <= RIVER_MAX_Z + 4) {
      sz = this.player.z < 30 ? -12 - slotIndex * 6 : 68 + slotIndex * 6;
    }
    unit.x = roadX + (slotIndex % 2 === 0 ? -3.4 : 3.4);
    unit.z = sz;
    unit.yaw = Math.atan2(-(this.player.x - unit.x), -(this.player.z - unit.z));
    unit.rig.root.position.set(unit.x, 0, unit.z);
    unit.rig.root.rotation.y = unit.yaw;
  }

  private syncPoliceToWantedLevel(): void {
    // 1★: 2 foot officers, 0 cars
    // 2★: 3 foot officers, 0 cars
    // 3★: 2 foot officers, 2 police cars
    // 4★: 2 foot officers, 3 police cars
    // 5★: 2 foot officers, 5 police cars
    const targetOfficers =
      this.wantedLevel === 1 ? 2 : this.wantedLevel === 2 ? 3 : this.wantedLevel >= 3 ? 2 : 0;
    const targetCars =
      this.wantedLevel < 3
        ? 0
        : this.wantedLevel === 3
        ? 2
        : this.wantedLevel === 4
        ? 3
        : 5;

    for (let i = 0; i < this.policeOfficers.length; i++) {
      const o = this.policeOfficers[i];
      const shouldBeActive = i < targetOfficers;
      if (shouldBeActive && !o.active) {
        this.spawnOfficerNearPlayer(o, i, targetOfficers);
      } else if (!shouldBeActive && o.active) {
        o.active = false;
        o.rig.root.visible = false;
      }
    }

    let intactActiveCars = 0;
    for (const unit of this.policeCars) {
      if (unit.active && !unit.destroyed) intactActiveCars++;
    }

    if (intactActiveCars < targetCars) {
      // First deploy unused inactive slots so burning wrecks stay visible while reinforcements arrive
      for (let i = 0; i < this.policeCars.length && intactActiveCars < targetCars; i++) {
        const unit = this.policeCars[i];
        if (!unit.active && !unit.destroyed) {
          this.spawnPoliceCarNearPlayer(unit, intactActiveCars);
          intactActiveCars++;
        }
      }
      // If pool slots were previously destroyed, recycle any destroyed slot
      for (let i = 0; i < this.policeCars.length && intactActiveCars < targetCars; i++) {
        const unit = this.policeCars[i];
        if (!unit.active || unit.destroyed) {
          this.spawnPoliceCarNearPlayer(unit, intactActiveCars);
          intactActiveCars++;
        }
      }
    } else if (targetCars === 0) {
      for (const unit of this.policeCars) {
        unit.active = false;
        unit.rig.root.visible = false;
      }
    }
  }

  public setAimPoint(nx: number, ny: number): void {
    this.aimScreenX = THREE.MathUtils.clamp(nx, 0.05, 0.95);
    this.aimScreenY = THREE.MathUtils.clamp(ny, 0.08, 0.88);
  }

  public setWeapon(weapon: WeaponKind): void {
    this.equippedWeapon = weapon;
    if (weapon === 'fist') {
      this.fireHeld = false;
    }
    if (this.playerRig) {
      const canHold = !this.activeVehicle && !this.player.isSwimming;
      this.playerRig.pistolGroup.visible = weapon === 'pistol' && canHold;
      this.playerRig.smgGroup.visible = weapon === 'smg' && canHold;
    }
    this.emitHud(this.currentSpeedKmh, null);
  }

  public setFireHeld(held: boolean): void {
    this.fireHeld = held;
    if (held) {
      this.performAttack();
    }
  }

  public performAttack(): void {
    if (!this.started || this.player.dead || this.activeVehicle) return;
    if (this.equippedWeapon === 'pistol' || this.equippedWeapon === 'smg') {
      this.firePistol();
    } else {
      this.strikeNearbyNpc();
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    color: number,
    radius: number,
    life: number,
    growRate: number
  ): void {
    const geo = new THREE.SphereGeometry(radius, 7, 6);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.fxParticles.push({ mesh, vx, vy, vz, life, maxLife: life, growRate });
  }

  private spawnTracer(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number
  ): void {
    const pts = [new THREE.Vector3(x1, y1, z1), new THREE.Vector3(x2, y2, z2)];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.95,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.bulletTracers.push({ line, life: 0.12, maxLife: 0.12 });
  }

  private triggerCarExplosion(x: number, y: number, z: number): void {
    this.audio.playExplosion();
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.78);

    // Expanding fiery blast core + flying fire & charcoal smoke
    this.spawnParticle(x, y + 0.7, z, 0, 1.4, 0, 0xff7b00, 1.0, 0.55, 7.5);
    this.spawnParticle(x, y + 0.9, z, 0, 2.2, 0, 0xfef08a, 0.65, 0.35, 6.2);

    const blastColors = [0xff5500, 0xf97316, 0xfacc15, 0x262626, 0x171717];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 2.5 + Math.random() * 7.5;
      this.spawnParticle(
        x + Math.cos(a) * 0.5,
        y + 0.5 + Math.random() * 0.6,
        z + Math.sin(a) * 0.5,
        Math.cos(a) * spd,
        3.0 + Math.random() * 6.5,
        Math.sin(a) * spd,
        blastColors[i % blastColors.length],
        0.25 + Math.random() * 0.35,
        0.65 + Math.random() * 0.75,
        1.4
      );
    }

    // Blast radius knocks out nearby NPCs & officers
    for (const p of this.pedestrians) {
      if (!p.alive) continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < 8.0) {
        p.alive = false;
        p.respawnTimer = 11;
        const k = 9.0 / Math.max(1, d);
        p.kvx = (p.x - x) * k;
        p.kvz = (p.z - z) * k;
        p.vy = 6.2;
        p.y = 0.08;
      }
    }
    for (const o of this.policeOfficers) {
      if (!o.active) continue;
      if (Math.hypot(o.x - x, o.z - z) < 8.0) {
        o.active = false;
        o.rig.root.visible = false;
      }
    }
  }

  private resolvePistolAimTarget(): {
    locked: boolean;
    kind: 'npc' | 'officer' | 'traffic' | 'policeCar' | 'parkedCar' | 'policeHeli' | null;
    ref: unknown;
    hitX: number;
    hitY: number;
    hitZ: number;
  } {
    this._aimNdc.set(this.aimScreenX * 2 - 1, -(this.aimScreenY * 2 - 1));
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this._aimNdc, this.camera);
    const ray = this.raycaster.ray;

    this._aimPlane.constant = -(0.9 + this.player.jump);
    const hitGround = ray.intersectPlane(this._aimPlane, this._aimPlaneHit);
    let fallbackX = this.player.x + Math.sin(this.camYaw) * 38;
    let fallbackY = 1.0 + this.player.jump;
    let fallbackZ = this.player.z - Math.cos(this.camYaw) * 38;
    if (hitGround && this.player.x !== undefined) {
      const dx = this._aimPlaneHit.x - this.player.x;
      const dz = this._aimPlaneHit.z - this.player.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.2 && dist < 85) {
        fallbackX = this._aimPlaneHit.x;
        fallbackY = 0.95 + this.player.jump;
        fallbackZ = this._aimPlaneHit.z;
      }
    }

    let bestScore = Infinity;
    let bestKind: 'npc' | 'officer' | 'traffic' | 'policeCar' | 'parkedCar' | 'policeHeli' | null =
      null;
    let bestRef: unknown = null;
    let hitX = fallbackX;
    let hitY = fallbackY;
    let hitZ = fallbackZ;

    const consider = (
      tx: number,
      ty: number,
      tz: number,
      kind: 'npc' | 'officer' | 'traffic' | 'policeCar' | 'parkedCar' | 'policeHeli',
      ref: unknown,
      pickRadius: number
    ) => {
      const playerDist = Math.hypot(tx - this.player.x, tz - this.player.z);
      const maxRange = kind === 'policeHeli' ? 110 : 58;
      if (playerDist < 0.7 || playerDist > maxRange) return;

      this._aimCand.set(tx, ty, tz);
      const forwardDot =
        (tx - ray.origin.x) * ray.direction.x +
        (ty - ray.origin.y) * ray.direction.y +
        (tz - ray.origin.z) * ray.direction.z;
      if (forwardDot < 1.5) return;

      const rayDistSq = ray.distanceSqToPoint(this._aimCand);
      if (rayDistSq > pickRadius * pickRadius) return;

      const score = rayDistSq * 12 + playerDist * 0.035;
      if (score < bestScore) {
        bestScore = score;
        bestKind = kind;
        bestRef = ref;
        hitX = tx;
        hitY = ty;
        hitZ = tz;
      }
    };

    for (const p of this.pedestrians) {
      if (p.alive) consider(p.x, 1.05, p.z, 'npc', p, 1.75);
    }
    for (const o of this.policeOfficers) {
      if (o.active) consider(o.x, 1.05, o.z, 'officer', o, 1.75);
    }
    for (const c of this.trafficCars) {
      if (!c.destroyed && !c.hijacked) consider(c.x, 0.85, c.z, 'traffic', c, 2.7);
    }
    for (const u of this.policeCars) {
      if (u.active && !u.destroyed) consider(u.x, 0.85, u.z, 'policeCar', u, 2.7);
    }
    for (const w of this.worldVehicles) {
      if (!w.destroyed && w !== this.activeVehicle) {
        consider(w.x, w.kind === 'helicopter' ? w.y + 1.0 : 0.75, w.z, 'parkedCar', w, 2.6);
      }
    }
    if (this.policeHeli && this.policeHeli.active && !this.policeHeli.destroyed) {
      consider(
        this.policeHeli.x,
        this.policeHeli.y + 1.1,
        this.policeHeli.z,
        'policeHeli',
        this.policeHeli,
        3.8
      );
    }

    return {
      locked: bestKind !== null,
      kind: bestKind,
      ref: bestRef,
      hitX,
      hitY,
      hitZ,
    };
  }

  public firePistol(): void {
    if (
      !this.started ||
      this.player.dead ||
      this.activeVehicle ||
      this.player.isSwimming ||
      this.fireCooldown > 0
    ) {
      return;
    }
    const isSmg = this.equippedWeapon === 'smg';
    this.fireCooldown = isSmg ? 0.105 : 0.24;
    this.aimTimer = 0.5;
    this.audio.playGunshot(isSmg);

    const aimRes = this.resolvePistolAimTarget();
    this.aimTargetLocked = aimRes.locked;

    const dx = aimRes.hitX - this.player.x;
    const dz = aimRes.hitZ - this.player.z;
    const len = Math.hypot(dx, dz) || 1;
    const aimX = dx / len;
    const aimZ = dz / len;
    this.player.yaw = Math.atan2(-aimX, -aimZ);

    const muzzleX = this.player.x + aimX * 0.65;
    const muzzleY = 1.38 + this.player.jump;
    const muzzleZ = this.player.z + aimZ * 0.65;

    this.spawnParticle(
      muzzleX,
      muzzleY,
      muzzleZ,
      aimX * 2,
      0.2,
      aimZ * 2,
      0xfef08a,
      0.16,
      0.08,
      1.5
    );
    this.spawnTracer(muzzleX, muzzleY, muzzleZ, aimRes.hitX, aimRes.hitY, aimRes.hitZ);

    if (aimRes.kind === 'npc' && aimRes.ref) {
      const p = aimRes.ref as Pedestrian;
      p.alive = false;
      p.respawnTimer = 10;
      p.kvx = aimX * 6.5;
      p.kvz = aimZ * 6.5;
      p.vy = 4.2;
      p.y = 0.05;
      this.audio.playHit();
      this.registerCrime(1);
    } else if (aimRes.kind === 'officer' && aimRes.ref) {
      const o = aimRes.ref as PoliceOfficerUnit;
      o.active = false;
      o.rig.root.visible = false;
      this.audio.playHit();
      this.addCash(50);
      this.registerCrime(1);
    } else if (aimRes.kind === 'traffic' && aimRes.ref) {
      const c = aimRes.ref as TrafficCar;
      c.hp -= isSmg ? 0.65 : 1;
      c.stunTimer = Math.max(c.stunTimer, 1.4);
      if (c.hp <= 0) {
        c.destroyed = true;
        c.smoking = true;
        c.respawnTimer = 10;
        c.currentSpeed = 0;
        c.vx = 0;
        c.vz = 0;
        if (c.rig.bodyMat) c.rig.bodyMat.color.setHex(0x1f2226);
        this.triggerCarExplosion(c.x, c.rig.root.position.y, c.z);
        this.registerCrime(3);
      } else {
        c.smoking = true;
        this.audio.playCarBulletHit();
        this.spawnParticle(
          aimRes.hitX,
          aimRes.hitY + 0.25,
          aimRes.hitZ,
          0,
          2.4,
          0,
          0xfbbf24,
          0.24,
          0.25,
          1.8
        );
        this.registerCrime(1);
      }
    } else if (aimRes.kind === 'policeCar' && aimRes.ref) {
      const u = aimRes.ref as PoliceCarUnit;
      u.hp -= isSmg ? 0.7 : 1;
      if (u.hp <= 0) {
        u.destroyed = true;
        u.smoking = true;
        u.respawnTimer = 11;
        u.speed = 0;
        u.vx = 0;
        u.vz = 0;
        if (u.rig.bodyMat) u.rig.bodyMat.color.setHex(0x1b1d20);
        this.triggerCarExplosion(u.x, u.rig.root.position.y, u.z);
        this.addCash(150);
        this.registerCrime(3);
      } else {
        u.smoking = true;
        this.audio.playCarBulletHit();
        this.spawnParticle(
          aimRes.hitX,
          aimRes.hitY + 0.25,
          aimRes.hitZ,
          0,
          2.4,
          0,
          0xfbbf24,
          0.24,
          0.25,
          1.8
        );
        this.registerCrime(1);
      }
    } else if (aimRes.kind === 'policeHeli' && this.policeHeli) {
      this.policeHeli.hp -= isSmg ? 0.75 : 1;
      this.audio.playCarBulletHit();
      this.spawnParticle(
        aimRes.hitX,
        aimRes.hitY,
        aimRes.hitZ,
        0,
        1.8,
        0,
        0xfbbf24,
        0.35,
        0.24,
        2.0
      );
      if (this.policeHeli.hp <= 0) {
        this.policeHeli.destroyed = true;
        this.policeHeli.active = false;
        this.policeHeli.rig.root.visible = false;
        this.triggerCarExplosion(this.policeHeli.x, this.policeHeli.y, this.policeHeli.z);
        this.addCash(600);
        this.registerCrime(2);
      }
    } else if (aimRes.kind === 'parkedCar' && aimRes.ref) {
      const w = aimRes.ref as WorldVehicle;
      w.hp -= isSmg ? 0.65 : 1;
      if (w.hp <= 0) {
        w.destroyed = true;
        w.smoking = true;
        w.respawnTimer = 12;
        if ('bodyMat' in w.rig && w.rig.bodyMat) {
          w.rig.bodyMat.color.setHex(0x1c1e22);
        }
        this.triggerCarExplosion(w.x, w.y, w.z);
        this.registerCrime(3);
      } else {
        w.smoking = true;
        this.audio.playCarBulletHit();
        this.spawnParticle(
          aimRes.hitX,
          aimRes.hitY + 0.25,
          aimRes.hitZ,
          0,
          2.4,
          0,
          0xfbbf24,
          0.24,
          0.25,
          1.8
        );
        this.registerCrime(1);
      }
    }
  }

  public strikeNearbyNpc(): void {
    if (!this.started || this.player.dead || this.activeVehicle) return;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (!p.alive) continue;
      const dx = p.x - this.player.x;
      const dz = p.z - this.player.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.6) {
        const nx = dist > 0.01 ? dx / dist : -Math.sin(this.player.yaw);
        const nz = dist > 0.01 ? dz / dist : -Math.cos(this.player.yaw);
        p.alive = false;
        p.respawnTimer = 10.0;
        p.kvx = nx * 5.2;
        p.kvz = nz * 5.2;
        p.vy = 4.0;
        p.y = 0.05;
        this.audio.playHit();
        this.registerCrime(1);
        break;
      }
    }
  }

  public setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  public setJoystick(x: number, y: number): void {
    this.input.joyX = x;
    this.input.joyY = y;
  }

  public setDriveControls(steer: number, throttle: number, brake: number, heliClimb = 0): void {
    this.input.driveSteer = steer;
    this.input.driveThrottle = throttle;
    this.input.driveBrake = brake;
    this.input.heliClimb = heliClimb;
  }

  public setDrifting(active: boolean): void {
    this.input.drifting = active;
  }

  public setRadioStation(station: RadioStation): void {
    this.radioStation = station;
    this.audio.setRadioStation(station);
    this.emitHud(this.currentSpeedKmh, null);
  }

  public setTimeMode(mode: TimeMode): void {
    this.timeMode = mode;
    this.updateEnvironment(0);
    this.emitHud(this.currentSpeedKmh, null);
  }

  public startOrCycleMission(): void {
    const nextIdx = (this.lastMissionCycleIdx + 1) % COASTAL_MISSIONS.length;
    this.lastMissionCycleIdx = nextIdx;
    this.activeMissionIdx = nextIdx;
    this.missionStepIdx = 0;
    const m = COASTAL_MISSIONS[nextIdx];
    this.missionTitle = m.title;
    this.missionSubtitle = m.steps[0].label;
    this.audio.playPickupChime();
    this.emitHud(this.currentSpeedKmh, null);
  }

  public cancelMission(): void {
    this.activeMissionIdx = null;
    this.missionStepIdx = 0;
    if (this.checkpointBeacon) {
      this.checkpointBeacon.group.visible = false;
    }
    this.missionTitle = 'Coastal Boulevard';
    this.missionSubtitle = 'Free roam active · open Phone (P) for missions or deliveries';
    this.emitHud(this.currentSpeedKmh, null);
  }

  public deliverVehicleToPlayer(kind: 'supercar' | 'bike'): boolean {
    if (!this.started || this.player.dead || !this.textures) return false;
    const cost = this.cash >= 300 ? 300 : 0;
    if (cost > 0) this.addCash(-cost);

    const sx = THREE.MathUtils.clamp(
      this.player.x - Math.sin(this.player.yaw) * 4.5,
      -108,
      24
    );
    let sz = THREE.MathUtils.clamp(
      this.player.z - Math.cos(this.player.yaw) * 4.5,
      -235,
      235
    );
    if (sz >= RIVER_MIN_Z - 3 && sz <= RIVER_MAX_Z + 3) {
      sz = this.player.z < 30 ? RIVER_MIN_Z - 5 : RIVER_MAX_Z + 5;
    }
    const yaw = this.player.yaw;
    const rig =
      kind === 'supercar'
        ? createSupercarModel(
            0xec4899,
            0x0f172a,
            this.textures.contactShadow,
            !this.isSoftwareGl,
            this.textures.lightPool
          )
        : createBikeModel(0x06b6d4, this.textures.contactShadow, !this.isSoftwareGl);
    if ('lightMats' in rig && rig.lightMats) {
      for (const lm of rig.lightMats) this.neonMats.push(lm);
    }
    if ('headlightBeamMat' in rig && rig.headlightBeamMat) {
      this.headlightBeamMats.push(rig.headlightBeamMat);
    }
    if ('headlightBeamMesh' in rig && rig.headlightBeamMesh) {
      this.headlightBeamMeshes.push(rig.headlightBeamMesh);
    }
    rig.root.position.set(sx, 0, sz);
    rig.root.rotation.y = yaw;
    this.scene.add(rig.root);

    const v: WorldVehicle = {
      id: this.hijackedVehicleId++,
      kind,
      label: kind === 'supercar' ? 'Vice Neon GT (Delivered)' : 'Coastal Cyberbike (Delivered)',
      rig,
      tiltNode: rig.chassis,
      x: sx,
      z: sz,
      y: 0,
      homeX: sx,
      homeZ: sz,
      homeYaw: yaw,
      yaw,
      maxSpeed: kind === 'supercar' ? 23.0 : 19.5,
      turnRate: kind === 'supercar' ? 2.4 : 3.0,
      hp: 3,
      maxHp: 3,
      smoking: false,
      destroyed: false,
      respawnTimer: 0,
    };
    this.worldVehicles.push(v);
    this.audio.playPickupChime();
    if (this.activeMissionIdx === null) {
      this.missionTitle = 'Valet Delivery';
      this.missionSubtitle = `${v.label} parked right ahead of you`;
    }
    this.emitHud(this.currentSpeedKmh, null);
    return true;
  }

  public bribePolice(): boolean {
    if (this.wantedLevel <= 0 || this.cash < 600) return false;
    this.addCash(-600);
    this.clearWantedLevel();
    this.audio.playPickupChime();
    if (this.activeMissionIdx === null) {
      this.missionTitle = 'Heat Cleared';
      this.missionSubtitle = 'Police patrol bribed · wanted stars removed';
    }
    this.emitHud(this.currentSpeedKmh, null);
    return true;
  }

  public setHorn(active: boolean): void {
    this.hornActive = active;
    if (this.activeVehicle) {
      this.audio.setHorn(active, this.activeVehicle.kind);
    } else {
      this.audio.setHorn(false, null);
    }
  }

  public setRunning(running: boolean): void {
    this.input.running = running;
  }

  public requestJump(): void {
    this.input.jumpRequested = true;
  }

  public toggleVehicle(): void {
    this.input.toggleCarRequested = true;
  }

  public cycleCameraPreset(): void {
    this.cameraPresetIndex = (this.cameraPresetIndex + 1) % CAMERA_PRESETS.length;
    this.camZoomOffset = 0;
    this.emitHud(this.currentSpeedKmh, null);
  }

  public resetCameraBehindPlayer(): void {
    this.camYawTarget = -this.player.yaw;
    this.camPitchTarget = 0.22;
    this.camZoomOffset = 0;
    this.manualLookCooldown = 0;
  }

  public rotateCamera(deltaYaw: number, deltaPitch: number): void {
    this.camYawTarget -= deltaYaw;
    this.camPitchTarget = THREE.MathUtils.clamp(this.camPitchTarget + deltaPitch, 0.04, 0.62);
    this.manualLookCooldown = 1.8;
  }

  public zoomCamera(delta: number): void {
    this.camZoomOffset = THREE.MathUtils.clamp(this.camZoomOffset + delta, -2.0, 5.5);
  }

  private handleWindowBlur = (): void => {
    this.keys = {};
    this.fireHeld = false;
    this.input.running = false;
    this.input.drifting = false;
    this.input.driveSteer = 0;
    this.input.driveThrottle = 0;
    this.input.driveBrake = 0;
    this.input.heliClimb = 0;
    this.setHorn(false);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    if (
      e.key === ' ' ||
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    this.keys[k] = true;
    if (this.player.dead && (e.key === ' ' || e.key === 'Enter' || k === 'r')) {
      this.respawn();
      return;
    }
    if (!this.started) return;

    if (e.key === ' ' || e.code === 'Space') {
      if (!this.activeVehicle) {
        this.input.jumpRequested = true;
      }
    }
    if (e.key === 'Shift') {
      this.input.running = true;
    }
    if (k === 'e') {
      this.input.toggleCarRequested = true;
    }
    if (k === 'f') {
      this.fireHeld = true;
      this.performAttack();
    }
    if (k === '1') {
      this.setWeapon('fist');
    }
    if (k === '2') {
      this.setWeapon('pistol');
    }
    if (k === '3') {
      this.setWeapon('smg');
    }
    if (k === 'q') {
      const next: WeaponKind =
        this.equippedWeapon === 'fist'
          ? 'pistol'
          : this.equippedWeapon === 'pistol'
          ? 'smg'
          : 'fist';
      this.setWeapon(next);
    }
    if (k === 'h' && this.activeVehicle) {
      this.setHorn(true);
    }
    if (k === 'v') {
      this.cycleCameraPreset();
    }
    if (k === 'c') {
      this.resetCameraBehindPlayer();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    this.keys[k] = false;
    if (e.key === 'Shift') {
      this.input.running = false;
    }
    if (k === 'f') {
      this.fireHeld = false;
    }
    if (k === 'h') {
      this.setHorn(false);
    }
  };

  private handleResize = (): void => {
    if (!this.renderer || this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
  };

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl && this.renderer) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    if (!this.renderer) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.045);
    this.lastTime = now;

    this.simClock += dt;
    this.updateEnvironment(dt);

    if (this.started) {
      this.updateSimulation(dt);
    } else {
      this.updateIdleShowcaseCamera(dt);
    }

    if (this.renderer && !this.contextLost) {
      if (this.composer && !this.isSoftwareGl) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.05) {
      this.hudEmitTimer = 0;
      this.emitHud(this.currentSpeedKmh, null);
    }

    this.scheduleNextTick();
  };

  private getEffectiveClockPhase(): number {
    if (this.timeMode === 'day') return 0.32;
    if (this.timeMode === 'sunset') return 2.48;
    if (this.timeMode === 'night') return 3.35;
    return (this.simClock * 0.045) % (Math.PI * 2);
  }

  private updateEnvironment(dt: number): void {
    // 4-phase Day -> Golden Sunset -> Neon Night -> Dawn cycle (~140s per full day)
    const phase = this.getEffectiveClockPhase();
    const cosP = Math.cos(phase);
    const nightFactor = THREE.MathUtils.clamp((-cosP - 0.08) / 0.68, 0, 1);
    const sunsetFactor = Math.max(0, Math.sin(phase) ** 2 * 0.92) * (1 - nightFactor);
    const nightGlow = THREE.MathUtils.clamp((nightFactor - 0.14) / 0.62, 0, 1);
    this.nightLevel = nightFactor;

    this._skyColor.copy(this._skyDay).lerp(this._skySunset, sunsetFactor).lerp(this._skyNight, nightFactor);
    (this.scene.background as THREE.Color).copy(this._skyColor);
    this.fog.color.copy(this._skyColor);
    this.fog.density = THREE.MathUtils.lerp(0.0028, 0.0022, nightFactor);

    this._sunColor.copy(this._sunDay).lerp(this._sunSunset, sunsetFactor).lerp(this._sunNight, nightFactor);
    this.sunLight.color.copy(this._sunColor);
    this.sunLight.intensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(1.85, 1.35, sunsetFactor),
      0.34,
      nightFactor
    );
    this.hemiLight.color
      .copy(this._hemiSkyDay)
      .lerp(this._hemiSkySunset, sunsetFactor)
      .lerp(this._hemiSkyNight, nightFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.72, 0.28, nightFactor);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(0.95, 0.62, sunsetFactor),
      0.16,
      nightFactor
    );
    if (this.renderer) {
      this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.04, 0.92, nightFactor);
    }

    // Strictly OFF (0 emissive) in Daytime; burn brightly only at Night
    for (let i = 0; i < this.neonMats.length; i++) {
      this.neonMats[i].emissiveIntensity = nightGlow * 1.95;
    }
    for (let i = 0; i < this.buildingWindowMats.length; i++) {
      this.buildingWindowMats[i].emissiveIntensity = nightGlow * 1.35;
    }

    // Traffic signals stay illuminated and cycle Green -> Amber -> Red during BOTH Day & Night
    for (let i = 0; i < this.trafficSignals.length; i++) {
      const sig = this.trafficSignals[i];
      const cyc = (this.simClock + sig.phaseOffset) % 14;
      const isGreen = cyc < 6.5;
      const isAmber = cyc >= 6.5 && cyc < 8.5;
      const isRed = cyc >= 8.5;
      sig.greenMat.emissiveIntensity = isGreen ? 2.4 : 0.06;
      sig.amberMat.emissiveIntensity = isAmber ? 2.4 : 0.06;
      sig.redMat.emissiveIntensity = isRed ? 2.4 : 0.06;
    }

    const showNightGlow = nightGlow > 0.015;
    if (this.streetGlowMat) {
      this.streetGlowMat.opacity = showNightGlow ? nightGlow * 0.16 : 0;
    }
    for (let i = 0; i < this.streetGlowMeshes.length; i++) {
      this.streetGlowMeshes[i].visible = showNightGlow;
    }
    const beamOpacity = showNightGlow ? nightGlow * 0.14 : 0;
    for (let i = 0; i < this.headlightBeamMats.length; i++) {
      this.headlightBeamMats[i].opacity = beamOpacity;
    }
    for (let i = 0; i < this.headlightBeamMeshes.length; i++) {
      this.headlightBeamMeshes[i].visible = showNightGlow;
    }
    if (this.bloomPass && !this.isSoftwareGl) {
      this.bloomPass.strength = 0.18 + sunsetFactor * 0.06 + nightGlow * 0.14;
    }

    const sunElevY = Math.max(14, 65 - sunsetFactor * 36 - nightFactor * 16);
    this.sunLight.position.set(this.player.x + 42, sunElevY, this.player.z + 28);
    this.sunLight.target.position.set(this.player.x, 0, this.player.z);
    this.sunLight.target.updateMatrixWorld();

    if (this.skyDome) {
      this.skyDome.mesh.position.set(this.player.x, 0, this.player.z);
      this._zenithColor
        .copy(this._zenithDay)
        .lerp(this._zenithSunset, sunsetFactor)
        .lerp(this._zenithNight, nightFactor);
      this.skyDome.uniforms.uZenithColor.value.copy(this._zenithColor);
      this.skyDome.uniforms.uHorizonColor.value.copy(this._skyColor);
      this.skyDome.uniforms.uSunGlowColor.value
        .copy(this._glowDay)
        .lerp(this._glowSunset, sunsetFactor)
        .lerp(this._glowNight, nightFactor);
      this._sunDirVec.set(42, sunElevY - 4, 28).normalize();
      this.skyDome.uniforms.uSunDir.value.copy(this._sunDirVec);
      this.skyDome.uniforms.uNightLevel.value = nightFactor;
      this.skyDome.uniforms.uTime.value = this.simClock;
    }

    if (this.cloudMat) {
      this.cloudMat.color
        .copy(this._cloudDay)
        .lerp(this._cloudSunset, sunsetFactor)
        .lerp(this._cloudNight, nightFactor);
      for (let i = 0; i < this.clouds.length; i++) {
        const cl = this.clouds[i];
        cl.position.z += dt * (cl.userData.speed as number);
        if (cl.position.z > 280) cl.position.z = -280;
      }
    }

    for (let i = 0; i < this.palmCrowns.length; i++) {
      const crown = this.palmCrowns[i];
      crown.rotation.z = Math.sin(this.simClock * 1.4 + i * 0.5) * 0.045;
      crown.rotation.x = Math.cos(this.simClock * 1.1 + i * 0.4) * 0.03;
    }

    for (let i = 0; i < this.waveLines.length; i++) {
      const w = this.waveLines[i];
      const baseX = w.userData.baseX as number;
      const phaseW = w.userData.phase as number;
      w.position.x = baseX + Math.sin(this.simClock * 1.2 + phaseW) * 1.8;
    }

    this.seaUniforms.uSeaTime.value = this.simClock;
    if (this.textures?.sea) {
      this.textures.sea.offset.x += dt * 0.022;
      this.textures.sea.offset.y += dt * 0.012;
    }
    if (this.textures?.river) {
      this.textures.river.offset.x -= dt * 0.04;
    }

    this.updatePickupsAndMissions(dt);
    this.updateTraffic(dt);
    this.updateDehriTrain(dt);
    this.updatePolicePursuit(dt);
    this.updatePedestrians(dt);
    this.updateEffectsAndWorldVehicles(dt);
  }

  private updateDehriTrain(dt: number): void {
    const tr = this.dehriTrain;
    if (!tr) return;

    const playerDrivingTrain = this.activeVehicle === tr.vehicleRef;
    if (playerDrivingTrain) {
      tr.z = this.player.z;
      tr.speed = this.player.carSpeed;
      tr.rig.root.position.set(-108, 0.24, tr.z);
      tr.rig.root.rotation.y = tr.vehicleRef.yaw;
      const wheelRot = tr.speed * dt * 2.35;
      for (const w of tr.rig.wheels) {
        w.rotation.x -= wheelRot;
      }
    } else {
      const stationStopZ = tr.dir === 1 ? 2 : -44;
      const distToStop = (stationStopZ - tr.z) * tr.dir;
      let targetSpeed = 16.5;

      if (!tr.hasStoppedThisRun && distToStop <= 28 && distToStop > -1.5) {
        if (distToStop < 0.7 && tr.stopTimer <= 0) {
          tr.z = stationStopZ;
          tr.stopTimer = 7.0;
          tr.hasStoppedThisRun = true;
          tr.hornPlayed = false;
        } else {
          targetSpeed = Math.max(2.2, (distToStop / 28) * 16.5);
        }
      }

      if (tr.stopTimer > 0) {
        tr.stopTimer -= dt;
        tr.speed = THREE.MathUtils.damp(tr.speed, 0, 10, dt);
        if (tr.stopTimer < 1.2 && !tr.hornPlayed) {
          tr.hornPlayed = true;
          const distP = Math.hypot(-108 - this.player.x, tr.z - this.player.z);
          if (distP < 140) {
            this.audio.playTrainHorn(Math.max(0.18, 1 - distP / 140));
          }
        }
      } else {
        tr.speed = THREE.MathUtils.damp(tr.speed, targetSpeed, 2.2, dt);
        tr.z += tr.dir * tr.speed * dt;
      }

      if (tr.z > 238) {
        tr.z = -238;
        tr.hasStoppedThisRun = false;
      } else if (tr.z < -238) {
        tr.z = 238;
        tr.hasStoppedThisRun = false;
      }

      tr.vehicleRef.x = -108;
      tr.vehicleRef.z = tr.z;
      tr.vehicleRef.yaw = tr.dir === 1 ? Math.PI : 0;
      tr.rig.root.position.set(-108, 0.24, tr.z);
      tr.rig.root.rotation.y = tr.vehicleRef.yaw;

      const wheelRot = tr.speed * dt * 2.35;
      for (const w of tr.rig.wheels) {
        w.rotation.x -= wheelRot;
      }

      // Gently nudge player onto platform/trackside if standing on active track rails
      if (!this.activeVehicle && !this.player.dead && Math.abs(this.player.x - -108) < 1.95) {
        const minZ = tr.dir === 1 ? tr.z - 54 : tr.z - 7.5;
        const maxZ = tr.dir === 1 ? tr.z + 7.5 : tr.z + 54;
        if (this.player.z >= minZ && this.player.z <= maxZ) {
          this.player.x = this.player.x >= -108 ? -105.6 : -110.4;
        }
      }
    }

    const distToPlayer = Math.hypot(-108 - this.player.x, tr.z - this.player.z);
    this.audio.updateTrainAmbience(distToPlayer, Math.abs(tr.speed), dt);
  }

  private getDehriPlatformHeight(x: number, z: number): number {
    // Platform spans x: -104.1 .. -96.9, z: -51 .. +7 (height 0.86)
    if (x >= -104.2 && x <= -96.8 && z >= -51.2 && z <= 7.2) {
      return 0.86;
    }
    // East approach ramp: x: -96.8 .. -93.4, z: -27 .. -17
    if (x > -96.8 && x <= -93.4 && z >= -27 && z <= -17) {
      return THREE.MathUtils.clamp((-93.4 - x) / 3.4, 0, 1) * 0.86;
    }
    // North ramp: z: -55.8 .. -51.2
    if (x >= -104.0 && x <= -97.0 && z >= -55.8 && z < -51.2) {
      return THREE.MathUtils.clamp((z - -55.8) / 4.6, 0, 1) * 0.86;
    }
    // South ramp: z: 7.2 .. 11.8
    if (x >= -104.0 && x <= -97.0 && z > 7.2 && z <= 11.8) {
      return THREE.MathUtils.clamp((11.8 - z) / 4.6, 0, 1) * 0.86;
    }
    return 0;
  }

  private updatePickupsAndMissions(dt: number): void {
    const pickRange = this.activeVehicle ? 3.2 : 2.2;
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      if (!p.active) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.active = true;
          p.mesh.visible = true;
        }
        continue;
      }
      p.mesh.rotation.y += dt * 2.1;
      p.mesh.position.y = 0.04 + Math.sin(this.simClock * 3.0 + p.id) * 0.14;

      if (this.started && !this.player.dead) {
        const d = Math.hypot(this.player.x - p.x, this.player.z - p.z);
        if (d < pickRange) {
          if (p.kind === 'cash') {
            this.addCash(250);
          } else {
            this.player.hp = Math.min(100, this.player.hp + 35);
          }
          p.active = false;
          p.respawnTimer = 28;
          p.mesh.visible = false;
          this.audio.playPickupChime();
        }
      }
    }

    if (this.checkpointBeacon) {
      if (this.activeMissionIdx !== null && this.started && !this.player.dead) {
        const mission = COASTAL_MISSIONS[this.activeMissionIdx];
        const step = mission.steps[this.missionStepIdx];
        this.checkpointBeacon.group.visible = true;
        this.checkpointBeacon.group.position.set(step.x, 0.05, step.z);
        this.checkpointBeacon.group.rotation.y += dt * 1.4;
        const pulse = 1 + Math.sin(this.simClock * 4.5) * 0.12;
        this.checkpointBeacon.ring.scale.set(pulse, pulse, 1);

        const dist = Math.hypot(this.player.x - step.x, this.player.z - step.z);
        if (dist <= step.radius) {
          if (this.missionStepIdx + 1 < mission.steps.length) {
            this.missionStepIdx += 1;
            const nextStep = mission.steps[this.missionStepIdx];
            this.missionTitle = mission.title;
            this.missionSubtitle = nextStep.label;
            this.audio.playPickupChime();
          } else {
            this.addCash(mission.reward);
            this.activeMissionIdx = null;
            this.missionStepIdx = 0;
            this.checkpointBeacon.group.visible = false;
            this.missionTitle = `${mission.title} Complete!`;
            this.missionSubtitle = `+$${mission.reward} earned · Open Phone (P) for another job`;
            this.audio.playMissionComplete();
          }
        }
      } else {
        this.checkpointBeacon.group.visible = false;
      }
    }
  }

  private updateEffectsAndWorldVehicles(dt: number): void {
    // 1. Update explosion/smoke/muzzle particles
    for (let i = this.fxParticles.length - 1; i >= 0; i--) {
      const p = this.fxParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.fxParticles.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.growRate > 0) {
        p.mesh.scale.addScalar(p.growRate * dt);
      }
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (p.life / p.maxLife) * 0.9);
    }

    // 2. Fade bullet tracer lines
    for (let i = this.bulletTracers.length - 1; i >= 0; i--) {
      const tr = this.bulletTracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        (tr.line.material as THREE.Material).dispose();
        this.bulletTracers.splice(i, 1);
        continue;
      }
      const mat = tr.line.material as THREE.LineBasicMaterial;
      mat.opacity = Math.max(0, tr.life / tr.maxLife);
    }

    // 3. Emit smoke from damaged/destroyed cars & gently wave Indian boat flag
    this.smokeEmitTimer += dt;
    const emitSmoke = this.smokeEmitTimer >= 0.16;
    if (emitSmoke) this.smokeEmitTimer = 0;

    for (const v of this.worldVehicles) {
      const rootObj = v.rig instanceof THREE.Group ? v.rig : v.rig.root;
      if (v.kind === 'boat') {
        if ('flagMesh' in v.rig) {
          v.rig.flagMesh.rotation.y = -Math.PI / 2 + Math.sin(this.simClock * 5.2) * 0.18;
        }
        if (v !== this.activeVehicle) {
          if (v.aiCruise && !v.destroyed) {
            if (v.aiCruise.axis === 'z') {
              v.z += v.aiCruise.dir * v.aiCruise.speed * dt;
              if (v.z > 255) v.z = -255;
              if (v.z < -255) v.z = 255;
              v.yaw = v.aiCruise.dir === 1 ? Math.PI : 0;
            } else {
              v.x += v.aiCruise.dir * v.aiCruise.speed * dt;
              if (v.x > 95) v.x = 32;
              if (v.x < 32) v.x = 95;
              v.yaw = v.aiCruise.dir === 1 ? -Math.PI / 2 : Math.PI / 2;
            }
          }
          const phase = v.aiCruise ? v.aiCruise.phase : 1.2;
          const waveY = getSeaWaveHeight(v.x, v.z, this.simClock);
          v.y = -0.14 + waveY;
          rootObj.position.set(v.x, v.y, v.z);
          rootObj.rotation.y = v.yaw;
          v.tiltNode.rotation.z = Math.sin(this.simClock * 1.7 + phase) * 0.045;
          v.tiltNode.rotation.x = Math.cos(this.simClock * 1.3 + phase) * 0.025;
        }
      } else if (v.kind === 'helicopter' && v !== this.activeVehicle) {
        const heliRig = v.rig as HelicopterRig;
        heliRig.mainRotor.rotation.y += dt * 1.4;
      }

      if (v.destroyed) {
        v.respawnTimer -= dt;
        if (v.respawnTimer <= 0) {
          v.destroyed = false;
          v.smoking = false;
          v.hp = v.maxHp;
          v.x = v.homeX;
          v.z = v.homeZ;
          v.yaw = v.homeYaw;
          v.tiltNode.rotation.set(0, 0, 0);
          rootObj.position.set(v.x, v.y, v.z);
          rootObj.rotation.y = v.yaw;
        }
      }
      if (emitSmoke && v.smoking) {
        this.spawnParticle(
          v.x + (Math.random() - 0.5) * 0.6,
          v.y + 0.9,
          v.z + (Math.random() - 0.5) * 0.6,
          0,
          1.8,
          0,
          v.destroyed ? 0x262626 : 0x737373,
          v.destroyed ? 0.42 : 0.25,
          1.1,
          0.95
        );
      }
    }

    if (emitSmoke) {
      for (const c of this.trafficCars) {
        if (c.smoking) {
          this.spawnParticle(
            c.x + (Math.random() - 0.5) * 0.5,
            c.rig.root.position.y + 0.85,
            c.z + (Math.random() - 0.5) * 0.5,
            0,
            1.7,
            0,
            c.destroyed ? 0x1f2937 : 0x6b7280,
            c.destroyed ? 0.42 : 0.24,
            1.05,
            0.9
          );
        }
      }
      for (const u of this.policeCars) {
        if (u.active && u.smoking) {
          this.spawnParticle(
            u.x + (Math.random() - 0.5) * 0.5,
            u.rig.root.position.y + 0.85,
            u.z + (Math.random() - 0.5) * 0.5,
            0,
            1.7,
            0,
            u.destroyed ? 0x1f2937 : 0x6b7280,
            u.destroyed ? 0.42 : 0.24,
            1.05,
            0.9
          );
        }
      }
    }
  }

  private updateTraffic(dt: number): void {
    for (let i = 0; i < this.trafficCars.length; i++) {
      const c = this.trafficCars[i];

      if (c.destroyed || c.hijacked) {
        c.respawnTimer -= dt;
        if (c.respawnTimer <= 0) {
          c.destroyed = false;
          c.hijacked = false;
          c.smoking = false;
          c.hp = 2;
          c.stunTimer = 0;
          c.x = c.laneCoord;
          c.z = c.dir === 1 ? -250 : 250;
          c.currentSpeed = c.cruiseSpeed;
          c.rig.root.visible = true;
          if (c.rig.bodyMat) c.rig.bodyMat.color.setHex(c.baseColor);
        }
        continue;
      }

      if (c.stunTimer > 0) {
        c.stunTimer = Math.max(0, c.stunTimer - dt);
        c.vx *= Math.exp(-3.5 * dt);
        c.vz *= Math.exp(-2.2 * dt);
        c.x += c.vx * dt;
        c.z += c.vz * dt;
      } else {
        let minAheadGap = 999;
        let aheadSpeed = c.cruiseSpeed;

        for (let j = 0; j < this.trafficCars.length; j++) {
          if (i === j) continue;
          const other = this.trafficCars[j];
          if (other.destroyed || other.hijacked) continue;
          if (Math.abs(other.x - c.x) > 2.3) continue;
          const forwardDist = (other.z - c.z) * c.dir;
          if (forwardDist > 0 && forwardDist < minAheadGap) {
            minAheadGap = forwardDist;
            aheadSpeed = Math.max(0, other.currentSpeed);
          }
        }

        if (this.started && !this.player.dead) {
          const inLandVehicle =
            this.activeVehicle &&
            this.activeVehicle.kind !== 'helicopter' &&
            this.activeVehicle.kind !== 'boat';
          if (inLandVehicle) {
            if (Math.abs(this.player.x - c.x) < 2.35) {
              const pDist = (this.player.z - c.z) * c.dir;
              if (pDist > 0 && pDist < minAheadGap) {
                minAheadGap = pDist;
                aheadSpeed = Math.max(0, this.player.vz * c.dir);
              }
            }
          } else if (!this.activeVehicle && !this.player.isSwimming && this.player.jump < 1.2) {
            // Stop firmly in front when the player stands ahead in the car's lane
            if (Math.abs(this.player.x - c.x) < 2.25) {
              const pDist = (this.player.z - c.z) * c.dir;
              if (pDist > -0.6 && pDist < 20.0 && pDist < minAheadGap) {
                minAheadGap = Math.max(0, pDist);
                aheadSpeed = 0;
              }
            }
          }
        }

        let desiredSpeed = c.cruiseSpeed;
        if (minAheadGap < 5.4) {
          desiredSpeed = 0;
        } else if (minAheadGap < 16.0) {
          const t = (minAheadGap - 5.4) / 10.6;
          desiredSpeed = THREE.MathUtils.lerp(
            Math.min(aheadSpeed, c.cruiseSpeed * 0.35),
            c.cruiseSpeed,
            t
          );
        }

        const brakeDamp = desiredSpeed < c.currentSpeed ? 11.5 : 4.8;
        c.currentSpeed = THREE.MathUtils.damp(c.currentSpeed, desiredSpeed, brakeDamp, dt);
        const latErr = c.laneCoord - c.x;
        c.vx = THREE.MathUtils.clamp(latErr * 2.5, -3, 3);
        c.vz = c.dir * c.currentSpeed;
        c.x += c.vx * dt;
        c.z += c.vz * dt;
      }

      if (c.z > 258) {
        if (this.isLaneSlotClear(-258, c.laneCoord, i)) {
          c.z = -258;
          c.x = c.laneCoord;
        } else {
          c.z = 258;
          c.currentSpeed = 0;
        }
      } else if (c.z < -258) {
        if (this.isLaneSlotClear(258, c.laneCoord, i)) {
          c.z = 258;
          c.x = c.laneCoord;
        } else {
          c.z = -258;
          c.currentSpeed = 0;
        }
      }

      const targetYaw = c.dir === 1 ? Math.PI : 0;
      c.yaw = THREE.MathUtils.damp(c.yaw, targetYaw, 6, dt);
      const bridgeLift = c.z >= 14 && c.z <= 46 ? 0.1 : 0;
      c.rig.root.position.set(c.x, bridgeLift, c.z);
      c.rig.root.rotation.y = c.yaw;

      const wheelRoll = Math.hypot(c.vx, c.vz) * dt * 2.4;
      for (const wheel of c.rig.wheels) {
        wheel.rotation.x -= wheelRoll;
      }
    }

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < this.trafficCars.length; i++) {
        if (this.trafficCars[i].destroyed || this.trafficCars[i].hijacked) continue;
        for (let j = i + 1; j < this.trafficCars.length; j++) {
          if (this.trafficCars[j].destroyed || this.trafficCars[j].hijacked) continue;
          this.separateTwoCarTransforms(this.trafficCars[i], this.trafficCars[j]);
        }
      }
    }
  }

  private updatePolicePursuit(dt: number): void {
    if (this.wantedLevel <= 0) return;

    let nearestDist = 999;

    // 1. On-Foot Police Officers (1★, 2★ primary force — escapable on foot/bike/car!)
    const officerSpeed = this.wantedLevel === 1 ? 5.6 : this.wantedLevel === 2 ? 6.8 : 7.4;
    for (let i = 0; i < this.policeOfficers.length; i++) {
      const o = this.policeOfficers[i];
      if (!o.active) continue;

      if (o.hitCooldown > 0) o.hitCooldown = Math.max(0, o.hitCooldown - dt);
      if (o.shootCooldown > 0) o.shootCooldown = Math.max(0, o.shootCooldown - dt);

      let targetX = this.player.x;
      let targetZ = this.player.z;
      const officerNorth = o.z < RIVER_MIN_Z;
      const officerSouth = o.z > RIVER_MAX_Z;
      const playerNorth = this.player.z < RIVER_MIN_Z;
      const playerSouth = this.player.z > RIVER_MAX_Z;

      if ((officerNorth && playerSouth) || (officerSouth && playerNorth)) {
        targetX = Math.abs(o.x - -68) < Math.abs(o.x) ? -68 : 0;
        targetZ = 30;
      }

      const dx = targetX - o.x;
      const dz = targetZ - o.z;
      const distToPlayer = Math.hypot(this.player.x - o.x, this.player.z - o.z);
      if (distToPlayer < nearestDist) nearestDist = distToPlayer;

      if (distToPlayer > 1.15) {
        const len = Math.hypot(dx, dz) || 1;
        const prevX = o.x;
        const prevZ = o.z;
        o.x += (dx / len) * officerSpeed * dt;
        o.z += (dz / len) * officerSpeed * dt;
        this.clampEntityStaticWorld(o, 0.45);
        // Slide tangentially around building corners if blocked
        if (Math.hypot(o.x - prevX, o.z - prevZ) < officerSpeed * dt * 0.35) {
          const tx = -dz / len;
          const tz = dx / len;
          const sign = i % 2 === 0 ? 1 : -1;
          o.x += tx * sign * officerSpeed * dt * 0.9;
          o.z += tz * sign * officerSpeed * dt * 0.9;
          this.clampEntityStaticWorld(o, 0.45);
        }
        o.yaw = Math.atan2(-(o.x - prevX || dx), -(o.z - prevZ || dz));
        o.phase += dt * 12.0;
      }

      // Armed officers fire dodgable pistol rounds at Wanted 2★+
      if (
        this.wantedLevel >= 2 &&
        !this.player.dead &&
        o.shootCooldown <= 0 &&
        distToPlayer > 3.2 &&
        distToPlayer < 32
      ) {
        o.shootCooldown = Math.max(1.5, 2.75 - this.wantedLevel * 0.22);
        const spreadX = (Math.random() - 0.5) * 2.2;
        const spreadZ = (Math.random() - 0.5) * 2.2;
        const pH = this.activeVehicle?.kind === 'helicopter' ? this.player.heliY + 1.0 : 1.15;
        this.spawnTracer(
          o.x,
          1.35,
          o.z,
          this.player.x + spreadX,
          pH,
          this.player.z + spreadZ
        );
        this.audio.playGunshot(false);

        const moveSpd = Math.hypot(this.player.vx, this.player.vz);
        const hitChance = moveSpd > 6 ? 0.22 : moveSpd > 2 ? 0.4 : 0.65;
        if (this.player.invuln <= 0 && Math.random() < hitChance) {
          const dmg = this.activeVehicle ? 4 : 7;
          this.player.hp = Math.max(0, this.player.hp - dmg);
          this.player.lastHit = this.simClock;
          this.damagePulse = 0.55;
          if (this.player.hp <= 0) {
            this.triggerPlayerDeath('Neutralized by coastal police gunfire');
          }
        }
      }

      if (
        !this.activeVehicle &&
        !this.player.dead &&
        distToPlayer < 1.35 &&
        o.hitCooldown <= 0 &&
        this.player.jump < 1.0
      ) {
        o.hitCooldown = 1.15;
        this.player.hp = Math.max(0, this.player.hp - 12);
        this.player.lastHit = this.simClock;
        this.damagePulse = 0.65;
        this.audio.playHit();
        const pushLen = distToPlayer || 1;
        this.player.kvx = ((this.player.x - o.x) / pushLen) * 4.5;
        this.player.kvz = ((this.player.z - o.z) / pushLen) * 4.5;
        if (this.player.hp <= 0) {
          this.triggerPlayerDeath('Apprehended by coastal police officers');
        }
      }

      const lift = o.z >= 14 && o.z <= 46 ? 0.1 : 0;
      o.rig.root.position.set(o.x, lift, o.z);
      o.rig.root.rotation.y = o.yaw;
      animateHumanRig(o.rig, o.phase, 1.0, true, 0, 0);
    }

    // 2. Police Cruisers (only at 3★, 4★, 5★!)
    const flashRed = Math.floor(this.simClock * 7.5) % 2 === 0;
    const chaseSpeed = 12.5 + this.wantedLevel * 1.4;

    for (let i = 0; i < this.policeCars.length; i++) {
      const u = this.policeCars[i];
      if (!u.active) continue;

      if (u.destroyed) {
        u.respawnTimer -= dt;
        if (u.respawnTimer <= 0 && this.wantedLevel >= 3) {
          this.spawnPoliceCarNearPlayer(u, i);
        }
        continue;
      }

      if (u.ramCooldown > 0) u.ramCooldown = Math.max(0, u.ramCooldown - dt);

      if (u.rig.redBeaconMat && u.rig.blueBeaconMat) {
        u.rig.redBeaconMat.emissiveIntensity = flashRed ? 2.6 : 0.25;
        u.rig.blueBeaconMat.emissiveIntensity = flashRed ? 0.25 : 2.6;
      }

      let targetX = this.player.x;
      let targetZ = this.player.z;

      const unitNorth = u.z < RIVER_MIN_Z;
      const unitSouth = u.z > RIVER_MAX_Z;
      const playerNorth = this.player.z < RIVER_MIN_Z;
      const playerSouth = this.player.z > RIVER_MAX_Z;

      if ((unitNorth && playerSouth) || (unitSouth && playerNorth)) {
        targetX = Math.abs(u.x - -68) < Math.abs(u.x) ? -68 : 0;
        targetZ = 30;
      } else {
        const angleSpread = (i - 2) * 0.42;
        targetX += Math.sin(angleSpread) * 2.2;
        targetZ += Math.cos(angleSpread) * 2.2;
      }

      const dx = targetX - u.x;
      const dz = targetZ - u.z;
      const distToPlayer = Math.hypot(this.player.x - u.x, this.player.z - u.z);
      if (distToPlayer < nearestDist) nearestDist = distToPlayer;

      const desiredYaw = Math.atan2(-dx, -dz);
      const yawDiff = wrapAngleDiff(desiredYaw, u.yaw);
      u.yaw += yawDiff * (1 - Math.exp(-4.2 * dt));

      const targetSpeed = distToPlayer < 4.5 ? chaseSpeed * 0.55 : chaseSpeed;
      u.speed = THREE.MathUtils.damp(u.speed, targetSpeed, 4.5, dt);

      const fwdX = -Math.sin(u.yaw);
      const fwdZ = -Math.cos(u.yaw);
      const prevX = u.x;
      const prevZ = u.z;
      u.vx = fwdX * u.speed;
      u.vz = fwdZ * u.speed;
      u.x += u.vx * dt;
      u.z += u.vz * dt;

      this.clampEntityStaticWorld(u, 1.15);
      // Slide around building edges if blocked while chasing
      if (distToPlayer > 4 && Math.hypot(u.x - prevX, u.z - prevZ) < u.speed * dt * 0.35) {
        const sideSign = i % 2 === 0 ? 1 : -1;
        u.yaw += sideSign * 1.8 * dt;
        u.x += -Math.sin(u.yaw) * 4.5 * dt;
        u.z += -Math.cos(u.yaw) * 4.5 * dt;
        this.clampEntityStaticWorld(u, 1.15);
      }

      const bridgeLift = u.z >= 14 && u.z <= 46 ? 0.1 : 0;
      u.rig.root.position.set(u.x, bridgeLift, u.z);
      u.rig.root.rotation.y = u.yaw;

      for (const wheel of u.rig.wheels) {
        wheel.rotation.x -= u.speed * dt * 2.4;
      }
    }

    for (let i = 0; i < this.policeCars.length; i++) {
      const u = this.policeCars[i];
      if (!u.active || u.destroyed) continue;
      for (let j = i + 1; j < this.policeCars.length; j++) {
        if (this.policeCars[j].active && !this.policeCars[j].destroyed) {
          this.separateTwoCarTransforms(u, this.policeCars[j]);
        }
      }
      for (let t = 0; t < this.trafficCars.length; t++) {
        if (!this.trafficCars[t].destroyed && !this.trafficCars[t].hijacked) {
          this.separateTwoCarTransforms(u, this.trafficCars[t]);
        }
      }
    }

    // 3. 5-Star Tactical Police Helicopter orbiting player
    if (this.policeHeli) {
      if (this.wantedLevel === 5 && !this.policeHeli.destroyed) {
        if (!this.policeHeli.active) {
          this.policeHeli.active = true;
          this.policeHeli.rig.root.visible = true;
          this.policeHeli.x = this.player.x + 28;
          this.policeHeli.z = this.player.z - 28;
          this.policeHeli.y = 22;
        }
        const ph = this.policeHeli;
        ph.orbitAngle += dt * 0.45;
        const desiredX = this.player.x + Math.cos(ph.orbitAngle) * 24;
        const desiredZ = this.player.z + Math.sin(ph.orbitAngle) * 24;
        const desiredY = (this.activeVehicle?.kind === 'helicopter' ? this.player.heliY : 0) + 21;
        ph.x = THREE.MathUtils.damp(ph.x, desiredX, 2.2, dt);
        ph.z = THREE.MathUtils.damp(ph.z, desiredZ, 2.2, dt);
        ph.y = THREE.MathUtils.damp(ph.y, desiredY, 2.2, dt);
        ph.yaw = Math.atan2(-(this.player.x - ph.x), -(this.player.z - ph.z));

        ph.rig.root.position.set(ph.x, ph.y, ph.z);
        ph.rig.root.rotation.y = ph.yaw;
        ph.rig.mainRotor.rotation.y += dt * 26;
        ph.rig.tailRotor.rotation.x += dt * 38;
        ph.rig.shadow.position.y = -ph.y + 0.04;
        ph.rig.redBeaconMat.emissiveIntensity = flashRed ? 3.0 : 0.25;
        ph.rig.blueBeaconMat.emissiveIntensity = flashRed ? 0.25 : 3.0;
        ph.rig.searchBeam.rotation.z = Math.sin(this.simClock * 1.4) * 0.16;

        ph.shootCooldown -= dt;
        if (ph.shootCooldown <= 0 && !this.player.dead) {
          ph.shootCooldown = 2.4;
          const pH = this.activeVehicle?.kind === 'helicopter' ? this.player.heliY + 1.0 : 1.1;
          this.spawnTracer(
            ph.x,
            ph.y - 0.5,
            ph.z,
            this.player.x + (Math.random() - 0.5) * 3.0,
            pH,
            this.player.z + (Math.random() - 0.5) * 3.0
          );
          this.audio.playGunshot(true);
          const moveSpd = Math.hypot(this.player.vx, this.player.vz);
          if (this.player.invuln <= 0 && moveSpd < 13 && Math.random() < 0.45) {
            this.player.hp = Math.max(0, this.player.hp - 6);
            this.player.lastHit = this.simClock;
            this.damagePulse = 0.55;
            if (this.player.hp <= 0) {
              this.triggerPlayerDeath('Neutralized by tactical police helicopter');
            }
          }
        }
      } else if (this.policeHeli.active) {
        this.policeHeli.active = false;
        this.policeHeli.rig.root.visible = false;
      }
    }

    // Fast "daily escape" cooldown for 1★–2★ vs longer evasion for 3★–5★
    if (!this.player.dead) {
      const evadeRange = this.wantedLevel <= 2 ? 48 : 92;
      const evadeDuration = this.wantedLevel === 1 ? 6.0 : this.wantedLevel === 2 ? 8.0 : 12.0;

      if (nearestDist > evadeRange) {
        this.wantedCooling = true;
        this.evadeTimer += dt;
        if (this.evadeTimer >= evadeDuration) {
          const prevStars = this.wantedLevel;
          this.clearWantedLevel();
          this.addCash(prevStars * 150);
          if (this.activeMissionIdx === null) {
            this.missionTitle = 'Pursuit Evaded';
            this.missionSubtitle = `Escaped police · +$${prevStars * 150} street rep bonus`;
          }
        }
      } else {
        this.wantedCooling = false;
        this.evadeTimer = Math.max(0, this.evadeTimer - dt * 0.8);
      }
    }
  }

  private clampEntityStaticWorld(
    entity: { x: number; z: number; vx?: number; vz?: number },
    pad: number,
    allowSea = false
  ): void {
    const onJettyWalkway = allowSea && Math.abs(entity.z - -14) < 2.3;
    const maxLandX = allowSea ? 220 : onJettyWalkway ? 34.2 : 29.0;
    entity.x = THREE.MathUtils.clamp(entity.x, -124, maxLandX);
    entity.z = THREE.MathUtils.clamp(entity.z, -260, 260);

    const onCoastalBridge = Math.abs(entity.x) < 7.8;
    const onHeritageBridge = Math.abs(entity.x - -68) < 7.8;
    if (!onCoastalBridge && !onHeritageBridge && entity.x <= 28.5) {
      if (entity.z > RIVER_MIN_Z - pad && entity.z < 30) {
        entity.z = RIVER_MIN_Z - pad;
        if (entity.vz !== undefined) entity.vz = 0;
      } else if (entity.z < RIVER_MAX_Z + pad && entity.z >= 30) {
        entity.z = RIVER_MAX_Z + pad;
        if (entity.vz !== undefined) entity.vz = 0;
      }
    }

    for (let i = 0; i < this.buildingColliders.length; i++) {
      const b = this.buildingColliders[i];
      const dx = entity.x - b.x;
      const dz = entity.z - b.z;
      const ox = b.halfW + pad - Math.abs(dx);
      const oz = b.halfD + pad - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        if (ox < oz) {
          entity.x += dx >= 0 ? ox : -ox;
          if (entity.vx !== undefined) entity.vx = 0;
        } else {
          entity.z += dz >= 0 ? oz : -oz;
          if (entity.vz !== undefined) entity.vz = 0;
        }
      }
    }

    for (let i = 0; i < this.trunkColliders.length; i++) {
      const t = this.trunkColliders[i];
      const minDist = t.radius + pad;
      const dx = entity.x - t.x;
      const dz = entity.z - t.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > 0.00001 && dSq < minDist * minDist) {
        const dist = Math.sqrt(dSq);
        const pen = minDist - dist;
        entity.x += (dx / dist) * pen;
        entity.z += (dz / dist) * pen;
      }
    }
  }

  private isLaneSlotClear(z: number, laneX: number, ignoreIdx: number): boolean {
    for (let j = 0; j < this.trafficCars.length; j++) {
      if (j === ignoreIdx) continue;
      const other = this.trafficCars[j];
      if (other.destroyed || other.hijacked) continue;
      if (Math.abs(other.x - laneX) < 2.5 && Math.abs(other.z - z) < 9.0) {
        return false;
      }
    }
    return true;
  }

  private separateTwoCarTransforms(
    a: { x: number; z: number; yaw: number; rig: CarRig },
    b: { x: number; z: number; yaw: number; rig: CarRig }
  ): void {
    const r = 0.98;
    const minDist = r * 2;
    const minDistSq = minDist * minDist;

    const axFwd = -Math.sin(a.yaw) * 0.92;
    const azFwd = -Math.cos(a.yaw) * 0.92;
    const bxFwd = -Math.sin(b.yaw) * 0.92;
    const bzFwd = -Math.cos(b.yaw) * 0.92;

    for (const sa of [-1, 1]) {
      const cax = a.x + axFwd * sa;
      const caz = a.z + azFwd * sa;
      for (const sb of [-1, 1]) {
        const cbx = b.x + bxFwd * sb;
        const cbz = b.z + bzFwd * sb;

        const dx = cbx - cax;
        const dz = cbz - caz;
        const dSq = dx * dx + dz * dz;
        if (dSq > 0.00001 && dSq < minDistSq) {
          const dist = Math.sqrt(dSq);
          const overlap = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const nz = dz / dist;
          a.x -= nx * overlap;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.z += nz * overlap;
          a.rig.root.position.set(a.x, a.rig.root.position.y, a.z);
          b.rig.root.position.set(b.x, b.rig.root.position.y, b.z);
        }
      }
    }
  }

  private updatePedestrians(dt: number): void {
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (p.alive) {
        p.z += p.dir * p.speed * dt;
        if (p.z > RIVER_MIN_Z - 1 && p.z < 30 && p.dir === 1) p.dir = -1;
        if (p.z < RIVER_MAX_Z + 1 && p.z >= 30 && p.dir === -1) p.dir = 1;
        if (p.z > 245) p.z = -245;
        if (p.z < -245) p.z = 245;
        p.yaw = p.dir === 1 ? Math.PI : 0;
        p.phase += dt * 6.5;
        p.rig.root.position.set(p.x, 0, p.z);
        p.rig.root.rotation.y = p.yaw;
        animateHumanRig(p.rig, p.phase, 0.8, false, 0, 0);
      } else {
        p.kvx *= Math.exp(-3.8 * dt);
        p.kvz *= Math.exp(-3.8 * dt);
        p.x += p.kvx * dt;
        p.z += p.kvz * dt;
        if (p.y > 0 || p.vy > 0) {
          p.y += p.vy * dt;
          p.vy -= 20 * dt;
          if (p.y < 0) {
            p.y = 0;
            p.vy = 0;
          }
        }
        p.fallenAmount = Math.min(1, p.fallenAmount + dt * 5.2);
        p.rig.root.position.set(p.x, p.y, p.z);
        p.rig.root.rotation.y = p.yaw;
        animateHumanRig(p.rig, p.phase, 0, false, 0, p.fallenAmount);

        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.alive = true;
          p.fallenAmount = 0;
          p.y = 0;
          p.vy = 0;
          p.kvx = 0;
          p.kvz = 0;
          p.x = p.laneX;
          let rz = this.player.z + (Math.random() > 0.5 ? 110 : -110);
          if (rz >= 14 && rz <= 46) rz = -55;
          p.z = THREE.MathUtils.clamp(rz, -230, 230);
          p.yaw = p.dir === 1 ? Math.PI : 0;
        }
      }
    }
  }

  private updateIdleShowcaseCamera(dt: number): void {
    const gentleSway = Math.sin(this.simClock * 0.35) * 0.45;
    this._targetDesired.set(-6, 2.2, -72);
    this._camDesired.set(-6 + gentleSway, 4.6, -28);
    this.camPosCurrent.lerp(this._camDesired, 1 - Math.exp(-3.5 * dt));
    this.camTargetCurrent.lerp(this._targetDesired, 1 - Math.exp(-4 * dt));
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camTargetCurrent);
  }

  private triggerPlayerDeath(reason: string): void {
    if (this.player.dead) return;
    this.player.dead = true;
    this.player.hp = 0;
    this.player.deathReason = reason;
    this.damagePulse = 1;
    this.shakeIntensity = 0.55;
    this.setHorn(false);
    this.audio.playHit();
    this.missionTitle = this.wantedLevel > 0 ? 'Busted / Knocked Out' : 'Knocked Out';
    this.missionSubtitle = reason;
  }

  private findNearestParkedVehicle(): {
    parked: WorldVehicle | null;
    traffic: TrafficCar | null;
  } {
    let best: WorldVehicle | null = null;
    let bestDist = 8.2;
    for (let i = 0; i < this.worldVehicles.length; i++) {
      const v = this.worldVehicles[i];
      if (v.destroyed) continue;
      if (v.kind === 'train') {
        const nearPlatform =
          this.player.x >= -106.5 &&
          this.player.x <= -95.5 &&
          this.player.z >= -52 &&
          this.player.z <= 8;
        const dx = Math.abs(this.player.x - v.x);
        const dz = Math.abs(this.player.z - v.z);
        if (dx < (nearPlatform ? 12.5 : 6.0) && dz < 48 && Math.abs(this.dehriTrain?.speed ?? 0) < 19) {
          best = v;
          bestDist = Math.hypot(v.x - this.player.x, v.z - this.player.z);
        }
        continue;
      }
      const maxRange = v.kind === 'boat' ? 7.8 : v.kind === 'helicopter' ? 6.2 : 4.5;
      const d = Math.hypot(v.x - this.player.x, v.z - this.player.z);
      if (d < maxRange && d < bestDist) {
        bestDist = d;
        best = v;
      }
    }
    if (best) return { parked: best, traffic: null };

    let bestTraffic: TrafficCar | null = null;
    let bestTDist = 4.6;
    for (let i = 0; i < this.trafficCars.length; i++) {
      const c = this.trafficCars[i];
      if (c.destroyed || c.hijacked) continue;
      if (Math.hypot(c.vx, c.vz) > 7.5) continue;
      const d = Math.hypot(c.x - this.player.x, c.z - this.player.z);
      if (d < bestTDist) {
        bestTDist = d;
        bestTraffic = c;
      }
    }
    return { parked: null, traffic: bestTraffic };
  }

  private updateSimulation(dt: number): void {
    if (this.manualLookCooldown > 0) {
      this.manualLookCooldown = Math.max(0, this.manualLookCooldown - dt);
    }
    if (this.aimTimer > 0) this.aimTimer = Math.max(0, this.aimTimer - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);

    if (this.player.dead) {
      this.driftingNow = false;
      this.audio.setDriftScreech(false);
      this.player.kvx *= Math.exp(-4.0 * dt);
      this.player.kvz *= Math.exp(-4.0 * dt);
      this.player.x += this.player.kvx * dt;
      this.player.z += this.player.kvz * dt;
      if (this.player.jump > 0 || this.player.vy > 0) {
        this.player.jump += this.player.vy * dt;
        this.player.vy -= 21 * dt;
        if (this.player.jump < 0) {
          this.player.jump = 0;
          this.player.vy = 0;
        }
      }
      this.player.fallenAmount = Math.min(1, this.player.fallenAmount + dt * 4.8);
      this.damagePulse = Math.max(0.28, this.damagePulse - dt * 1.1);
      this.currentSpeedKmh = 0;

      if (this.playerRig && !this.activeVehicle) {
        this.playerRig.root.visible = true;
        this.playerRig.pistolGroup.visible = false;
        this.playerRig.smgGroup.visible = false;
        this.playerRig.root.position.set(this.player.x, 0, this.player.z);
        this.playerRig.root.rotation.y = this.player.yaw;
        animateHumanRig(this.playerRig, 0, 0, false, this.player.jump, this.player.fallenAmount);
      }

      this.updateFollowCamera(dt, 0);
      this.audio.updateAmbience(null, 0, 26, this.simClock, 0, 999, 999, 0, 'sedan');
      return;
    }

    // Check nearby parked or stopped traffic vehicle when on foot
    if (this.activeVehicle) {
      this.nearbyVehicle = null;
      this.nearbyTrafficCar = null;
    } else {
      const found = this.findNearestParkedVehicle();
      this.nearbyVehicle = found.parked;
      this.nearbyTrafficCar = found.traffic;
    }

    // Handle Enter / Hijack / Exit Vehicle (E key or HUD button)
    if (this.input.toggleCarRequested) {
      this.input.toggleCarRequested = false;
      if (this.activeVehicle) {
        const v = this.activeVehicle;
        v.tiltNode.rotation.z = 0;
        v.tiltNode.rotation.x = 0;
        v.tiltNode.rotation.y = 0;
        this.activeVehicle = null;
        this.driftingNow = false;
        this.audio.setDriftScreech(false);
        this.setHorn(false);
        this.player.vx = 0;
        this.player.vz = 0;
        this.player.carSpeed = 0;
        this.player.carRoll = 0;
        this.player.carPitch = 0;
        this.player.heliVy = 0;

        if (v.kind === 'boat') {
          if (v.x < 42 && Math.abs(v.z - -14) < 10) {
            this.player.x = 32.2;
            this.player.z = -14;
            this.player.isSwimming = false;
          } else {
            this.player.x = THREE.MathUtils.clamp(v.x - Math.cos(v.yaw) * 3.0, 30.2, 215);
            this.player.z = v.z + Math.sin(v.yaw) * 3.0;
            this.player.isSwimming = true;
          }
        } else if (v.kind === 'helicopter') {
          if (this.player.x > 29) {
            v.x = v.homeX;
            v.z = v.homeZ;
            v.y = 0.17;
            v.yaw = v.homeYaw;
            (v.rig as HelicopterRig).root.position.set(v.x, v.y, v.z);
            (v.rig as HelicopterRig).root.rotation.y = v.yaw;
            this.player.x = 17.5;
            this.player.z = -34;
            this.player.heliY = 0;
            this.player.jump = 0;
          } else {
            v.y = Math.abs(v.x - 21) < 5.5 && Math.abs(v.z - -34) < 5.5 ? 0.17 : 0;
            (v.rig as HelicopterRig).root.position.set(v.x, v.y, v.z);
            this.player.heliY = 0;
            this.player.jump = 0;
            this.player.x = v.x - Math.cos(v.yaw) * 2.2;
            this.player.z = v.z + Math.sin(v.yaw) * 2.2;
          }
        } else if (v.kind === 'train') {
          this.player.x = -102.2;
          this.player.z = THREE.MathUtils.clamp(v.z - 8, -220, 220);
        } else {
          this.player.x = v.x - Math.cos(v.yaw) * 1.75;
          this.player.z = v.z + Math.sin(v.yaw) * 1.75;
        }

        if (this.playerRig) {
          const canHold = !this.player.isSwimming;
          this.playerRig.pistolGroup.visible = this.equippedWeapon === 'pistol' && canHold;
          this.playerRig.smgGroup.visible = this.equippedWeapon === 'smg' && canHold;
        }
        this.audio.playCarDoor();
        if (this.wantedLevel === 0 && this.activeMissionIdx === null) {
          this.missionTitle = 'Coastal Boulevard';
          this.missionSubtitle = 'Drive cars/bikes, ride the Dehri Express, or open Phone (P) for jobs';
        }
      } else if (this.nearbyTrafficCar && this.textures) {
        const tc = this.nearbyTrafficCar;
        tc.hijacked = true;
        tc.respawnTimer = 28;
        tc.rig.root.visible = false;
        this.nearbyTrafficCar = null;

        const carRig = createCarModel(
          tc.baseColor,
          this.textures.contactShadow,
          !this.isSoftwareGl,
          false,
          this.textures.lightPool
        );
        if (carRig.lightMats) for (const lm of carRig.lightMats) this.neonMats.push(lm);
        if (carRig.headlightBeamMat) this.headlightBeamMats.push(carRig.headlightBeamMat);
        if (carRig.headlightBeamMesh) this.headlightBeamMeshes.push(carRig.headlightBeamMesh);
        carRig.root.position.set(tc.x, 0, tc.z);
        carRig.root.rotation.y = tc.yaw;
        this.scene.add(carRig.root);

        const stolen: WorldVehicle = {
          id: this.hijackedVehicleId++,
          kind: 'supercar',
          label: 'Hijacked Coastal Sedan',
          rig: carRig,
          tiltNode: carRig.chassis,
          x: tc.x,
          z: tc.z,
          y: 0,
          homeX: tc.x,
          homeZ: tc.z,
          homeYaw: tc.yaw,
          yaw: tc.yaw,
          maxSpeed: 19.5,
          turnRate: 2.35,
          hp: 3,
          maxHp: 3,
          smoking: false,
          destroyed: false,
          respawnTimer: 0,
        };
        this.worldVehicles.push(stolen);
        this.activeVehicle = stolen;
        this.player.x = stolen.x;
        this.player.z = stolen.z;
        this.player.yaw = stolen.yaw;
        this.player.vx = 0;
        this.player.vz = 0;
        this.player.carSpeed = 0;
        this.player.isSwimming = false;
        this.camYawTarget = -stolen.yaw;
        this.manualLookCooldown = 0;
        if (this.playerRig) {
          this.playerRig.pistolGroup.visible = false;
          this.playerRig.smgGroup.visible = false;
        }
        this.audio.playCarDoor();
        this.registerCrime(1);
      } else if (this.nearbyVehicle) {
        const v = this.nearbyVehicle;
        this.activeVehicle = v;
        this.nearbyVehicle = null;
        this.player.x = v.x;
        this.player.z = v.z;
        this.player.yaw = v.yaw;
        this.player.vx = 0;
        this.player.vz = 0;
        this.player.carSpeed = 0;
        this.player.isSwimming = false;
        this.player.heliY = v.kind === 'helicopter' ? v.y : 0;
        this.player.heliVy = 0;
        this.player.jump = 0;
        this.player.vy = 0;
        this.camYawTarget = -v.yaw;
        this.manualLookCooldown = 0;
        if (this.playerRig) {
          this.playerRig.pistolGroup.visible = false;
          this.playerRig.smgGroup.visible = false;
        }
        this.audio.playCarDoor();
        if (this.wantedLevel === 0 && this.activeMissionIdx === null) {
          this.missionTitle = v.label;
          if (v.kind === 'helicopter') {
            this.missionSubtitle = 'UP / Space lift off · Accel / Back fly · Left / Right steer';
          } else if (v.kind === 'boat') {
            this.missionSubtitle = 'Sail across the Arabian Sea · Accel / Back · Steer Left / Right';
          } else if (v.kind === 'train') {
            this.missionSubtitle = 'Drive Dehri Express along rails · Accel / Back · Horn (H)';
          } else {
            this.missionSubtitle = 'Accel / Back pedals · Steer · Space Drift · Horn (H)';
          }
        }
      }
    }

    if (this.input.jumpRequested) {
      this.input.jumpRequested = false;
      if (!this.activeVehicle && this.player.jump === 0) {
        if (!this.player.isSwimming || this.player.x < 35.5) {
          this.player.jump = 0.01;
          this.player.vy = 7.5;
          this.audio.playJump();
        }
      }
    }

    const kbX =
      (this.keys['d'] || this.keys['arrowright'] ? 1 : 0) -
      (this.keys['a'] || this.keys['arrowleft'] ? 1 : 0);
    const kbY =
      (this.keys['s'] || this.keys['arrowdown'] ? 1 : 0) -
      (this.keys['w'] || this.keys['arrowup'] ? 1 : 0);

    const isRunning = this.input.running && !this.activeVehicle;
    const maxSpeed = this.activeVehicle
      ? this.activeVehicle.maxSpeed
      : this.player.isSwimming
      ? isRunning
        ? 7.6
        : 5.2
      : isRunning
      ? 8.4
      : 4.3;

    if (this.activeVehicle) {
      const v = this.activeVehicle;
      const throttleVal = THREE.MathUtils.clamp(
        this.input.driveThrottle - this.input.driveBrake + -kbY - this.input.joyY,
        -1,
        1
      );
      const steerInput = THREE.MathUtils.clamp(
        -this.input.driveSteer - kbX - this.input.joyX,
        -1,
        1
      );

      if (v.kind === 'helicopter') {
        this.driftingNow = false;
        this.audio.setDriftScreech(false);
        const kbClimb =
          (this.keys[' '] || this.keys['q'] ? 1 : 0) - (this.keys['shift'] || this.keys['z'] ? 1 : 0);
        let climbInput = THREE.MathUtils.clamp(this.input.heliClimb + kbClimb, -1, 1);

        // Easy takeoff assist: holding Accel on pad automatically lifts gently off the ground
        if (climbInput === 0 && throttleVal > 0.25 && this.player.heliY < 1.8) {
          climbInput = 0.75;
        }

        const targetVy = climbInput * 11.5;
        this.player.heliVy = THREE.MathUtils.damp(this.player.heliVy, targetVy, 5.5, dt);
        this.player.heliY = THREE.MathUtils.clamp(this.player.heliY + this.player.heliVy * dt, 0.17, 65);

        // Allow yaw steering even while hovering in place
        if (Math.abs(steerInput) > 0.05) {
          this.player.yaw += steerInput * v.turnRate * dt;
        }

        const airMoveFactor = this.player.heliY > 0.35 ? 1.0 : 0.25;
        const targetSpeed = throttleVal * v.maxSpeed * airMoveFactor;
        this.player.carSpeed = THREE.MathUtils.damp(this.player.carSpeed, targetSpeed, 2.8, dt);

        const fwdX = -Math.sin(this.player.yaw);
        const fwdZ = -Math.cos(this.player.yaw);
        this.player.vx = fwdX * this.player.carSpeed;
        this.player.vz = fwdZ * this.player.carSpeed;

        const targetRoll = steerInput * 0.22;
        const targetPitch = -(this.player.carSpeed / v.maxSpeed) * 0.22;
        this.player.carRoll = THREE.MathUtils.damp(this.player.carRoll, targetRoll, 7, dt);
        this.player.carPitch = THREE.MathUtils.damp(this.player.carPitch, targetPitch, 7, dt);
      } else if (v.kind === 'train') {
        this.driftingNow = false;
        this.audio.setDriftScreech(false);
        const reverseCap = 14.0;
        const targetSpeed =
          throttleVal >= 0 ? throttleVal * v.maxSpeed : throttleVal * reverseCap;
        const rate =
          throttleVal < -0.05 || this.player.carSpeed * targetSpeed < -0.1
            ? 10.5
            : Math.abs(throttleVal) > 0.05
              ? 4.8
              : 2.2;
        this.player.carSpeed = approachValue(this.player.carSpeed, targetSpeed, rate * dt);
        const fwdZ = -Math.cos(this.player.yaw);
        this.player.vx = 0;
        this.player.vz = fwdZ * this.player.carSpeed;
        this.player.carRoll = 0;
        this.player.carPitch = 0;
      } else {
        const driftHeld =
          (this.input.drifting || Boolean(this.keys[' '])) && v.kind !== 'boat';
        const isActivelyDrifting =
          driftHeld && Math.abs(this.player.carSpeed) > 6.5 && Math.abs(steerInput) > 0.15;
        this.driftingNow = isActivelyDrifting;
        this.audio.setDriftScreech(
          isActivelyDrifting,
          THREE.MathUtils.clamp(Math.abs(this.player.carSpeed) / v.maxSpeed, 0.4, 1.2)
        );

        // Progressive rate-limited acceleration so cars & bikes build speed smoothly
        const reverseCap = v.kind === 'boat' ? 8.5 : 10.0;
        const targetSpeed =
          throttleVal >= 0
            ? throttleVal * v.maxSpeed * (isActivelyDrifting ? 0.9 : 1)
            : throttleVal * reverseCap;
        const gasRate = v.kind === 'supercar' ? 5.8 : v.kind === 'boat' ? 5.0 : 5.4;
        const coastRate = v.kind === 'supercar' ? 3.6 : v.kind === 'boat' ? 3.2 : 3.4;
        const brakeRate = v.kind === 'supercar' ? 13.5 : v.kind === 'boat' ? 11.0 : 13.0;
        const isBraking =
          throttleVal < -0.05 || this.player.carSpeed * targetSpeed < -0.1;
        const rate = isBraking
          ? brakeRate
          : Math.abs(throttleVal) > 0.05
          ? gasRate
          : coastRate;
        this.player.carSpeed = approachValue(this.player.carSpeed, targetSpeed, rate * dt);

        const speedFactor = THREE.MathUtils.clamp(Math.abs(this.player.carSpeed) / 5.5, 0.25, 1.0);
        const reverseFlip = this.player.carSpeed < -0.6 ? -1 : 1;
        const canSteer =
          v.kind === 'boat'
            ? Math.abs(this.player.carSpeed) > 0.15
            : Math.abs(this.player.carSpeed) > 0.35;
        const driftTurnBoost = isActivelyDrifting ? 1.48 : 1.0;
        if (Math.abs(steerInput) > 0.05 && canSteer) {
          this.player.yaw +=
            steerInput * v.turnRate * driftTurnBoost * speedFactor * reverseFlip * dt;
        }

        const fwdX = -Math.sin(this.player.yaw);
        const fwdZ = -Math.cos(this.player.yaw);
        this.player.vx = fwdX * this.player.carSpeed;
        this.player.vz = fwdZ * this.player.carSpeed;

        const rollSign = v.kind === 'bike' ? 0.32 : v.kind === 'boat' ? 0.14 : -0.065;
        const targetRoll =
          steerInput * THREE.MathUtils.clamp(Math.abs(this.player.carSpeed) / v.maxSpeed, 0, 1) * rollSign;
        const targetPitch =
          (this.player.carSpeed - targetSpeed) * (v.kind === 'boat' ? -0.008 : 0.004);
        this.player.carRoll = THREE.MathUtils.damp(this.player.carRoll, targetRoll, 9, dt);
        this.player.carPitch = THREE.MathUtils.damp(this.player.carPitch, targetPitch, 9, dt);

        if (isActivelyDrifting) {
          this.driftSmokeTimer += dt;
          if (this.driftSmokeTimer >= 0.065) {
            this.driftSmokeTimer = 0;
            this.spawnParticle(
              this.player.x - fwdX * 1.1 + (Math.random() - 0.5) * 0.6,
              0.22,
              this.player.z - fwdZ * 1.1 + (Math.random() - 0.5) * 0.6,
              -fwdX * 1.2,
              0.9,
              -fwdZ * 1.2,
              0xdbeafe,
              0.24,
              0.42,
              2.2
            );
          }
        }
      }

      if (this.manualLookCooldown <= 0 && (Math.abs(this.player.carSpeed) > 0.8 || v.kind === 'helicopter')) {
        const chaseYaw = -this.player.yaw;
        const diff = wrapAngleDiff(chaseYaw, this.camYawTarget);
        this.camYawTarget += diff * (1 - Math.exp(-3.6 * dt));
      }
    } else {
      this.driftingNow = false;
      this.audio.setDriftScreech(false);
      let ix = this.input.joyX + kbX;
      let iy = this.input.joyY + kbY;
      let moveLen = Math.hypot(ix, iy);
      if (moveLen > 1) {
        ix /= moveLen;
        iy /= moveLen;
        moveLen = 1;
      }

      let aimLockResult: ReturnType<VexorEngine['resolvePistolAimTarget']> | null = null;
      if ((this.equippedWeapon === 'pistol' || this.equippedWeapon === 'smg') && !this.player.isSwimming) {
        aimLockResult = this.resolvePistolAimTarget();
        this.aimTargetLocked = aimLockResult.locked;
        if (this.fireHeld && this.equippedWeapon === 'smg') {
          this.firePistol();
        }
      } else {
        this.aimTargetLocked = false;
      }

      if (moveLen > 0.08) {
        const f = -iy;
        const side = ix;
        const fx = Math.sin(this.camYaw);
        const fz = -Math.cos(this.camYaw);
        const rx = Math.cos(this.camYaw);
        const rz = Math.sin(this.camYaw);

        const dirX = fx * f + rx * side;
        const dirZ = fz * f + rz * side;

        const velDamp = this.player.isSwimming ? 10.5 : 18.0;
        this.player.vx = THREE.MathUtils.damp(this.player.vx, dirX * maxSpeed, velDamp, dt);
        this.player.vz = THREE.MathUtils.damp(this.player.vz, dirZ * maxSpeed, velDamp, dt);

        let targetYaw = Math.atan2(-dirX, -dirZ);
        if (aimLockResult && (aimLockResult.locked || this.aimTimer > 0)) {
          targetYaw = Math.atan2(
            -(aimLockResult.hitX - this.player.x),
            -(aimLockResult.hitZ - this.player.z)
          );
        }
        const yawDiff = wrapAngleDiff(targetYaw, this.player.yaw);
        this.player.yaw += yawDiff * (1 - Math.exp(-14 * dt));

        const cadence = this.player.isSwimming
          ? isRunning
            ? 8.5
            : 5.8
          : isRunning
          ? 14.5
          : 8.4;
        this.player.walk += dt * cadence * moveLen;
      } else {
        const stopDamp = this.player.isSwimming ? 8.5 : 16.0;
        this.player.vx = THREE.MathUtils.damp(this.player.vx, 0, stopDamp, dt);
        this.player.vz = THREE.MathUtils.damp(this.player.vz, 0, stopDamp, dt);
        if (this.player.isSwimming) {
          // Gentle treading water motion while floating
          this.player.walk += dt * 2.2;
        } else {
          this.player.walk *= Math.pow(0.05, dt);
          if (aimLockResult) {
            const aimYaw = Math.atan2(
              -(aimLockResult.hitX - this.player.x),
              -(aimLockResult.hitZ - this.player.z)
            );
            const yawDiff = wrapAngleDiff(aimYaw, this.player.yaw);
            this.player.yaw += yawDiff * (1 - Math.exp(-13 * dt));
          }
        }
      }
    }

    this.player.kvx *= Math.exp(-5.0 * dt);
    this.player.kvz *= Math.exp(-5.0 * dt);
    this.player.x += (this.player.vx + this.player.kvx) * dt;
    this.player.z += (this.player.vz + this.player.kvz) * dt;

    if (this.player.jump > 0) {
      this.player.jump += this.player.vy * dt;
      this.player.vy -= 21 * dt;
      if (this.player.jump <= 0) {
        this.player.jump = 0;
        this.player.vy = 0;
      }
    }

    if (this.player.invuln > 0) {
      this.player.invuln = Math.max(0, this.player.invuln - dt);
    }

    if (this.activeVehicle?.kind === 'helicopter') {
      // Free aerial bounds across entire city & sea; avoid low buildings only under roof level
      this.player.x = THREE.MathUtils.clamp(this.player.x, -160, 260);
      this.player.z = THREE.MathUtils.clamp(this.player.z, -280, 280);
      if (this.player.heliY < 18) {
        for (const b of this.buildingColliders) {
          const dx = this.player.x - b.x;
          const dz = this.player.z - b.z;
          const ox = b.halfW + 2.2 - Math.abs(dx);
          const oz = b.halfD + 2.2 - Math.abs(dz);
          if (ox > 0 && oz > 0) {
            if (ox < oz) this.player.x += dx >= 0 ? ox : -ox;
            else this.player.z += dz >= 0 ? oz : -oz;
          }
        }
      }
    } else if (this.activeVehicle?.kind === 'boat') {
      // Open sea water bounds
      this.player.x = THREE.MathUtils.clamp(this.player.x, 28.5, 320);
      this.player.z = THREE.MathUtils.clamp(this.player.z, -280, 280);
    } else if (this.activeVehicle?.kind === 'train') {
      this.player.x = -108;
      this.player.z = THREE.MathUtils.clamp(this.player.z, -215, 215);
    } else {
      this.resolveAllActorCollisions();
      this.clampEntityStaticWorld(
        this.player,
        this.activeVehicle ? (this.activeVehicle.kind === 'bike' ? 0.65 : 1.15) : 0.45,
        !this.activeVehicle
      );
    }

    const onJettyWalkway =
      !this.activeVehicle &&
      this.player.x > 13.0 &&
      this.player.x <= 34.4 &&
      Math.abs(this.player.z - -14) < 2.25;
    this.player.isSwimming = !this.activeVehicle && !onJettyWalkway && this.player.x > 28.8;

    if (this.simClock - this.player.lastHit > 4.0 && this.player.hp < 100 && !this.player.dead) {
      this.player.hp = Math.min(100, this.player.hp + dt * 7);
    }
    this.damagePulse = Math.max(0, this.damagePulse - dt * 1.8);
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.6);

    const actualSpeed = Math.hypot(this.player.vx, this.player.vz);
    const speedRatio = THREE.MathUtils.clamp(actualSpeed / maxSpeed, 0, 1);
    const seaSurfaceY = this.player.isSwimming
      ? getSeaWaveHeight(this.player.x, this.player.z, this.simClock)
      : 0;
    const platformLift =
      !this.activeVehicle && !this.player.isSwimming
        ? this.getDehriPlatformHeight(this.player.x, this.player.z)
        : 0;
    const bridgeLift = this.player.isSwimming
      ? seaSurfaceY - 1.02 + this.player.jump
      : platformLift > 0
        ? platformLift
        : this.player.z >= 14 && this.player.z <= 46
          ? 0.1
          : onJettyWalkway
            ? 0.48
            : 0;

    if (this.player.isSwimming && actualSpeed > 0.6) {
      this.swimSplashTimer += dt;
      if (this.swimSplashTimer > 0.22) {
        this.swimSplashTimer = 0;
        this.spawnParticle(
          this.player.x + (Math.random() - 0.5) * 0.5,
          seaSurfaceY + 0.06,
          this.player.z + (Math.random() - 0.5) * 0.5,
          -this.player.vx * 0.2,
          0.6,
          -this.player.vz * 0.2,
          0xdcf7ff,
          0.16,
          0.45,
          1.6
        );
      }
    }

    if (this.activeVehicle) {
      const v = this.activeVehicle;
      v.x = this.player.x;
      v.z = this.player.z;
      v.yaw = this.player.yaw;

      if (v.kind === 'helicopter') {
        v.y = this.player.heliY;
        const heliRig = v.rig as HelicopterRig;
        heliRig.root.position.set(v.x, v.y, v.z);
        heliRig.root.rotation.y = v.yaw;
        heliRig.chassis.rotation.z = this.player.carRoll;
        heliRig.chassis.rotation.x = this.player.carPitch;
        const rotorRate = 18 + speedRatio * 12 + (v.y > 0.5 ? 10 : 0);
        heliRig.mainRotor.rotation.y += dt * rotorRate;
        heliRig.tailRotor.rotation.x += dt * rotorRate * 1.6;
        heliRig.shadow.position.y = Math.max(-v.y + 0.03, -64);
        const sScale = Math.max(0.4, 1 - v.y * 0.015);
        heliRig.shadow.scale.setScalar(sScale);
      } else if (v.kind === 'boat') {
        const waveBob = getSeaWaveHeight(v.x, v.z, this.simClock);
        v.y = -0.14 + waveBob;
        const rootObj = v.rig instanceof THREE.Group ? v.rig : v.rig.root;
        rootObj.position.set(v.x, v.y, v.z);
        rootObj.rotation.y = v.yaw;
        v.tiltNode.rotation.z = this.player.carRoll + Math.sin(this.simClock * 1.8) * 0.025;
        v.tiltNode.rotation.x = this.player.carPitch;
      } else if (v.kind === 'train') {
        v.y = 0.24;
      } else {
        v.y = bridgeLift;
        const landRig = v.rig as CarRig | BikeRig;
        landRig.root.position.set(v.x, bridgeLift, v.z);
        landRig.root.rotation.y = v.yaw;
        v.tiltNode.rotation.z = this.player.carRoll;
        v.tiltNode.rotation.x = this.player.carPitch;
        const driftVisualYaw = this.driftingNow
          ? Math.sign(-this.input.driveSteer - kbX - this.input.joyX || 1) * 0.19
          : 0;
        v.tiltNode.rotation.y = THREE.MathUtils.damp(
          v.tiltNode.rotation.y,
          driftVisualYaw,
          10,
          dt
        );

        const wheelDir = this.player.carSpeed < 0 ? -1 : 1;
        for (const wheel of landRig.wheels) {
          wheel.rotation.x -= actualSpeed * wheelDir * dt * 2.4;
        }
      }

      if (this.playerRig) {
        if (v.kind === 'bike') {
          this.playerRig.root.visible = true;
          this.playerRig.pistolGroup.visible = false;
          this.playerRig.smgGroup.visible = false;
          this.playerRig.root.position.set(v.x, bridgeLift, v.z);
          this.playerRig.root.rotation.y = v.yaw;
          this.playerRig.root.rotation.z = this.player.carRoll;
          animateHumanRig(this.playerRig, 0, 0, false, 0, 0, true);
        } else {
          this.playerRig.root.visible = false;
        }
      }
    } else if (this.playerRig) {
      this.playerRig.root.visible = true;
      const canHoldGun = !this.player.isSwimming;
      this.playerRig.pistolGroup.visible = this.equippedWeapon === 'pistol' && canHoldGun;
      this.playerRig.smgGroup.visible = this.equippedWeapon === 'smg' && canHoldGun;
      this.playerRig.root.position.set(this.player.x, bridgeLift, this.player.z);
      this.playerRig.root.rotation.y = this.player.yaw;
      this.playerRig.root.rotation.z = 0;
      const moveAmt = THREE.MathUtils.clamp(actualSpeed / 4.3, 0, 1);
      const holdingGun =
        (this.equippedWeapon === 'pistol' || this.equippedWeapon === 'smg') &&
        !this.player.isSwimming;
      const aimArm = holdingGun
        ? this.aimTimer > 0
          ? this.aimTimer
          : this.aimTargetLocked
          ? 0.28
          : 0.14
        : 0;
      animateHumanRig(
        this.playerRig,
        this.player.walk,
        moveAmt,
        isRunning && moveAmt > 0.08,
        this.player.isSwimming ? 0 : this.player.jump,
        0,
        false,
        aimArm,
        this.player.isSwimming
      );
    }

    this.updateFollowCamera(dt, speedRatio);
    this.currentSpeedKmh = Math.round(actualSpeed * 3.6);

    let nearestPoliceDist = 999;
    for (const u of this.policeCars) {
      if (u.active && !u.destroyed) {
        const d = Math.hypot(u.x - this.player.x, u.z - this.player.z);
        if (d < nearestPoliceDist) nearestPoliceDist = d;
      }
    }

    // Spatial nearest moving traffic car sound (so all passing cars have distinct sounds!)
    let nearestTrafficDist = 999;
    let nearestTrafficSpeedRatio = 0;
    let nearestTrafficKind: TrafficAudioKind = 'sedan';
    for (const c of this.trafficCars) {
      if (c.destroyed) continue;
      const d = Math.hypot(c.x - this.player.x, c.z - this.player.z);
      const spd = Math.hypot(c.vx, c.vz);
      if (d < nearestTrafficDist && spd > 0.6) {
        nearestTrafficDist = d;
        nearestTrafficSpeedRatio = THREE.MathUtils.clamp(spd / 12, 0, 1);
        nearestTrafficKind = c.audioKind;
      }
    }
    for (const u of this.policeCars) {
      if (u.active && !u.destroyed) {
        const d = Math.hypot(u.x - this.player.x, u.z - this.player.z);
        if (d < nearestTrafficDist && u.speed > 0.6) {
          nearestTrafficDist = d;
          nearestTrafficSpeedRatio = THREE.MathUtils.clamp(u.speed / 18, 0, 1);
          nearestTrafficKind = 'police';
        }
      }
    }

    const distToSea = Math.max(0, 26 - this.player.x);
    const audioSpeedRatio =
      this.activeVehicle?.kind === 'helicopter'
        ? Math.max(speedRatio, this.player.heliY > 0.4 ? 0.55 : 0.2)
        : speedRatio;
    this.audio.updateAmbience(
      this.activeVehicle ? this.activeVehicle.kind : null,
      audioSpeedRatio,
      distToSea,
      this.simClock,
      this.wantedLevel >= 3 ? this.wantedLevel : 0,
      nearestPoliceDist,
      nearestTrafficDist,
      nearestTrafficSpeedRatio,
      nearestTrafficKind
    );

    if (this.hornActive && !this.activeVehicle) {
      this.setHorn(false);
    }
  }

  private resolveAllActorCollisions(): void {
    const carRadius = 0.98;
    const playerFootRadius = 0.45;
    const npcRadius = 0.42;

    const allHostileCars: Array<{
      x: number;
      z: number;
      vx: number;
      vz: number;
      yaw: number;
      rig: CarRig;
      isPolice: boolean;
      policeRef?: PoliceCarUnit;
      trafficRef?: TrafficCar;
    }> = [];

    for (const c of this.trafficCars) {
      if (c.destroyed || c.hijacked) continue;
      allHostileCars.push({
        x: c.x,
        z: c.z,
        vx: c.vx,
        vz: c.vz,
        yaw: c.yaw,
        rig: c.rig,
        isPolice: false,
        trafficRef: c,
      });
    }
    for (const u of this.policeCars) {
      if (u.active && !u.destroyed) {
        allHostileCars.push({
          x: u.x,
          z: u.z,
          vx: u.vx,
          vz: u.vz,
          yaw: u.yaw,
          rig: u.rig,
          isPolice: true,
          policeRef: u,
        });
      }
    }

    // Solid collision against empty parked roadside vehicles
    const playerHullRadius = this.activeVehicle
      ? this.activeVehicle.kind === 'bike'
        ? 0.55
        : carRadius
      : playerFootRadius;

    for (const v of this.worldVehicles) {
      if (v === this.activeVehicle || v.kind === 'train') continue;
      const vRadius = v.kind === 'bike' ? 0.58 : carRadius;
      const minDist = playerHullRadius + vRadius;
      const dx = this.player.x - v.x;
      const dz = this.player.z - v.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > 0.00001 && dSq < minDist * minDist) {
        const dist = Math.sqrt(dSq);
        const pen = minDist - dist;
        this.player.x += (dx / dist) * pen;
        this.player.z += (dz / dist) * pen;
        if (this.activeVehicle) {
          this.player.carSpeed *= 0.45;
        }
      }
    }

    if (this.activeVehicle) {
      const pRadius = this.activeVehicle.kind === 'bike' ? 0.62 : carRadius;
      const pAxisOffset = this.activeVehicle.kind === 'bike' ? 0.45 : 0.92;
      const pFwdX = -Math.sin(this.player.yaw) * pAxisOffset;
      const pFwdZ = -Math.cos(this.player.yaw) * pAxisOffset;

      for (const c of allHostileCars) {
        const cFwdX = -Math.sin(c.yaw) * 0.92;
        const cFwdZ = -Math.cos(c.yaw) * 0.92;
        const minDist = pRadius + carRadius;
        const minDistSq = minDist * minDist;

        let hitNormalX = 0;
        let hitNormalZ = 0;
        let maxPenetration = 0;

        for (const sp of [-1, 1]) {
          const px = this.player.x + pFwdX * sp;
          const pz = this.player.z + pFwdZ * sp;
          for (const sc of [-1, 1]) {
            const cx = c.x + cFwdX * sc;
            const cz = c.z + cFwdZ * sc;
            const dx = px - cx;
            const dz = pz - cz;
            const dSq = dx * dx + dz * dz;
            if (dSq > 0.00001 && dSq < minDistSq) {
              const dist = Math.sqrt(dSq);
              const pen = minDist - dist;
              const nx = dx / dist;
              const nz = dz / dist;
              this.player.x += nx * pen * 0.55;
              this.player.z += nz * pen * 0.55;
              c.x -= nx * pen * 0.45;
              c.z -= nz * pen * 0.45;

              if (pen > maxPenetration) {
                maxPenetration = pen;
                hitNormalX = nx;
                hitNormalZ = nz;
              }
            }
          }
        }

        if (maxPenetration > 0) {
          if (c.trafficRef) {
            c.trafficRef.x = c.x;
            c.trafficRef.z = c.z;
          }
          if (c.policeRef) {
            c.policeRef.x = c.x;
            c.policeRef.z = c.z;
          }
          c.rig.root.position.set(c.x, c.rig.root.position.y, c.z);

          const relVx = this.player.vx - c.vx;
          const relVz = this.player.vz - c.vz;
          const impactAlongNormal = -(relVx * hitNormalX + relVz * hitNormalZ);
          const relSpeed = Math.hypot(relVx, relVz);

          if (impactAlongNormal > 0.5) {
            const bounce = Math.max(4.5, impactAlongNormal * 0.85);
            this.player.kvx = hitNormalX * bounce * 0.7;
            this.player.kvz = hitNormalZ * bounce * 0.7;
            this.player.carSpeed *= 0.25;
            this.player.vx *= 0.25;
            this.player.vz *= 0.25;

            if (c.trafficRef) {
              c.trafficRef.vx -= hitNormalX * bounce * 0.9;
              c.trafficRef.vz -= hitNormalZ * bounce * 0.9;
              c.trafficRef.stunTimer = 1.6;
            }
            if (c.policeRef && c.policeRef.ramCooldown <= 0) {
              c.policeRef.ramCooldown = 1.2;
              this.registerCrime(1);
            }
          }

          if (this.player.invuln <= 0 && relSpeed > 3.5) {
            const dmg = c.isPolice ? 22 : relSpeed > 20 ? 40 : 24;
            this.player.hp = Math.max(0, this.player.hp - dmg);
            this.player.lastHit = this.simClock;
            this.player.invuln = 0.75;
            this.damagePulse = 0.9;
            this.shakeIntensity = 0.42;
            this.audio.playHit();
            if (this.player.hp <= 0) {
              this.triggerPlayerDeath(
                c.isPolice ? 'Busted by coastal police pursuit' : 'Fatal vehicle collision'
              );
            }
          }
        }
      }
    } else {
      for (const c of allHostileCars) {
        const cFwdX = -Math.sin(c.yaw) * 0.92;
        const cFwdZ = -Math.cos(c.yaw) * 0.92;
        const minDist = carRadius + playerFootRadius;
        const minDistSq = minDist * minDist;

        let hitNormalX = 0;
        let hitNormalZ = 0;
        let collided = false;

        if (this.player.jump < 1.25) {
          for (const sc of [-1, 1]) {
            const cx = c.x + cFwdX * sc;
            const cz = c.z + cFwdZ * sc;
            const dx = this.player.x - cx;
            const dz = this.player.z - cz;
            const dSq = dx * dx + dz * dz;
            if (dSq > 0.00001 && dSq < minDistSq) {
              const dist = Math.sqrt(dSq);
              const pen = minDist - dist;
              const nx = dx / dist;
              const nz = dz / dist;
              this.player.x += nx * pen;
              this.player.z += nz * pen;
              hitNormalX = nx;
              hitNormalZ = nz;
              collided = true;
            }
          }
        }

        if (collided && this.player.invuln <= 0) {
          const carSpeed = Math.hypot(c.vx, c.vz);
          if (carSpeed > 4.2) {
            this.player.kvx = hitNormalX * 6.5 + c.vx * 0.75;
            this.player.kvz = hitNormalZ * 6.5 + c.vz * 0.75;
            this.player.vx = 0;
            this.player.vz = 0;
            this.player.jump = 0.05;
            this.player.vy = 5.4;
            if (c.trafficRef) c.trafficRef.currentSpeed *= 0.35;
            this.triggerPlayerDeath(
              c.isPolice ? 'Intercepted by coastal police cruiser' : 'Struck by coastal traffic'
            );
            return;
          }
        }
      }
    }

    // Player vs Alive NPCs + Cars vs Alive NPCs
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (!p.alive) continue;

      if (this.activeVehicle) {
        const vRadius = this.activeVehicle.kind === 'bike' ? 0.62 : carRadius;
        const pAxisOffset = this.activeVehicle.kind === 'bike' ? 0.45 : 0.92;
        const pFwdX = -Math.sin(this.player.yaw) * pAxisOffset;
        const pFwdZ = -Math.cos(this.player.yaw) * pAxisOffset;
        const minDist = vRadius + npcRadius;
        const minDistSq = minDist * minDist;

        for (const sp of [-1, 1]) {
          const cx = this.player.x + pFwdX * sp;
          const cz = this.player.z + pFwdZ * sp;
          const dx = p.x - cx;
          const dz = p.z - cz;
          const dSq = dx * dx + dz * dz;
          if (dSq > 0.00001 && dSq < minDistSq) {
            const dist = Math.sqrt(dSq);
            const nx = dx / dist;
            const nz = dz / dist;
            const pen = minDist - dist;
            p.x += nx * pen;
            p.z += nz * pen;

            const carSpeed = Math.hypot(this.player.vx, this.player.vz);
            if (carSpeed > 2.2) {
              p.alive = false;
              p.respawnTimer = 9.0;
              p.kvx = nx * 6.2 + this.player.vx * 0.65;
              p.kvz = nz * 6.2 + this.player.vz * 0.65;
              p.vy = 4.6;
              p.y = 0.05;
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.2);
              this.audio.playHit();
              this.registerCrime(1);
            }
            break;
          }
        }
      } else if (this.player.jump < 1.2) {
        const minDist = playerFootRadius + npcRadius;
        const dx = this.player.x - p.x;
        const dz = this.player.z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq > 0.00001 && dSq < minDist * minDist) {
          const dist = Math.sqrt(dSq);
          const pen = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const nz = dz / dist;
          this.player.x += nx * pen;
          this.player.z += nz * pen;
          p.x -= nx * pen;
          p.z -= nz * pen;
        }
      }

      if (!p.alive) continue;

      for (const c of allHostileCars) {
        const cFwdX = -Math.sin(c.yaw) * 0.92;
        const cFwdZ = -Math.cos(c.yaw) * 0.92;
        const minDist = carRadius + npcRadius;
        const minDistSq = minDist * minDist;

        for (const sc of [-1, 1]) {
          const cx = c.x + cFwdX * sc;
          const cz = c.z + cFwdZ * sc;
          const dx = p.x - cx;
          const dz = p.z - cz;
          const dSq = dx * dx + dz * dz;
          if (dSq > 0.00001 && dSq < minDistSq) {
            const dist = Math.sqrt(dSq);
            const nx = dx / dist;
            const nz = dz / dist;
            const pen = minDist - dist;
            p.x += nx * pen;
            p.z += nz * pen;

            const cSpeed = Math.hypot(c.vx, c.vz);
            if (cSpeed > 2.0) {
              p.alive = false;
              p.respawnTimer = 9.0;
              p.kvx = nx * 5.8 + c.vx * 0.7;
              p.kvz = nz * 5.8 + c.vz * 0.7;
              p.vy = 4.4;
              p.y = 0.05;
            }
            break;
          }
        }
        if (!p.alive) break;
      }
    }
  }

  private updateFollowCamera(dt: number, speedRatio: number): void {
    const yawStep = wrapAngleDiff(this.camYawTarget, this.camYaw);
    this.camYaw += yawStep * (1 - Math.exp(-15 * dt));
    this.camPitch = THREE.MathUtils.damp(this.camPitch, this.camPitchTarget, 15, dt);

    const preset = CAMERA_PRESETS[this.cameraPresetIndex];
    const inVeh = Boolean(this.activeVehicle);
    const isBike = this.activeVehicle?.kind === 'bike';
    const isHeli = this.activeVehicle?.kind === 'helicopter';
    const isBoat = this.activeVehicle?.kind === 'boat';
    const isTrain = this.activeVehicle?.kind === 'train';
    const heliLift = isHeli ? this.player.heliY : 0;

    if (preset === 'Hood' && inVeh) {
      const lookYaw = this.camYaw;
      const fwdX = Math.sin(lookYaw);
      const fwdZ = -Math.cos(lookYaw);
      const eyeY = isHeli ? 1.7 + heliLift : isTrain ? 3.4 : isBoat ? 1.85 : isBike ? 1.55 : 1.38;
      const forwardOffset = isHeli ? 1.1 : isTrain ? 5.8 : isBoat ? 0.9 : isBike ? 0.45 : 0.75;

      this.camPosCurrent.set(
        this.player.x + fwdX * forwardOffset,
        eyeY,
        this.player.z + fwdZ * forwardOffset
      );
      this.camTargetCurrent.set(
        this.player.x + fwdX * 26,
        eyeY - this.camPitch * 4.5,
        this.player.z + fwdZ * 26
      );

      if (this.shakeIntensity > 0.005) {
        this.camera.position.set(
          this.camPosCurrent.x + (Math.random() - 0.5) * this.shakeIntensity * 0.5,
          this.camPosCurrent.y + (Math.random() - 0.5) * this.shakeIntensity * 0.5,
          this.camPosCurrent.z
        );
      } else {
        this.camera.position.copy(this.camPosCurrent);
      }
      this.camera.lookAt(this.camTargetCurrent);

      const hoodFov = 68 + speedRatio * 12;
      this.currentFov = THREE.MathUtils.damp(this.currentFov, hoodFov, 8, dt);
      if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
        this.camera.fov = this.currentFov;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    const presetDistMult =
      preset === 'Wide' ? 1.38 : preset === 'Close' ? 0.8 : preset === 'Hood' ? 0.65 : 1.0;
    const presetHeightAdd =
      preset === 'Wide' ? 1.5 : preset === 'Close' ? -0.45 : preset === 'Hood' ? -0.65 : 0;

    const fwdX = Math.sin(this.camYaw);
    const fwdZ = -Math.cos(this.camYaw);
    const baseDist =
      (isHeli ? 13.5 : isTrain ? 22.0 : isBoat ? 12.2 : isBike ? 7.6 : inVeh ? 10.2 : 6.8) * presetDistMult +
      this.camZoomOffset;
    const camDist = THREE.MathUtils.clamp(baseDist, inVeh ? 6.5 : 3.8, isTrain ? 32.0 : 22.0);
    const camHeight =
      (isHeli ? 5.6 + heliLift : isTrain ? 7.8 : isBoat ? 4.8 : isBike ? 3.4 : inVeh ? 4.4 : 3.1) +
      presetHeightAdd +
      this.camPitch * 6.5;

    this._targetDesired.set(
      this.player.x + fwdX * (isHeli ? 4.5 : inVeh ? 3.2 : 2.0),
      1.35 + heliLift + this.player.jump * 0.4,
      this.player.z + fwdZ * (isHeli ? 4.5 : inVeh ? 3.2 : 2.0)
    );
    this._camDesired.set(
      this.player.x - fwdX * camDist,
      camHeight + this.player.jump * 0.35,
      this.player.z - fwdZ * camDist
    );

    this.camPosCurrent.x = THREE.MathUtils.damp(this.camPosCurrent.x, this._camDesired.x, 12, dt);
    this.camPosCurrent.y = THREE.MathUtils.damp(this.camPosCurrent.y, this._camDesired.y, 12, dt);
    this.camPosCurrent.z = THREE.MathUtils.damp(this.camPosCurrent.z, this._camDesired.z, 12, dt);

    const minDist = isHeli ? 9.5 : isBike ? 5.2 : inVeh ? 6.6 : 3.6;
    this._camDelta.set(
      this.camPosCurrent.x - this.player.x,
      this.camPosCurrent.y - (1.2 + heliLift + this.player.jump),
      this.camPosCurrent.z - this.player.z
    );
    const actualCamDist = this._camDelta.length();
    if (actualCamDist > 0.001 && actualCamDist < minDist) {
      this._camDelta.multiplyScalar(minDist / actualCamDist);
      this.camPosCurrent.set(
        this.player.x + this._camDelta.x,
        Math.max(1.75 + heliLift, 1.2 + heliLift + this.player.jump + this._camDelta.y),
        this.player.z + this._camDelta.z
      );
    } else {
      this.camPosCurrent.y = Math.max(1.75 + heliLift, this.camPosCurrent.y);
    }

    this.camTargetCurrent.x = THREE.MathUtils.damp(
      this.camTargetCurrent.x,
      this._targetDesired.x,
      14,
      dt
    );
    this.camTargetCurrent.y = THREE.MathUtils.damp(
      this.camTargetCurrent.y,
      this._targetDesired.y,
      14,
      dt
    );
    this.camTargetCurrent.z = THREE.MathUtils.damp(
      this.camTargetCurrent.z,
      this._targetDesired.z,
      14,
      dt
    );

    if (this.shakeIntensity > 0.005) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.set(
        this.camPosCurrent.x + sx,
        this.camPosCurrent.y + sy,
        this.camPosCurrent.z
      );
    } else {
      this.camera.position.copy(this.camPosCurrent);
    }
    this.camera.lookAt(this.camTargetCurrent);

    const targetFov = 60 + (inVeh ? speedRatio * 10 : 0);
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 7, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private getDistrictName(x: number, z: number): string {
    if (x < -94 && z >= -64 && z <= 18) return 'Dehri Railway Station';
    if (z >= 14 && z <= 46) return 'Coastal River Bridge';
    if (Math.hypot(x - -32, z - -64) < 28) return 'City Hospital Plaza';
    if (Math.hypot(x - -32, z - 66) < 28) return 'Coastal Bank District';
    if (Math.hypot(x - -32, z - -154) < 28) return 'Police HQ Square';
    if (x < -40) return 'Seaside Road Heritage';
    if (x > 14) return 'Arabian Seafront';
    return z < 15 ? 'North Marine Boulevard' : 'South Harbor Boulevard';
  }

  private emitHud(speedKmh: number, webglError: string | null): void {
    const phase = this.getEffectiveClockPhase();
    const hourFloat = (8 + (phase / (Math.PI * 2)) * 24) % 24;
    const hour = Math.floor(hourFloat);
    const min = Math.floor((hourFloat % 1) * 60);
    const isSunset = (hour >= 16 && hour < 19) || (hour >= 5 && hour < 7);
    const phaseLabel =
      this.nightLevel > 0.55 ? 'NIGHT' : isSunset ? 'SUNSET' : 'DAY';
    const timeLabel = `${phaseLabel} ${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;

    const activePoliceCars = this.policeCars.filter((u) => u.active && !u.destroyed).length;
    const activePoliceOfficers = this.policeOfficers.filter((o) => o.active).length;

    const missionTarget =
      this.activeMissionIdx !== null
        ? {
            x: COASTAL_MISSIONS[this.activeMissionIdx].steps[this.missionStepIdx].x,
            z: COASTAL_MISSIONS[this.activeMissionIdx].steps[this.missionStepIdx].z,
            label: COASTAL_MISSIONS[this.activeMissionIdx].steps[this.missionStepIdx].label,
          }
        : null;

    const radarBlips: RadarBlip[] = [];
    if (missionTarget) {
      radarBlips.push({ x: missionTarget.x, z: missionTarget.z, kind: 'mission' });
    }
    for (const u of this.policeCars) {
      if (u.active && !u.destroyed) radarBlips.push({ x: u.x, z: u.z, kind: 'police' });
    }
    for (const o of this.policeOfficers) {
      if (o.active) radarBlips.push({ x: o.x, z: o.z, kind: 'police' });
    }
    if (this.policeHeli && this.policeHeli.active && !this.policeHeli.destroyed) {
      radarBlips.push({ x: this.policeHeli.x, z: this.policeHeli.z, kind: 'police' });
    }
    for (const p of this.pickups) {
      if (p.active && Math.hypot(p.x - this.player.x, p.z - this.player.z) < 170) {
        radarBlips.push({ x: p.x, z: p.z, kind: 'pickup' });
      }
    }
    let landVehCount = 0;
    let boatCount = 0;
    for (const w of this.worldVehicles) {
      if (w.destroyed || w === this.activeVehicle) continue;
      if (w.kind === 'train') {
        radarBlips.push({ x: w.x, z: w.z, kind: 'train' });
      } else if (w.kind === 'helicopter') {
        radarBlips.push({ x: w.x, z: w.z, kind: 'heli' });
      } else if (w.kind === 'boat') {
        if (boatCount < 4 && Math.hypot(w.x - this.player.x, w.z - this.player.z) < 175) {
          radarBlips.push({ x: w.x, z: w.z, kind: 'boat' });
          boatCount++;
        }
      } else if (landVehCount < 8 && Math.hypot(w.x - this.player.x, w.z - this.player.z) < 140) {
        radarBlips.push({ x: w.x, z: w.z, kind: 'vehicle' });
        landVehCount++;
      }
    }

    this.onHudUpdate({
      hp: Math.round(this.player.hp),
      cash: this.cash,
      speedKmh,
      inCar: Boolean(this.activeVehicle),
      drifting: this.driftingNow,
      vehicleKind: this.activeVehicle ? this.activeVehicle.kind : null,
      vehicleLabel: this.activeVehicle ? this.activeVehicle.label : null,
      nearbyVehicleKind: this.nearbyVehicle
        ? this.nearbyVehicle.kind
        : this.nearbyTrafficCar
          ? 'supercar'
          : null,
      nearbyVehicleLabel: this.nearbyVehicle
        ? this.nearbyVehicle.label
        : this.nearbyTrafficCar
          ? 'Coastal Sedan'
          : null,
      nearbyIsHijack: !this.nearbyVehicle && Boolean(this.nearbyTrafficCar),
      equippedWeapon: this.equippedWeapon,
      aimTargetLocked: this.aimTargetLocked,
      isSwimming: this.player.isSwimming,
      altitudeMeters:
        this.activeVehicle?.kind === 'helicopter' ? Math.max(0, Math.round(this.player.heliY)) : 0,
      running: this.input.running,
      dead: this.player.dead,
      deathReason: this.player.deathReason,
      wantedLevel: this.wantedLevel,
      wantedCooling: this.wantedCooling,
      activePoliceCount: activePoliceOfficers + activePoliceCars,
      activePoliceCars,
      cameraPreset: CAMERA_PRESETS[this.cameraPresetIndex],
      timeLabel,
      timeMode: this.timeMode,
      isSunset,
      nightLevel: this.nightLevel,
      missionActive: this.activeMissionIdx !== null,
      missionTitle: this.missionTitle,
      missionSubtitle: this.missionSubtitle,
      missionTarget,
      radioStation: this.radioStation,
      damagePulse: Math.max(this.damagePulse, this.player.hp < 30 ? 0.22 : 0),
      district: this.getDistrictName(this.player.x, this.player.z),
      playerPos: { x: this.player.x, z: this.player.z, yaw: this.player.yaw },
      radarBlips,
      webglError,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);

    this.setHorn(false);
    this.audio.dispose();
    this.textures?.dispose();
    this.envMap?.dispose();
    this.bloomPass?.dispose();
    this.composer?.dispose();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    if (this.renderer) {
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
      this.renderer.dispose();
      this.renderer.domElement.remove();
      this.renderer = null;
    }
  }
}
