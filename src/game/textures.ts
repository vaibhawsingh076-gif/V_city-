import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  sea: THREE.CanvasTexture;
  river: THREE.CanvasTexture;
  ballast: THREE.CanvasTexture;
  modernFacades: THREE.CanvasTexture[];
  modernEmissives: THREE.CanvasTexture[];
  heritageFacades: THREE.CanvasTexture[];
  heritageEmissives: THREE.CanvasTexture[];
  hospitalSign: THREE.CanvasTexture;
  bankSign: THREE.CanvasTexture;
  policeSign: THREE.CanvasTexture;
  dehriSign: THREE.CanvasTexture;
  seasideSign: THREE.CanvasTexture;
  coachSide: THREE.CanvasTexture;
  coachEmissive: THREE.CanvasTexture;
  indianFlag: THREE.CanvasTexture;
  helipad: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  lightPool: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(
  tex: THREE.CanvasTexture,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#26292e';
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 512;
    const v = 30 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle worn tire lanes
  ctx.fillStyle = 'rgba(15, 18, 22, 0.28)';
  ctx.fillRect(46, 0, 34, 512);
  ctx.fillRect(176, 0, 34, 512);

  // Subtle weathered tar seam lines
  ctx.fillStyle = 'rgba(14, 16, 18, 0.35)';
  ctx.fillRect(127, 0, 2, 512);

  // Crisp white coastal shoulder edge markings matching Seaside Road photo
  ctx.fillStyle = 'rgba(236, 240, 245, 0.78)';
  ctx.fillRect(9, 0, 4, 512);
  ctx.fillRect(243, 0, 4, 512);

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, maxAniso, 1, 32, true);
}

function createAsphaltRoughnessTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Dry coarse asphalt base (~0.85 roughness -> RGB 218)
  ctx.fillStyle = 'rgb(218, 218, 218)';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle tire-wear tracks (slightly smoother sheen)
  ctx.fillStyle = 'rgb(168, 168, 168)';
  ctx.fillRect(46, 0, 34, 512);
  ctx.fillRect(176, 0, 34, 512);

  // Fine mineral grain variation
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 512;
    const v = 185 + Math.floor(Math.random() * 58);
    ctx.fillStyle = `rgb(${v}, ${v}, ${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Coastal damp puddle patches (smooth reflective mirror-like values 36..72)
  const puddles: Array<[number, number, number, number]> = [
    [64, 92, 34, 58],
    [186, 215, 38, 66],
    [118, 345, 42, 74],
    [54, 438, 30, 52],
    [194, 48, 28, 44],
  ];
  for (const [px, py, rx, ry] of puddles) {
    const grad = ctx.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
    grad.addColorStop(0, 'rgba(34, 34, 34, 0.96)');
    grad.addColorStop(0.55, 'rgba(58, 58, 58, 0.85)');
    grad.addColorStop(1, 'rgba(215, 215, 215, 0)');
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
    ctx.translate(-px, -py);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(rx, ry), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, maxAniso, 1, 32, false);
}

function createLightPoolTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.35, 'rgba(255, 245, 220, 0.45)');
  grad.addColorStop(0.7, 'rgba(255, 232, 190, 0.14)');
  grad.addColorStop(1, 'rgba(255, 220, 170, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSidewalkTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Interlocking warm coastal terracotta-tan footpath paver bricks
  ctx.fillStyle = '#5e5043';
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 32;
  const colW = 64;
  for (let r = 0; r < 8; r++) {
    const xOffset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c < 5; c++) {
      const shade = 134 + ((r * 17 + c * 29) % 24);
      const warmShift = (r + c) % 3 === 0 ? 18 : 6;
      ctx.fillStyle = `rgb(${shade + warmShift}, ${shade - 6}, ${shade - 28})`;
      ctx.fillRect(c * colW + xOffset + 2, r * rowH + 2, colW - 4, rowH - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, maxAniso, 2, 120, true);
}

function createBallastTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4e4b46';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 7200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 56 + Math.floor(Math.random() * 68);
    ctx.fillStyle = `rgb(${v + 4}, ${v}, ${v - 5})`;
    ctx.fillRect(x, y, 2 + Math.floor(Math.random() * 2), 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, maxAniso, 1, 70, true);
}

function createSandTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c8af82';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const warm = 180 + Math.floor(Math.random() * 35);
    ctx.fillStyle = `rgba(${warm}, ${warm - 24}, ${warm - 68}, 0.45)`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(150, 125, 84, 0.22)';
  ctx.lineWidth = 2;
  for (let y = 16; y < 256; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y - 6, 170, y + 6, 256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, maxAniso, 4, 65, true);
}

function createWaterTexture(
  maxAniso: number,
  c1: string,
  c2: string,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.5, c2);
  grad.addColorStop(1, c1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(180, 240, 248, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 200;
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 25, y - 4, x + 52, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, maxAniso, repeatX, repeatY, true);
}

function createModernFacadePair(
  panelHex: string,
  glassHex: string,
  glowHex: string,
  seed: number,
  maxAniso: number
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = 256;
  eCanvas.height = 512;
  const eCtx = eCanvas.getContext('2d')!;

  ctx.fillStyle = panelHex;
  ctx.fillRect(0, 0, 256, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);

  const floors = 10;
  const floorH = 512 / floors;
  const cols = 4;
  const colW = 256 / cols;

  for (let f = 0; f < floors; f++) {
    const y = f * floorH;
    ctx.fillStyle = '#36434f';
    ctx.fillRect(0, y + floorH - 9, 256, 9);

    for (let c = 0; c < cols; c++) {
      const x = c * colW + 6;
      const wy = y + 6;
      const ww = colW - 12;
      const wh = floorH - 18;

      // Daytime: realistic dark reflective glass with subtle blind/sky shading (NO yellow daytime glow!)
      ctx.fillStyle = glassHex;
      ctx.fillRect(x, wy, ww, wh);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.moveTo(x, wy);
      ctx.lineTo(x + ww * 0.55, wy);
      ctx.lineTo(x, wy + wh * 0.65);
      ctx.closePath();
      ctx.fill();

      // Nighttime emissive window mask (lights up ONLY at night via emissiveIntensity)
      const lit = (f * 5 + c * 9 + seed) % 3 === 0;
      if (lit) {
        eCtx.fillStyle = glowHex;
        eCtx.fillRect(x + 2, wy + 2, ww - 4, wh - 4);
      }
    }
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(canvas), maxAniso, 1, 1, true),
    emissiveMap: configureTexture(new THREE.CanvasTexture(eCanvas), maxAniso, 1, 1, true),
  };
}

function createCoastalApartmentPair(
  plasterHex: string,
  bandHex: string,
  railHex: string,
  seed: number,
  maxAniso: number
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  // Inspired by coastal Indian seaside apartment blocks: cream stucco, terracotta bands, curtains, AC units
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = 256;
  eCanvas.height = 512;
  const eCtx = eCanvas.getContext('2d')!;

  ctx.fillStyle = plasterHex;
  ctx.fillRect(0, 0, 256, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);

  // Subtle exterior stucco texture
  for (let i = 0; i < 1500; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(90, 76, 60, 0.06)' : 'rgba(255, 255, 255, 0.07)';
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 3, 3);
  }

  const floors = 5;
  const floorH = 512 / floors;
  const cols = 3;
  const colW = 256 / cols;

  for (let f = 0; f < floors; f++) {
    const y = f * floorH;
    // Terracotta / painted concrete balcony slab edge
    ctx.fillStyle = bandHex;
    ctx.fillRect(0, y + floorH - 13, 256, 13);

    // Light cornice shadow line
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.fillRect(0, y + floorH - 16, 256, 3);

    for (let c = 0; c < cols; c++) {
      const cx = c * colW;
      const wx = cx + 9;
      const wy = y + 14;
      const ww = colW - 18;
      const wh = floorH - 34;

      // Dark aluminum window frame + reflective glass + soft drapes
      ctx.fillStyle = '#333b42';
      ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = '#223642';
      ctx.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);

      // Curtain drapery in half the panes
      ctx.fillStyle = (f + c + seed) % 2 === 0 ? 'rgba(226, 218, 202, 0.48)' : 'rgba(180, 195, 204, 0.25)';
      ctx.fillRect(wx + 4, wy + 4, (ww - 8) * 0.46, wh - 8);

      // Center window mullion
      ctx.fillStyle = '#475059';
      ctx.fillRect(wx + ww * 0.5 - 2, wy + 2, 4, wh - 4);

      // Balcony railing bars along bottom
      ctx.fillStyle = railHex;
      ctx.fillRect(wx - 2, wy + wh - 18, ww + 4, 3);
      for (let b = 0; b <= 4; b++) {
        ctx.fillRect(wx + (b / 4) * (ww - 2), wy + wh - 18, 2, 16);
      }

      // Split AC outdoor compressor unit on alternating bays (authentic Indian apartment detail!)
      if ((f + c + seed) % 3 === 1) {
        ctx.fillStyle = '#dfe5ea';
        ctx.fillRect(wx + ww - 20, wy + wh - 14, 18, 12);
        ctx.fillStyle = '#333a40';
        ctx.beginPath();
        ctx.arc(wx + ww - 13, wy + wh - 8, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Night window warm illumination mask (off in day, glows warmly at night!)
      if ((f * 3 + c * 5 + seed) % 3 !== 1) {
        eCtx.fillStyle = (f + c) % 2 === 0 ? '#ffd488' : '#ffe9b8';
        eCtx.fillRect(wx + 4, wy + 4, ww - 8, wh - 20);
      }
    }
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(canvas), maxAniso, 1, 1, true),
    emissiveMap: configureTexture(new THREE.CanvasTexture(eCanvas), maxAniso, 1, 1, true),
  };
}

function createSignboardTexture(
  title: string,
  bgHex: string,
  textHex: string,
  accentHex: string,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = textHex;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createDehriBoardTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Iconic Indian Railways bright golden-yellow station board with bold black text
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('डेहरी जं.', 256, 46);

  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('DEHRI', 256, 108);

  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#7f1d1d';
  ctx.fillText('EAST COAST RAILWAY · PLATFORM 1', 256, 158);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSeasideSignTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Match the blue coastal Indian street sign in the user's screenshot
  ctx.fillStyle = '#1b3f70';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#d4a15e';
  ctx.fillRect(360, 0, 152, 68);

  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 248);

  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 66, 512, 5);
  ctx.fillRect(0, 134, 512, 5);

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('बीच सिटी', 20, 24);
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('BEACH CITY', 20, 50);

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('M.G.C.M', 384, 34);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.fillText('सीसाइड रोड', 22, 102);
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText('SEASIDE ROAD', 22, 194);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCoachTexturePair(maxAniso: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = 512;
  eCanvas.height = 128;
  const eCtx = eCanvas.getContext('2d')!;

  // Indian Railways LHB Express coach livery: royal crimson & silver-grey with cream stripe
  ctx.fillStyle = '#9f1d24';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 34, 512, 50);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 84, 512, 5);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 114, 512, 14);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 512, 128);

  // Entry doors at ends
  for (const dx of [12, 474]) {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(dx, 26, 26, 86);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(dx + 6, 36, 14, 22);
  }

  // 8 panoramic coach windows
  for (let i = 0; i < 8; i++) {
    const wx = 54 + i * 52;
    ctx.fillStyle = '#162430';
    ctx.fillRect(wx, 38, 38, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(wx + 3, 41, 14, 28);

    eCtx.fillStyle = i % 3 === 1 ? '#ffd88a' : '#ffe8b5';
    eCtx.fillRect(wx + 2, 40, 34, 30);
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(canvas), maxAniso, 1, 1, true),
    emissiveMap: configureTexture(new THREE.CanvasTexture(eCanvas), maxAniso, 1, 1, true),
  };
}

function createIndianFlagTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const bandH = canvas.height / 3;
  ctx.fillStyle = '#FF9933'; // Deep saffron
  ctx.fillRect(0, 0, canvas.width, bandH);
  ctx.fillStyle = '#FFFFFF'; // White
  ctx.fillRect(0, bandH, canvas.width, bandH);
  ctx.fillStyle = '#138808'; // India green
  ctx.fillRect(0, bandH * 2, canvas.width, bandH);

  // Navy Ashoka Chakra in center
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const r = bandH * 0.4;
  ctx.strokeStyle = '#000080';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = '#000080';
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHelipadTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#333b42';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete pad grid
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let i = 64; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Hazard yellow outer border
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, 472, 472);

  // Landing circle
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(256, 256, 178, 0, Math.PI * 2);
  ctx.stroke();

  // Bold H marking
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(166, 146, 38, 220);
  ctx.fillRect(308, 146, 38, 220);
  ctx.fillRect(166, 237, 180, 38);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(4, 12, 18, 0.55)');
  grad.addColorStop(0.55, 'rgba(4, 12, 18, 0.22)');
  grad.addColorStop(1, 'rgba(4, 12, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const asphalt = createAsphaltTexture(maxAniso);
  const asphaltRoughness = createAsphaltRoughnessTexture(maxAniso);
  const sidewalk = createSidewalkTexture(maxAniso);
  const sand = createSandTexture(maxAniso);
  const sea = createWaterTexture(maxAniso, '#075878', '#096d91', 8, 45);
  const river = createWaterTexture(maxAniso, '#0b6875', '#10828f', 16, 2);
  const ballast = createBallastTexture(maxAniso);
  const contactShadow = createContactShadowTexture();
  const lightPool = createLightPoolTexture();

  const modernPairs = [
    createModernFacadePair('#4d5f6e', '#1e455c', '#ffe3a8', 1, maxAniso),
    createModernFacadePair('#68747c', '#295168', '#ffd99e', 2, maxAniso),
    createModernFacadePair('#42505d', '#1c3b50', '#ffe7b8', 3, maxAniso),
  ];
  const modernFacades = modernPairs.map((p) => p.map);
  const modernEmissives = modernPairs.map((p) => p.emissiveMap);

  // Coastal Indian apartment blocks matching reference photo (cream, warm sand, stone grey-beige with terracotta trim)
  const heritagePairs = [
    createCoastalApartmentPair('#ebe6dc', '#b45a46', '#2a343b', 1, maxAniso),
    createCoastalApartmentPair('#e2d6bc', '#a95540', '#383430', 2, maxAniso),
    createCoastalApartmentPair('#f0ece3', '#c2694f', '#25333d', 3, maxAniso),
  ];
  const heritageFacades = heritagePairs.map((p) => p.map);
  const heritageEmissives = heritagePairs.map((p) => p.emissiveMap);

  const hospitalSign = createSignboardTexture('CITY HOSPITAL', '#f4f8fa', '#0b5e73', '#d93636', maxAniso);
  const bankSign = createSignboardTexture('COASTAL BANK', '#1b2630', '#f5d27a', '#d4a63f', maxAniso);
  const policeSign = createSignboardTexture('POLICE HQ', '#0d223d', '#ffffff', '#3b82f6', maxAniso);
  const dehriSign = createDehriBoardTexture(maxAniso);
  const seasideSign = createSeasideSignTexture(maxAniso);
  const coachPair = createCoachTexturePair(maxAniso);
  const indianFlag = createIndianFlagTexture(maxAniso);
  const helipad = createHelipadTexture(maxAniso);

  return {
    asphalt,
    asphaltRoughness,
    sidewalk,
    sand,
    sea,
    river,
    ballast,
    modernFacades,
    modernEmissives,
    heritageFacades,
    heritageEmissives,
    hospitalSign,
    bankSign,
    policeSign,
    dehriSign,
    seasideSign,
    coachSide: coachPair.map,
    coachEmissive: coachPair.emissiveMap,
    indianFlag,
    helipad,
    contactShadow,
    lightPool,
    dispose: () => {
      asphalt.dispose();
      asphaltRoughness.dispose();
      sidewalk.dispose();
      sand.dispose();
      sea.dispose();
      river.dispose();
      ballast.dispose();
      contactShadow.dispose();
      lightPool.dispose();
      hospitalSign.dispose();
      bankSign.dispose();
      policeSign.dispose();
      dehriSign.dispose();
      seasideSign.dispose();
      coachPair.map.dispose();
      coachPair.emissiveMap.dispose();
      indianFlag.dispose();
      helipad.dispose();
      modernFacades.forEach((t) => t.dispose());
      modernEmissives.forEach((t) => t.dispose());
      heritageFacades.forEach((t) => t.dispose());
      heritageEmissives.forEach((t) => t.dispose());
    },
  };
}
