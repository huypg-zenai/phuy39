export default function generate(THREE) {
  const root = new THREE.Group();
  const rod = new THREE.Group();
  rod.rotation.z = 0.596;
  root.add(rod);

  const finish = woodFinish(THREE);
  const wood = new THREE.MeshPhysicalMaterial({
    map: finish.color,
    roughnessMap: finish.rough,
    roughness: 1,
    metalness: 0,
    ior: 1.52,
    specularIntensity: 0.95,
    clearcoat: 1,
    clearcoatRoughness: 0.085
  });
  const shaft = [
    [-3.858, 0], [-3.858, 0.205], [-3.842, 0.222],
    [-3.795, 0.228], [-2.30, 0.227], [-0.75, 0.224],
    [0.85, 0.221], [2.4, 0.217], [3.7, 0.213],
    [4.149, 0.211], [4.196, 0.205], [4.211, 0.192], [4.211, 0]
  ];
  rod.add(new THREE.Mesh(turn(THREE, shaft, 160, 0.24), wood));
  ferrule(THREE, rod, -3.789, true);
  ferrule(THREE, rod, 4.152, false);

  const normal = new THREE.Vector3(0, -0.81, 0.586).normalize();
  const eye = new THREE.Mesh(
    new THREE.TorusGeometry(0.0305, 0.0095, 10, 32),
    new THREE.MeshStandardMaterial({ color: 0x726760, roughness: 0.16, metalness: 0.66 })
  );
  eye.position.set(4.960, -0.188, 0.140);
  eye.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  rod.add(eye);
  tassel(THREE, rod);

  fitToUnitCube(THREE, root);
  return root;
}

function noise(a, b) {
  let n = Math.imul(a + 2411, 374761393) + Math.imul(b + 973, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}

function ramp(a, b, x) {
  const f = clamp((x - a) / (b - a), 0, 1);
  return f * f * (3 - 2 * f);
}

function band(x, a, b, c, d) {
  return ramp(a, b, x) * (1 - ramp(c, d, x));
}

function angularBand(q, mean, core, edge) {
  return ramp(Math.cos(edge), Math.cos(core), Math.cos(q - mean));
}

function grainAt(u, count, seed) {
  const t = u * count;
  const i = Math.floor(t);
  const f = t - i;
  const s = f * f * (3 - 2 * f);
  return noise(i % count, seed) * (1 - s)
    + noise((i + 1) % count, seed) * s - 0.5;
}

function texture(THREE, data, w, h, color) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

function woodFinish(THREE) {
  const w = 256, h = 256, tau = 2 * Math.PI;
  const color = new Uint8Array(w * h * 4);
  const rough = new Uint8Array(w * h * 4);
  const figure = new Float32Array(w);
  const grain = new Float32Array(w);
  const honey = new Float32Array(w);
  const polish = new Float32Array(w);
  const flow = new Float32Array(w);
  for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w, q = u * tau;
    figure[x] = 30 * grainAt(u, 5, 71) + 15 * grainAt(u, 12, 81)
      - 15 * angularBand(q, 1.70, 0.062, 0.221)
      - 7 * angularBand(q, 2.19, 0.15, 0.40)
      - 6 * angularBand(q, 5.38, 0.20, 0.39);
    grain[x] = 19 * grainAt(u, 24, 93) + 12 * grainAt(u, 57, 97)
      + 10 * grainAt(u, 103, 109) + 3.2 * (noise(x, 58) - 0.5)
      - (noise(x, 32) > 0.949 ? 5 + 9 * noise(x, 67) : 0);
    honey[x] = 1.14 * angularBand(q, 1.93, 0.077, 0.266)
      + 0.73 * angularBand(q, 4.12, 0.08, 0.30) + 0.70 * grainAt(u, 9, 127);
    polish[x] = 29 * angularBand(q, 1.34, 0.027, 0.235)
      + 11 * angularBand(q, 1.30, 0.080, 0.440)
      + 17 * angularBand(q, 4.78, 0.032, 0.260)
      + 7 * angularBand(q, 4.82, 0.100, 0.450);
    flow[x] = 0.68 * Math.sin(3 * q + 0.38) + 0.28 * Math.sin(7 * q + 1.12);
  }
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    const drift = 0.96 * Math.sin(v * 3.78 - 0.55) + 0.36 * Math.sin(v * 10.1);
    const bend = 0.31 + 0.69 * Math.sin(v * 3.1 + 0.3);
    const along = 1.51 * Math.sin(v * 6.1 - 0.3) + 0.59 * Math.cos(v * 19.0);
    const glaze = 0.96 + 0.045 * Math.cos(v * 4.2 + 0.25);
    const join = 1 - ramp(0.009, 0.013, v) + ramp(0.989, 0.993, v);
    for (let x = 0; x < w; x++) {
      const s = x + w + drift + flow[x] * bend;
      const i = Math.floor(s), f = s - i;
      const k0 = i % w, k1 = (i + 1) % w;
      const fleck = noise(x, y) - 0.5;
      const row = y / 6.8 + 0.73 * noise(k0, 107);
      const ri = Math.floor(row);
      const taper = 0.35 + 0.65 * Math.sin((row - ri) * Math.PI);
      const pores = 1.55 * fleck
        - 6.6 * taper * ramp(0.910, 1, noise(k0, ri + 429));
      const g = grain[k0] * (1 - f) + grain[k1] * f;
      const fig = figure[k0] * (1 - f) + figure[k1] * f;
      const amber = honey[k0] * (1 - f) + honey[k1] * f;
      const n = fig + g + pores + along;
      const gloss = polish[x] * glaze;
      const p = (y * w + x) * 4;
      color[p] = clamp(119 + n * 1.28 + 18 * amber + gloss - 23 * join, 0, 255);
      color[p + 1] = clamp(64 + n * 0.98 + 12 * amber + gloss * 1.05 - 14 * join, 0, 255);
      color[p + 2] = clamp(36 + n * 0.73 + 0.6 * amber + gloss * 1.05 - 9 * join, 0, 255);
      color[p + 3] = 255;
      const r = clamp(57 - g * 0.35 - gloss * 0.19 + fleck * 1.8 + 10 * join, 39, 75);
      rough[p] = rough[p + 1] = rough[p + 2] = r;
      rough[p + 3] = 255;
    }
  }
  return { color: texture(THREE, color, w, h, true), rough: texture(THREE, rough, w, h, false) };
}

function turn(THREE, profile, segments, step, detail) {
  const p = [], uv = [], idx = [], col = [], rings = [];
  const lo = profile[0][0], hi = profile[profile.length - 1][0];
  const count = segments + 1;
  for (let j = 0; j + 1 < profile.length; j++) {
    const a = profile[j], b = profile[j + 1];
    const n = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / step));
    for (let i = 0; i < n; i++) {
      const f = i / n;
      rings.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
  }
  rings.push(profile[profile.length - 1]);
  const angles = new Float32Array(count);
  const sn = new Float32Array(count), cs = new Float32Array(count);
  for (let k = 0; k < count; k++) {
    const q = (k % segments) / segments * 2 * Math.PI;
    angles[k] = q;
    sn[k] = Math.sin(q);
    cs[k] = Math.cos(q);
  }
  for (let j = 0; j < rings.length; j++) {
    const x = rings[j][0], r = rings[j][1];
    for (let k = 0; k < count; k++) {
      const v = detail ? detail(x, angles[k], r) : null;
      const rad = Math.max(0, r + (v ? v[0] : 0));
      p.push(x, rad * cs[k], rad * sn[k]);
      uv.push(k / segments, (x - lo) / (hi - lo));
      if (v) col.push(v[1], v[1], v[1] * 1.002);
      if (j + 1 < rings.length && k < segments) {
        const a = j * count + k, b = a + count;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  if (detail) geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const n = geo.attributes.normal, nv = new THREE.Vector3();
  for (let j = 0; j < rings.length; j++) {
    const a = j * count, b = a + segments;
    nv.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, nv.x, nv.y, nv.z);
    n.setXYZ(b, nv.x, nv.y, nv.z);
    if (rings[j][1] === 0) {
      const sign = j === 0 ? -1 : 1;
      for (let k = 0; k < count; k++) n.setXYZ(a + k, sign, 0, 0);
    }
  }
  return geo;
}

function ornament(q, t, out) {
  const w = t * Math.PI * 2;
  const shifted = t + 0.058 * Math.cos(q * 11) + 0.009 * Math.cos(q * 22);
  const f = shifted - Math.floor(shifted);
  const bead = ramp(0.40, 0.96, Math.cos(2 * Math.PI * f));
  const incise = band(f, 0.142, 0.167, 0.205, 0.240);
  const wire = band(f, 0.235, 0.267, 0.306, 0.348);
  const brightSide = band(f, 0.827, 0.865, 0.925, 0.985);
  const fall = band(f, 0.029, 0.062, 0.095, 0.145);
  const a = q * 11 + 0.24 * Math.sin(q * 5 + 0.4) + w * 0.91;
  const b = q * 11 + 0.39 + 0.17 * Math.cos(q * 8) - w * 1.04;
  const panel = band(f, 0.285, 0.362, 0.789, 0.895);
  const stamping = Math.cos(a) + Math.cos(b);
  const strike = panel * ramp(0.58, 1.83, stamping);
  const hollow = panel * ramp(0.68, 1.89, -stamping);
  const rim = panel * ramp(0.77, 1.91, -Math.cos(a - 0.30) - Math.cos(b + 0.43));
  const hammer = Math.sin(19 * q + 2.9 * w) * Math.sin(13 * q - 2.1 * w);
  out[0] = bead;
  out[1] = incise;
  out[2] = wire;
  out[3] = brightSide;
  out[4] = fall;
  out[5] = strike;
  out[6] = hollow;
  out[7] = rim * (1 - hollow);
  out[8] = hammer;
}

function silverFinish(THREE, foot, len, trim, seamAt) {
  const w = 256, h = 256;
  const color = new Uint8Array(w * h * 4);
  const rough = new Uint8Array(w * h * 4);
  const elevations = new Float32Array(w);
  const qs = new Float32Array(w);
  const marks = new Float32Array(9);
  for (let x = 0; x < w; x++) {
    const q = (x + 0.5) / w * Math.PI * 2;
    qs[x] = q;
    elevations[x] = Math.cos(q) + (foot ? -0.090 : 0.095) * Math.sin(q)
      + 0.018 * Math.cos(3 * q - 0.8);
  }

  for (let y = 0; y < h; y++) {
    const axial = (y + 0.5) / h * (len + 0.001);
    const patterned = band(axial, trim, trim + 0.023, seamAt - 0.045, seamAt - 0.025);
    const t = (axial - trim) / (seamAt - 0.025 - trim) * 4;
    const round = ramp(len - 0.092, len - 0.010, axial);
    const bevelLine = band(axial, len - 0.056, len - 0.036, len - 0.017, len - 0.005);
    const endFace = ramp(len - 0.013, len + 0.0007, axial);
    const seam = band(axial, seamAt + 0.006, seamAt + 0.013, seamAt + 0.022, seamAt + 0.032);
    const exitLip = band(axial, seamAt - 0.020, seamAt - 0.010, seamAt + 0.003, seamAt + 0.009);
    const entryLip = band(axial, trim - 0.043, trim - 0.032, trim - 0.013, trim - 0.004);
    const mouth = 1 - ramp(0.002, 0.013, axial);
    const lathe = 1.32 * (noise(48, y) - 0.5) + 0.65 * (noise(49, y) - 0.5);

    for (let x = 0; x < w; x++) {
      const z = elevations[x] + round * 0.26;
      const key = band(z, -0.166, -0.051, 0.304, 0.410);
      const inner = band(z, -0.051, 0.045, 0.253, 0.338);
      const edgeGlint = band(z, 0.342, 0.393, 0.423, 0.473);
      const falling = band(z, 0.46, 0.61, 0.85, 1.075);
      const overhead = ramp(0.835, 1.044, z);
      const dark = band(z, -0.927, -0.741, -0.455, -0.191);
      const bounce = 1 - ramp(-1.026, -0.690, z);
      const lowerStrip = band(z, -1.040, -0.926, -0.798, -0.681);
      const spot = noise(x, y) - 0.5;
      const polished = 209 + 43 * key + 15 * inner + 21 * edgeGlint
        - 99 * dark - 55 * falling + 32 * overhead + 39 * bounce + 21 * lowerStrip;

      ornament(qs[x], t, marks);
      const bead = marks[0], groove = marks[1], wire = marks[2];
      const flash = marks[3], fall = marks[4], strike = marks[5];
      const hollow = marks[6], rim = marks[7], hammer = marks[8];
      const embossed = 214 + 30 * key + 18 * inner + 17 * edgeGlint
        - 64 * dark - 29 * falling + 22 * overhead + 29 * bounce + 18 * lowerStrip
        + bead * (16 + 8 * key) + flash * 22 - 10 * fall - 24 * groove
        + wire * (15 + 8 * key) + 18 * strike - 27 * hollow + 17 * rim
        + 1.8 * ramp(0.49, 0.98, hammer);
      let value = polished + (embossed - polished) * patterned;
      value += 15 * exitLip + 15 * entryLip - 42 * seam - 23 * mouth
        + 10 * round * (0.2 + key + 0.45 * bounce)
        + bevelLine * (foot ? 30 + 16 * bounce : 17 + 10 * key);
      value += lathe * (0.57 + 0.43 * patterned) + spot * (1.1 + 1.6 * patterned);
      value = value * (1 - endFace * 0.96)
        + endFace * 0.96 * ((foot ? 224 : 215) + (foot ? 10 : 9) * bounce - 7 * falling);
      const smoothR = 16 + 6 * falling + 5 * dark + 14 * mouth + 9 * endFace;
      const cuffR = 24 + 19 * hollow + 14 * groove - 10 * bead - 7 * strike
        - 7 * flash - 7 * wire + 2 * hammer;
      const r = clamp(smoothR + (cuffR - smoothR) * patterned
        + 12 * seam + 1.5 * spot + (foot ? 5 * bevelLine : 0), 12, 64);
      const p = (y * w + x) * 4;
      color[p] = clamp(value, 0, 255);
      color[p + 1] = clamp(value + 0.55, 0, 255);
      color[p + 2] = clamp(value + 1.08 + 0.32 * falling, 0, 255);
      color[p + 3] = 255;
      rough[p] = rough[p + 1] = rough[p + 2] = r;
      rough[p + 3] = 255;
    }
  }
  const tint = texture(THREE, color, w, h, true);
  return new THREE.MeshPhysicalMaterial({
    map: tint,
    emissiveMap: tint,
    emissive: 0xf2f4f6,
    emissiveIntensity: 0.065,
    roughnessMap: texture(THREE, rough, w, h, false),
    vertexColors: true,
    metalness: 0.58,
    roughness: 1,
    clearcoat: 0.70,
    clearcoatRoughness: 0.045
  });
}

function ferrule(THREE, parent, origin, foot) {
  const len = foot ? 1.360 : 1.025;
  const r = foot ? 0.254 : 0.225;
  const trim = foot ? 0.230 : 0.109;
  const end = foot ? 1.055 : 0.759;
  const mat = silverFinish(THREE, foot, len, trim, end);
  const barrel = [
    [0, 0], [0, r - 0.025], [0, r - 0.009],
    [0.004, r - 0.003], [0.013, r], [0.041, r + 0.001],
    [trim - 0.044, r + 0.002], [trim - 0.024, r + 0.004],
    [trim - 0.012, r + 0.004], [trim, r - 0.003],
    [trim + 0.018, r], [end - 0.030, r - 0.004],
    [end - 0.017, r], [end - 0.008, r + 0.0035], [end + 0.003, r + 0.003],
    [end + 0.011, r - 0.003], [end + 0.020, r - 0.006],
    [end + 0.028, r - 0.003], [end + 0.039, r + 0.001],
    [len - 0.120, r + 0.001], [len - 0.082, r + (foot ? 0.011 : 0.001)],
    [len - 0.059, r + (foot ? 0.009 : -0.001)], [len - 0.043, r + (foot ? 0.003 : -0.004)],
    [len - 0.030, r - 0.009], [len - 0.019, r - 0.017],
    [len - 0.010, r - 0.027], [len - 0.004, r - 0.041],
    [len - 0.001, r - 0.056], [len, r - 0.069],
    [len + (foot ? 0.008 : 0.0005), r - 0.080],
    [len + (foot ? 0.017 : 0.001), r - 0.095],
    [len + (foot ? 0.023 : 0.001), r - 0.102],
    [len + (foot ? 0.029 : 0.001), r - 0.108],
    [len + (foot ? 0.047 : 0.001), 0.063],
    [len + (foot ? 0.054 : 0.001), 0]
  ];
  const marks = new Float32Array(9);
  const detail = (x, q, radius) => {
    let displacement = 0, value = 0.998;
    if (radius > r - 0.034) {
      const t = (x - trim) / (end - 0.025 - trim) * 4;
      if (t > 0 && t < 4) {
        ornament(q, t, marks);
        const mask = Math.min(1, t * 5, (4 - t) * 5);
        displacement = mask * (0.0195 * marks[0] - 0.0075 * marks[1] + 0.0080 * marks[2]
          + 0.0090 * marks[5] - 0.0070 * marks[6] + 0.0035 * marks[7]
          + 0.00065 * marks[8] * (1 - marks[0]));
        value += mask * (0.044 * marks[0] + 0.040 * marks[2] + 0.039 * marks[5]
          - 0.091 * marks[1] - 0.098 * marks[6]);
      }
      const seam = Math.max(0, 1 - Math.abs(x - end - 0.019) / 0.011);
      const entry = Math.max(0, 1 - Math.abs(x - 0.001) / 0.008);
      value -= 0.21 * seam + 0.15 * entry;
    }
    if (x > len - 0.014) {
      value += (foot ? 0.104 : 0.057) * band(radius, r - 0.088, r - 0.068, r - 0.050, r - 0.028);
      value -= 0.065 * band(radius, r - 0.110, r - 0.103, r - 0.100, r - 0.086);
    }
    return [displacement, clamp(value, 0.64, 1.106)];
  };
  const cap = new THREE.Mesh(turn(THREE, barrel, 96, 0.0094, detail), mat);
  if (foot) cap.rotation.y = Math.PI;
  cap.position.x = origin;
  parent.add(cap);

  if (foot) {
    const rimProfile = [
      [len - 0.094, r - 0.002],
      [len - 0.082, r + 0.010],
      [len - 0.058, r + 0.022],
      [len - 0.027, r + 0.027],
      [len + 0.005, r + 0.023],
      [len + 0.033, r + 0.010],
      [len + 0.054, r - 0.010],
      [len + 0.065, r - 0.035],
      [len + 0.064, r - 0.057],
      [len + 0.054, r - 0.074],
      [len + 0.038, r - 0.081],
      [len + 0.022, r - 0.074],
      [len + 0.002, r - 0.052],
      [len - 0.034, r - 0.025],
      [len - 0.072, r - 0.010],
      [len - 0.094, r - 0.002]
    ];
    const rim = new THREE.Mesh(
      turn(THREE, rimProfile, 72, 0.018),
      new THREE.MeshPhysicalMaterial({
        color: 0xe0e1dc,
        metalness: 0,
        roughness: 0.28,
        clearcoat: 0.46,
        clearcoatRoughness: 0.16
      })
    );
    rim.rotation.y = Math.PI;
    rim.position.x = origin;
    parent.add(rim);
  }
}

function tassel(THREE, parent) {
  const fiber = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0,
    specularIntensity: 0.34,
    sheen: 0.50,
    sheenRoughness: 0.73,
    sheenColor: new THREE.Color(0x986c51)
  });
  const batch = { p: [], n: [], c: [], ix: [] };
  const colors = [
    new THREE.Color(0x663b29), new THREE.Color(0x744734),
    new THREE.Color(0x7d4c37), new THREE.Color(0x86543d),
    new THREE.Color(0x6d412e), new THREE.Color(0x8c5a40),
    new THREE.Color(0x5b3526)
  ];
  const center = new THREE.Vector3(4.854, -0.446, 0.158);
  const down = new THREE.Vector3(0.370, -0.929, -0.045).normalize();
  const across = new THREE.Vector3(0.929, 0.370, 0).normalize();
  const depth = new THREE.Vector3().crossVectors(down, across).normalize();
  const point = (a, b, c) => center.clone().addScaledVector(across, a)
    .addScaledVector(down, b > 0.13 ? 0.13 + (b - 0.13) * 0.98 : b)
    .addScaledVector(depth, c);
  const path = (coords) => new THREE.CatmullRomCurve3(coords);

  const loop = path([
    new THREE.Vector3(5.012, -0.179, 0.144),
    new THREE.Vector3(4.960, -0.217, 0.155),
    new THREE.Vector3(4.898, -0.265, 0.169),
    new THREE.Vector3(4.844, -0.326, 0.174),
    new THREE.Vector3(4.850, -0.376, 0.170),
    new THREE.Vector3(4.901, -0.368, 0.163),
    new THREE.Vector3(4.940, -0.303, 0.152),
    new THREE.Vector3(4.932, -0.253, 0.145),
    new THREE.Vector3(4.953, -0.194, 0.133)
  ]);
  addYarn(THREE, batch, loop, 0.0238, 41, 8, colors[4], 20, 0.95, 0);
  for (let i = 0; i < 3; i++) {
    const phase = i * 2 * Math.PI / 3;
    const ply = {
      getPoint(t) {
        const p = loop.getPoint(t);
        const tangent = loop.getTangent(t).normalize();
        const u = new THREE.Vector3(0, 0, 1).addScaledVector(tangent, -tangent.z).normalize();
        const v = new THREE.Vector3().crossVectors(tangent, u);
        const a = t * Math.PI * 22 + phase;
        return p.addScaledVector(u, 0.0195 * Math.cos(a)).addScaledVector(v, 0.0195 * Math.sin(a));
      }
    };
    addYarn(THREE, batch, ply, 0.008, 105, 5, colors[i + 1], 29, 0.86, phase);
  }

  const returnEnd = path([
    new THREE.Vector3(4.939, -0.249, 0.147),
    new THREE.Vector3(4.968, -0.218, 0.163),
    new THREE.Vector3(5.019, -0.199, 0.157),
    new THREE.Vector3(5.078, -0.187, 0.145)
  ]);
  addYarn(THREE, batch, returnEnd, 0.0175, 42, 7, colors[1], 12, 0.69, 0.9);

  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0x754533,
    roughness: 0.90,
    specularIntensity: 0.38,
    sheen: 0.47,
    sheenRoughness: 0.77,
    sheenColor: new THREE.Color(0x93664e)
  });
  const knot = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), coreMat);
  knot.position.copy(center);
  knot.scale.set(0.135, 0.126, 0.110);
  knot.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), down);
  parent.add(knot);

  const binding = {
    getPoint(t) {
      const a = 2 * Math.PI * (4.9 * t + 0.14);
      const bulge = Math.sin(Math.PI * (t * 0.86 + 0.069));
      return point((0.076 + 0.057 * bulge) * Math.cos(a),
        -0.111 + t * 0.216 + 0.008 * Math.sin(a + 0.3),
        (0.060 + 0.047 * bulge) * Math.sin(a));
    }
  };
  addYarn(THREE, batch, binding, 0.0185, 151, 8, colors[2], 39, 0.91, 2.3);
  const crossing = path([
    point(-0.066, -0.092, 0.083), point(-0.101, -0.051, 0.103),
    point(-0.084, -0.004, 0.114), point(-0.028, 0.046, 0.117),
    point(0.062, 0.062, 0.110), point(0.117, 0.047, 0.059)
  ]);
  addYarn(THREE, batch, crossing, 0.0179, 56, 8, colors[3], 18, 0.96, 1.9);
  const wrap = {
    getPoint(t) {
      const a = 2 * Math.PI * (2.65 * t + 0.30);
      return point((0.117 - 0.010 * t) * Math.cos(a),
        0.069 + 0.061 * t + 0.005 * Math.cos(a),
        (0.093 - 0.011 * t) * Math.sin(a));
    }
  };
  addYarn(THREE, batch, wrap, 0.0145, 77, 7, colors[4], 20, 0.88, 1);

  const strands = 82;
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < strands; i++) {
    const f = Math.sqrt((i + 0.40) / strands);
    const a = golden * i + 0.14 * (noise(i, 17) - 0.5);
    const u = f * Math.cos(a), v = f * Math.sin(a);
    const dev = noise(i, 99) - 0.5;
    const len = 0.972 + 0.155 * dev - 0.105 * u + 0.025 * v
      - 0.043 * u * u + 0.024 * Math.cos(a * 3 + 0.3);
    const tipU = u * 0.331 + 0.020 + 0.042 * (noise(i, 7) - 0.5);
    const tipV = v * 0.192 + 0.023 * Math.sin(a * 2 + i * 0.4);
    const swerve = 0.020 * (noise(i, 96) - 0.5);
    const arc = 0.017 * Math.sin(a * 2 + 0.7);
    const thread = path([
      point(u * 0.087, 0.023 + 0.024 * noise(i, 90), v * 0.074),
      point(u * 0.146 + 0.008, 0.18, v * 0.118),
      point(u * 0.250 + 0.017 + arc + swerve, 0.400 + 0.018 * dev, v * 0.181 + 0.010),
      point(tipU * 1.036 + arc * 0.68 + swerve, len * 0.76,
        tipV * 1.13 + 0.012 * Math.sin(i * 1.8)),
      point(tipU, len, tipV)
    ]);
    const thickness = 0.0168 + 0.0054 * noise(i, 31) + 0.0015 * f;
    const c = colors[Math.floor(noise(i, 4) * colors.length) % colors.length];
    const twists = 14 + Math.floor(noise(i, 21) * 8);
    addYarn(THREE, batch, thread, thickness, f > 0.88 ? 54 : 21, 7, c,
      twists, 0.84 + 0.11 * noise(i, 72), a);
  }

  const loose = [
    [[0.068, 0.040, 0.075], [0.174, 0.181, 0.106], [0.299, 0.365, 0.116], [0.430, 0.580, 0.121]],
    [[-0.064, 0.106, 0.072], [-0.156, 0.329, 0.115], [-0.222, 0.644, 0.123], [-0.249, 1.010, 0.097]],
    [[0.080, 0.088, -0.064], [0.185, 0.267, -0.099], [0.266, 0.477, -0.103], [0.316, 0.748, -0.074]],
    [[0.084, 0.113, 0.072], [0.175, 0.308, 0.118], [0.252, 0.546, 0.136], [0.289, 0.853, 0.101]],
    [[0.069, 0.104, 0.053], [0.174, 0.277, 0.062], [0.261, 0.497, 0.041], [0.312, 0.806, 0.029]],
    [[-0.059, 0.130, -0.069], [-0.158, 0.344, -0.101], [-0.242, 0.657, -0.101], [-0.270, 0.943, -0.064]]
  ];
  for (let i = 0; i < loose.length; i++) {
    const coords = loose[i].map((p) => point(p[0], p[1], p[2]));
    const tint = colors[(i + 1) % 6].clone().multiplyScalar(i === 0 ? 1.06 : 0.97);
    addYarn(THREE, batch, path(coords),
      i === 0 ? 0.0168 : 0.0132 + (i % 3) * 0.001, 53, 7, tint,
      i === 0 ? 14 : 19, i === 0 ? 0.82 : 0.86, i * 0.7);
  }

  const fringe = new THREE.BufferGeometry();
  fringe.setAttribute("position", new THREE.Float32BufferAttribute(batch.p, 3));
  fringe.setAttribute("normal", new THREE.Float32BufferAttribute(batch.n, 3));
  fringe.setAttribute("color", new THREE.Float32BufferAttribute(batch.c, 3));
  fringe.setIndex(batch.ix);
  parent.add(new THREE.Mesh(fringe, fiber));
}

function addYarn(THREE, batch, curve, radius, steps, sides, color, twists, tip, phase) {
  const offset = batch.p.length / 3, tau = Math.PI * 2;
  const normal = new THREE.Vector3(), binormal = new THREE.Vector3();
  const axis = new THREE.Vector3(), radial = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const at = curve.getPoint(t);
    const before = curve.getPoint(Math.max(0, t - 0.002));
    const after = curve.getPoint(Math.min(1, t + 0.002));
    axis.subVectors(after, before).normalize();
    if (Math.abs(axis.z) < 0.93) {
      normal.set(0, 0, 1).addScaledVector(axis, -axis.z).normalize();
    } else {
      normal.set(1, 0, 0).addScaledVector(axis, -axis.x).normalize();
    }
    binormal.crossVectors(axis, normal).normalize();
    const taper = 1 - (1 - tip) * t * t;
    const shade = 0.043 * Math.cos(t * tau * 1.8 + phase)
      + 0.045 * ramp(0.65, 1, t) - 0.090 * (1 - ramp(0.02, 0.32, t));
    for (let j = 0; j < sides; j++) {
      const a = j * tau / sides;
      const twist = Math.cos(2 * a + t * tau * twists + phase);
      const shimmer = Math.cos(3 * a - t * tau * (twists + 2) + phase);
      const endScale = i === steps ? 0.78 + 0.075 * Math.cos(phase + a) : 1;
      const r = radius * taper * (1 + 0.109 * twist + 0.032 * shimmer) * endScale;
      radial.copy(normal).multiplyScalar(Math.cos(a)).addScaledVector(binormal, Math.sin(a));
      batch.p.push(at.x + radial.x * r, at.y + radial.y * r, at.z + radial.z * r);
      batch.n.push(radial.x, radial.y, radial.z);
      const lint = noise(i + 11 * j, offset % 997) - 0.5;
      const tone = 0.97 + 0.103 * twist + 0.040 * shimmer + shade + 0.075 * lint;
      const warm = 0.022 * twist + 0.013 * lint;
      batch.c.push(color.r * (tone + warm), color.g * tone, color.b * (tone - warm));
      if (i < steps) {
        const a0 = offset + i * sides + j;
        const a1 = offset + i * sides + (j + 1) % sides;
        batch.ix.push(a0, a1, a0 + sides, a1, a1 + sides, a0 + sides);
      }
    }
  }
  for (let j = 1; j + 1 < sides; j++) {
    const e = offset + steps * sides;
    batch.ix.push(offset, offset + j + 1, offset + j);
    batch.ix.push(e, e + j, e + j + 1);
  }
}

function fitToUnitCube(THREE, root) {
  const bounds = new THREE.Box3().setFromObject(root, true);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = 0.95 / Math.max(size.x, size.y, size.z);
  root.scale.setScalar(scale);
  root.position.copy(center).multiplyScalar(-scale);
}