import * as THREE from 'three';

export interface HumanRig {
  root: THREE.Group;
  body: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  pistolGroup: THREE.Group;
  smgGroup: THREE.Group;
  shadow: THREE.Mesh;
}

export interface CarRig {
  root: THREE.Group;
  chassis: THREE.Group;
  wheels: THREE.Mesh[];
  shadow: THREE.Mesh;
  redBeaconMat?: THREE.MeshStandardMaterial;
  blueBeaconMat?: THREE.MeshStandardMaterial;
  bodyMat?: THREE.MeshPhysicalMaterial;
  lightMats?: THREE.MeshStandardMaterial[];
  headlightBeamMat?: THREE.MeshBasicMaterial;
  headlightBeamMesh?: THREE.Mesh;
}

export interface HelicopterRig {
  root: THREE.Group;
  chassis: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  shadow: THREE.Mesh;
}

export interface BoatVehicleRig {
  root: THREE.Group;
  chassis: THREE.Group;
  flagMesh: THREE.Mesh;
  shadow: THREE.Mesh;
}

function makeShadowDisc(shadowTex: THREE.Texture, sx: number, sz: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(sx, sz);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.025;
  return mesh;
}

export function createHumanRig(
  shirtHex: number,
  shadowTex: THREE.Texture,
  castShadow = true,
  isPolice = false
): HumanRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shirtMat = new THREE.MeshStandardMaterial({
    color: isPolice ? 0x1e3554 : shirtHex,
    roughness: 0.72,
    metalness: 0.05,
  });
  const collarMat = new THREE.MeshStandardMaterial({
    color: isPolice ? 0x102036 : 0xf1f5f9,
    roughness: 0.65,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isPolice ? 0x132033 : 0x1b2430,
    roughness: 0.82,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x14181f,
    roughness: 0.45,
    metalness: 0.1,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.68,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xa66d4a,
    roughness: 0.56,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x171413,
    roughness: 0.86,
    metalness: 0.05,
  });
  const shadesMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0f14,
    roughness: 0.1,
    metalness: 0.45,
    clearcoat: 1.0,
  });

  // Sculpted athletic torso + shoulder yoke
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.175, 0.56, 12), shirtMat);
  torso.scale.set(1.08, 1, 0.72);
  torso.position.y = 1.08;
  torso.castShadow = castShadow;
  body.add(torso);

  const shoulderYoke = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.28, 6, 10), shirtMat);
  shoulderYoke.rotation.z = Math.PI / 2;
  shoulderYoke.scale.set(1, 1, 0.92);
  shoulderYoke.position.y = 1.32;
  shoulderYoke.castShadow = castShadow;
  body.add(shoulderYoke);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.025, 6, 12), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.4, -0.01);
  body.add(collar);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.14, 12), pantsMat);
  waist.scale.set(1.06, 1, 0.74);
  waist.position.y = 0.77;
  body.add(waist);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.186, 0.188, 0.06, 12), shoeMat);
  belt.scale.set(1.07, 1, 0.76);
  belt.position.y = 0.81;
  body.add(belt);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.15, 10), skinMat);
  neck.position.y = 1.48;
  body.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.158, 16, 14), skinMat);
  head.scale.set(0.92, 1.07, 0.97);
  head.position.y = 1.67;
  head.castShadow = castShadow;
  body.add(head);

  // Aviator / coastal sunglasses for crisp face silhouette
  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.048, 0.06), shadesMat);
  shades.position.set(0, 1.685, -0.135);
  body.add(shades);

  if (isPolice) {
    const capMat = new THREE.MeshStandardMaterial({ color: 0x112540, roughness: 0.58 });
    const badgeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.155, 0.1, 14), capMat);
    cap.position.set(0, 1.81, 0);
    body.add(cap);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.025, 12, 1, false, Math.PI * 0.65, Math.PI * 0.7), shoeMat);
    visor.position.set(0, 1.76, -0.05);
    body.add(visor);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, 0.02), badgeMat);
    badge.position.set(0, 1.81, -0.162);
    body.add(badge);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hair.scale.set(0.95, 1.06, 1.02);
    hair.position.set(0, 1.69, 0.015);
    hair.rotation.x = 0.18;
    body.add(hair);
  }

  function buildLeg(xOffset: number): { hip: THREE.Group; knee: THREE.Group } {
    const hip = new THREE.Group();
    hip.position.set(xOffset, 0.74, 0);
    body.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.22, 6, 10), pantsMat);
    thigh.position.y = -0.18;
    thigh.castShadow = castShadow;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.36, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.22, 6, 10), pantsMat);
    shin.position.y = -0.17;
    shin.castShadow = castShadow;
    knee.add(shin);

    const sneaker = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.1, 5, 8), shoeMat);
    sneaker.rotation.x = Math.PI / 2;
    sneaker.scale.set(1.05, 1, 0.75);
    sneaker.position.set(0, -0.34, -0.04);
    sneaker.castShadow = castShadow;
    knee.add(sneaker);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.03, 0.21), soleMat);
    sole.position.set(0, -0.375, -0.035);
    knee.add(sole);

    return { hip, knee };
  }

  function buildArm(xOffset: number): { shoulder: THREE.Group; elbow: THREE.Group } {
    const shoulder = new THREE.Group();
    shoulder.position.set(xOffset, 1.33, 0);
    body.add(shoulder);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.09, 5, 10), shirtMat);
    sleeve.position.y = -0.07;
    sleeve.castShadow = castShadow;
    shoulder.add(sleeve);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.14, 5, 10), skinMat);
    upperArm.position.y = -0.18;
    upperArm.castShadow = castShadow;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.29, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.18, 5, 10), skinMat);
    forearm.position.y = -0.13;
    forearm.castShadow = castShadow;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
    hand.position.y = -0.27;
    elbow.add(hand);

    return { shoulder, elbow };
  }

  const leftLeg = buildLeg(-0.115);
  const rightLeg = buildLeg(0.115);
  const leftArm = buildArm(-0.295);
  const rightArm = buildArm(0.295);

  // Pistol prop mounted in right hand (visible when Pistol is equipped)
  const pistolGroup = new THREE.Group();
  pistolGroup.position.set(0, -0.28, -0.08);
  const gunMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1b2028,
    metalness: 0.75,
    roughness: 0.3,
  });
  const gunGrip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.08), gunMetalMat);
  gunGrip.position.set(0, -0.03, 0.02);
  gunGrip.rotation.x = 0.25;
  pistolGroup.add(gunGrip);
  const gunBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.26), gunMetalMat);
  gunBarrel.position.set(0, 0.03, -0.09);
  pistolGroup.add(gunBarrel);
  pistolGroup.visible = false;
  rightArm.elbow.add(pistolGroup);

  // Tactical Compact SMG prop mounted in right hand
  const smgGroup = new THREE.Group();
  smgGroup.position.set(0, -0.28, -0.1);
  const smgBody = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.1, 0.36), gunMetalMat);
  smgBody.position.set(0, 0.03, -0.12);
  smgGroup.add(smgBody);
  const smgBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 8), gunMetalMat);
  smgBarrel.rotation.x = Math.PI / 2;
  smgBarrel.position.set(0, 0.04, -0.36);
  smgGroup.add(smgBarrel);
  const smgMag = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.22, 0.065), gunMetalMat);
  smgMag.position.set(0, -0.1, -0.16);
  smgMag.rotation.x = -0.15;
  smgGroup.add(smgMag);
  smgGroup.visible = false;
  rightArm.elbow.add(smgGroup);

  const shadow = makeShadowDisc(shadowTex, 1.05, 1.05);
  root.add(shadow);

  return {
    root,
    body,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    pistolGroup,
    smgGroup,
    shadow,
  };
}

export function animateHumanRig(
  rig: HumanRig,
  phase: number,
  moveAmount: number,
  isRunning: boolean,
  jumpHeight: number,
  fallenAmount = 0,
  isRidingBike = false,
  aimTimer = 0,
  isSwimming = false
): void {
  if (fallenAmount > 0.001) {
    rig.body.position.y = THREE.MathUtils.lerp(jumpHeight, 0.2, fallenAmount);
    rig.body.rotation.x = THREE.MathUtils.lerp(0, -Math.PI / 2, fallenAmount);
    rig.leftHip.rotation.x = 0.18 * fallenAmount;
    rig.leftKnee.rotation.x = -0.25 * fallenAmount;
    rig.rightHip.rotation.x = -0.14 * fallenAmount;
    rig.rightKnee.rotation.x = -0.2 * fallenAmount;
    rig.leftShoulder.rotation.x = -0.6 * fallenAmount;
    rig.rightShoulder.rotation.x = 0.45 * fallenAmount;
    rig.leftElbow.rotation.x = 0.3 * fallenAmount;
    rig.rightElbow.rotation.x = 0.3 * fallenAmount;
    rig.shadow.scale.setScalar(1.25);
    return;
  }

  if (isRidingBike) {
    rig.body.position.y = 0.24;
    rig.body.rotation.x = -0.24;
    rig.leftHip.rotation.x = 1.05;
    rig.leftKnee.rotation.x = -1.25;
    rig.rightHip.rotation.x = 1.05;
    rig.rightKnee.rotation.x = -1.25;
    rig.leftShoulder.rotation.x = 0.85;
    rig.leftElbow.rotation.x = 0.25;
    rig.rightShoulder.rotation.x = 0.85;
    rig.rightElbow.rotation.x = 0.25;
    rig.shadow.scale.setScalar(0.01);
    return;
  }

  if (isSwimming) {
    const stroke = phase * 1.15;
    const kickAmp = 0.28 + moveAmount * 0.48;
    const armAmp = 0.4 + moveAmount * 0.95;

    rig.body.position.y = 0.12 + Math.sin(stroke * 0.8) * 0.05;
    rig.body.rotation.x = -0.62 - moveAmount * 0.52;

    rig.leftHip.rotation.x = Math.sin(stroke * 1.8) * kickAmp;
    rig.leftKnee.rotation.x = -0.22 - Math.max(0, Math.cos(stroke * 1.8)) * 0.25;
    rig.rightHip.rotation.x = -Math.sin(stroke * 1.8) * kickAmp;
    rig.rightKnee.rotation.x = -0.22 - Math.max(0, -Math.cos(stroke * 1.8)) * 0.25;

    rig.leftShoulder.rotation.x = 1.35 + Math.sin(stroke) * armAmp;
    rig.leftElbow.rotation.x = 0.45 + Math.max(0, Math.cos(stroke)) * 0.45;
    rig.rightShoulder.rotation.x = 1.35 - Math.sin(stroke) * armAmp;
    rig.rightElbow.rotation.x = 0.45 + Math.max(0, -Math.cos(stroke)) * 0.45;

    rig.shadow.scale.setScalar(0.01);
    return;
  }

  const bob = Math.abs(Math.sin(phase)) * (isRunning ? 0.095 : 0.035) * moveAmount;
  const lean = (isRunning ? 0.17 : 0.04) * moveAmount;

  rig.body.position.y = jumpHeight + bob;
  rig.body.rotation.x = -lean;

  const strideAmp = isRunning ? 0.88 : 0.48;
  const hipSwing = Math.sin(phase) * strideAmp * moveAmount;
  const oppHipSwing = -hipSwing;

  const leftKneeBend = Math.max(0, -Math.cos(phase)) * (isRunning ? 1.05 : 0.5) * moveAmount;
  const rightKneeBend = Math.max(0, Math.cos(phase)) * (isRunning ? 1.05 : 0.5) * moveAmount;

  rig.leftHip.rotation.x = hipSwing;
  rig.leftKnee.rotation.x = -leftKneeBend;

  rig.rightHip.rotation.x = oppHipSwing;
  rig.rightKnee.rotation.x = -rightKneeBend;

  const elbowBend = (isRunning ? 0.65 : 0.22) * moveAmount;
  rig.leftShoulder.rotation.x = -hipSwing * 0.85;
  rig.leftElbow.rotation.x = elbowBend;

  if (aimTimer > 0) {
    rig.rightShoulder.rotation.x = 1.48 + Math.min(0.25, aimTimer * 0.4);
    rig.rightElbow.rotation.x = 0.12;
  } else {
    rig.rightShoulder.rotation.x = hipSwing * 0.85;
    rig.rightElbow.rotation.x = elbowBend;
  }

  const shadowScale = Math.max(0.55, 1 - jumpHeight * 0.16);
  rig.shadow.scale.setScalar(shadowScale);
}

function buildAlloyWheel(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  caliperColor?: number
): THREE.Mesh {
  const wheelGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  wheelGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(wheelGeo, tireMat);

  const innerGeo = new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.015, 16);
  innerGeo.rotateZ(Math.PI / 2);
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x2a313a, metalness: 0.78, roughness: 0.35 });
  const rotor = new THREE.Mesh(innerGeo, rotorMat);
  tire.add(rotor);

  const hubGeo = new THREE.CylinderGeometry(radius * 0.2, radius * 0.2, width + 0.035, 12);
  hubGeo.rotateZ(Math.PI / 2);
  tire.add(new THREE.Mesh(hubGeo, rimMat));

  const spokeGeo = new THREE.BoxGeometry(width + 0.025, radius * 1.18, 0.045);
  for (let s = 0; s < 5; s++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.rotation.x = (s / 5) * Math.PI;
    tire.add(spoke);
  }

  if (caliperColor !== undefined) {
    const calMat = new THREE.MeshStandardMaterial({ color: caliperColor, metalness: 0.4, roughness: 0.3 });
    const cal = new THREE.Mesh(new THREE.BoxGeometry(width + 0.018, 0.11, 0.14), calMat);
    cal.position.set(0, 0.06, -radius * 0.36);
    tire.add(cal);
  }

  return tire;
}

export function createCarModel(
  paintHex: number,
  shadowTex: THREE.Texture,
  castShadow = true,
  isPolice = false,
  lightPoolTex?: THREE.Texture
): CarRig {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: isPolice ? 0x101c2c : paintHex,
    metalness: 0.16,
    roughness: 0.58,
    clearcoat: 0.1,
    clearcoatRoughness: 0.48,
    envMapIntensity: 0.24,
  });
  const doorWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.08,
    roughness: 0.62,
    clearcoat: 0.08,
    envMapIntensity: 0.22,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e2230,
    metalness: 0.08,
    roughness: 0.36,
    clearcoat: 0.12,
    clearcoatRoughness: 0.38,
    envMapIntensity: 0.25,
  });
  const bumperMat = new THREE.MeshStandardMaterial({
    color: 0x171c22,
    roughness: 0.66,
    metalness: 0.22,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xb8c4ce,
    metalness: 0.45,
    roughness: 0.48,
    envMapIntensity: 0.35,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x131619,
    roughness: 0.9,
    metalness: 0.04,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0xffe49e,
    emissiveIntensity: 0,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.15,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0x6b1414,
    emissive: 0xff2222,
    emissiveIntensity: 0,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.15,
  });

  // Sculpted fastback sedan body via beveled ExtrudeGeometry (-X = front -> +Z rotated to -Z front)
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-1.82, 0.24);
  bodyShape.lineTo(1.82, 0.24);
  bodyShape.lineTo(1.86, 0.62);
  bodyShape.lineTo(1.58, 0.78);
  bodyShape.lineTo(1.06, 0.84);
  bodyShape.lineTo(0.66, 1.24);
  bodyShape.lineTo(-0.34, 1.24);
  bodyShape.lineTo(-0.88, 0.84);
  bodyShape.lineTo(-1.68, 0.74);
  bodyShape.lineTo(-1.86, 0.5);
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.68,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.07,
    bevelSegments: 3,
  });
  bodyGeo.translate(0, 0, -0.84);
  bodyGeo.rotateY(-Math.PI / 2);

  const sculptedBody = new THREE.Mesh(bodyGeo, paintMat);
  sculptedBody.castShadow = castShadow;
  sculptedBody.receiveShadow = true;
  chassis.add(sculptedBody);

  // Recessed tinted wraparound cabin glass
  const glassShape = new THREE.Shape();
  glassShape.moveTo(-0.82, 0.85);
  glassShape.lineTo(0.98, 0.85);
  glassShape.lineTo(0.62, 1.2);
  glassShape.lineTo(-0.31, 1.2);
  glassShape.closePath();
  const glassGeo = new THREE.ExtrudeGeometry(glassShape, {
    depth: 1.52,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  glassGeo.translate(0, 0, -0.76);
  glassGeo.rotateY(-Math.PI / 2);
  const cabinGlass = new THREE.Mesh(glassGeo, glassMat);
  cabinGlass.position.y = 0.01;
  chassis.add(cabinGlass);

  if (isPolice) {
    const doorBand = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.46, 1.52), doorWhiteMat);
    doorBand.position.set(0, 0.54, 0.1);
    chassis.add(doorBand);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.92), doorWhiteMat);
    roofCap.position.set(0, 1.29, 0.14);
    chassis.add(roofCap);
  }

  // Sculpted dark lower skirts, bumpers & twin exhaust tips
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 3.68), bumperMat);
  skirt.position.set(0, 0.22, 0);
  chassis.add(skirt);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.2, 0.08), bumperMat);
  grille.position.set(0, 0.46, -1.91);
  chassis.add(grille);

  const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.04, 0.09), chromeMat);
  grilleFrame.position.set(0, 0.57, -1.91);
  chassis.add(grilleFrame);

  for (const sx of [-0.52, 0.52]) {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), chromeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(sx, 0.24, 1.9);
    chassis.add(tip);
  }

  let redBeaconMat: THREE.MeshStandardMaterial | undefined;
  let blueBeaconMat: THREE.MeshStandardMaterial | undefined;

  if (isPolice) {
    const barMount = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.06, 0.26), bumperMat);
    barMount.position.set(0, 1.34, 0.1);
    chassis.add(barMount);

    redBeaconMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xff1e1e,
      emissiveIntensity: 0,
      roughness: 0.45,
    });
    blueBeaconMat = new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      emissive: 0x1d6bff,
      emissiveIntensity: 0,
      roughness: 0.45,
    });

    const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.22), redBeaconMat);
    redLamp.position.set(-0.26, 1.41, 0.1);
    chassis.add(redLamp);

    const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.22), blueBeaconMat);
    blueLamp.position.set(0.26, 1.41, 0.1);
    chassis.add(blueLamp);

    const pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.34, 0.14), bumperMat);
    pushBar.position.set(0, 0.42, -1.98);
    chassis.add(pushBar);
  }

  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.08), headlightMat);
    hl.position.set(side * 0.66, 0.56, -1.89);
    chassis.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.08), taillightMat);
    tl.position.set(side * 0.62, 0.6, 1.9);
    chassis.add(tl);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.14), paintMat);
    mirror.position.set(side * 0.94, 0.88, -0.45);
    chassis.add(mirror);
  }

  // Forward LED ground beam projection (hidden in daytime, activates cleanly at night)
  let headlightBeamMat: THREE.MeshBasicMaterial | undefined;
  let headlightBeamMesh: THREE.Mesh | undefined;
  if (lightPoolTex) {
    headlightBeamMat = new THREE.MeshBasicMaterial({
      map: lightPoolTex,
      color: 0xffecc2,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    headlightBeamMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5.4), headlightBeamMat);
    headlightBeamMesh.rotation.x = -Math.PI / 2;
    headlightBeamMesh.position.set(0, 0.045, -4.5);
    headlightBeamMesh.visible = false;
    chassis.add(headlightBeamMesh);
  }

  const wheels: THREE.Mesh[] = [];
  for (const sx of [-0.9, 0.9]) {
    for (const sz of [-1.14, 1.14]) {
      const tire = buildAlloyWheel(0.33, 0.24, tireMat, chromeMat);
      tire.position.set(sx, 0.33, sz);
      tire.castShadow = castShadow;
      chassis.add(tire);
      wheels.push(tire);
    }
  }

  const shadow = makeShadowDisc(shadowTex, 2.55, 4.4);
  root.add(shadow);

  return {
    root,
    chassis,
    wheels,
    shadow,
    redBeaconMat,
    blueBeaconMat,
    bodyMat: paintMat,
    lightMats: [headlightMat, taillightMat],
    headlightBeamMat,
    headlightBeamMesh,
  };
}

export interface BikeRig {
  root: THREE.Group;
  chassis: THREE.Group;
  wheels: THREE.Mesh[];
  riderSeat: THREE.Group;
  shadow: THREE.Mesh;
  lightMats?: THREE.MeshStandardMaterial[];
}

/**
 * Low-slung aerodynamic mid-engine supercar sculpted with beveled ExtrudeGeometry, teardrop canopy, and GT wing.
 */
export function createSupercarModel(
  paintHex: number,
  stripeHex: number,
  shadowTex: THREE.Texture,
  castShadow = true,
  lightPoolTex?: THREE.Texture
): CarRig {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    metalness: 0.22,
    roughness: 0.5,
    clearcoat: 0.14,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.26,
  });
  const stripeMat = new THREE.MeshPhysicalMaterial({
    color: stripeHex,
    roughness: 0.55,
    metalness: 0.14,
    clearcoat: 0.1,
    envMapIntensity: 0.22,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x15191e,
    roughness: 0.62,
    metalness: 0.32,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1f2c,
    metalness: 0.1,
    roughness: 0.34,
    clearcoat: 0.14,
    clearcoatRoughness: 0.38,
    envMapIntensity: 0.26,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xbcc8d2,
    metalness: 0.48,
    roughness: 0.46,
    envMapIntensity: 0.35,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111417,
    roughness: 0.9,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0xc2f5ff,
    emissiveIntensity: 0,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.15,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0x6b1428,
    emissive: 0xff1e38,
    emissiveIntensity: 0,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.15,
  });

  // Sculpted hypercar wedge profile (-X front -> rotated to -Z front)
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(-1.92, 0.2);
  wedgeShape.lineTo(1.92, 0.2);
  wedgeShape.lineTo(1.95, 0.62);
  wedgeShape.lineTo(1.42, 0.72);
  wedgeShape.lineTo(0.84, 1.04);
  wedgeShape.lineTo(-0.22, 1.04);
  wedgeShape.lineTo(-0.92, 0.68);
  wedgeShape.lineTo(-1.78, 0.56);
  wedgeShape.lineTo(-1.98, 0.36);
  wedgeShape.closePath();

  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
    depth: 1.78,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  wedgeGeo.translate(0, 0, -0.89);
  wedgeGeo.rotateY(-Math.PI / 2);
  const hull = new THREE.Mesh(wedgeGeo, paintMat);
  hull.castShadow = castShadow;
  hull.receiveShadow = true;
  chassis.add(hull);

  // Teardrop tinted cockpit canopy
  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(-0.84, 0.69);
  canopyShape.lineTo(0.78, 0.69);
  canopyShape.lineTo(0.45, 1.02);
  canopyShape.lineTo(-0.2, 1.02);
  canopyShape.closePath();

  const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, {
    depth: 1.4,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  canopyGeo.translate(0, 0, -0.7);
  canopyGeo.rotateY(-Math.PI / 2);
  const canopy = new THREE.Mesh(canopyGeo, glassMat);
  canopy.position.y = 0.02;
  chassis.add(canopy);

  // Racing stripe hugging the nose & roof
  const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 1.12), stripeMat);
  noseStripe.position.set(0, 0.64, -1.4);
  noseStripe.rotation.x = 0.14;
  chassis.add(noseStripe);

  const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.72), stripeMat);
  roofStripe.position.set(0, 1.1, 0.14);
  chassis.add(roofStripe);

  // Carbon front splitter, side aero skirts & rear diffuser
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.07, 0.42), carbonMat);
  splitter.position.set(0, 0.18, -1.92);
  chassis.add(splitter);

  const sideSkirts = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.09, 2.2), carbonMat);
  sideSkirts.position.set(0, 0.2, 0);
  chassis.add(sideSkirts);

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 0.34), carbonMat);
  diffuser.position.set(0, 0.23, 1.9);
  chassis.add(diffuser);

  // Rear engine louvers + full-width crimson LED bar + quad exhausts
  for (let l = 0; l < 3; l++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.04, 0.12), carbonMat);
    louver.position.set(0, 0.76 - l * 0.03, 1.15 + l * 0.22);
    chassis.add(louver);
  }

  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.07, 0.08), taillightMat);
  tailBar.position.set(0, 0.56, 1.98);
  chassis.add(tailBar);

  for (const sx of [-0.46, -0.32, 0.32, 0.46]) {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 10), rimMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(sx, 0.25, 2.02);
    chassis.add(tip);
  }

  // Swan-neck carbon GT spoiler wing
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.07, 0.36), carbonMat);
  wing.position.set(0, 1.06, 1.84);
  wing.castShadow = castShadow;
  chassis.add(wing);
  for (const sx of [-0.52, 0.52]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.2), carbonMat);
    strut.position.set(sx, 0.87, 1.82);
    chassis.add(strut);
    const wingTip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.42), paintMat);
    wingTip.position.set(sx * 1.88, 1.06, 1.84);
    chassis.add(wingTip);
  }

  // Sleek xenon LED headlight blades + side mirrors
  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.085, 0.1), headlightMat);
    hl.position.set(side * 0.66, 0.46, -1.96);
    hl.rotation.y = side * -0.18;
    chassis.add(hl);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.14), carbonMat);
    mirror.position.set(side * 0.96, 0.78, -0.42);
    chassis.add(mirror);
  }

  let headlightBeamMat: THREE.MeshBasicMaterial | undefined;
  let headlightBeamMesh: THREE.Mesh | undefined;
  if (lightPoolTex) {
    headlightBeamMat = new THREE.MeshBasicMaterial({
      map: lightPoolTex,
      color: 0xd6f2ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    headlightBeamMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 6.0), headlightBeamMat);
    headlightBeamMesh.rotation.x = -Math.PI / 2;
    headlightBeamMesh.position.set(0, 0.045, -4.9);
    headlightBeamMesh.visible = false;
    chassis.add(headlightBeamMesh);
  }

  // Forged 5-spoke sports wheels with red brake calipers
  const wheels: THREE.Mesh[] = [];
  for (const sx of [-0.94, 0.94]) {
    for (const sz of [-1.2, 1.2]) {
      const tire = buildAlloyWheel(0.34, 0.28, tireMat, rimMat, 0xdc2626);
      tire.position.set(sx, 0.34, sz);
      tire.castShadow = castShadow;
      chassis.add(tire);
      wheels.push(tire);
    }
  }

  const shadow = makeShadowDisc(shadowTex, 2.65, 4.6);
  root.add(shadow);

  return {
    root,
    chassis,
    wheels,
    shadow,
    bodyMat: paintMat,
    lightMats: [headlightMat, taillightMat],
    headlightBeamMat,
    headlightBeamMesh,
  };
}

/**
 * Sport coastal motorcycle rig with sculpted teardrop fuel tank, smoked windscreen, twin exhausts, and spoked wheels.
 */
export function createBikeModel(
  paintHex: number,
  shadowTex: THREE.Texture,
  castShadow = true
): BikeRig {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    metalness: 0.2,
    roughness: 0.54,
    clearcoat: 0.12,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.25,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1a2026,
    roughness: 0.6,
    metalness: 0.4,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xbac4ce,
    metalness: 0.45,
    roughness: 0.46,
    envMapIntensity: 0.32,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x181a1e,
    roughness: 0.86,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111417,
    roughness: 0.9,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1f2c,
    roughness: 0.34,
    clearcoat: 0.14,
    envMapIntensity: 0.24,
  });

  // Spoked sportbike wheels
  const wheels: THREE.Mesh[] = [];
  for (const sz of [-0.74, 0.74]) {
    const tire = buildAlloyWheel(0.32, 0.16, tireMat, chromeMat, 0xef4444);
    tire.position.set(0, 0.32, sz);
    tire.castShadow = castShadow;
    chassis.add(tire);
    wheels.push(tire);
  }

  // Sculpted engine block & twin-spar frame
  const engine = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.32, 6, 10), frameMat);
  engine.rotation.x = Math.PI / 2;
  engine.position.set(0, 0.45, 0.02);
  engine.castShadow = castShadow;
  chassis.add(engine);

  // Sculpted teardrop fuel tank & front aerodynamic fairing
  const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.34, 8, 12), paintMat);
  tank.rotation.x = Math.PI / 2;
  tank.scale.set(1.06, 1, 0.82);
  tank.position.set(0, 0.78, -0.18);
  tank.castShadow = castShadow;
  chassis.add(tank);

  const fairing = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.24, 6, 10), paintMat);
  fairing.rotation.x = Math.PI / 2 - 0.38;
  fairing.scale.set(1.15, 1, 0.78);
  fairing.position.set(0, 0.84, -0.58);
  chassis.add(fairing);

  const windscreen = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.04), visorMat);
  windscreen.position.set(0, 1.0, -0.62);
  windscreen.rotation.x = -0.68;
  chassis.add(windscreen);

  const bikeHeadlightMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0xdcf7ff,
    emissiveIntensity: 0,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.15,
  });
  const headlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.1, 0.08),
    bikeHeadlightMat
  );
  headlight.position.set(0, 0.81, -0.78);
  chassis.add(headlight);

  const bikeTaillightMat = new THREE.MeshStandardMaterial({
    color: 0x6b1414,
    emissive: 0xff1f1f,
    emissiveIntensity: 0,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.15,
  });
  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.07, 0.06),
    bikeTaillightMat
  );
  taillight.position.set(0, 0.76, 0.68);
  chassis.add(taillight);

  // Sculpted saddle seat & raised tail cowl
  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.42, 6, 10), seatMat);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1.1, 1, 0.65);
  seat.position.set(0, 0.73, 0.28);
  chassis.add(seat);

  // Twin inverted front forks & handlebars
  for (const fx of [-0.11, 0.11]) {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.72, 8), chromeMat);
    fork.position.set(fx, 0.64, -0.58);
    fork.rotation.x = 0.32;
    chassis.add(fork);
  }

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8), frameMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.98, -0.45);
  chassis.add(handlebar);

  // Dual brushed titanium exhausts
  for (const ex of [-0.17, 0.17]) {
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.82, 8), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(ex, 0.36, 0.42);
    chassis.add(exhaust);
  }

  const riderSeat = new THREE.Group();
  riderSeat.position.set(0, 0.22, 0.18);
  chassis.add(riderSeat);

  const shadow = makeShadowDisc(shadowTex, 1.05, 2.35);
  root.add(shadow);

  return {
    root,
    chassis,
    wheels,
    riderSeat,
    shadow,
    lightMats: [bikeHeadlightMat, bikeTaillightMat],
  };
}

/**
 * Modern glass-and-concrete coastal tower.
 */
export function createModernTower(
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  facadeTex: THREE.CanvasTexture,
  emissiveTex?: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const podiumMat = new THREE.MeshStandardMaterial({
    color: 0x3a434c,
    roughness: 0.78,
    metalness: 0.12,
  });
  const towerMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    emissive: 0xffffff,
    emissiveMap: emissiveTex ?? null,
    emissiveIntensity: 0,
    roughness: 0.58,
    metalness: 0.16,
    envMapIntensity: 0.3,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x26313a,
    roughness: 0.75,
    metalness: 0.25,
  });

  const podiumH = Math.min(3.5, h * 0.22);
  const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, podiumH, d + 0.8), podiumMat);
  podium.position.y = podiumH / 2;
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  const towerH = h - podiumH;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(w, towerH, d), towerMat);
  tower.position.y = podiumH + towerH / 2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.55, d + 0.4), roofMat);
  crown.position.y = h + 0.27;
  group.add(crown);

  const skyDeck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 1.4, d * 0.5), roofMat);
  skyDeck.position.y = h + 0.95;
  group.add(skyDeck);

  // Vice-Coast neon accent band on roof & podium storefront (off in day, glows at night)
  const neonPalette = [0x22d3ee, 0xf472b6, 0xfbbf24, 0x38bdf8];
  const neonColor = neonPalette[Math.abs(Math.round(z)) % neonPalette.length];
  const neonMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    emissive: neonColor,
    emissiveIntensity: 0,
    roughness: 0.25,
  });
  const roofNeon = new THREE.Mesh(new THREE.BoxGeometry(w + 0.52, 0.22, d + 0.52), neonMat);
  roofNeon.position.y = h + 0.14;
  group.add(roofNeon);

  const podiumNeon = new THREE.Mesh(new THREE.BoxGeometry(w + 0.88, 0.18, d + 0.88), neonMat);
  podiumNeon.position.y = podiumH + 0.08;
  group.add(podiumNeon);
  group.userData.neonMat = neonMat;
  group.userData.windowMat = towerMat;

  return group;
}

/**
 * Realistic Indian Coastal Seaside Apartment Building (balcony ledges, compound wall, terracotta trim, rooftop water tank).
 */
export function createOldHeritageBuilding(
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  facadeTex: THREE.CanvasTexture,
  emissiveTex?: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xc2b8a3,
    roughness: 0.88,
    metalness: 0.02,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    emissive: 0xffffff,
    emissiveMap: emissiveTex ?? null,
    emissiveIntensity: 0,
    roughness: 0.78,
    metalness: 0.04,
  });
  const ledgeMat = new THREE.MeshStandardMaterial({
    color: 0xebe5d8,
    roughness: 0.75,
    metalness: 0.04,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: 0xb0533f,
    roughness: 0.72,
    metalness: 0.04,
  });

  // Low coastal apartment compound wall around ground base (matches screenshot!)
  const compoundWall = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 1.45, d + 1.4), plinthMat);
  compoundWall.position.y = 0.725;
  compoundWall.receiveShadow = true;
  compoundWall.castShadow = true;
  group.add(compoundWall);

  const coping = new THREE.Mesh(new THREE.BoxGeometry(w + 1.55, 0.14, d + 1.55), terracottaMat);
  coping.position.y = 1.48;
  group.add(coping);

  // Main multi-story apartment block
  const bodyH = Math.max(8, h);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), wallMat);
  body.position.y = 1.45 + bodyH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Cantilevered horizontal balcony slab bands + terracotta fascia trim per story
  const stories = Math.max(3, Math.round(bodyH / 2.6));
  for (let s = 1; s <= stories; s++) {
    const sy = 1.45 + (s / stories) * bodyH;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.62, 0.18, d + 0.62), ledgeMat);
    slab.position.y = sy;
    slab.castShadow = true;
    group.add(slab);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.66, 0.08, d + 0.66), terracottaMat);
    trim.position.y = sy + 0.1;
    group.add(trim);
  }

  // Flat rooftop parapet + stair-headroom cabin & coastal water tank
  const roofTopY = 1.45 + bodyH + 0.15;
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.65, d + 0.4), ledgeMat);
  parapet.position.y = roofTopY + 0.32;
  group.add(parapet);

  const penthouse = new THREE.Mesh(new THREE.BoxGeometry(w * 0.35, 1.7, d * 0.35), plinthMat);
  penthouse.position.set(0, roofTopY + 0.85, 0);
  group.add(penthouse);

  group.userData.windowMat = wallMat;
  return group;
}

/**
 * Distinct Civic Landmarks: City Hospital, Coastal Bank, and Police HQ.
 */
export function createLandmarkBuilding(
  kind: 'hospital' | 'bank' | 'police',
  x: number,
  z: number,
  signTex: THREE.CanvasTexture
): { group: THREE.Group; w: number; d: number } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const w = 18;
  const d = 14;
  const h = kind === 'bank' ? 14 : kind === 'hospital' ? 15 : 11;

  const baseColor =
    kind === 'hospital' ? 0xedf4f7 : kind === 'bank' ? 0xd9cdb2 : 0x1d3452;
  const trimColor =
    kind === 'hospital' ? 0x0c748c : kind === 'bank' ? 0x8f6b29 : 0x2d5ca8;

  const mainMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: kind === 'bank' ? 0.72 : 0.48,
    metalness: kind === 'bank' ? 0.12 : 0.18,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.45,
    metalness: 0.28,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1f4961,
    roughness: 0.14,
    metalness: 0.45,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mainMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Horizontal accent band & window strip
  const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.85, d + 0.35), trimMat);
  band.position.y = h - 0.6;
  group.add(band);

  const windowRibbon = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 2.2, d + 0.1), glassMat);
  windowRibbon.position.y = h * 0.56;
  group.add(windowRibbon);

  // Entrance Portico Canopy facing the road (+X side toward Coastal Blvd)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 7.5), trimMat);
  canopy.position.set(w / 2 + 1.8, 3.6, 0);
  canopy.castShadow = true;
  group.add(canopy);

  for (const pz of [-3.1, 3.1]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.6, 10), mainMat);
    col.position.set(w / 2 + 3.4, 1.8, pz);
    group.add(col);
  }

  // Large readable signboard on road-facing (+X) & street-facing (+Z/-Z) sides (unlit in daytime)
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.62,
    emissive: 0xfff5d6,
    emissiveMap: signTex,
    emissiveIntensity: 0,
  });
  const landmarkNightMats: THREE.MeshStandardMaterial[] = [signMat];
  const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 2.4), signMat);
  frontSign.rotation.y = Math.PI / 2;
  frontSign.position.set(w / 2 + 0.18, h - 2.4, 0);
  group.add(frontSign);

  const sideSign = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 2.4), signMat);
  sideSign.position.set(0, h - 2.4, d / 2 + 0.18);
  group.add(sideSign);

  if (kind === 'hospital') {
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      emissive: 0xdc2626,
      emissiveIntensity: 0,
      roughness: 0.55,
    });
    landmarkNightMats.push(redMat);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 3.4), redMat);
    crossH.position.set(w / 2 + 0.25, h * 0.78, 0);
    group.add(crossH);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.4, 1.1), redMat);
    crossV.position.set(w / 2 + 0.25, h * 0.78, 0);
    group.add(crossV);
  } else if (kind === 'police') {
    const redBeaconMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xff1a1a,
      emissiveIntensity: 0,
      roughness: 0.5,
    });
    const blueBeaconMat = new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      emissive: 0x2563eb,
      emissiveIntensity: 0,
      roughness: 0.5,
    });
    landmarkNightMats.push(redBeaconMat, blueBeaconMat);
    const redBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), redBeaconMat);
    redBeacon.position.set(w / 2 - 1.5, h + 0.45, -2.5);
    group.add(redBeacon);

    const blueBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), blueBeaconMat);
    blueBeacon.position.set(w / 2 - 1.5, h + 0.45, 2.5);
    group.add(blueBeacon);
  }
  group.userData.nightLightMats = landmarkNightMats;

  return { group, w, d };
}

/**
 * Multi-part coastal boat (trawler, speedboat, or cruiser) pivoting at waterline y = 0.
 */
export function createBoatModel(
  hullHex: number,
  cabinHex: number,
  scale = 1,
  isTrawler = false
): THREE.Group {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: hullHex,
    roughness: 0.48,
    metalness: 0.16,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xd9ccb2,
    roughness: 0.78,
  });
  const cabinMat = new THREE.MeshStandardMaterial({
    color: cabinHex,
    roughness: 0.38,
    metalness: 0.12,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x133347,
    roughness: 0.12,
    metalness: 0.5,
  });

  // Main hull + pointed bow prow (-Z forward)
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 6.2), hullMat);
  hull.position.set(0, 0.35, 0.3);
  group.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.82, 2.8, 4), hullMat);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1, 1, 0.52);
  bow.position.set(0, 0.36, -4.15);
  group.add(bow);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.12, 5.6), deckMat);
  deck.position.set(0, 0.85, 0.25);
  group.add(deck);

  const wheelhouse = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.25, 2.3), cabinMat);
  wheelhouse.position.set(0, 1.48, isTrawler ? 0.65 : -0.1);
  group.add(wheelhouse);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.55, 1.9), glassMat);
  windshield.position.set(0, 1.65, isTrawler ? 0.55 : -0.2);
  group.add(windshield);

  if (isTrawler) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), deckMat);
    mast.position.set(0, 2.9, -0.8);
    group.add(mast);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 2.4), cabinMat);
    canopy.position.set(0, 2.25, 2.1);
    group.add(canopy);
  }

  // White wake trail behind boat
  const wake = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 4.5),
    new THREE.MeshBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.38 })
  );
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.04, 5.6);
  group.add(wake);

  group.scale.setScalar(scale);
  return group;
}

/**
 * Multi-part river bridge with deck, side safety barriers, and concrete river piers.
 */
export function createRiverBridge(x: number, z: number, width: number, length: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3ab,
    roughness: 0.82,
    metalness: 0.06,
  });
  const deckRoadMat = new THREE.MeshStandardMaterial({
    color: 0x262c31,
    roughness: 0.84,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xd7dfe6,
    roughness: 0.55,
    metalness: 0.25,
  });

  // Slightly elevated flat road deck (y = 0.08 so traffic/player glide smoothly across)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(width + 2.4, 0.7, length), concreteMat);
  slab.position.y = -0.27;
  slab.receiveShadow = true;
  group.add(slab);

  const roadTop = new THREE.Mesh(new THREE.PlaneGeometry(width, length), deckRoadMat);
  roadTop.rotation.x = -Math.PI / 2;
  roadTop.position.y = 0.095;
  roadTop.receiveShadow = true;
  group.add(roadTop);

  // Side guardrails
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, length), railMat);
    wall.position.set(side * (width / 2 + 0.9), 0.48, 0);
    wall.castShadow = true;
    group.add(wall);
  }

  // Support piers standing in the river
  for (const pz of [-length * 0.28, length * 0.28]) {
    for (const px of [-width * 0.35, width * 0.35]) {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 3.2, 10), concreteMat);
      pier.position.set(px, -1.8, pz);
      group.add(pier);
    }
  }

  return group;
}

export function createPalmTree(x: number, z: number, heightScale = 1): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c3d24,
    roughness: 0.9,
    metalness: 0.02,
  });
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x1c6b36,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const trunkH = 4.6 * heightScale;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, trunkH, 8), trunkMat);
  trunk.position.y = trunkH / 2;
  trunk.rotation.z = (x > 0 ? -1 : 1) * 0.06;
  trunk.castShadow = true;
  group.add(trunk);

  const crown = new THREE.Group();
  crown.position.set((x > 0 ? 1 : -1) * 0.14, trunkH - 0.08, 0);
  group.add(crown);

  const nutMat = new THREE.MeshStandardMaterial({ color: 0x452b14, roughness: 0.8 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), nutMat);
    nut.position.set(Math.cos(a) * 0.16, -0.1, Math.sin(a) * 0.16);
    crown.add(nut);
  }

  const frondGeo = new THREE.BoxGeometry(2.1, 0.06, 0.44);
  frondGeo.translate(1.05, 0, 0);
  for (let i = 0; i < 7; i++) {
    const yaw = (i / 7) * Math.PI * 2;
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = yaw;
    frondPivot.rotation.z = 0.14 - (i % 2) * 0.22;

    const blade = new THREE.Mesh(frondGeo, frondMat);
    blade.castShadow = true;
    frondPivot.add(blade);

    const tip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.28), frondMat);
    tip.position.set(2.45, -0.24, 0);
    tip.rotation.z = -0.38;
    frondPivot.add(tip);

    crown.add(frondPivot);
  }

  return group;
}

/**
 * Seaside Concrete Helipad with painted H marking and edge beacons.
 */
export function createHelipad(
  x: number,
  z: number,
  helipadTex: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x454d54,
    roughness: 0.86,
    metalness: 0.08,
  });
  const padBase = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.28, 10.6), concreteMat);
  padBase.position.y = 0.02;
  padBase.receiveShadow = true;
  group.add(padBase);

  const topDeck = new THREE.Mesh(
    new THREE.PlaneGeometry(10.0, 10.0),
    new THREE.MeshStandardMaterial({ map: helipadTex, roughness: 0.72 })
  );
  topDeck.rotation.x = -Math.PI / 2;
  topDeck.position.y = 0.165;
  topDeck.receiveShadow = true;
  group.add(topDeck);

  // Approach walkway connecting West toward the boulevard promenade
  const walkway = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.2, 3.2), concreteMat);
  walkway.position.set(-8.5, 0.03, 0);
  walkway.receiveShadow = true;
  group.add(walkway);

  // Corner warning lights (OFF in daytime, glow at night)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    emissive: 0xf59e0b,
    emissiveIntensity: 0,
    roughness: 0.55,
  });
  group.userData.nightLightMats = [beaconMat];
  for (const sx of [-4.8, 4.8]) {
    for (const sz of [-4.8, 4.8]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 10), beaconMat);
      lamp.position.set(sx, 0.24, sz);
      group.add(lamp);
    }
  }

  return group;
}

/**
 * Red Coastal Helicopter with red fuselage, glass bubble nose, skids, and dual spinning rotors.
 */
export function createRedHelicopterModel(
  shadowTex: THREE.Texture,
  castShadow = true
): HelicopterRig {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const redMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc2626,
    metalness: 0.18,
    roughness: 0.52,
    clearcoat: 0.12,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.24,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.58,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x102838,
    metalness: 0.12,
    roughness: 0.36,
    envMapIntensity: 0.26,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1c2329,
    metalness: 0.72,
    roughness: 0.38,
  });

  // Landing skids + struts
  for (const sx of [-0.95, 0.95]) {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 10), darkMetalMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.08, 0.1);
    chassis.add(skid);

    for (const sz of [-0.75, 0.75]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.62, 8), darkMetalMat);
      strut.position.set(sx * 0.85, 0.36, sz);
      strut.rotation.z = sx > 0 ? 0.24 : -0.24;
      chassis.add(strut);
    }
  }

  // Main red cabin fuselage
  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.32, 3.15), redMat);
  fuselage.position.set(0, 1.25, -0.05);
  fuselage.castShadow = castShadow;
  fuselage.receiveShadow = true;
  chassis.add(fuselage);

  // White racing trim band
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.18, 2.85), stripeMat);
  trim.position.set(0, 1.05, 0.05);
  chassis.add(trim);

  // Curved glass cockpit nose (-Z forward)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.92, 1.25), glassMat);
  canopy.position.set(0, 1.32, -1.55);
  canopy.rotation.x = 0.22;
  chassis.add(canopy);

  // Top turbine cowling
  const turbine = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 1.75), redMat);
  turbine.position.set(0, 2.08, 0.2);
  chassis.add(turbine);

  // Tail boom & vertical fin
  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.4, 3.35), redMat);
  boom.position.set(0, 1.48, 3.05);
  boom.castShadow = castShadow;
  chassis.add(boom);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.65), redMat);
  fin.position.set(0, 1.95, 4.45);
  fin.rotation.x = -0.22;
  chassis.add(fin);

  const stabilizer = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.42), stripeMat);
  stabilizer.position.set(0, 1.5, 3.85);
  chassis.add(stabilizer);

  // Main overhead 4-blade rotor assembly
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.48, 0.05);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.38, 10), darkMetalMat);
  mast.position.y = -0.14;
  mainRotor.add(mast);

  const bladeA = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.05, 0.24), darkMetalMat);
  const bladeB = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 6.6), darkMetalMat);
  mainRotor.add(bladeA);
  mainRotor.add(bladeB);
  chassis.add(mainRotor);

  // Tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.22, 2.15, 4.55);
  const tailBladeA = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.05, 0.12), stripeMat);
  const tailBladeB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 1.05), stripeMat);
  tailRotor.add(tailBladeA);
  tailRotor.add(tailBladeB);
  chassis.add(tailRotor);

  const shadow = makeShadowDisc(shadowTex, 3.8, 5.4);
  root.add(shadow);

  return { root, chassis, mainRotor, tailRotor, shadow };
}

/**
 * Walkable seaside wooden jetty/pier leading to the moored Indian flag boat.
 */
export function createCoastalJetty(x: number, z: number, length = 18): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7c5332,
    roughness: 0.85,
  });
  const pilingMat = new THREE.MeshStandardMaterial({
    color: 0x452d1a,
    roughness: 0.9,
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(length, 0.32, 4.4), woodMat);
  deck.position.set(length * 0.5, 0.32, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  for (let px = 2; px <= length - 1; px += 4.2) {
    for (const pz of [-1.95, 1.95]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.6, 8), pilingMat);
      piling.position.set(px, -0.5, pz);
      group.add(piling);
    }
  }

  return group;
}

/**
 * Classic Indian Coastal Flag Boat with cream/navy hull, teak deck, cabin, and waving Indian Tricolour Flag.
 */
export function createIndianFlagBoatModel(
  flagTex: THREE.CanvasTexture,
  shadowTex: THREE.Texture,
  castShadow = true
): BoatVehicleRig {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const hullMat = new THREE.MeshPhysicalMaterial({
    color: 0xede8dc,
    roughness: 0.56,
    metalness: 0.08,
    clearcoat: 0.1,
    envMapIntensity: 0.22,
  });
  const navyTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0f3a60,
    roughness: 0.56,
    metalness: 0.14,
  });
  const saffronMat = new THREE.MeshStandardMaterial({
    color: 0xff8c1a,
    roughness: 0.58,
  });
  const teakMat = new THREE.MeshStandardMaterial({
    color: 0x9b6637,
    roughness: 0.82,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x113245,
    roughness: 0.36,
    metalness: 0.15,
    envMapIntensity: 0.25,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xbac4ce,
    metalness: 0.45,
    roughness: 0.45,
  });

  // Main hull + pointed bow (-Z forward)
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.88, 5.2), hullMat);
  hull.position.set(0, 0.34, 0.25);
  hull.castShadow = castShadow;
  chassis.add(hull);

  const stripeNavy = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.22, 5.22), navyTrimMat);
  stripeNavy.position.set(0, 0.48, 0.25);
  chassis.add(stripeNavy);

  const stripeSaffron = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.1, 5.24), saffronMat);
  stripeSaffron.position.set(0, 0.64, 0.25);
  chassis.add(stripeSaffron);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.76, 2.5, 4), hullMat);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1, 1, 0.5);
  bow.position.set(0, 0.35, -3.55);
  chassis.add(bow);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.1, 4.8), teakMat);
  deck.position.set(0, 0.82, 0.22);
  chassis.add(deck);

  // Classic helm cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.08, 1.95), hullMat);
  cabin.position.set(0, 1.38, -0.35);
  cabin.castShadow = castShadow;
  chassis.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 2.25), navyTrimMat);
  roof.position.set(0, 1.96, -0.32);
  chassis.add(roof);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.5, 1.55), glassMat);
  windshield.position.set(0, 1.52, -0.45);
  chassis.add(windshield);

  // Outboard engine at stern
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 0.55), navyTrimMat);
  motor.position.set(0, 0.55, 2.95);
  chassis.add(motor);

  // Tall stern flagpole + double-sided Indian Tricolour Flag!
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.4, 8), chromeMat);
  pole.position.set(0, 2.02, 2.45);
  chassis.add(pole);

  const flagGeo = new THREE.PlaneGeometry(1.65, 1.05, 6, 1);
  // Shift pivot to left edge (pole side) so flag trails cleanly behind stern (+Z)
  flagGeo.translate(0.825, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({
    map: flagTex,
    side: THREE.DoubleSide,
    roughness: 0.65,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.rotation.y = -Math.PI / 2; // extends toward +Z stern
  flagMesh.position.set(0, 2.66, 2.45);
  chassis.add(flagMesh);

  const shadow = makeShadowDisc(shadowTex, 3.0, 6.2);
  root.add(shadow);

  return { root, chassis, flagMesh, shadow };
}

/**
 * Large sculpted 3D mountain range with lush green grass base slopes, craggy rock cliffs, and snow-capped peaks.
 */
export function createMountainRange(
  centerX: number,
  centerZ: number,
  widthX: number,
  lengthZ: number
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(centerX, -0.35, centerZ);

  const geo = new THREE.PlaneGeometry(widthX, lengthZ, 64, 140);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const grassLow = new THREE.Color(0x2f6a33);
  const grassMid = new THREE.Color(0x4a823f);
  const rockMatCol = new THREE.Color(0x635d56);
  const rockHigh = new THREE.Color(0x7c7875);
  const snowCol = new THREE.Color(0xf4f8fc);
  const tmpCol = new THREE.Color();

  const peaks: Array<{ x: number; z: number; h: number; rx: number; rz: number }> = [
    { x: -16, z: -225, h: 78, rx: 56, rz: 66 },
    { x: -8, z: -135, h: 94, rx: 62, rz: 74 },
    { x: -20, z: -48, h: 84, rx: 58, rz: 68 },
    { x: -12, z: 36, h: 68, rx: 54, rz: 58 }, // slightly lower dip near river valley
    { x: -18, z: 128, h: 98, rx: 64, rz: 78 },
    { x: -10, z: 222, h: 82, rx: 58, rz: 72 },
    { x: 24, z: -178, h: 42, rx: 38, rz: 48 },
    { x: 26, z: -90, h: 36, rx: 34, rz: 42 },
    { x: 22, z: 92, h: 44, rx: 38, rz: 46 },
    { x: 25, z: 180, h: 38, rx: 36, rz: 45 },
  ];

  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);

    // Smooth east/west & north/south envelope so edges seat naturally into terrain
    const eastBlend = THREE.MathUtils.clamp((widthX * 0.5 - lx) / 38, 0, 1);
    const westBlend = THREE.MathUtils.clamp((lx + widthX * 0.5) / 28, 0, 1);
    const endBlend = THREE.MathUtils.clamp((lengthZ * 0.5 - Math.abs(lz)) / 42, 0, 1);
    const mask = eastBlend * westBlend * endBlend;

    let h = 0;
    for (let p = 0; p < peaks.length; p++) {
      const pk = peaks[p];
      const dx = (lx - pk.x) / pk.rx;
      const dz = (lz - pk.z) / pk.rz;
      const d2 = dx * dx + dz * dz;
      if (d2 < 3.5) {
        const cone = Math.max(0, 1 - Math.sqrt(d2) * 0.72);
        h += pk.h * cone * cone;
      }
    }

    // Add multi-frequency 3D ridge folds & crags
    const ridgeNoise =
      Math.sin(lx * 0.085 + lz * 0.04) * 5.2 +
      Math.cos(lz * 0.065 - lx * 0.05) * 4.4 +
      Math.sin((lx + lz) * 0.17) * 2.1;

    const finalY = Math.max(0, (h + Math.max(0, ridgeNoise) * (0.25 + h / 85)) * mask);
    pos.setY(i, finalY);

    // Elevation-driven vertex coloring: lush grass lower down -> rock -> snow cap on peaks
    const snowVariation = Math.sin(lx * 0.14 + lz * 0.11) * 5.5;
    const elev = finalY + snowVariation;

    if (elev < 14) {
      tmpCol.copy(grassLow).lerp(grassMid, THREE.MathUtils.clamp(elev / 14, 0, 1));
    } else if (elev < 30) {
      tmpCol.copy(grassMid).lerp(rockMatCol, THREE.MathUtils.clamp((elev - 14) / 16, 0, 1));
    } else if (elev < 48) {
      tmpCol.copy(rockMatCol).lerp(rockHigh, THREE.MathUtils.clamp((elev - 30) / 18, 0, 1));
    } else if (elev < 58) {
      tmpCol.copy(rockHigh).lerp(snowCol, THREE.MathUtils.clamp((elev - 48) / 10, 0, 1));
    } else {
      tmpCol.copy(snowCol);
    }

    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.03,
    flatShading: true,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  group.add(mesh);

  return group;
}

export interface PoliceHelicopterRig extends HelicopterRig {
  redBeaconMat: THREE.MeshStandardMaterial;
  blueBeaconMat: THREE.MeshStandardMaterial;
  searchBeam: THREE.Mesh;
}

/**
 * 5-Star Tactical Police Helicopter with flashing red/blue beacons and sweeping night searchlight cone.
 */
export function createPoliceHelicopterModel(
  shadowTex: THREE.Texture,
  castShadow = true
): PoliceHelicopterRig {
  const base = createRedHelicopterModel(shadowTex, castShadow);
  const darkNavyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.22,
    roughness: 0.54,
    clearcoat: 0.1,
    envMapIntensity: 0.22,
  });

  // Recolor red fuselage meshes to police navy while preserving white trim stripes
  base.chassis.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      const mat = mesh.material as THREE.MeshPhysicalMaterial;
      if (mat && mat.color && mat.color.getHex() === 0xdc2626) {
        mesh.material = darkNavyMat;
      }
    }
  });

  const redBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xff1e1e,
    emissiveIntensity: 0,
    roughness: 0.45,
  });
  const blueBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x1e40af,
    emissive: 0x2563eb,
    emissiveIntensity: 0,
    roughness: 0.45,
  });

  const redPod = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), redBeaconMat);
  redPod.position.set(-0.6, 2.25, 0.1);
  base.chassis.add(redPod);

  const bluePod = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), blueBeaconMat);
  bluePod.position.set(0.6, 2.25, 0.1);
  base.chassis.add(bluePod);

  // Translucent downward volumetric searchlight cone (shown at night only)
  const coneGeo = new THREE.ConeGeometry(4.8, 25, 18, 1, true);
  coneGeo.translate(0, -12.5, 0);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xe0f7ff,
    transparent: true,
    opacity: 0.15,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const searchBeam = new THREE.Mesh(coneGeo, coneMat);
  searchBeam.position.set(0, 0.55, -1.6);
  searchBeam.rotation.x = 0.25;
  searchBeam.visible = false;
  base.chassis.add(searchBeam);

  return {
    ...base,
    redBeaconMat,
    blueBeaconMat,
    searchBeam,
  };
}

/**
 * Floating rotating Cash Stack ($) or Medkit (+) street pickup.
 */
export function createPickupModel(kind: 'cash' | 'medkit'): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'cash') {
    const billMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: 0x15803d,
      emissiveIntensity: 0,
      roughness: 0.65,
    });
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0xca8a04,
      emissiveIntensity: 0,
      roughness: 0.65,
    });
    const stack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.48), billMat);
    stack.position.y = 0.85;
    group.add(stack);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.37, 0.51), bandMat);
    band.position.y = 0.85;
    group.add(band);
  } else {
    const boxMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x94a3b8,
      emissiveIntensity: 0,
      roughness: 0.62,
    });
    const crossMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xdc2626,
      emissiveIntensity: 0,
      roughness: 0.58,
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.54, 0.36), boxMat);
    box.position.y = 0.85;
    group.add(box);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.4), crossMat);
    ch.position.y = 0.85;
    group.add(ch);
    const cv = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.4), crossMat);
    cv.position.y = 0.85;
    group.add(cv);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.72, 24),
    new THREE.MeshBasicMaterial({
      color: kind === 'cash' ? 0x4ade80 : 0xf87171,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  return group;
}

/**
 * Luminous ground ring + tall sky column marking mission objectives & street checkpoints.
 */
export function createCheckpointBeacon(): {
  group: THREE.Group;
  beamMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
} {
  const group = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 26, 20, 1, true), beamMat);
  beam.position.y = 13;
  group.add(beam);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 3.2, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.12;
  group.add(ring);

  return { group, beamMat, ring };
}

export interface SkyDomeHandle {
  mesh: THREE.Mesh;
  uniforms: {
    uSunDir: { value: THREE.Vector3 };
    uZenithColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uSunGlowColor: { value: THREE.Color };
    uNightLevel: { value: number };
    uTime: { value: number };
  };
}

/**
 * Procedural Vice-Coast atmospheric sky dome with Rayleigh gradient, solar disc/corona, and twinkling starfield.
 */
export function createSkyDome(): SkyDomeHandle {
  const uniforms = {
    uSunDir: { value: new THREE.Vector3(0.55, 0.52, 0.35).normalize() },
    uZenithColor: { value: new THREE.Color(0x1f6fb2) },
    uHorizonColor: { value: new THREE.Color(0x88cde6) },
    uSunGlowColor: { value: new THREE.Color(0xffe1a8) },
    uNightLevel: { value: 0 },
    uTime: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunGlowColor;
      uniform float uNightLevel;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash31(vec3 p) {
        p = fract(p * vec3(443.897, 441.423, 437.195));
        p += dot(p, p.yzx + 19.19);
        return fract((p.x + p.y) * p.z);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float elev = clamp(dir.y, 0.0, 1.0);
        float horizonBlend = pow(1.0 - elev, 2.35);
        vec3 sky = mix(uZenithColor, uHorizonColor, horizonBlend);

        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float mieHalo = pow(sunDot, 7.0) * 0.42 + pow(sunDot, 48.0) * 0.65;
        float sunDisc = smoothstep(0.9982, 0.9994, sunDot) * 2.2 * (1.0 - uNightLevel * 0.85);
        sky += uSunGlowColor * (mieHalo * (1.0 - uNightLevel * 0.65) + sunDisc);

        // Twinkling night stars high above horizon
        if (uNightLevel > 0.08 && dir.y > 0.04) {
          vec3 grid = floor(dir * 210.0);
          float starSeed = hash31(grid);
          if (starSeed > 0.991) {
            float twinkle = 0.6 + 0.4 * sin(uTime * 3.5 + starSeed * 90.0);
            float starMask = smoothstep(0.04, 0.25, dir.y) * uNightLevel;
            sky += vec3(0.85, 0.93, 1.0) * twinkle * starMask * 1.45;
          }
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(520, 28, 18), mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

/**
 * Soft drifting coastal cumulus cloud formations.
 */
export function createCloudLayer(): {
  clouds: THREE.Group[];
  mat: THREE.MeshStandardMaterial;
} {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.86,
    fog: false,
  });

  const clouds: THREE.Group[] = [];
  const puffGeo = new THREE.SphereGeometry(1, 10, 8);
  const specs: Array<[number, number, number, number]> = [
    [-110, 62, -210, 1.4],
    [95, 68, -170, 1.6],
    [-40, 58, -95, 1.2],
    [135, 64, -35, 1.5],
    [-135, 70, 35, 1.7],
    [85, 60, 110, 1.35],
    [-55, 65, 185, 1.45],
    [120, 72, 230, 1.6],
  ];

  for (let i = 0; i < specs.length; i++) {
    const [cx, cy, cz, scale] = specs[i];
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    const puffs: Array<[number, number, number, number, number, number]> = [
      [0, 0, 0, 9.5, 4.2, 6.8],
      [-7.2, -0.6, 1.4, 6.8, 3.2, 5.2],
      [7.6, -0.4, -1.2, 7.2, 3.5, 5.4],
      [2.1, 2.2, 0.8, 5.8, 3.1, 4.8],
    ];
    for (const [px, py, pz, sx, sy, sz] of puffs) {
      const m = new THREE.Mesh(puffGeo, mat);
      m.position.set(px, py, pz);
      m.scale.set(sx, sy, sz);
      g.add(m);
    }
    g.scale.setScalar(scale);
    g.userData.speed = 1.4 + (i % 3) * 0.45;
    clouds.push(g);
  }

  return { clouds, mat };
}

export interface TrafficSignalRig {
  group: THREE.Group;
  redMat: THREE.MeshStandardMaterial;
  amberMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
  phaseOffset: number;
}

/**
 * Coastal Boulevard cantilever traffic signal pole for major cross-street intersections (always active Day & Night).
 */
export function createTrafficSignalGantry(
  x: number,
  z: number,
  facingSide: 1 | -1,
  phaseOffset = 0
): TrafficSignalRig {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x35414d,
    metalness: 0.78,
    roughness: 0.34,
  });
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x12161b,
    roughness: 0.55,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.4, 8), steelMat);
  post.position.y = 2.7;
  group.add(post);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.8, 8), steelMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(-facingSide * 2.35, 5.2, 0);
  group.add(arm);

  const redMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xff2222,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xffaa00,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22ff66,
    emissiveIntensity: 2.0,
    roughness: 0.25,
  });

  const mats = [redMat, amberMat, greenMat];
  for (const offset of [-1.4, -3.2]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.12, 0.36), housingMat);
    box.position.set(-facingSide * offset, 4.85, 0);
    group.add(box);

    for (let l = 0; l < 3; l++) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), mats[l]);
      bulb.position.set(-facingSide * offset, 5.2 - l * 0.34, facingSide > 0 ? 0.17 : -0.17);
      group.add(bulb);
    }
  }

  return { group, redMat, amberMat, greenMat, phaseOffset };
}

/**
 * Multi-branch leafy coastal Indian roadside shade tree matching the Seaside Road aesthetic.
 */
export function createLeafyTree(x: number, z: number, scale = 1): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x62503e, roughness: 0.92 });
  const leafDarkMat = new THREE.MeshStandardMaterial({ color: 0x2c5c2e, roughness: 0.82 });
  const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x457d3b, roughness: 0.78 });
  const curbBoxMat = new THREE.MeshStandardMaterial({ color: 0x9c9282, roughness: 0.85 });

  // Tree pit concrete square border on footpath
  const pit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 1.5), curbBoxMat);
  pit.position.y = 0.08;
  group.add(pit);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 2.2, 8), barkMat);
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  group.add(trunk);

  const branches: Array<[number, number, number, number, number]> = [
    [-0.45, 2.35, 0.25, 0.38, 1.2],
    [0.48, 2.45, -0.2, -0.42, 1.25],
    [0.12, 2.5, 0.45, 0.28, 1.15],
  ];
  for (const [bx, by, bz, rz, blen] of branches) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, blen, 6), barkMat);
    br.position.set(bx * 0.5, by, bz * 0.5);
    br.rotation.z = rz;
    br.rotation.x = bz * 0.5;
    group.add(br);
  }

  const puffs: Array<[number, number, number, number, boolean]> = [
    [0, 3.3, 0, 1.35, false],
    [-0.95, 2.95, 0.45, 0.95, true],
    [1.0, 3.05, -0.35, 1.0, true],
    [0.2, 3.75, 0.55, 0.88, true],
    [-0.35, 3.55, -0.7, 0.9, false],
  ];
  for (const [px, py, pz, r, light] of puffs) {
    const canopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      light ? leafLightMat : leafDarkMat
    );
    canopy.scale.set(1.15, 0.78, 1.1);
    canopy.position.set(px, py, pz);
    canopy.castShadow = true;
    group.add(canopy);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * Blue bilingual Indian coastal street signboard ("BEACH CITY / SEASIDE ROAD") mounted on sidewalk posts.
 */
export function createSeasideSignpost(
  x: number,
  z: number,
  signTex: THREE.CanvasTexture,
  rotY = 0
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0.08, z);
  group.rotation.y = rotY;

  const postMat = new THREE.MeshStandardMaterial({ color: 0x333b42, metalness: 0.75, roughness: 0.4 });
  const boardMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.4,
    metalness: 0.15,
  });

  for (const sx of [-0.95, 0.95]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.55, 8), postMat);
    post.position.set(sx, 1.27, 0);
    post.castShadow = true;
    group.add(post);
  }

  const board = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.25, 0.08), boardMat);
  board.position.set(0, 1.92, 0);
  board.castShadow = true;
  group.add(board);

  return group;
}

/**
 * Dehri Railway Station platform with shelter canopy, tactile safety strip, benches, clock, and iconic DEHRI station nameboards.
 */
export function createDehriRailwayStation(
  x: number,
  z: number,
  dehriTex: THREE.CanvasTexture,
  paverTex: THREE.CanvasTexture
): { group: THREE.Group; nightLightMats: THREE.MeshStandardMaterial[] } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const nightLightMats: THREE.MeshStandardMaterial[] = [];

  const platLen = 58;
  const platW = 7.2;
  const platH = 0.86;

  const deckMat = new THREE.MeshStandardMaterial({
    map: paverTex,
    color: 0xdad2c4,
    roughness: 0.85,
  });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x736c62, roughness: 0.9 });
  const safetyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x164e63, metalness: 0.6, roughness: 0.38 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.45, roughness: 0.55 });
  const signMat = new THREE.MeshStandardMaterial({
    map: dehriTex,
    roughness: 0.35,
    emissive: 0x715a00,
    emissiveIntensity: 0,
  });
  nightLightMats.push(signMat);

  // Main raised concrete station platform
  const deck = new THREE.Mesh(new THREE.BoxGeometry(platW, platH, platLen), wallMat);
  deck.position.y = platH / 2;
  deck.receiveShadow = true;
  deck.castShadow = true;
  group.add(deck);

  const topPaving = new THREE.Mesh(new THREE.PlaneGeometry(platW - 0.1, platLen - 0.1), deckMat);
  topPaving.rotation.x = -Math.PI / 2;
  topPaving.position.y = platH + 0.015;
  topPaving.receiveShadow = true;
  group.add(topPaving);

  // Yellow tactile safety stripe along West (track-facing) edge
  const tactile = new THREE.Mesh(new THREE.PlaneGeometry(0.42, platLen - 0.5), safetyMat);
  tactile.rotation.x = -Math.PI / 2;
  tactile.position.set(-platW / 2 + 0.55, platH + 0.025, 0);
  group.add(tactile);

  // Smooth access ramps on East (city approach) + North/South ends
  const eastRamp = new THREE.Mesh(new THREE.BoxGeometry(3.4, platH, 10), wallMat);
  eastRamp.position.set(platW / 2 + 1.5, platH * 0.35, 0);
  eastRamp.rotation.z = -0.26;
  eastRamp.receiveShadow = true;
  group.add(eastRamp);

  for (const endDir of [-1, 1]) {
    const endRamp = new THREE.Mesh(new THREE.BoxGeometry(platW - 0.6, platH, 4.6), wallMat);
    endRamp.position.set(0, platH * 0.36, endDir * (platLen / 2 + 2.0));
    endRamp.rotation.x = endDir * 0.22;
    endRamp.receiveShadow = true;
    group.add(endRamp);
  }

  // Twin-bay Indian Railways platform shelter roof + teal steel columns
  const canopyLen = 36;
  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, canopyLen), roofMat);
  roofLeft.position.set(-1.3, platH + 3.9, 0);
  roofLeft.rotation.z = 0.16;
  roofLeft.castShadow = true;
  group.add(roofLeft);

  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, canopyLen), roofMat);
  roofRight.position.set(1.5, platH + 3.9, 0);
  roofRight.rotation.z = -0.16;
  roofRight.castShadow = true;
  group.add(roofRight);

  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xffe0a3,
    emissiveIntensity: 0,
    roughness: 0.2,
  });
  nightLightMats.push(lampBulbMat);

  for (let pz = -16; pz <= 16; pz += 8) {
    for (const px of [-1.4, 1.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.85, 8), steelMat);
      col.position.set(px, platH + 1.9, pz);
      col.castShadow = true;
      group.add(col);
    }
    // Overhead platform tube lamp (off in day, glowing warm at night)
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 1.6), lampBulbMat);
    lamp.position.set(0.1, platH + 3.72, pz);
    group.add(lamp);
  }

  // Iconic bright yellow DEHRI Station Nameboards at both ends + large central fascia boards
  for (const endZ of [-platLen / 2 + 4.5, platLen / 2 - 4.5]) {
    for (const px of [-1.4, 1.4]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.7, 8), steelMat);
      p.position.set(px, platH + 1.35, endZ);
      group.add(p);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.6, 0.18), signMat);
    board.position.set(0, platH + 2.35, endZ);
    board.castShadow = true;
    group.add(board);
  }

  // Central overhead DEHRI signboard facing West (track) and East (city)
  const centerSignW = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.75, 5.2), signMat);
  centerSignW.position.set(-3.1, platH + 3.25, 0);
  centerSignW.rotation.y = Math.PI;
  group.add(centerSignW);

  const centerSignE = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.75, 5.2), signMat);
  centerSignE.position.set(3.2, platH + 3.25, 0);
  group.add(centerSignE);

  // Station benches + station master ticket booth + analog clock
  const benchMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 });
  for (const bz of [-11, -3, 5, 13]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.52, 2.6), benchMat);
    bench.position.set(1.2, platH + 0.26, bz);
    group.add(bench);
  }

  const office = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.75, 6.4),
    new THREE.MeshStandardMaterial({ color: 0xeae2cf, roughness: 0.8 })
  );
  office.position.set(2.1, platH + 1.38, -8);
  office.castShadow = true;
  group.add(office);

  const clockRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 })
  );
  clockRim.rotation.z = Math.PI / 2;
  clockRim.position.set(-2.9, platH + 3.25, -4.5);
  group.add(clockRim);

  const clockFaceMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xfff3d1,
    emissiveIntensity: 0,
  });
  nightLightMats.push(clockFaceMat);
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.18, 16), clockFaceMat);
  clockFace.rotation.z = Math.PI / 2;
  clockFace.position.set(-2.9, platH + 3.25, -4.5);
  group.add(clockFace);

  return { group, nightLightMats };
}

export interface DehriTrainRig {
  root: THREE.Group;
  chassis: THREE.Group;
  loco: THREE.Group;
  coaches: THREE.Group[];
  wheels: THREE.Mesh[];
  nightLightMats: THREE.MeshStandardMaterial[];
  headlightBeamMat?: THREE.MeshBasicMaterial;
  headlightBeamMesh?: THREE.Mesh;
}

/**
 * High-Graphic Indian Railways Express Train (WAP-7 style sculpted electric loco + 3 LHB AC coaches).
 */
export function createDehriTrainModel(
  coachTex: THREE.CanvasTexture,
  coachEmissiveTex: THREE.CanvasTexture,
  lightPoolTex?: THREE.Texture,
  castShadow = true
): DehriTrainRig {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const loco = new THREE.Group();
  chassis.add(loco);

  const wheels: THREE.Mesh[] = [];
  const nightLightMats: THREE.MeshStandardMaterial[] = [];

  const redLiveryMat = new THREE.MeshPhysicalMaterial({
    color: 0xb91c1c,
    metalness: 0.16,
    roughness: 0.56,
    clearcoat: 0.1,
    envMapIntensity: 0.22,
  });
  const creamBandMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8e3d6,
    metalness: 0.08,
    roughness: 0.6,
    clearcoat: 0.08,
    envMapIntensity: 0.2,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x162b4d,
    metalness: 0.22,
    roughness: 0.55,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.48,
    roughness: 0.48,
  });
  const darkBogieMat = new THREE.MeshStandardMaterial({
    color: 0x181c22,
    metalness: 0.4,
    roughness: 0.68,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f2533,
    roughness: 0.36,
    metalness: 0.1,
    clearcoat: 0.1,
    envMapIntensity: 0.22,
  });
  const locoHeadlampMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0xfff0be,
    emissiveIntensity: 0,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.15,
  });
  nightLightMats.push(locoHeadlampMat);

  // Sculpted WAP-7 locomotive profile (13.8m long, aligned along Z with -Z nose forward)
  const locoShape = new THREE.Shape();
  locoShape.moveTo(-6.8, 0.78);
  locoShape.lineTo(6.8, 0.78);
  locoShape.lineTo(6.9, 3.65);
  locoShape.lineTo(6.3, 4.1);
  locoShape.lineTo(-5.8, 4.1);
  locoShape.lineTo(-6.5, 3.6);
  locoShape.lineTo(-7.05, 2.25);
  locoShape.lineTo(-7.05, 0.92);
  locoShape.closePath();

  const locoGeo = new THREE.ExtrudeGeometry(locoShape, {
    depth: 2.95,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  locoGeo.translate(0, 0, -1.475);
  locoGeo.rotateY(-Math.PI / 2);

  const locoHull = new THREE.Mesh(locoGeo, creamBandMat);
  locoHull.castShadow = castShadow;
  locoHull.receiveShadow = true;
  loco.add(locoHull);

  // Red lower livery & navy roof cowling stripe
  const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(3.12, 1.45, 13.7), redLiveryMat);
  lowerSkirt.position.set(0, 1.52, -0.05);
  lowerSkirt.castShadow = castShadow;
  loco.add(lowerSkirt);

  const navyStripe = new THREE.Mesh(new THREE.BoxGeometry(3.14, 0.42, 13.6), navyMat);
  navyStripe.position.set(0, 3.45, 0.05);
  loco.add(navyStripe);

  // Yellow & black front cattle-guard cowcatcher buffer beam
  const cowCatcher = new THREE.Mesh(
    new THREE.BoxGeometry(3.05, 0.42, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
  );
  cowCatcher.position.set(0, 0.55, -7.05);
  loco.add(cowCatcher);

  // Front & rear recessed cab windshields
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.78, 0.14), glassMat);
  frontGlass.position.set(0, 3.12, -6.58);
  frontGlass.rotation.x = 0.25;
  loco.add(frontGlass);

  // Twin bright front locomotive headlamps + marker lights
  const mainLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12), locoHeadlampMat);
  mainLamp.rotation.x = Math.PI / 2;
  mainLamp.position.set(0, 2.38, -7.08);
  loco.add(mainLamp);

  for (const lx of [-0.92, 0.92]) {
    const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 10), locoHeadlampMat);
    marker.rotation.x = Math.PI / 2;
    marker.position.set(lx, 1.38, -7.08);
    loco.add(marker);
  }

  // Twin roof pantographs reaching up to OHE catenary wire
  for (const pz of [-3.6, 3.6]) {
    const panBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 1.2), darkBogieMat);
    panBase.position.set(0, 4.22, pz);
    loco.add(panBase);

    const armA = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 0.08), redLiveryMat);
    armA.position.set(0, 4.68, pz);
    armA.rotation.x = 0.42;
    loco.add(armA);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.07, 0.22), steelMat);
    shoe.position.set(0, 5.15, pz);
    loco.add(shoe);
  }

  // Underframe & 6-axle steel bogies for locomotive
  const underframe = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.45, 13.4), darkBogieMat);
  underframe.position.set(0, 0.65, 0);
  loco.add(underframe);

  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.16, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const bz of [-4.4, -3.2, -2.0, 2.0, 3.2, 4.4]) {
    for (const sx of [-0.88, 0.88]) {
      const w = new THREE.Mesh(wheelGeo, steelMat);
      w.position.set(sx, 0.42, bz);
      loco.add(w);
      wheels.push(w);
    }
  }

  let headlightBeamMat: THREE.MeshBasicMaterial | undefined;
  let headlightBeamMesh: THREE.Mesh | undefined;
  if (lightPoolTex) {
    headlightBeamMat = new THREE.MeshBasicMaterial({
      map: lightPoolTex,
      color: 0xffe8b0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    headlightBeamMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 11.0), headlightBeamMat);
    headlightBeamMesh.rotation.x = -Math.PI / 2;
    headlightBeamMesh.position.set(0, 0.18, -12.6);
    headlightBeamMesh.visible = false;
    loco.add(headlightBeamMesh);
  }

  // 3 Articulated LHB Passenger Coaches trailing behind locomotive
  const coachMat = new THREE.MeshPhysicalMaterial({
    map: coachTex,
    emissive: 0xffffff,
    emissiveMap: coachEmissiveTex,
    emissiveIntensity: 0,
    metalness: 0.12,
    roughness: 0.58,
    clearcoat: 0.08,
    envMapIntensity: 0.22,
  });
  nightLightMats.push(coachMat);

  const coachEndMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.45 });
  const coachRoofMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.4, roughness: 0.55 });
  const coachMaterials = [
    coachMat,    // +X right side
    coachMat,    // -X left side
    coachRoofMat,// top
    darkBogieMat,// bottom
    coachEndMat, // front
    coachEndMat, // back
  ];

  const coaches: THREE.Group[] = [];
  for (let c = 0; c < 3; c++) {
    const coach = new THREE.Group();
    const zOffset = 15.6 + c * 16.0;
    coach.position.set(0, 0, zOffset);

    const body = new THREE.Mesh(new THREE.BoxGeometry(3.04, 3.25, 15.1), coachMaterials);
    body.position.y = 2.42;
    body.castShadow = castShadow;
    body.receiveShadow = true;
    coach.add(body);

    const roofArch = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.52, 15.0, 12, 1, false, -Math.PI / 2, Math.PI), coachRoofMat);
    roofArch.rotation.x = Math.PI / 2;
    roofArch.scale.set(1, 0.28, 1);
    roofArch.position.y = 4.02;
    coach.add(roofArch);

    // Corrugated gangway vestibule connecting forward
    const gangway = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.3, 1.15), darkBogieMat);
    gangway.position.set(0, 2.2, -8.0);
    coach.add(gangway);

    // 4-axle coach bogies
    for (const bz of [-5.2, -3.9, 3.9, 5.2]) {
      for (const sx of [-0.88, 0.88]) {
        const w = new THREE.Mesh(wheelGeo, steelMat);
        w.position.set(sx, 0.42, bz);
        coach.add(w);
        wheels.push(w);
      }
    }

    chassis.add(coach);
    coaches.push(coach);
  }

  return {
    root,
    chassis,
    loco,
    coaches,
    wheels,
    nightLightMats,
    headlightBeamMat,
    headlightBeamMesh,
  };
}


