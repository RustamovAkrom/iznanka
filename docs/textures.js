// Every surface is painted here at load time: no image files, nothing borrowed.
import * as THREE from 'three';

const S = 512;
let seed = 7;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);

function canvas(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  draw(c.getContext('2d'));
  return c;
}

function fill(g, color) { g.fillStyle = color; g.fillRect(0, 0, S, S); }

/** Fine grain plus large soft stains: what makes a flat colour look used. */
function age(g, grain, stains, tint = '30,20,0') {
  for (let i = 0; i < grain * 900; i += 1) {
    g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * 0.09})`;
    g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  for (let i = 0; i < stains; i += 1) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 20 + rnd() * 90;
    const gradient = g.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, `rgba(${tint},${0.05 + rnd() * 0.13})`);
    gradient.addColorStop(0.8, `rgba(${tint},0.03)`);
    gradient.addColorStop(1, `rgba(${tint},0)`);
    g.fillStyle = gradient;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function grid(g, cols, rows, gap, color, offset = 0) {
  g.fillStyle = color;
  const w = S / cols;
  const h = S / rows;
  for (let j = 0; j < rows; j += 1) {
    g.fillRect(0, j * h, S, gap);
    for (let i = 0; i <= cols; i += 1) g.fillRect(i * w + (j % 2) * offset * w, j * h, gap, h);
  }
}

function speckle(g, count, colors, size) {
  for (let i = 0; i < count; i += 1) {
    g.fillStyle = colors[Math.floor(rnd() * colors.length)];
    g.fillRect(rnd() * S, rnd() * S, size * (0.5 + rnd()), size * (0.5 + rnd()));
  }
}

const painters = {
  wallpaper(g) {
    fill(g, '#c3ac4c');
    for (let x = 0; x < S; x += 32) {
      g.fillStyle = '#b59d3f';
      g.fillRect(x, 0, 9, S);
      for (let y = 8; y < S; y += 32) {
        g.fillStyle = '#d4c066';
        g.beginPath(); g.moveTo(x + 20, y); g.lineTo(x + 25, y + 8); g.lineTo(x + 20, y + 16); g.lineTo(x + 15, y + 8); g.fill();
      }
    }
    g.fillStyle = '#6e5d25'; g.fillRect(0, S - 26, S, 26);
    age(g, 12, 16, '70,45,0');
  },
  carpet(g) { fill(g, '#8a7738'); speckle(g, 26000, ['#6d5d28', '#a08c46', '#776630', '#94803c'], 3); age(g, 4, 22, '40,28,0'); },
  tiles(g) { fill(g, '#d8d3b4'); speckle(g, 5000, ['#c6c1a0', '#e8e3c8'], 3); grid(g, 4, 4, 5, '#8c876c'); age(g, 3, 8, '90,60,10'); },
  pooltile(g) {
    fill(g, '#d5ecea');
    for (let j = 0; j < 8; j += 1) {
      for (let i = 0; i < 8; i += 1) {
        g.fillStyle = `hsl(${178 + rnd() * 12},${22 + rnd() * 20}%,${80 + rnd() * 10}%)`;
        g.fillRect(i * 64, j * 64, 64, 64);
      }
    }
    grid(g, 8, 8, 4, '#7ba8a8');
  },
  concrete(g) { fill(g, '#77746c'); speckle(g, 9000, ['#66635c', '#86837a'], 3); age(g, 14, 24, '10,10,5'); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 254, S, 3); },
  hazard(g) {
    painters.concrete(g);
    g.save(); g.beginPath(); g.rect(0, 340, S, 110); g.clip();
    for (let x = -S; x < S * 2; x += 80) {
      g.fillStyle = '#c99c1c'; g.beginPath(); g.moveTo(x, 450); g.lineTo(x + 40, 450); g.lineTo(x + 150, 340); g.lineTo(x + 110, 340); g.fill();
    }
    g.restore(); age(g, 6, 10);
  },
  asphalt(g) { fill(g, '#2b2a28'); speckle(g, 22000, ['#1f1e1d', '#3a3936', '#44423d'], 3); g.fillStyle = '#a7a492'; g.fillRect(250, 0, 8, S); age(g, 4, 14, '0,0,0'); },
  rust(g) {
    fill(g, '#4b2d20'); speckle(g, 14000, ['#6a3a20', '#31201a', '#7c4a26', '#3d3430'], 5); age(g, 8, 30, '120,45,0');
    for (const x of [60, 190, 400]) {
      const pipe = g.createLinearGradient(x, 0, x + 44, 0);
      pipe.addColorStop(0, '#1c1412'); pipe.addColorStop(0.35, '#8a6a58'); pipe.addColorStop(1, '#1c1412');
      g.fillStyle = pipe; g.fillRect(x, 0, 44, S);
      g.fillStyle = '#2a1c16'; for (let y = 40; y < S; y += 170) g.fillRect(x - 5, y, 54, 18);
    }
  },
  grate(g) { fill(g, '#14100f'); grid(g, 10, 10, 9, '#4a3c36'); age(g, 8, 20, '110,40,0'); },
  fabric(g) { fill(g, '#56607a'); speckle(g, 20000, ['#48516a', '#66718c'], 2); g.fillStyle = '#2c303c'; g.fillRect(0, 0, S, 12); g.fillRect(0, S - 40, S, 40); grid(g, 2, 1, 6, '#333848'); },
  officefloor(g) { fill(g, '#2e3340'); speckle(g, 20000, ['#262a36', '#3a4050'], 3); grid(g, 4, 4, 2, '#1c1f28'); },
  damask(g) {
    fill(g, '#6d2a24');
    g.fillStyle = 'rgba(214,160,90,.22)';
    for (let j = 0; j < 6; j += 1) {
      for (let i = 0; i < 6; i += 1) {
        const x = i * 86 + (j % 2) * 43; const y = j * 86;
        for (let k = 0; k < 4; k += 1) { g.beginPath(); g.ellipse(x, y, 8, 30, (k * Math.PI) / 4, 0, 7); g.fill(); }
      }
    }
    g.fillStyle = '#3a2014'; g.fillRect(0, 350, S, S - 350);
    g.fillStyle = '#a8763c'; g.fillRect(0, 346, S, 9);
    for (let x = 20; x < S; x += 128) { g.strokeStyle = '#5a3620'; g.lineWidth = 6; g.strokeRect(x, 380, 90, 100); }
    age(g, 6, 8);
  },
  redcarpet(g) {
    fill(g, '#5a1518'); speckle(g, 16000, ['#4a0f12', '#6e1e22'], 3);
    g.strokeStyle = '#b08a40'; g.lineWidth = 5;
    for (let j = 0; j <= 4; j += 1) for (let i = 0; i <= 4; i += 1) { g.beginPath(); g.arc(i * 128, j * 128, 58, 0, 7); g.stroke(); }
    age(g, 3, 14, '10,0,0');
  },
  plaster(g) { fill(g, '#d9d6cc'); speckle(g, 9000, ['#cfccc1', '#e4e1d8'], 3); age(g, 5, 7, '80,70,50'); },
  wood(g) {
    fill(g, '#4a2c18');
    for (let x = 0; x < S; x += 3) { g.fillStyle = `rgba(${rnd() < 0.5 ? '20,8,0' : '150,100,55'},${rnd() * 0.35})`; g.fillRect(x, 0, 3, S); }
    grid(g, 4, 1, 4, '#22120a');
  },
  playwall(g) {
    const colors = ['#e59aa8', '#f2cf7a', '#9fd3b5', '#9cbbe8'];
    colors.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 128, 0, 128, S); });
    g.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 40; i += 1) { g.beginPath(); g.arc(rnd() * S, rnd() * 330, 6 + rnd() * 16, 0, 7); g.fill(); }
    g.strokeStyle = '#3c2c4c'; g.lineWidth = 5;
    g.strokeRect(150, 300, 70, 70); g.beginPath(); g.moveTo(150, 300); g.lineTo(185, 260); g.lineTo(220, 300); g.stroke();
    for (const x of [270, 310, 345]) { g.beginPath(); g.arc(x, 320, 14, 0, 7); g.moveTo(x, 334); g.lineTo(x, 390); g.stroke(); }
    age(g, 5, 12);
  },
  foam(g) {
    const colors = ['#b8596a', '#c9a04c', '#5f9c7e', '#5c7cb4'];
    for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) { g.fillStyle = colors[(i + j * 3) % 4]; g.fillRect(i * 128, j * 128, 128, 128); }
    grid(g, 4, 4, 4, '#2c2436'); age(g, 8, 12);
  },
  house(g) {
    fill(g, '#5b6478');
    for (let y = 0; y < S; y += 26) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y, S, 3); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, y + 3, S, 4); }
    for (const x of [70, 320]) { g.fillStyle = '#d8d4c4'; g.fillRect(x - 10, 230, 140, 130); g.fillStyle = '#ffcf6e'; g.fillRect(x, 240, 120, 110); g.fillStyle = '#3a3040'; g.fillRect(x + 57, 240, 6, 110); g.fillRect(x, 292, 120, 6); g.fillStyle = '#c98e48'; g.fillRect(x, 240, 26, 110); }
    age(g, 6, 8);
  },
  houseGlow(g) { fill(g, '#000'); for (const x of [70, 320]) { g.fillStyle = '#ffb347'; g.fillRect(x, 240, 57, 52); g.fillRect(x + 63, 240, 57, 52); g.fillRect(x, 298, 57, 52); g.fillRect(x + 63, 298, 57, 52); } },
  pastelwall(g) {
    fill(g, '#cfa79c');
    g.fillStyle = '#6fa39c'; g.fillRect(0, 330, S, 40);
    g.fillStyle = '#b0705c'; g.fillRect(0, 370, S, S - 370);
    for (let x = 0; x < S; x += 128) {
      g.fillStyle = '#e4c8a8'; g.beginPath(); g.moveTo(x + 20, 330); g.lineTo(x + 64, 270); g.lineTo(x + 108, 330); g.fill();
    }
    age(g, 7, 14, '70,40,30');
  },
  terrazzo(g) { fill(g, '#b9ada0'); speckle(g, 5000, ['#8a6a62', '#5f7c78', '#e0d6c8', '#70645c'], 5); grid(g, 4, 4, 3, '#7a7068'); age(g, 3, 10, '50,30,20'); },
  road(g) { fill(g, '#24262c'); speckle(g, 20000, ['#1c1e24', '#33363e'], 3); age(g, 4, 12, '0,0,10'); },
  grass(g) { fill(g, '#5e8a34'); speckle(g, 30000, ['#4b7528', '#76a444', '#8cb04e', '#3f6422'], 3); age(g, 0, 14, '30,40,0'); },
};

const cache = new Map();

/** A repeating texture painted once; `repeat` is how many times it tiles across a face. */
export function texture(name, repeatX = 1, repeatY = 1) {
  if (!cache.has(name)) { seed = 7 + name.length * 131; cache.set(name, canvas(painters[name])); }
  const t = new THREE.CanvasTexture(cache.get(name));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A soft gradient used as contact shadow where walls meet floor and ceiling. */
export function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = 8; c.height = 64;
  const g = c.getContext('2d');
  const gradient = g.createLinearGradient(0, 0, 0, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,0.6)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 8, 64);
  return new THREE.CanvasTexture(c);
}

// Surfaces of the later places.
function planks(g, base, seam, rows) {
  fill(g, base);
  for (let y = 0; y < S; y += 3) { g.fillStyle = `rgba(${rnd() < 0.5 ? '20,8,0' : '190,140,90'},${rnd() * 0.22})`; g.fillRect(0, y, S, 3); }
  grid(g, 3, rows, 3, seam, 0.4);
  age(g, 7, 14, '30,15,0');
}

Object.assign(painters, {
  bookwall(g) {
    fill(g, '#2a170c');
    for (let y = 0; y < S; y += 102) {
      for (let x = 4; x < S - 8;) {
        const w = 9 + rnd() * 18;
        const h = 62 + rnd() * 30;
        g.fillStyle = `hsl(${rnd() * 60 + (rnd() < 0.25 ? 120 : 0)},${25 + rnd() * 30}%,${16 + rnd() * 20}%)`;
        g.fillRect(x, y + 96 - h, w, h);
        g.fillStyle = 'rgba(220,180,100,.55)'; g.fillRect(x + 2, y + 100 - h, w - 4, 3); g.fillRect(x + 2, y + 80, w - 4, 2);
        x += w + 1;
      }
      g.fillStyle = '#4a2c16'; g.fillRect(0, y + 96, S, 6);
    }
    age(g, 6, 10, '20,10,0');
  },
  parquet(g) { planks(g, '#6a4422', '#2c1808', 12); },
  oldwood(g) { planks(g, '#3c2616', '#140a04', 6); },
  toywall(g) {
    fill(g, '#5fb4d8');
    const colors = ['#e8483c', '#f6c434', '#4aae58', '#f4f0e4'];
    for (let y = 0; y < S; y += 128) for (let x = 0; x < S; x += 128) {
      g.fillStyle = colors[Math.floor(rnd() * 4)]; g.fillRect(x + 22, y + 30, 84, 74);
      g.fillStyle = '#2a3a58'; g.fillRect(x + 36, y + 48, 18, 22); g.fillRect(x + 74, y + 48, 18, 22);
    }
    age(g, 5, 10);
  },
  toyroad(g) { fill(g, '#4a4e58'); speckle(g, 12000, ['#40444e', '#585c66'], 3); g.fillStyle = '#f2e24a'; for (let y = 0; y < S; y += 96) g.fillRect(250, y, 12, 56); },
  mosaic(g) {
    for (let y = 0; y < S; y += 32) for (let x = 0; x < S; x += 32) { g.fillStyle = `hsl(${[190, 205, 45, 340][Math.floor(rnd() * 4)]},45%,${48 + rnd() * 22}%)`; g.fillRect(x, y, 32, 32); }
    grid(g, 16, 16, 3, '#d8d2c4'); age(g, 8, 18, '40,40,20');
  },
  schoolwall(g) {
    fill(g, '#cdd4b4'); g.fillStyle = '#54705a'; g.fillRect(0, 300, S, S - 300); g.fillStyle = '#8a6a3c'; g.fillRect(0, 294, S, 10);
    g.strokeStyle = '#8c3428'; g.lineWidth = 3;
    for (let i = 0; i < 6; i += 1) { g.beginPath(); g.moveTo(rnd() * S, 200 + rnd() * 80); g.bezierCurveTo(rnd() * S, 120, rnd() * S, 290, rnd() * S, 220); g.stroke(); }
    age(g, 9, 20, '80,60,20');
  },
  lino(g) { fill(g, '#9aa08c'); speckle(g, 14000, ['#848a76', '#b0b49e'], 3); grid(g, 4, 4, 2, '#6c705e'); age(g, 4, 16, '40,30,0'); },
  greenwall(g) {
    fill(g, '#1e3a24');
    for (let i = 0; i < 1500; i += 1) {
      g.fillStyle = `hsl(${85 + rnd() * 70},${35 + rnd() * 35}%,${14 + rnd() * 28}%)`;
      g.beginPath(); g.ellipse(rnd() * S, rnd() * S, 6 + rnd() * 14, 3 + rnd() * 6, rnd() * 3, 0, 7); g.fill();
    }
    speckle(g, 140, ['#e86a9a', '#f2c84a', '#e8e4f8'], 7);
    g.fillStyle = '#cfe0d4'; for (let x = 0; x < S; x += 170) g.fillRect(x, 0, 6, S);
  },
  soil(g) { fill(g, '#453a2a'); speckle(g, 24000, ['#2e261a', '#5c5038', '#40522a'], 4); age(g, 4, 20, '0,0,0'); },
  manorwall(g) {
    fill(g, '#27382c');
    g.fillStyle = 'rgba(200,170,100,.2)';
    for (let x = 0; x < S; x += 64) { g.fillRect(x, 0, 14, 340); for (let y = 20; y < 320; y += 64) { g.beginPath(); g.arc(x + 39, y, 9, 0, 7); g.fill(); } }
    g.fillStyle = '#35200f'; g.fillRect(0, 340, S, S - 340); g.strokeStyle = '#6a4626'; g.lineWidth = 7;
    for (let x = 18; x < S; x += 170) g.strokeRect(x, 368, 134, 116);
    age(g, 10, 24, '30,20,0');
  },
  subway(g) {
    fill(g, '#dcd8c6'); grid(g, 8, 16, 4, '#8a887a', 0.5);
    g.fillStyle = '#b8342c'; g.fillRect(0, 196, S, 46); g.fillStyle = '#1c2430'; g.fillRect(0, 440, S, 72);
    age(g, 10, 26, '70,50,10');
  },
  platform(g) { fill(g, '#6c6a64'); speckle(g, 16000, ['#56544e', '#807e76'], 4); grid(g, 2, 2, 6, '#3a3934'); age(g, 8, 20, '0,0,0'); },
  neonwall(g) {
    fill(g, '#141a40');
    for (const [y, c] of [[150, '#ff48c0'], [200, '#38e8ff'], [250, '#ffe04a']]) {
      g.strokeStyle = c; g.lineWidth = 9; g.beginPath();
      for (let x = 0; x <= S; x += 8) g.lineTo(x, y + Math.sin((x / S) * Math.PI * 4) * 22);
      g.stroke();
    }
    grid(g, 8, 8, 2, '#2a3468');
  },
  neonGlow(g) {
    fill(g, '#000');
    for (const [y, c] of [[150, '#ff48c0'], [200, '#38e8ff'], [250, '#ffe04a']]) {
      g.strokeStyle = c; g.lineWidth = 9; g.beginPath();
      for (let x = 0; x <= S; x += 8) g.lineTo(x, y + Math.sin((x / S) * Math.PI * 4) * 22);
      g.stroke();
    }
  },
  velvet(g) {
    fill(g, '#4a0c14');
    for (let x = 0; x < S; x += 4) { g.fillStyle = `rgba(0,0,0,${0.25 + 0.25 * Math.sin(x / 13)})`; g.fillRect(x, 0, 4, S); }
    g.fillStyle = '#b08a3c'; g.fillRect(0, 0, S, 12);
  },
  cinemacarpet(g) {
    fill(g, '#141030');
    for (let i = 0; i < 260; i += 1) {
      g.fillStyle = ['#c8385a', '#3a78c8', '#d8a838'][Math.floor(rnd() * 3)];
      g.save(); g.translate(rnd() * S, rnd() * S); g.rotate(rnd() * 7); g.fillRect(-10, -3, 20, 6); g.restore();
    }
  },
  wardwall(g) {
    fill(g, '#c2d4cc'); g.fillStyle = '#7a9a92'; g.fillRect(0, 320, S, S - 320); g.fillStyle = '#e8ece4'; g.fillRect(0, 314, S, 10);
    age(g, 8, 26, '90,70,30');
  },
});
