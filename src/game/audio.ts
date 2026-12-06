import { RadioStation, VehicleKind } from './types';

export type TrafficAudioKind = 'sedan' | 'sport' | 'suv' | 'police';

export class CoastalAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private oceanGain: GainNode | null = null;

  // Player vehicle dual-oscillator engine + rotor pulse
  private engineOscA: OscillatorNode | null = null;
  private engineOscB: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  // Tire screech loop when drifting
  private driftFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;

  // Nearby AI traffic car engine hum
  private trafficOsc: OscillatorNode | null = null;
  private trafficFilter: BiquadFilterNode | null = null;
  private trafficGain: GainNode | null = null;

  // Police siren
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  // Vehicle horn
  private hornOscA: OscillatorNode | null = null;
  private hornOscB: OscillatorNode | null = null;
  private hornGain: GainNode | null = null;

  // Dehri Railway Train spatial locomotive rumble + chuk-chuk rail clack
  private trainOscA: OscillatorNode | null = null;
  private trainOscB: OscillatorNode | null = null;
  private trainFilter: BiquadFilterNode | null = null;
  private trainGain: GainNode | null = null;
  private trainChukAccum = 0;

  // HTML5 Audio Elements for uploaded user songs
  private tipTipAudio: HTMLAudioElement | null = null;
  private eastDuoAudio: HTMLAudioElement | null = null;
  private activeAudio: HTMLAudioElement | null = null;

  private radioStation: RadioStation = 'off';
  private radioNextStepTime = 0;
  private radioStep = 0;

  private muted = false;
  private initialized = false;

  public init(): void {
    if (this.initialized) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.36;
      this.master.connect(this.ctx.destination);

      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.6;
      }
      this.noiseBuffer = noiseBuffer;

      // Ocean surf bed
      const noise = this.ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const oceanFilter = this.ctx.createBiquadFilter();
      oceanFilter.type = 'lowpass';
      oceanFilter.frequency.value = 340;

      this.oceanGain = this.ctx.createGain();
      this.oceanGain.gain.value = 0.14;

      noise.connect(oceanFilter);
      oceanFilter.connect(this.oceanGain);
      this.oceanGain.connect(this.master);
      noise.start();

      // Tire drift screech channel
      const driftNoise = this.ctx.createBufferSource();
      driftNoise.buffer = noiseBuffer;
      driftNoise.loop = true;

      this.driftFilter = this.ctx.createBiquadFilter();
      this.driftFilter.type = 'bandpass';
      this.driftFilter.frequency.value = 1480;
      this.driftFilter.Q.value = 4.2;

      this.driftGain = this.ctx.createGain();
      this.driftGain.gain.value = 0;

      driftNoise.connect(this.driftFilter);
      this.driftFilter.connect(this.driftGain);
      this.driftGain.connect(this.master);
      driftNoise.start();

      // Player vehicle dual-oscillator synth
      this.engineOscA = this.ctx.createOscillator();
      this.engineOscA.type = 'sawtooth';
      this.engineOscA.frequency.value = 68;

      this.engineOscB = this.ctx.createOscillator();
      this.engineOscB.type = 'triangle';
      this.engineOscB.frequency.value = 136;

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 280;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOscA.connect(this.engineFilter);
      this.engineOscB.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engineOscA.start();
      this.engineOscB.start();

      // Nearby AI traffic car passing sound
      this.trafficOsc = this.ctx.createOscillator();
      this.trafficOsc.type = 'sawtooth';
      this.trafficOsc.frequency.value = 72;

      this.trafficFilter = this.ctx.createBiquadFilter();
      this.trafficFilter.type = 'lowpass';
      this.trafficFilter.frequency.value = 240;

      this.trafficGain = this.ctx.createGain();
      this.trafficGain.gain.value = 0;

      this.trafficOsc.connect(this.trafficFilter);
      this.trafficFilter.connect(this.trafficGain);
      this.trafficGain.connect(this.master);
      this.trafficOsc.start();

      // Police siren wail
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenOsc.type = 'sine';
      this.sirenOsc.frequency.value = 540;

      const sirenFilter = this.ctx.createBiquadFilter();
      sirenFilter.type = 'bandpass';
      sirenFilter.frequency.value = 750;
      sirenFilter.Q.value = 1.6;

      this.sirenGain = this.ctx.createGain();
      this.sirenGain.gain.value = 0;

      this.sirenOsc.connect(sirenFilter);
      sirenFilter.connect(this.sirenGain);
      this.sirenGain.connect(this.master);
      this.sirenOsc.start();

      // Dehri Express Train diesel-electric traction hum
      this.trainOscA = this.ctx.createOscillator();
      this.trainOscA.type = 'sawtooth';
      this.trainOscA.frequency.value = 42;

      this.trainOscB = this.ctx.createOscillator();
      this.trainOscB.type = 'triangle';
      this.trainOscB.frequency.value = 84;

      this.trainFilter = this.ctx.createBiquadFilter();
      this.trainFilter.type = 'lowpass';
      this.trainFilter.frequency.value = 185;

      this.trainGain = this.ctx.createGain();
      this.trainGain.gain.value = 0;

      this.trainOscA.connect(this.trainFilter);
      this.trainOscB.connect(this.trainFilter);
      this.trainFilter.connect(this.trainGain);
      this.trainGain.connect(this.master);
      this.trainOscA.start();
      this.trainOscB.start();

      this.initialized = true;
    } catch {
      // Audio unavailable
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.36, this.ctx.currentTime, 0.05);
    }
  }

  public setRadioStation(station: RadioStation): void {
    this.radioStation = station;
    if (this.activeAudio) {
      this.activeAudio.pause();
      this.activeAudio.currentTime = 0;
      this.activeAudio = null;
    }

    if (station === 'tiptip') {
      if (!this.tipTipAudio) {
        this.tipTipAudio = new Audio('/assets/aistudio/Tip_Tip_Barsa_Pani_Instrumental_2c0000f2.mp3');
        this.tipTipAudio.loop = true;
      }
      this.activeAudio = this.tipTipAudio;
    } else if (station === 'eastduo') {
      if (!this.eastDuoAudio) {
        this.eastDuoAudio = new Audio('/assets/aistudio/East_Duo_Ringtone_-_MobCup.Com.Co_56ffacab.mp3');
        this.eastDuoAudio.loop = true;
      }
      this.activeAudio = this.eastDuoAudio;
    }

    if (this.activeAudio) {
      this.activeAudio.volume = this.muted ? 0 : 0.75;
      void this.activeAudio.play().catch(() => {});
    }
  }

  private schedulePercussionHit(time: number, kind: 'kick' | 'hat' | 'tabla', vol: number): void {
    if (!this.ctx || !this.master) return;
    if (kind === 'kick') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, time);
      osc.frequency.exponentialRampToValueAtTime(44, time + 0.11);
      g.gain.setValueAtTime(vol, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
      osc.connect(g);
      g.connect(this.master);
      osc.start(time);
      osc.stop(time + 0.14);
    } else if (kind === 'tabla') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, time);
      osc.frequency.exponentialRampToValueAtTime(175, time + 0.075);
      g.gain.setValueAtTime(vol * 0.85, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.085);
      osc.connect(g);
      g.connect(this.master);
      osc.start(time);
      osc.stop(time + 0.09);
    } else if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 4800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol * 0.45, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.master);
      src.start(time);
      src.stop(time + 0.05);
    }
  }

  private tickRadio(): void {
    if (this.activeAudio) {
      this.activeAudio.volume = this.muted ? 0 : 0.75;
    }
  }

  public setDriftScreech(active: boolean, intensity = 1): void {
    if (!this.ctx || !this.driftGain || !this.initialized) return;
    const now = this.ctx.currentTime;
    if (active && !this.muted) {
      this.driftGain.gain.setTargetAtTime(0.11 * Math.min(1.2, intensity), now, 0.04);
    } else {
      this.driftGain.gain.setTargetAtTime(0, now, 0.06);
    }
  }

  public updateAmbience(
    vehicleKind: VehicleKind | null,
    speedRatio: number,
    distToSea: number,
    elapsed: number,
    wantedLevel = 0,
    nearestPoliceDist = 999,
    nearestTrafficDist = 999,
    nearestTrafficSpeedRatio = 0,
    nearestTrafficKind: TrafficAudioKind = 'sedan'
  ): void {
    if (!this.ctx || !this.initialized) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.tickRadio();

    const now = this.ctx.currentTime;
    if (this.oceanGain) {
      const seaProximity = Math.max(0.18, Math.min(1, 1 - distToSea / 85));
      const swell = 0.07 + 0.07 * Math.sin(elapsed * 0.7);
      this.oceanGain.gain.setTargetAtTime(swell * seaProximity, now, 0.12);
    }

    // Player Vehicle Audio (distinct tone per vehicle type)
    if (this.engineGain && this.engineOscA && this.engineOscB && this.engineFilter) {
      if (!vehicleKind) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      } else if (vehicleKind === 'supercar') {
        const fA = 68 + speedRatio * 128;
        const fB = fA * 1.98;
        this.engineOscA.frequency.setTargetAtTime(fA, now, 0.05);
        this.engineOscB.frequency.setTargetAtTime(fB, now, 0.05);
        this.engineFilter.frequency.setTargetAtTime(340 + speedRatio * 780, now, 0.06);
        this.engineGain.gain.setTargetAtTime(0.055 + speedRatio * 0.095, now, 0.06);
      } else if (vehicleKind === 'bike') {
        const fA = 108 + speedRatio * 205;
        const fB = fA * 1.5;
        this.engineOscA.frequency.setTargetAtTime(fA, now, 0.04);
        this.engineOscB.frequency.setTargetAtTime(fB, now, 0.04);
        this.engineFilter.frequency.setTargetAtTime(420 + speedRatio * 950, now, 0.05);
        this.engineGain.gain.setTargetAtTime(0.045 + speedRatio * 0.085, now, 0.05);
      } else if (vehicleKind === 'helicopter') {
        const chop = 0.55 + 0.45 * Math.sin(elapsed * (38 + speedRatio * 24));
        const fA = 44 + speedRatio * 18;
        const fB = 260 + speedRatio * 90;
        this.engineOscA.frequency.setTargetAtTime(fA, now, 0.04);
        this.engineOscB.frequency.setTargetAtTime(fB, now, 0.05);
        this.engineFilter.frequency.setTargetAtTime(220 + chop * 240, now, 0.03);
        this.engineGain.gain.setTargetAtTime(
          (0.065 + speedRatio * 0.05) * (0.65 + 0.35 * chop),
          now,
          0.03
        );
      } else if (vehicleKind === 'boat') {
        const fA = 46 + speedRatio * 64;
        const fB = fA * 2.02;
        this.engineOscA.frequency.setTargetAtTime(fA, now, 0.07);
        this.engineOscB.frequency.setTargetAtTime(fB, now, 0.07);
        this.engineFilter.frequency.setTargetAtTime(210 + speedRatio * 340, now, 0.08);
        this.engineGain.gain.setTargetAtTime(0.05 + speedRatio * 0.08, now, 0.07);
      } else if (vehicleKind === 'train') {
        // Player driving locomotive: deep traction motor hum (rail chuk-chuk handled by updateTrainAmbience)
        const fA = 48 + speedRatio * 56;
        const fB = fA * 1.5;
        this.engineOscA.frequency.setTargetAtTime(fA, now, 0.08);
        this.engineOscB.frequency.setTargetAtTime(fB, now, 0.08);
        this.engineFilter.frequency.setTargetAtTime(190 + speedRatio * 360, now, 0.08);
        this.engineGain.gain.setTargetAtTime(0.065 + speedRatio * 0.075, now, 0.08);
      }
    }

    // Passing AI Traffic Cars produce distinct spatial engine hum as they drive nearby
    if (this.trafficGain && this.trafficOsc && this.trafficFilter) {
      if (nearestTrafficDist < 36 && nearestTrafficSpeedRatio > 0.05) {
        const proximity = Math.pow(Math.max(0, 1 - nearestTrafficDist / 36), 1.35);
        let baseFreq = 62;
        let maxLift = 48;
        let filterFreq = 260;
        if (nearestTrafficKind === 'sport') {
          baseFreq = 86;
          maxLift = 72;
          filterFreq = 420;
        } else if (nearestTrafficKind === 'suv') {
          baseFreq = 48;
          maxLift = 36;
          filterFreq = 190;
        } else if (nearestTrafficKind === 'police') {
          baseFreq = 74;
          maxLift = 64;
          filterFreq = 340;
        }
        this.trafficOsc.frequency.setTargetAtTime(
          baseFreq + nearestTrafficSpeedRatio * maxLift,
          now,
          0.08
        );
        this.trafficFilter.frequency.setTargetAtTime(filterFreq, now, 0.08);
        this.trafficGain.gain.setTargetAtTime(
          0.055 * proximity * (0.4 + 0.6 * nearestTrafficSpeedRatio),
          now,
          0.08
        );
      } else {
        this.trafficGain.gain.setTargetAtTime(0, now, 0.1);
      }
    }

    // Police siren
    if (this.sirenGain && this.sirenOsc) {
      if (wantedLevel > 0 && nearestPoliceDist < 120) {
        const proximity = Math.max(0.15, Math.min(1, 1 - nearestPoliceDist / 120));
        const sirenVol = (0.025 + Math.min(wantedLevel, 5) * 0.008) * proximity;
        const sirenFreq = 580 + 210 * Math.sin(elapsed * 4.5);
        this.sirenGain.gain.setTargetAtTime(sirenVol, now, 0.06);
        this.sirenOsc.frequency.setTargetAtTime(sirenFreq, now, 0.04);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }
  }

  private playTrainChukPair(vol: number): void {
    if (!this.ctx || !this.master || this.muted || vol < 0.01) return;
    const now = this.ctx.currentTime;
    // Authentic paired "chuk - chuk" bogie rail-joint clickety-clack
    const offsets = [0, 0.095];
    for (let i = 0; i < offsets.length; i++) {
      const t = now + offsets[i];
      const thud = this.ctx.createOscillator();
      const tg = this.ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(i === 0 ? 115 : 98, t);
      thud.frequency.exponentialRampToValueAtTime(38, t + 0.065);
      tg.gain.setValueAtTime(vol * (i === 0 ? 0.34 : 0.28), t);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.072);
      thud.connect(tg);
      tg.connect(this.master);
      thud.start(t);
      thud.stop(t + 0.08);

      if (this.noiseBuffer) {
        const clack = this.ctx.createBufferSource();
        clack.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(i === 0 ? 920 : 780, t);
        bp.Q.value = 1.8;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(vol * (i === 0 ? 0.26 : 0.2), t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        clack.connect(bp);
        bp.connect(ng);
        ng.connect(this.master);
        clack.start(t);
        clack.stop(t + 0.065);
      }
    }
  }

  public updateTrainAmbience(distToTrain: number, trainSpeedAbs: number, dt: number): void {
    if (!this.ctx || !this.initialized) return;
    const now = this.ctx.currentTime;
    const maxAudible = 125;
    const proximity =
      distToTrain < maxAudible ? Math.pow(Math.max(0, 1 - distToTrain / maxAudible), 1.3) : 0;
    const speedRatio = Math.min(1, trainSpeedAbs / 24);

    if (this.trainGain && this.trainOscA && this.trainOscB && this.trainFilter) {
      if (proximity > 0.015 && !this.muted) {
        const idleOrMove = 0.032 + speedRatio * 0.085;
        this.trainOscA.frequency.setTargetAtTime(38 + speedRatio * 44, now, 0.08);
        this.trainOscB.frequency.setTargetAtTime(76 + speedRatio * 88, now, 0.08);
        this.trainFilter.frequency.setTargetAtTime(140 + speedRatio * 340, now, 0.08);
        this.trainGain.gain.setTargetAtTime(idleOrMove * proximity, now, 0.09);
      } else {
        this.trainGain.gain.setTargetAtTime(0, now, 0.12);
      }
    }

    if (trainSpeedAbs > 1.2 && proximity > 0.03 && !this.muted) {
      // Speed-coupled "chuk-chuk ... chuk-chuk" track joint pulse
      const cadenceHz = 0.85 + speedRatio * 3.1;
      this.trainChukAccum += dt * cadenceHz;
      if (this.trainChukAccum >= 1) {
        this.trainChukAccum -= 1;
        this.playTrainChukPair(proximity * (0.45 + 0.55 * speedRatio));
      }
    } else {
      this.trainChukAccum = 0.7;
    }
  }

  public playTrainHorn(proximity = 1): void {
    if (!this.ctx || !this.master || this.muted || proximity < 0.05) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;
    // Authentic Indian Railways dual-tone chorded locomotive horn (D4 + F#4 + A4)
    const freqs = [293.66, 369.99, 440.0];
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1250, now);
    const g = this.ctx.createGain();
    const vol = 0.24 * Math.min(1, proximity);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.07);
    g.gain.setValueAtTime(vol, now + 0.65);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    lp.connect(g);
    g.connect(this.master);

    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(lp);
      osc.start(now);
      osc.stop(now + 1.08);
    }
  }

  public playJump(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playCarDoor(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.09);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playHit(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playPickupChime(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.3, now);
    osc.frequency.setValueAtTime(880, now + 0.07);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playMissionComplete(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.master) return;
      const t = now + idx * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playGunshot(isSmg = false): void {
    if (!this.ctx || !this.master || this.muted) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isSmg ? 310 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(isSmg ? 62 : 48, now + (isSmg ? 0.07 : 0.11));
    oscGain.gain.setValueAtTime(isSmg ? 0.3 : 0.42, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + (isSmg ? 0.08 : 0.12));
    osc.connect(oscGain);
    oscGain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.13);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isSmg ? 2200 : 1800, now);
      bp.frequency.exponentialRampToValueAtTime(460, now + (isSmg ? 0.09 : 0.16));
      bp.Q.value = 0.9;

      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(isSmg ? 0.38 : 0.52, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + (isSmg ? 0.11 : 0.18));

      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.master);
      src.start(now);
      src.stop(now + 0.19);
    }
  }

  public playCarBulletHit(): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.09);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playExplosion(): void {
    if (!this.ctx || !this.master || this.muted) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.65);
    subGain.gain.setValueAtTime(0.68, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    sub.connect(subGain);
    subGain.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.74);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, now);
      lp.frequency.exponentialRampToValueAtTime(150, now + 0.9);

      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.75, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

      src.connect(lp);
      lp.connect(ng);
      ng.connect(this.master);
      src.start(now);
      src.stop(now + 0.98);
    }
  }

  public setHorn(active: boolean, kind: VehicleKind | null = null): void {
    if (!this.ctx || !this.master || this.muted) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;

    if (active) {
      if (!this.hornGain) {
        this.hornGain = this.ctx.createGain();
        this.hornGain.gain.value = 0;
        this.hornGain.connect(this.master);

        this.hornOscA = this.ctx.createOscillator();
        this.hornOscB = this.ctx.createOscillator();
        this.hornOscA.type = 'sawtooth';
        this.hornOscB.type = 'triangle';

        const hornFilter = this.ctx.createBiquadFilter();
        hornFilter.type = 'lowpass';
        hornFilter.frequency.value = 1400;

        this.hornOscA.connect(hornFilter);
        this.hornOscB.connect(hornFilter);
        hornFilter.connect(this.hornGain);

        this.hornOscA.start();
        this.hornOscB.start();
      }
      if (this.hornOscA && this.hornOscB && this.hornGain) {
        if (kind === 'bike') {
          this.hornOscA.frequency.setValueAtTime(640, now);
          this.hornOscB.frequency.setValueAtTime(648, now);
          this.hornGain.gain.setTargetAtTime(0.16, now, 0.015);
        } else if (kind === 'boat') {
          this.hornOscA.frequency.setValueAtTime(146, now);
          this.hornOscB.frequency.setValueAtTime(184, now);
          this.hornGain.gain.setTargetAtTime(0.24, now, 0.02);
        } else if (kind === 'helicopter') {
          this.hornOscA.frequency.setValueAtTime(880, now);
          this.hornOscB.frequency.setValueAtTime(1120, now);
          this.hornGain.gain.setTargetAtTime(0.12, now, 0.015);
        } else if (kind === 'train') {
          this.hornOscA.frequency.setValueAtTime(293.66, now);
          this.hornOscB.frequency.setValueAtTime(369.99, now);
          this.hornGain.gain.setTargetAtTime(0.28, now, 0.025);
        } else {
          this.hornOscA.frequency.setValueAtTime(395, now);
          this.hornOscB.frequency.setValueAtTime(495, now);
          this.hornGain.gain.setTargetAtTime(0.2, now, 0.015);
        }
      }
    } else if (this.hornGain) {
      this.hornGain.gain.setTargetAtTime(0, now, 0.025);
    }
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.hornOscA = null;
    this.hornOscB = null;
    this.hornGain = null;
    this.trainOscA = null;
    this.trainOscB = null;
    this.trainFilter = null;
    this.trainGain = null;
    this.driftGain = null;
    this.driftFilter = null;
    this.noiseBuffer = null;
    this.initialized = false;
  }
}
