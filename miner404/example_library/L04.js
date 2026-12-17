const PI = Math.PI;
const TAU = 2 * PI;
const LENGTH = 1.152;
const CROSS = 1.066;
const DEPTH = 1.091;
const END_ROWS = 14;
const END_ANGLE = 10 * PI / 176;
const END_RANGE = .203;

function clamp(x, a, b) {
  return Math.max(a, Math.min(b, x));
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function fade(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function sequence(seed) {
  let s = seed >>> 0;
  return function next() {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function noiseVolume(seed) {
  const next = sequence(seed), a = new Float32Array(32768);
  for (let i = 0; i < a.length; i++) a[i] = next();
  return function sample(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    let u = x - ix, v = y - iy, w = z - iz;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    w = w * w * (3 - 2 * w);
    const x0 = ix & 31, x1 = (ix + 1) & 31;
    const y0 = (iy & 31) << 5, y1 = ((iy + 1) & 31) << 5;
    const z0 = (iz & 31) << 10, z1 = ((iz + 1) & 31) << 10;
    return mix(
      mix(mix(a[z0 + y0 + x0], a[z0 + y0 + x1], u),
          mix(a[z0 + y1 + x0], a[z0 + y1 + x1], u), v),
      mix(mix(a[z1 + y0 + x0], a[z1 + y0 + x1], u),
          mix(a[z1 + y1 + x0], a[z1 + y1 + x1], u), v), w);
  };
}

function cellBoundaries(seed) {
  const next = sequence(seed), points = new Float32Array(3 * 32768);
  for (let i = 0; i < points.length; i++) points[i] = .12 + .76 * next();
  return function sample(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    const fx = x - ix, fy = y - iy, fz = z - iz;
    let first = 5, second = 5;
    for (let c = -1; c <= 1; c++) {
      const zi = ((iz + c) & 31) << 10, dz = c - fz;
      for (let b = -1; b <= 1; b++) {
        const yi = zi + (((iy + b) & 31) << 5), dy = b - fy;
        for (let a = -1; a <= 1; a++) {
          const i = 3 * (yi + ((ix + a) & 31));
          const u = a + points[i] - fx, v = dy + points[i + 1], w = dz + points[i + 2];
          const d = u * u + v * v + w * w;
          if (d < first) {
            second = first;
            first = d;
          } else if (d < second) second = d;
        }
      }
    }
    return second - first;
  };
}

const tractLength = [.96,.87,.61,.90,.73,.68,.85,.66,.82,.75,.93,.70,.81,.94];
const tractWidth = [.198,.146,.114,.181,.118,.165,.141,.182,.128,.139,.174,.137,.166,.151];

function growthTract(p, y, s) {
  // A pair of unequal banks flank each longitudinal growth tract. They
  // separate as the rind expands, then die out at different latitudes.
  const path = (p + 1.77 + s * (.105 + .114 * Math.sin(3*p + 1.6*y)) +
    .055 * Math.sin(4*p - y) + .029 * Math.sin(7*p + 2*y)) * (14 / TAU);
  const nearest = Math.floor(path + .5);
  const i = ((nearest % 14) + 14) % 14;
  const d = path - nearest;
  const end = tractLength[i] * (y > 0 ? 1 : .86);
  const life = (1 - fade(.38 * end, end, s)) * fade(.028,.065,s);
  const width = tractWidth[i] * (1.35 - .52*s);
  const rib = 1 - fade(.19*width, 1.37*width, Math.abs(d));
  const bank = 1 - fade(.029, .137, Math.abs(d - width - .060));
  const split = 1 - fade(.008,.045, Math.abs(d + width + .072 + .022*Math.sin(13*s+i)));
  const olive = (bank + .53*split) * life * (1 - fade(.18,.70,s));
  return { groove: rib * (life + .063*(1-life)), bank: olive,
    relief: life * (rib - .39*bank) };
}

function makeFrame(THREE) {
  const axis = new THREE.Vector3(-.777, -.152, .611).normalize();
  const across = new THREE.Vector3(-axis.y, axis.x, 0).normalize();
  const around = new THREE.Vector3().crossVectors(across, axis);
  return { axis, across, around };
}

function scarOutline(x, z, blossom, grain) {
  const skew = blossom ? -.093 : -.073;
  const u = (x + skew * z) / (blossom ? .0516 : .0335);
  const v = (z - skew * x) / (blossom ? .0393 : .0298);
  const a = Math.atan2(v, u);
  return Math.sqrt(u * u + v * v) /
    (1 + .029 * Math.sin(3 * a + .93) + .037 * Math.sin(5 * a + 1.7) +
      .020 * Math.cos(9 * a - .8) + .062 * grain);
}

function rindPoint(noise, x, y, z, s, p) {
  const yy = y * y, y4 = yy * yy, y8 = y4 * y4;
  const blossom = y > 0;
  const shoulder = 1 - .025 * y + .009 * yy;
  const well = 1 - fade(.024, blossom ? .119 : .147, s);
  const ribs = fade(.053, .153, s) * (1 - fade(.26, .79, s));
  const large = noise(2.5 * x + 8, 2.5 * y + 11, 2.5 * z + 3) - .5;
  const small = noise(7.7 * x + 14, 7.7 * y + 2, 7.7 * z + 8) - .5;
  const tract = growthTract(p, y, s);
  const profile = 1 + .022 * large + .0039 * small -
    ribs * .0019 * tract.relief + .0067 * (z * z - x * x);
  const lat = x * CROSS * shoulder * profile +
    .128 * y * (1 - yy) + .010 * (yy - .20);
  const az = z * DEPTH * shoulder * profile + .024 * y * (1 - yy) +
    (blossom ? .034 * y4 * yy : 0);
  const roll = blossom ? z * y8 * (.311 + .113 * y8 * y8 * y4) : -.026 * z * y4;
  let inset = well * (blossom ? .0016 : .0053);
  if (s < .079) {
    const a = scarOutline(x, z, blossom, 0);
    inset += .0018 * (1 - fade(.21, 1.13, a)) -
      .00052 * fade(.76, .99, a) * (1 - fade(1.01, 1.14, a));
  }
  return { lat, ax: y * (LENGTH * profile - inset) + roll, az };
}

function makeSkin(THREE, noise, frame) {
  const { axis, across, around } = frame;
  const tw = 288, th = 272, pad = 6;
  const iw = tw - 2 * pad, ih = th - 2 * pad;
  const w = 4 * iw, h = 2 * ih;
  const angleU = new Float32Array(w);
  const cosU = new Float32Array(w), sinU = new Float32Array(w);
  const sinV = new Float32Array(h), cosV = new Float32Array(h);
  for (let i = 0; i < w; i++) {
    angleU[i] = TAU * (i + .5) / w;
    cosU[i] = Math.cos(angleU[i]);
    sinU[i] = Math.sin(angleU[i]);
  }
  for (let j = 0; j < h; j++) {
    const t = PI * (1 - (j + .5) / h);
    sinV[j] = Math.sin(t);
    cosV[j] = Math.cos(t);
  }

  const next = sequence(0x87f316ac);
  const cells = cellBoundaries(0x8c4de5f3);
  const colonies = new Float32Array(w * h);
  const freckles = new Float32Array(w * h);
  const blemishes = new Float32Array(w * h);
  const nicks = new Float32Array(w * h);
  const creases = new Float32Array(w * h);

  function stamp(field, t, p, a, b, angle, strength) {
    const st = Math.sin(t), ct = Math.cos(t), cp = Math.cos(p), sp = Math.sin(p);
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const cx = st * cp, cz = st * sp;
    const ax = (ct * cp * ca - sp * sa) / a;
    const ay = -st * ca / a;
    const az = (ct * sp * ca + cp * sa) / a;
    const bx = (-ct * cp * sa - sp * ca) / b;
    const by = st * sa / b;
    const bz = (-ct * sp * sa + cp * ca) / b;
    const reach = 1.045 * Math.max(a, b), r2 = reach * reach;
    const first = Math.max(0, Math.floor(h * (1 - (t + reach) / PI)));
    const last = Math.min(h - 1, Math.ceil(h * (1 - (t - reach) / PI)));
    const phiIndex = (((p % TAU) + TAU) % TAU) * w / TAU - .5;
    for (let j = first; j <= last; j++) {
      const dy = cosV[j] - ct, s = sinV[j], off = w * j;
      const meridian = (s - st) * (s - st) + dy * dy;
      if (meridian >= r2) continue;
      const lim = (r2 - meridian) / Math.max(1e-12, 2 * s * st);
      const half = lim >= 2 ? PI : Math.acos(1 - lim);
      const i0 = half === PI ? 0 : Math.ceil(phiIndex - half * w / TAU);
      const i1 = half === PI ? w - 1 : Math.floor(phiIndex + half * w / TAU);
      for (let col = i0; col <= i1; col++) {
        const i = col < 0 ? col + w : col >= w ? col - w : col;
        const dx = s * cosU[i] - cx, dz = s * sinU[i] - cz;
        const u = ax * dx + ay * dy + az * dz;
        const v = bx * dx + by * dy + bz * dz;
        const density = strength * (1 - u * u - v * v);
        if (density > field[off + i]) field[off + i] = density;
      }
    }
  }

  function colony(t, p, a, b, angle, strength, lobes) {
    const s = Math.max(.085, Math.sin(t));
    const ca = Math.cos(angle), sa = Math.sin(angle);
    stamp(colonies, t, p, a * .88, b * .95, angle, strength * .80);
    if (a > .090) {
      stamp(colonies, t + .31 * a * ca, p + .31 * a * sa / s,
        a * .53, b * .64, angle + .34, strength * .83);
    }
    for (let j = 0; j < lobes; j++) {
      const d = TAU * next(), f = .26 + .80 * next();
      const da = f * a * Math.cos(d), db = f * b * Math.sin(d);
      const dt = da * ca - db * sa, dp = (da * sa + db * ca) / s;
      const r = Math.min(a, 1.47 * b) * (.205 + .346 * next());
      stamp(colonies, clamp(t + dt, .009, PI - .009), p + dp,
        r * (.77 + .62 * next()), r * (.43 + .51 * next()),
        angle + .53 * d, strength * (.58 + .38 * next()));
      const reach = 1.17 + .98 * next(), k = .21 + .37 * next();
      stamp(freckles, clamp(t + reach * dt, .008, PI - .008), p + reach * dp,
        r * k, r * k * (.45 + .46 * next()), angle + d, .32 + .44 * next());
    }
  }

  const cameraZ = 5.65;
  function projection(t, p) {
    const s = Math.sin(t);
    const q = rindPoint(noise, s * Math.cos(p), Math.cos(t), s * Math.sin(p), s, p);
    const f = cameraZ / (cameraZ - q.ax * axis.z - q.az * around.z);
    return {
      u: f * (q.lat * across.x + q.ax * axis.x + q.az * around.x),
      v: f * (q.lat * across.y + q.ax * axis.y + q.az * around.y)
    };
  }

  function frontDirection(px, py) {
    const sx = (px - 521) / 330 - .014;
    const sy = (500 - py) / 349 - .003;
    const oy = cameraZ * axis.z / LENGTH, oz = cameraZ * around.z / DEPTH;
    const dx = (sx * across.x + sy * across.y) / CROSS;
    const dy = (sx * axis.x + sy * axis.y - cameraZ * axis.z) / LENGTH;
    const dz = (sx * around.x + sy * around.y - cameraZ * around.z) / DEPTH;
    const a = dx * dx + dy * dy + dz * dz;
    const b = oy * dy + oz * dz;
    const c = oy * oy + oz * oz - 1;
    const f = Math.sqrt(Math.max(.004, b * b - a * c));
    const u = (-b - f) / a;
    const y0 = oy + u * dy, z0 = oz + u * dz;
    const x0 = u * dx - .10 * y0 * (1 - y0 * y0);
    let t = Math.acos(clamp(y0 / Math.sqrt(x0 * x0 + y0 * y0 + z0 * z0), -.99999, .99999));
    let p = Math.atan2(z0, x0);
    for (let k = 0; k < 6; k++) {
      const q = projection(t, p), et = projection(t + .001, p), ep = projection(t, p + .001);
      const du = sx - q.u, dv = sy - q.v, err = du * du + dv * dv;
      if (err < 1e-10) break;
      const a1 = 1000 * (et.u - q.u), b1 = 1000 * (ep.u - q.u);
      const c1 = 1000 * (et.v - q.v), d1 = 1000 * (ep.v - q.v);
      const d = a1 * d1 - b1 * c1;
      if (Math.abs(d) < .00004) break;
      let dt = clamp((du * d1 - dv * b1) / d, -.085, .085);
      let dp = clamp((dv * a1 - du * c1) / d, -.38, .38);
      for (let j = 0; j < 3; j++) {
        const tt = clamp(t + dt, .003, PI - .003), pp = p + dp;
        const qt = projection(tt, pp);
        if ((qt.u - sx) * (qt.u - sx) + (qt.v - sy) * (qt.v - sy) < err) {
          t = tt;
          p = pp;
          break;
        }
        dt *= .5;
        dp *= .5;
      }
    }
    const s = Math.sin(t);
    return {
      x: s * Math.cos(p), y: Math.cos(t), z: s * Math.sin(p),
      t, p, facing: clamp(f / Math.sqrt(a), 0, 1)
    };
  }

  function directionAngle(q, px, py, degrees) {
    const a = degrees * PI / 180;
    const m = frontDirection(px + 2.5 * Math.cos(a), py - 2.5 * Math.sin(a));
    const dx = m.x - q.x, dy = m.y - q.y, dz = m.z - q.z;
    const cp = Math.cos(q.p), sp = Math.sin(q.p);
    return Math.atan2(-sp * dx + cp * dz,
      q.y * (cp * dx + sp * dz) - Math.sin(q.t) * dy);
  }

  const layout = [
    [433,159,15,7,15,.74], [477,176,24,10,17,.92],
    [552,157,24,9,-4,.84], [608,161,23,9,-14,.82],
    [381,207,52,16,28,1.02], [328,227,22,10,26,.76],
    [282,261,40,14,37,.90], [244,300,49,15,50,.96],
    [205,354,39,12,56,.93], [174,397,31,8,64,.79],
    [157,450,28,7,69,.80], [292,350,39,21,46,1.00],
    [329,310,15,9,38,.78], [267,426,32,10,37,.83],
    [244,451,24,10,30,.82], [228,511,36,13,39,.93],
    [396,268,22,12,-30,.86], [421,292,30,14,-52,.98],
    [470,230,25,11,21,.85], [493,270,29,15,-8,.89],
    [530,263,34,17,40,.87], [581,217,19,10,-12,.77],
    [635,227,22,10,-40,.95], [667,242,34,16,-49,1.00],
    [725,230,16,8,-40,.83], [775,269,29,13,-67,1.02],
    [826,320,18,8,-69,.86], [813,386,35,13,-80,.95],
    [854,432,26,10,-79,.91], [844,379,11,7,-73,.77],
    [740,358,20,10,-70,.86], [643,327,16,8,15,.83],
    [600,319,17,8,33,.72], [387,413,29,15,25,.86],
    [457,434,16,8,21,.74], [567,432,34,17,-54,.90],
    [643,416,28,16,27,.91], [718,466,18,10,68,.93],
    [736,504,39,17,73,1.00], [804,551,37,14,66,.96],
    [845,561,18,7,69,.87], [677,550,33,14,73,.90],
    [579,600,35,20,67,.94], [509,575,12,8,45,.85],
    [457,614,39,18,68,.91], [461,665,22,14,32,.92],
    [281,585,35,23,12,.98], [355,554,21,13,30,.92],
    [323,663,56,31,-13,1.02], [381,666,31,21,-19,.98],
    [284,731,36,11,-41,.86], [322,755,29,12,-29,.88],
    [373,782,39,14,-16,.93], [461,794,32,14,24,.92],
    [530,740,47,19,26,.98], [617,728,37,15,48,.94],
    [687,694,37,14,39,.95], [747,670,26,12,59,.86],
    [792,655,35,13,60,.93], [710,728,24,9,46,.86],
    [595,790,26,10,18,.84], [543,816,31,9,7,.81],
    [470,834,21,6,-6,.76]
  ];

  for (let k = 0; k < layout.length; k++) {
    const [px, py, a, b, angle, strength] = layout[k];
    const q = frontDirection(px, py);
    const spread = (1.01 + .44 * (1 - q.facing)) * (a >= 36 ? 1.066 : 1.015);
    colony(q.t, q.p, a * spread / 374, b * spread / 374,
      directionAngle(q, px, py, angle), strength, 8 + k % 5);
  }

  for (let k = 0; k < 288; k++) {
    const y = clamp(1 - 2 * (k + .5) / 288 + (next() - .5) * .145, -.998, .998);
    const t = Math.acos(y), p = k * 2.39996323 + (next() - .5) * .72;
    const s = Math.sin(t), facing = y * axis.z + s * Math.sin(p) * around.z;
    if (next() < fade(-.08, .53, facing)) continue;
    const u = next();
    const r = (.024 + .077 * u * (.55 + .45 * u)) * (.71 + .29 * s);
    const a = r * (.98 + .84 * next() + .44 * y * y);
    const b = r * (.49 + .54 * next());
    colony(t, p, a, b, (next() - .5) * (.74 + 1.96 * s),
      .67 + .36 * next(), 7 + Math.floor(6 * next()));
  }

  for (let k = 0; k < 2150; k++) {
    const t = Math.acos(2 * next() - 1), p = TAU * next();
    const u = next(), r = .0025 + .016 * u * u;
    stamp(freckles, t, p, r * (1.10 + .94 * next()), r,
      (next() - .5) * 2.8, .23 + .60 * next());
  }

  for (const [px, py, a, b, angle] of [[485,644,.025,.009,57], [588,683,.013,.008,18], [310,301,.013,.004,63]]) {
    const q = frontDirection(px, py), d = directionAngle(q, px, py, angle);
    stamp(blemishes, q.t, q.p, a, b, d, 1);
  }
  for (const [px, py, a, b, angle, strength] of [
    [484,646,.011,.003,58,.92], [488,641,.007,.002,63,.56],
    [421,509,.0083,.0061,65,1], [702,566,.010,.003,66,.85],
    [773,592,.009,.004,66,.78]
  ]) {
    const q = frontDirection(px, py);
    stamp(nicks, q.t, q.p, a, b, directionAngle(q, px, py, angle), strength);
  }
  for (let k = 0; k < 20; k++) {
    const t = Math.acos(2 * next() - 1), p = TAU * next();
    const facing = Math.sin(t) * Math.sin(p) * around.z + Math.cos(t) * axis.z;
    if (facing > .36) continue;
    stamp(blemishes, t, p, .007 + .015 * next(), .002 + .005 * next(),
      2.8 * next(), .54 + .37 * next());
  }

  const wrinklePaths = [
    [444,268, 486,304, 446,386, 516,463, 6.6,.74],
    [484,414, 496,448, 534,461, 548,512, 5.2,.77],
    [515,312, 506,348, 546,391, 560,407, 4.7,.43],
    [615,464, 665,452, 748,465, 771,391, 6.2,.65],
    [646,479, 689,475, 727,465, 740,444, 3.8,.46],
    [285,403, 259,414, 277,452, 242,460, 5.4,.51],
    [337,441, 352,470, 333,485, 304,500, 5.1,.41],
    [760,317, 791,332, 790,357, 801,383, 4.9,.45],
    [465,327, 474,348, 457,367, 482,399, 3.1,.32],
    [704,454, 735,449, 753,423, 752,415, 2.9,.36],
    [493,459, 507,468, 517,486, 521,492, 3.0,.38]
  ];
  for (let k = 0; k < wrinklePaths.length; k++) {
    const [x0,y0,x1,y1,x2,y2,x3,y3,width,strength] = wrinklePaths[k];
    for (let i = 1; i < 68; i++) {
      const u = i / 68, v = 1 - u;
      const x = v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3;
      const y = v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3;
      const dx = v * v * (x1 - x0) + 2 * v * u * (x2 - x1) + u * u * (x3 - x2);
      const dy = v * v * (y1 - y0) + 2 * v * u * (y2 - y1) + u * u * (y3 - y2);
      const q = frontDirection(x + 1.7 * Math.sin(21 * u + k), y + 1.1 * Math.sin(26 * u + k));
      const b = width * (.63 + .37 * Math.sin(PI * u)) * (1.18 - .14 * q.facing) / 374;
      const envelope = fade(0, .28, u) * (1 - fade(.72, 1, u));
      const variation = .69 + .18 * Math.sin(14 * u + k) + .13 * Math.sin(27 * u + 2 * k);
      stamp(creases, q.t, q.p, 1.92 * b, b,
        directionAngle(q, x, y, 180 * Math.atan2(-dy, dx) / PI),
        strength * envelope * variation);
    }
  }

  const rgba = new Uint8ClampedArray(w * h * 4);
  const heights = new Float32Array(w * h), rough = new Float32Array(w * h);
  const out = new Float64Array(5);

  function paint(x, y, z, s, p, colonyInk, speckInk, creaseInk, nickInk, bruiseInk) {
    const blossom = y > 0, pole = y * y;
    const bloomFade = fade(blossom ? .065 : .049, blossom ? .154 : .129, s);
    const rayFade = fade(.028, .077, s);
    const convergence = (1 - fade(.18, .932, s)) * (blossom ? 1 : .68);
    const skinDetail = .54 + .46 * fade(.072, .36, s);

    const cloud = noise(3.2 * x + 3.2, 3.7 * y + 9.7, 3.2 * z + 6.1);
    const dusk = noise(8.7 * x + 9.4, 7.6 * y + 3.1, 8.7 * z + 13.2);
    const stain = noise(17.2 * x + 4.7, 20.1 * y + 11.6, 17.2 * z + 3.1);
    const bend = .49 * (stain - .5);
    const peel = noise(12.1 * x + 17.1 + bend, 9.3 * y + 4.2, 12.1 * z + 15.4 - bend);
    const folds = noise(26 * x + 7.0 + 1.25 * peel, 14.5 * y + 6.5 + bend, 25.6 * z + 4.3);
    const grains = noise(41.8 * x + 3.2 + bend, 44.3 * y + 7.1, 42.1 * z + 1.8);
    const fissure = noise(70.5 * x + 8.1 + .76 * grains, 74.1 * y + 6.4, 69.5 * z + 4.2 - grains);
    const chips = noise(109.4 * x + 19.1, 104.5 * y + 4.2, 107.4 * z + 8.2);
    const dust = noise(174.3 * x + 6.1, 168.1 * y + 10.7, 177.3 * z + 1.7);

    const tract = growthTract(p + s*(.102*(dusk-.5) + .037*(peel-.5)), y, s);
    const ray = tract.groove * rayFade * (blossom ? 1.24 : .93);
    const shoulder = tract.bank * (.74 + .51*stain);
    const blush = fade(.30, .77, .66 * cloud + .34 * dusk);
    const tint = 20 * (cloud - .5) + 15 * (dusk - .5) +
      7.5 * (stain - .5) + 5.5 * (chips - .5) + 4.6 * (dust - .5);
    let r = 33 + .89 * tint - 17 * ray + 9 * blush + 36 * shoulder;
    let g = 69 + 1.18 * tint - 19 * ray + 13 * blush + 38 * shoulder;
    let b = 19 + .51 * tint - 2.8 * ray + 9 * blush + 22 * shoulder;

    const field = Math.max(colonyInk, (.73 + .14 * dusk) * speckInk,
      shoulder * (.29 + .48 * grains + .21 * chips));
    const grainAmp = .64 + .53 * fade(.024, .47, field);
    const density = field + grainAmp * (.33 * (stain - .5) + .59 * (grains - .5) +
      .56 * (fissure - .5) + .62 * (chips - .517) + .28 * (dust - .5)) -
      .31 * ray + .048 * fade(.08,.31,field);
    const halo = fade(.139, .433, density) * bloomFade;
    const moss = fade(.287, .576, density) * bloomFade;
    const strands = 1 - fade(.014, .100, Math.abs(fissure - .49 + .22 * (chips - .5)));
    let mesh = 0;
    if (density > .315 && bloomFade > .025) {
      const edge = cells(76.5 * x + 13.6 + 1.04 * grains,
        80.6 * y + 17.3 + .92 * fissure, 77.2 * z + 3.8 - .84 * chips);
      mesh = (1 - fade(.036, .181, edge)) *
        (.55 + .45 * fade(.25, .71, .61 * grains + .39 * fissure));
    }
    const interruptions = fade(.49, .77, .60 * chips + .40 * dust) *
      (1 - fade(.23, .58, grains));
    const pale = fade(.405, .704, density + .13 * (dust - .5)) * bloomFade *
      (1 - .71 * mesh - .20 * strands - .40 * interruptions);
    const ripe = fade(.27, .73, .37 * cloud + .37 * chips + .26 * dust);
    const minute = 24 * (dust - .5) + 14 * (grains - .5);
    const hazeTint = 14 * (dusk - .5) + 12 * (grains - .5);
    r = mix(r, 75 + hazeTint, halo);
    g = mix(g, 109 + hazeTint, halo);
    b = mix(b, 23 + .43 * hazeTint, halo);
    const middle = moss * (1 - .17 * strands - .26 * mesh - .16 * interruptions);
    r = mix(r, 127 + 27 * ripe + minute, middle);
    g = mix(g, 162 + 24 * ripe + .77 * minute, middle);
    b = mix(b, 47 + 23 * ripe + .57 * minute, middle);
    r = mix(r, 206 + 37 * ripe + minute, pale);
    g = mix(g, 223 + 27 * ripe + .77 * minute, pale);
    b = mix(b, 105 + 45 * ripe + .80 * minute, pale);

    const furrow = (1 - fade(.014, .077, Math.abs(folds - .46 + .23 * (stain - .5)))) *
      fade(.39, .76, peel);
    const pores = fade(.65, .90, .44 * grains + .56 * chips);
    const crease = creaseInk * (.54 + .30 * grains + .22 * fissure) * skinDetail;
    const lip = 4 * crease * (1 - crease);
    let height = skinDetail * (.0037 * (dusk - .5) + .0045 * (peel - .5) +
      .0028 * (folds - .5) + .00125 * (grains - .5) + .00078 * (chips - .5) -
      .00162 * furrow - .00092 * pores) - .00110 * ray * (.4 + .6 * pole) +
      .00058 * shoulder + .00210 * lip - .00805 * crease;
    let roughness = .409 + .105 * (cloud - .5) + .090 * (peel - .5) +
      .038 * (grains - .5) + .040 * moss + .030 * furrow + .046 * crease -
      .040 * fade(.33, .77, .48 * cloud + .52 * dusk);
    r -= 3 * furrow + 4.2 * pores + 6.2 * crease - 1.1 * lip;
    g -= 4 * furrow + 5.5 * pores + 8.0 * crease - 1.6 * lip;
    b -= 2.1 * furrow + 2.7 * pores + 3.7 * crease - .89 * lip;

    if (nickInk > 0 || bruiseInk > 0) {
      const nick = fade(.24, .81, nickInk * (.76 + .50 * chips));
      const bruise = fade(.11, .83, bruiseInk * (.74 + .51 * fissure));
      r = mix(r, 39 + 14 * chips, .91 * bruise);
      g = mix(g, 30 + 11 * chips, bruise);
      b = mix(b, 22 + 9 * chips, bruise);
      r = mix(r, 163 + 31 * dust, .84 * nick);
      g = mix(g, 155 + 25 * dust, .84 * nick);
      b = mix(b, 109 + 23 * dust, .84 * nick);
      height -= .0019 * bruise + .00044 * nick;
      roughness += .13 * bruise + .17 * nick;
    }

    if (s < .088) {
      const outline = scarOutline(x, z, blossom, chips - .5);
      if (outline < 1.30) {
        const collar = 1 - fade(1.007, 1.234, outline);
        const seam = fade(.922, 1.001, outline) * (1 - fade(1.034, 1.157, outline));
        const scar = 1 - fade(.956, 1.024, outline);
        const corkNoise = noise(182 * x + 13.4, 171 * y + 4.1, 168 * z + 7.8);
        const corkCloud = noise(73 * x + 5.2, 76 * y + 1.8, 73 * z + 15.4);
        const pits = fade(.51, .83, .67 * corkNoise + .33 * dust);
        const edge = cells(154 * x + 2.9 + .55 * chips,
          177 * y + 7.35 + .26 * grains, 148 * z + 11.4 - .54 * dust);
        const fibers = (1 - fade(.026, .198, edge)) *
          (.61 + .39 * fade(.12, .80, outline));
        const center = 1 - fade(.14, .61, outline);
        const rim = fade(.78, .995, outline);
        const spokes = fade(.70, .97, .5 + .5 * Math.cos(24 * p + 3.1 * fissure + 1.6 * outline)) *
          fade(.30, .86, outline);
        const cork = (dust - .5) * 37 + (corkNoise - .5) * 38 +
          (corkCloud - .5) * 25 + (grains - .5) * 16 -
          30 * pits - 34 * fibers - 9 * spokes;
        r = mix(r, 82 + 22 * grains, .49 * collar);
        g = mix(g, 97 + 19 * grains, .49 * collar);
        b = mix(b, 55 + 15 * grains, .49 * collar);
        r -= 21 * seam;
        g -= 20 * seam;
        b -= 10 * seam;
        r = mix(r, (blossom ? 200 : 163) + cork + 3 * center - 21 * rim, scar);
        g = mix(g, (blossom ? 192 : 154) + .93 * cork + 4 * center - 18 * rim, scar);
        b = mix(b, (blossom ? 148 : 111) + .77 * cork + 3 * center - 17 * rim, scar);
        height += (.00132 * (corkNoise - .5) + .00067 * (corkCloud - .5) -
          .00103 * pits - .00074 * fibers + .00053 * rim - .00054 * center) * scar -
          .00068 * seam;
        roughness = mix(roughness + .06 * seam, .74 + .135 * pits + .041 * fibers, scar);
      }
    }

    out[0] = r;
    out[1] = g;
    out[2] = b;
    out[3] = height;
    out[4] = roughness;
  }

  for (let j = 0; j < h; j++) {
    const s = sinV[j], y = cosV[j];
    for (let i = 0; i < w; i++) {
      const k = j * w + i, a = k * 4;
      paint(s * cosU[i], y, s * sinU[i], s, angleU[i],
        colonies[k], freckles[k], creases[k], nicks[k], blemishes[k]);
      rgba[a] = out[0];
      rgba[a + 1] = out[1];
      rgba[a + 2] = out[2];
      rgba[a + 3] = 255;
      heights[k] = out[3];
      rough[k] = out[4];
    }
  }

  function texture(bytes, width, height, colorSpace) {
    const tex = new THREE.DataTexture(bytes, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.colorSpace = colorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  function material(rgb, width, height, norm, nw, nh, spec, rw, rh) {
    return new THREE.MeshPhysicalMaterial({
      map: texture(rgb, width, height, THREE.SRGBColorSpace),
      normalMap: texture(norm, nw, nh, THREE.NoColorSpace),
      normalScale: new THREE.Vector2(.97, .97),
      roughnessMap: texture(spec, rw, rh, THREE.NoColorSpace),
      roughness: 1,
      metalness: 0,
      ior: 1.51,
      clearcoat: .43,
      clearcoatRoughness: .32
    });
  }

  function wrapped(i) {
    return i < 0 ? i + w : i >= w ? i - w : i;
  }

  function fieldAt(field, u, v, step = 1, channel = 0) {
    const i = Math.floor(u), j = Math.floor(v);
    const i0 = wrapped(i), i1 = wrapped(i + 1);
    const j0 = clamp(j, 0, h - 1) * w, j1 = clamp(j + 1, 0, h - 1) * w;
    return mix(mix(field[step * (j0 + i0) + channel], field[step * (j0 + i1) + channel], u - i),
      mix(field[step * (j1 + i0) + channel], field[step * (j1 + i1) + channel], u - i), v - j);
  }

  function putNormal(dst, k, nx, ny) {
    const inv = 1 / Math.sqrt(1 + nx * nx + ny * ny);
    dst[k] = 128 + 127 * nx * inv;
    dst[k + 1] = 128 + 127 * ny * inv;
    dst[k + 2] = 128 + 127 * inv;
    dst[k + 3] = 255;
  }

  function putRough(dst, k, value) {
    dst[k] = 255;
    dst[k + 1] = 255 * clamp(value, 0, 1);
    dst[k + 2] = 255;
    dst[k + 3] = 255;
  }

  const skins = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const rgb = new Uint8Array(tw * th * 4);
      const nw = 200, nh = 192, rw = tw / 4, rh = th / 4;
      const norm = new Uint8Array(nw * nh * 4), spec = new Uint8Array(rw * rh * 4);
      const uOffset = col * iw - pad, vOffset = row * ih - pad;
      for (let j = 0; j < th; j++) {
        const off = clamp(vOffset + j, 0, h - 1) * w;
        for (let i = 0; i < tw; i++) {
          const src = (off + wrapped(uOffset + i)) * 4, dst = (j * tw + i) * 4;
          rgb[dst] = rgba[src];
          rgb[dst + 1] = rgba[src + 1];
          rgb[dst + 2] = rgba[src + 2];
          rgb[dst + 3] = 255;
        }
      }
      for (let j = 0; j < nh; j++) {
        const v = vOffset + (j + .5) * th / nh - .5;
        const s = Math.sin(PI * (1 - clamp((v + .5) / h, .00001, .99999)));
        const poleBlend = fade(.005, .050, s);
        const uScale = poleBlend * w / (2.6 * TAU * Math.max(.040, s));
        const vScale = poleBlend * h / (2.6 * PI);
        for (let i = 0; i < nw; i++) {
          const u = uOffset + (i + .5) * tw / nw - .5;
          const nx = (fieldAt(heights, u - 1.3, v) - fieldAt(heights, u + 1.3, v)) * uScale;
          const ny = (fieldAt(heights, u, v - 1.3) - fieldAt(heights, u, v + 1.3)) * vScale;
          putNormal(norm, (j * nw + i) * 4, nx, ny);
        }
      }
      for (let j = 0; j < rh; j++) {
        const v = vOffset + 4 * j + 1.5;
        for (let i = 0; i < rw; i++) {
          putRough(spec, 4 * (j * rw + i), fieldAt(rough, uOffset + 4 * i + 1.5, v));
        }
      }
      skins.push(material(rgb, tw, th, norm, nw, nh, spec, rw, rh));
    }
  }

  // The cut ends use planar charts so the cork and the beginnings of the fine rays
  // have even texel spacing. Their outer margins blend into the continuous rind.
  const cap = 144, cn = 112, cr = 36;
  const pitch = 2 * END_RANGE / cap;
  function capAt(field, u, v) {
    const i = Math.floor(u), j = Math.floor(v);
    const i0 = clamp(i, 0, cap - 1), i1 = clamp(i + 1, 0, cap - 1);
    const j0 = clamp(j, 0, cap - 1) * cap, j1 = clamp(j + 1, 0, cap - 1) * cap;
    return mix(mix(field[j0 + i0], field[j0 + i1], u - i),
      mix(field[j1 + i0], field[j1 + i1], u - i), v - j);
  }

  for (const sign of [1, -1]) {
    const rgb = new Uint8Array(cap * cap * 4), norm = new Uint8Array(cn * cn * 4);
    const spec = new Uint8Array(cr * cr * 4);
    const relief = new Float32Array(cap * cap), finish = new Float32Array(cap * cap);
    for (let j = 0; j < cap; j++) {
      const z = (j + .5) * pitch - END_RANGE;
      for (let i = 0; i < cap; i++) {
        const x = (i + .5) * pitch - END_RANGE, s = Math.sqrt(x * x + z * z);
        const y = sign * Math.sqrt(1 - s * s);
        let p = Math.atan2(z, x);
        if (p < 0) p += TAU;
        const u = p * w / TAU - .5, v = (1 - Math.acos(y) / PI) * h - .5;
        const join = fade(.121, .174, s), k = j * cap + i, d = k * 4;
        if (join < 1) {
          paint(x, y, z, s, p, fieldAt(colonies, u, v), fieldAt(freckles, u, v),
            fieldAt(creases, u, v), fieldAt(nicks, u, v), fieldAt(blemishes, u, v));
        }
        if (join > 0) {
          out[0] = mix(out[0], fieldAt(rgba, u, v, 4, 0), join);
          out[1] = mix(out[1], fieldAt(rgba, u, v, 4, 1), join);
          out[2] = mix(out[2], fieldAt(rgba, u, v, 4, 2), join);
          out[3] = mix(out[3], fieldAt(heights, u, v), join);
          out[4] = mix(out[4], fieldAt(rough, u, v), join);
        }
        rgb[d] = clamp(out[0] + .5, 0, 255);
        rgb[d + 1] = clamp(out[1] + .5, 0, 255);
        rgb[d + 2] = clamp(out[2] + .5, 0, 255);
        rgb[d + 3] = 255;
        relief[k] = out[3];
        finish[k] = out[4];
      }
    }
    for (let j = 0; j < cn; j++) {
      const v = (j + .5) * cap / cn - .5, z = (v + .5) * pitch - END_RANGE;
      for (let i = 0; i < cn; i++) {
        const u = (i + .5) * cap / cn - .5, x = (u + .5) * pitch - END_RANGE;
        const d = 1.04 + .89 * fade(.090, .177, Math.sqrt(x * x + z * z));
        const inv = 1 / (2 * d * pitch);
        const nx = (capAt(relief, u - d, v) - capAt(relief, u + d, v)) * inv / CROSS;
        const ny = (capAt(relief, u, v - d) - capAt(relief, u, v + d)) * inv / DEPTH;
        putNormal(norm, (j * cn + i) * 4, nx, ny);
      }
    }
    for (let j = 0; j < cr; j++) {
      for (let i = 0; i < cr; i++) {
        putRough(spec, (j * cr + i) * 4, capAt(finish, 4 * i + 1.5, 4 * j + 1.5));
      }
    }
    skins.push(material(rgb, cap, cap, norm, cn, cn, spec, cr, cr));
  }
  return { skins, tw, th, pad, iw, ih };
}

function makeFruit(THREE, noise, frame, skin) {
  const { axis, across, around } = frame;
  const { tw, th, iw, ih, pad } = skin;
  const uCount = 256, vCount = 176, row = uCount + 1;
  const unit = .393;
  const positions = new Float32Array(row * (vCount + 1) * 3);
  const angles = new Float64Array(vCount + 1);
  const indices = [];
  function ringAngle(j) {
    if (j > vCount / 2) return PI - ringAngle(vCount - j);
    if (j <= END_ROWS) {
      const f = j / END_ROWS;
      return END_ANGLE * f * (.65 + .35 * f);
    }
    return mix(END_ANGLE, PI / 2, (j - END_ROWS) / (vCount / 2 - END_ROWS));
  }

  for (let j = 0; j <= vCount; j++) {
    const t = ringAngle(j);
    angles[j] = t;
    const s = j === vCount ? 0 : Math.sin(t), y = Math.cos(t);
    for (let i = 0; i <= uCount; i++) {
      const p = i === uCount ? 0 : TAU * i / uCount;
      const x = s * Math.cos(p), z = s * Math.sin(p);
      const { lat, ax, az } = rindPoint(noise, x, y, z, s, p);
      const k = j * row + i;
      positions[3 * k] = unit * (lat * across.x + ax * axis.x + az * around.x);
      positions[3 * k + 1] = unit * (lat * across.y + ax * axis.y + az * around.y);
      positions[3 * k + 2] = unit * (lat * across.z + ax * axis.z + az * around.z);
      if (j < vCount && i < uCount) {
        if (j > 0) indices.push(k, k + 1, k + row);
        if (j < vCount - 1) indices.push(k + 1, k + row + 1, k + row);
      }
    }
  }

  const guide = new THREE.BufferGeometry();
  guide.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  guide.setIndex(indices);
  guide.computeVertexNormals();
  const n = guide.getAttribute('normal');
  for (let j = 1; j < vCount; j++) {
    const a = j * row, b = a + uCount;
    const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b);
    const d = Math.sqrt(x * x + y * y + z * z);
    n.setXYZ(a, x / d, y / d, z / d);
    n.setXYZ(b, x / d, y / d, z / d);
  }
  for (const j of [0, vCount]) {
    let x = 0, y = 0, z = 0;
    for (let i = 0; i <= uCount; i++) {
      const k = j * row + i;
      x += n.getX(k);
      y += n.getY(k);
      z += n.getZ(k);
    }
    const l = Math.sqrt(x * x + y * y + z * z);
    for (let i = 0; i <= uCount; i++) n.setXYZ(j * row + i, x / l, y / l, z / l);
  }

  const segU = uCount / 4, half = vCount / 2;
  const count = 8 * (segU + 1) * (half - END_ROWS + 1) + 2 * row * (END_ROWS + 1);
  const vertices = new Float32Array(3 * count), normals = new Float32Array(3 * count);
  const uv = new Float32Array(2 * count), faces = [];
  const g = new THREE.BufferGeometry();
  let dst = 0;

  function chart(i0, i1, j0, j1, materialIndex, polar) {
    const start = faces.length, stride = i1 - i0 + 1;
    for (let j = j0; j <= j1; j++) {
      const t = angles[j], s = j === vCount ? 0 : Math.sin(t);
      for (let i = i0; i <= i1; i++, dst++) {
        const src = j * row + i;
        vertices[3 * dst] = positions[3 * src];
        vertices[3 * dst + 1] = positions[3 * src + 1];
        vertices[3 * dst + 2] = positions[3 * src + 2];
        normals[3 * dst] = n.getX(src);
        normals[3 * dst + 1] = n.getY(src);
        normals[3 * dst + 2] = n.getZ(src);
        if (polar) {
          const p = i === uCount ? 0 : i * TAU / uCount;
          uv[2 * dst] = .5 + s * Math.cos(p) / (2 * END_RANGE);
          uv[2 * dst + 1] = .5 + s * Math.sin(p) / (2 * END_RANGE);
        } else {
          const v = 2 * (1 - t / PI) - (materialIndex >= 4 ? 1 : 0);
          uv[2 * dst] = (pad + iw * (i - i0) / segU) / tw;
          uv[2 * dst + 1] = (pad + ih * v) / th;
        }
        if (j < j1 && i < i1) {
          if (j > 0) faces.push(dst, dst + 1, dst + stride);
          if (j < vCount - 1) faces.push(dst + 1, dst + stride + 1, dst + stride);
        }
      }
    }
    g.addGroup(start, faces.length - start, materialIndex);
  }

  for (let i = 0; i < 4; i++) {
    chart(i * segU, (i + 1) * segU, END_ROWS, half, 4 + i, false);
    chart(i * segU, (i + 1) * segU, half, vCount - END_ROWS, i, false);
  }
  chart(0, uCount, 0, END_ROWS, 8, true);
  chart(0, uCount, vCount - END_ROWS, vCount, 9, true);
  g.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(faces);
  guide.dispose();
  return g;
}

export default function generate(THREE) {
  const root = new THREE.Group();
  const noise = noiseVolume(0x91a3c6b7);
  const frame = makeFrame(THREE);
  const skin = makeSkin(THREE, noise, frame);
  const fruit = new THREE.Mesh(makeFruit(THREE, noise, frame, skin), skin.skins);
  fruit.name = 'Mottled watermelon';
  root.add(fruit);
  return root;
}