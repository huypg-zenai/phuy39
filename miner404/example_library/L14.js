export default function generate(THREE) {
  const root = new THREE.Group();
  const quill = new THREE.Group();
  const angle = Math.atan2(189, 440);
  const cs = Math.cos(angle), sn = Math.sin(angle), tau = 2 * Math.PI;
  const unit = 0.001;
  quill.rotation.z = angle - 0.0195;
  quill.position.set(-0.0065, -0.037, -0.015);
  root.add(quill);

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const fract = x => x - Math.floor(x);
  const hash = (a, b) => fract(Math.sin(127.1 * a + 311.7 * b + 74.7) * 43758.5453);
  const bell = x => {
    const t = Math.max(0, 1 - x * x);
    return t * t;
  };

  function axialDepth(x) {
    return x <= 0 ? -0.087 * x : 0.103 * x - (4.56 * x) / (24 + x);
  }

  function local(px, py, z) {
    const dx = px - 500, dy = 496 - py;
    const x = dx * cs + dy * sn;
    return new THREE.Vector3(x, dy * cs - dx * sn, z + axialDepth(x));
  }

  function table(rows) {
    const slopes = rows.map((row, i) => row.map((value, j) => {
      if (!j) return 0;
      const a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)];
      const dl = i ? (value - a[j]) / (row[0] - a[0]) : 0;
      const dr = i < rows.length - 1 ? (b[j] - value) / (b[0] - row[0]) : 0;
      if (!i) return dr;
      if (i === rows.length - 1) return dl;
      return dl * dr > 0 ? 2 * dl * dr / (dl + dr) : 0;
    }));
    return (t, j) => {
      let i = 0;
      while (i < rows.length - 2 && t > rows[i + 1][0]) i++;
      const a = rows[i], b = rows[i + 1], d = b[0] - a[0];
      const v = clamp((t - a[0]) / d, 0, 1), v2 = v * v, v3 = v2 * v;
      return (2 * v3 - 3 * v2 + 1) * a[j] + (-2 * v3 + 3 * v2) * b[j] +
        d * ((v3 - 2 * v2 + v) * slopes[i][j] + (v3 - v2) * slopes[i + 1][j]);
    };
  }

  function mesh(pos, indices, uv, colors, material, name, colorSize, ringSize) {
    const geo = new THREE.BufferGeometry();
    const p = new Float32Array(pos.length);
    for (let i = 0; i < p.length; i++) p[i] = pos[i] * unit;
    geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
    if (uv) geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    if (colors) geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, colorSize || 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    if (ringSize) {
      const n = geo.attributes.normal.array;
      for (let a = 0; a < n.length; a += ringSize * 3) {
        const b = a + (ringSize - 1) * 3;
        const x = n[a] + n[b], y = n[a + 1] + n[b + 1], z = n[a + 2] + n[b + 2];
        const d = Math.sqrt(x * x + y * y + z * z) || 1;
        n[a] = n[b] = x / d;
        n[a + 1] = n[b + 1] = y / d;
        n[a + 2] = n[b + 2] = z / d;
      }
    }
    const item = new THREE.Mesh(geo, material);
    item.name = name;
    quill.add(item);
    return item;
  }

  function texture(w, h, pixels, linear) {
    const tex = new THREE.DataTexture(pixels, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = 8;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  function timberMap() {
    const w = 512, h = 128, pixel = new Uint8Array(w * h * 4);
    const marks = [
      [0.115, 0.469, 0.024, 0.170, 1.17, 0.32],
      [0.413, 0.485, 0.008, 0.078, 1.01, -0.19],
      [0.554, 0.459, 0.016, 0.101, 1.12, 0.44],
      [0.713, 0.679, 0.027, 0.064, 0.61, -0.24],
      [0.308, 0.862, 0.015, 0.098, 0.83, 0.27],
      [0.855, 0.163, 0.017, 0.076, 0.62, -0.20]
    ];
    const cols = [];
    for (let x = 0; x < w; x++) {
      const t = x / (w - 1), near = [];
      for (const k of marks) {
        const dx = (t - k[0]) / k[2];
        if (Math.abs(dx) < 3.4) near.push([dx, k[1], k[3], k[4], k[5]]);
      }
      cols.push([
        0.033 * Math.sin(6.6 * t + 0.5) + 0.011 * Math.sin(24 * t),
        0.45 * Math.sin(14 * t) + 0.20 * Math.sin(46 * t),
        2.7 * Math.sin(30 * t + 0.4) + 1.5 * Math.sin(76 * t),
        1 - smooth(0.0028, 0.012, t),
        0.19 * smooth(0.975, 1, t),
        near
      ]);
    }
    for (let y = 0; y < h; y++) {
      const a = y / (h - 1);
      const light = 6.2 * Math.cos((a - 0.615) * tau) +
        7.0 * Math.max(0, Math.cos((a - 0.603) * tau)) ** 14;
      const drift = Math.sin(a * tau + 1.4);
      for (let x = 0; x < w; x++) {
        const t = x / (w - 1), col = cols[x];
        let b = a + col[0] * drift;
        let knots = 0, amber = 0;
        for (const k of col[5]) {
          const dx = k[0], dy = (a - k[1]) / k[2] - k[4] * dx * 0.46;
          const d = Math.sqrt(dx * dx + dy * dy);
          const halo = bell(d / 2.87);
          const irregular = d + 0.112 * Math.sin(5.1 * dx + 6.7 * dy) +
            0.068 * Math.sin(14 * dx - 11 * dy);
          b += halo * (0.051 * dy + 0.011 * Math.sin(8 * dy + 1.7 * dx));
          const fissure = bell((dx - 0.63) * 0.49) *
            bell((dy + 0.21 - 0.16 * dx + 0.07 * Math.sin(dx * 3.0)) * 5.9);
          knots += k[3] * (1.05 * bell(irregular * 1.38) + 0.26 * fissure +
            0.20 * bell((irregular - 0.70) * 5.35) * (0.59 + 0.40 * Math.cos(4 * dy + dx)));
          amber += k[3] * (0.33 * halo + 0.19 * bell((irregular - 0.66) * 2.4));
        }
        const broad = Math.sin(b * tau * 6 + col[1]) +
          0.43 * Math.sin(b * tau * 13 - col[1]);
        const tight = Math.sin(b * tau * 32 + 0.40 * Math.sin(21 * t + 16 * a));
        const score = Math.max(0, Math.sin(b * tau * 44 + 0.32 * Math.sin(t * 31))) ** 5;
        const pore = (hash(x, y) - 0.5) * 4.1;
        const grain = 8.5 * broad + 3.4 * tight - score * (7.5 + 2.6 * tight) +
          col[2] + pore + light;
        const dark = clamp(knots + col[3] * (1.02 + 0.08 * broad) + col[4], 0, 0.99);
        const i = (y * w + x) * 4;
        pixel[i] = clamp(mix(222 + grain - 40 * amber, 42 + grain * 0.34, dark), 0, 255);
        pixel[i + 1] = clamp(mix(177 + grain * 1.10 - 56 * amber, 23 + grain * 0.28, dark), 0, 255);
        pixel[i + 2] = clamp(mix(120 + grain * 1.12 - 58 * amber, 14 + grain * 0.21, dark), 0, 255);
        pixel[i + 3] = 255;
      }
    }
    return texture(w, h, pixel, false);
  }

  {
    const profile = [
      [-471.3, 0.78], [-471.0, 1.77], [-469.9, 2.72], [-467.9, 3.39],
      [-459, 3.92], [-446, 4.65], [-434, 5.65], [-416, 7.04],
      [-403, 7.18], [-373, 7.21], [-322, 7.38], [-273, 7.46],
      [-222, 7.64], [-150, 7.79], [-98, 8.01], [-64, 8.14],
      [-36, 8.34], [-32, 7.99], [-30.7, 6.8]
    ];
    const radius = table(profile), samples = [];
    for (let i = 0; i < profile.length - 1; i++) {
      const a = profile[i][0], b = profile[i + 1][0];
      const count = Math.max(2, Math.ceil((b - a) / 3.7));
      for (let j = 0; j < count; j++) samples.push(mix(a, b, j / count));
    }
    samples.push(-30.7);
    const pos = [], uv = [], idx = [], n = 48;
    for (let i = 0; i < samples.length; i++) {
      const x = samples[i], u = (x + 471.3) / 440.6;
      const cy = (-0.72 + 0.47 * Math.sin(tau * 1.6 * u)) * Math.sin(u * Math.PI);
      const tipSlant = 1 - smooth(0, 0.019, u);
      for (let j = 0; j <= n; j++) {
        const v = j / n, a = tau * (v - 0.5);
        const r = radius(x, 1) * (1 + 0.023 * Math.sin(a * 3 + u * 11) +
          0.011 * Math.cos(a * 5 - u * 19));
        const z = r * Math.cos(a);
        pos.push(x + 0.087 * z + 0.24 * tipSlant * Math.sin(a),
          cy + r * Math.sin(a), axialDepth(x) + 0.99 * z);
        uv.push(u, v);
        if (i < samples.length - 1 && j < n) {
          const k = i * (n + 1) + j;
          idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
        }
      }
    }
    for (let j = 1; j < n - 1; j++) {
      idx.push(0, j, j + 1);
      const k = (samples.length - 1) * (n + 1);
      idx.push(k, k + j + 1, k + j);
    }
    mesh(pos, idx, uv, null, new THREE.MeshPhysicalMaterial({
      map: timberMap(), roughness: 0.43, clearcoat: 0.18, clearcoatRoughness: 0.31,
      specularIntensity: 0.61
    }), "Honey-colored tapered wood, end grain and knots", 3, n + 1);
  }

  {
    const profile = [
      [-35.35, 7.97, 0x30322d], [-35.05, 8.55, 0x757874],
      [-34.30, 9.02, 0xd9dcd7], [-33.37, 9.23, 0xebede8],
      [-32.28, 9.20, 0xc3c7c4], [-31.37, 8.83, 0x666a68],
      [-30.46, 8.20, 0x333632], [-29.02, 8.18, 0x424745],
      [-28.27, 8.47, 0x9ea5a1], [-27.12, 8.85, 0xe7ebe6],
      [-24.93, 8.89, 0xd5dad6], [-22.98, 8.83, 0xc2c9c6],
      [-21.92, 8.59, 0x666d6a], [-21.15, 8.02, 0x303735],
      [-19.85, 8.02, 0x454947], [-19.03, 8.48, 0xa9b3b0],
      [-17.79, 8.76, 0xe0e7e4], [-15.91, 8.72, 0xd4dedb],
      [-14.04, 8.59, 0xc4cfcd], [-12.99, 8.24, 0x667074],
      [-12.17, 7.76, 0x333b3d], [-10.87, 7.76, 0x454e51],
      [-10.02, 8.23, 0xb5bfc2], [-8.72, 8.49, 0xe0e8e8],
      [-6.91, 8.43, 0xd5dfe1], [-5.01, 8.30, 0xc0cdd0],
      [-3.92, 7.93, 0x697980], [-3.14, 7.58, 0x475159],
      [-1.59, 7.53, 0x94a2a9], [-0.50, 7.68, 0xd9e4e6],
      [0.65, 7.48, 0xb6c6d4], [1.50, 6.85, 0x698299],
      [1.60, 5.02, 0x354858], [0.10, 4.96, 0x394550],
      [-34.93, 7.61, 0x383c38], [-35.35, 7.97, 0x30322d]
    ];
    const pos = [], idx = [], col = [], n = 64;
    const c = new THREE.Color();
    for (let i = 0; i < profile.length; i++) {
      const p = profile[i];
      c.setHex(p[2]);
      const blueCast = 0.024 * smooth(-13, 1, p[0]);
      for (let j = 0; j <= n; j++) {
        const a = j / n * tau, z = p[1] * Math.cos(a);
        pos.push(p[0] + 0.087 * z, -0.66 + p[1] * Math.sin(a), axialDepth(p[0]) + z);
        const flash = Math.max(0, Math.cos(2 * a - 0.95)) ** 13;
        const bounce = Math.max(0, Math.cos(2 * a + 1.94)) ** 3;
        const soft = Math.max(0, Math.cos(a - 0.28)) ** 3;
        const cut = 0.016 * Math.sin(11 * a + p[0] * 1.7) + 0.013 * Math.sin(p[0] * 9.3);
        const light = 0.66 + 0.61 * flash + 0.23 * bounce + 0.14 * soft + cut;
        const grooveFlash = Math.max(0, 0.37 - c.g) *
          (0.10 + 0.74 * flash + 0.15 * bounce);
        col.push(c.r * light + grooveFlash, c.g * (light + 0.42 * blueCast) + grooveFlash,
          c.b * (light + blueCast) + grooveFlash);
        if (i < profile.length - 1 && j < n) {
          const k = i * (n + 1) + j;
          idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
        }
      }
    }
    mesh(pos, idx, null, col, new THREE.MeshPhysicalMaterial({
      vertexColors: true, metalness: 0.62, roughness: 0.205,
      clearcoat: 0.12, clearcoatRoughness: 0.20
    }), "Turned silver ferrule, three raised lands and rolled rims", 3, n + 1);
  }

  const spine = table([
    [0, 500, 496], [0.095, 543, 477], [0.22, 597, 449],
    [0.36, 658, 416], [0.51, 723, 378], [0.666, 792, 341],
    [0.815, 856, 308], [0.925, 903, 286], [1, 934, 273]
  ]);
  const upper = table([
    [0, 500, 496], [0.032, 522, 479], [0.067, 539, 452],
    [0.108, 553, 416], [0.147, 570, 386], [0.197, 595, 361],
    [0.261, 631, 339], [0.345, 681, 312], [0.435, 734, 285],
    [0.522, 786, 261], [0.600, 830, 244], [0.661, 858, 237],
    [0.723, 878, 236.2], [0.783, 900, 241.5], [0.844, 916, 249],
    [0.903, 927, 259], [0.958, 932, 268.5], [1, 934, 273]
  ]);
  const lower = table([
    [0, 500, 496], [0.025, 525, 497.6], [0.055, 554, 502.0],
    [0.094, 583, 506.5], [0.128, 611, 507], [0.163, 641, 500],
    [0.223, 709, 467], [0.308, 779, 433], [0.398, 832, 402],
    [0.487, 869, 379], [0.587, 894, 361], [0.682, 917, 345],
    [0.766, 933, 330], [0.844, 942, 315.5], [0.902, 944.3, 304],
    [0.949, 941, 288], [0.977, 938, 279], [1, 934, 273]
  ]);

  const upperClefts = [
    [0.121, 0.931, 0.0019, 0.887, 0.0010, 0.25],
    [0.193, 0.950, 0.0016, 0.912, 0.0010, 0.25],
    [0.546, 0.704, 0.0061, 0.673, 0.004, 1.0],
    [0.589, 0.604, 0.0047, 0.562, 0.027, 0.93],
    [0.651, 0.891, 0.0025, 0.852, 0.005, 0.49],
    [0.683, 0.910, 0.0022, 0.875, 0.003, 0.31],
    [0.714, 0.850, 0.00235, 0.816, 0.004, 0.36],
    [0.750, 0.921, 0.00195, 0.884, 0.003, 0.29],
    [0.797, 0.886, 0.0022, 0.840, 0.003, 0.33]
  ];
  const lowerClefts = [
    [0.099, 0.947, 0.0025, 0.900, 0.001, 0.25],
    [0.169, 0.930, 0.0026, 0.871, 0.001, 0.28],
    [0.320, 0.802, 0.0038, 0.534, 0.009, 0.96],
    [0.590, 0.451, 0.0056, 0.223, 0.008, 1.0],
    [0.769, 0.941, 0.0032, 0.902, 0.001, 0.29],
    [0.842, 0.885, 0.0038, 0.835, 0.003, 0.44]
  ];

  function spineDepth(t) {
    return 3.1 * Math.sin(Math.PI * t) - 2.6 * t * t + 1.3 * Math.sin(t * tau);
  }
  function rachis(t) {
    return local(spine(t, 1), spine(t, 2), spineDepth(t));
  }
  function fan(t, side) {
    return side > 0 ? t : t + 0.070 * bell((t - 0.607) * 2.75);
  }
  function barbLean(t, side) {
    return side > 0 ? -23 + 16 * smooth(0.34, 0.66, t) :
      55 - 33 * t - 21 * bell((t - 0.61) * 3.5);
  }
  function centerOfCleft(c, v) {
    const q = clamp((1 - v) / (1 - c[3]), 0, 1);
    return c[0] + c[4] * q * (0.74 + 0.26 * q);
  }
  function opening(c, v) {
    const q = clamp((v - c[1]) / (1 - c[1]), 0, 1);
    return c[2] * q * (0.32 + 0.68 * q);
  }

  function vanePoint(t, v, side) {
    const edge = side > 0 ? upper : lower, u = fan(t, side);
    const sx = spine(u, 1), sy = spine(u, 2), ex = edge(t, 1), ey = edge(t, 2);
    const reach = Math.sqrt((ex - sx) ** 2 + (ey - sy) ** 2);
    const w = Math.min(1, reach / 106), curve = v * (1 - v);
    const bend = side > 0 ? -22 + 3 * t :
      32 + 14 * Math.sin(Math.PI * t) - 62 * bell((t - 0.605) * 3.6);
    const fringe = smooth(0.915, 1, v) * w *
      (0.42 * Math.sin(t * 707.0) + 0.28 * Math.sin(t * 1237.0) + 0.36 * Math.sin(t * 253.0));
    const px = mix(sx, ex, v) + w * curve * barbLean(t, side) + fringe * (side > 0 ? -0.30 : 0.46);
    const py = mix(sy, ey, v) + w * curve * bend - side * fringe;
    const edgeRoll = side > 0 ? -8 + 10 * t + 3.1 * Math.sin(t * tau) :
      -10 + 16 * t + 1.9 * bell((t - 0.18) * 4.4);
    const twist = (side > 0 ? 6.2 : -5.6) * v * v * Math.sin(t * 8 + 0.3);
    const ripple = (0.23 * Math.sin(t * 156 + v * 3) + 0.16 * Math.sin(t * 237 - v * 5)) * v;
    const z = spineDepth(u) + w * (edgeRoll * v + (side > 0 ? 18 : 16) * curve + twist + ripple);
    return local(px, py, z);
  }

  function featherMaps(side, clefts) {
    const top = side > 0, profile = top ? upper : lower;
    const bw = 128, bh = 64, pigment = new Float32Array(bw * bh * 3);
    const fields = [];
    for (let x = 0; x < bw; x++) {
      const t = x / (bw - 1), u = fan(t, side);
      const sx = spine(u, 1), sy = spine(u, 2), ex = profile(t, 1), ey = profile(t, 2);
      const reach = Math.sqrt((ex - sx) ** 2 + (ey - sy) ** 2);
      fields.push({
        sx, ex, reach, width: Math.min(1, reach / 106),
        lean: barbLean(t, side),
        root: 1 - smooth(0.024, top ? 0.22 : 0.27, t),
        azure: top ? bell((t - 0.395) * 1.73) : bell((t - 0.385) * 1.70),
        light: top ? bell((t - 0.382) * 2.75) : bell((t - 0.177) * 4.25),
        arc: (top ? 0.735 - 0.053 * Math.sin(t * 8) :
          0.95 - 0.139 * smooth(0.076, 0.215, t) + 0.154 * smooth(0.243, 0.48, t)) +
          0.012 * Math.sin(t * 31 + 0.8) + 0.007 * Math.sin(t * 63),
        veil: 0.50 * Math.sin(t * 21 + 0.9) + 0.25 * Math.sin(t * 66 + 1.7)
      });
    }
    for (let y = 0; y < bh; y++) {
      const v = y / (bh - 1), curve = v * (1 - v);
      const inner = 1 - smooth(0.028, top ? 0.366 : 0.407, v);
      const edge = smooth(0.94, 1, v);
      for (let x = 0; x < bw; x++) {
        const t = x / (bw - 1), c = fields[x];
        const px = mix(c.sx, c.ex, v) + c.width * curve * c.lean;
        const navy = clamp(
          0.30 * smooth(top ? 832 : 857, 934, px) +
          0.73 * smooth(top ? 889 : 901, top ? 938 : 945, px), 0, 0.975
        );
        const cloud = bell((v - (top ? 0.67 : 0.657) - 0.046 * Math.sin(t * 10)) *
          (top ? 1.65 : 1.69));
        const mottle = 3.0 * c.veil +
          3.4 * Math.sin(t * 38 + v * 6.7 + c.veil) * Math.sin(v * 17 - t * 9.1) +
          1.75 * Math.sin(t * 106 + v * 10.1) * Math.sin(t * 19 - v * 30);
        const air = clamp(c.azure * cloud * (0.95 + 0.028 * mottle), 0, 1.1);
        const sweep = c.light * bell((v - c.arc) * (top ? 3.10 : 6.10));
        const glancing = top ? 0.10 * bell((t - 0.31) * 2.9) * bell((v - 0.92) * 7.8) :
          0.28 * bell((t - 0.160) * 6.1) * bell((v - c.arc - 0.054) * 14) +
          0.16 * bell((t - 0.259) * 5.6) * bell((v - c.arc - 0.097) * 13);
        const shaftShade = 1 - smooth(1.0, mix(8.7, 3.2, t), c.reach * v);
        const shade = inner * (top ? 0.77 : 0.91) + c.root * (0.44 + 0.24 * inner);
        const lustre = sweep + glancing;
        const red = (top ? 13 : 10) + (top ? 15 : 11) * air +
          (top ? 8 : 31) * lustre - 4.2 * shade + 0.57 * mottle - 1.3 * edge;
        const green = (top ? 92 : 87) + (top ? 39 : 38) * air +
          (top ? 16 : 55) * lustre - 23 * shade + 1.03 * mottle - 2.8 * edge;
        const blue = (top ? 192 : 197) + (top ? 35 : 32) * air +
          (top ? 13 : 34) * lustre - 16 * shade + 1.05 * mottle - 2.0 * edge;
        const k = (y * bw + x) * 3;
        pigment[k] = mix(red, 10.8 + 0.24 * mottle, navy) - 1.3 * shaftShade;
        pigment[k + 1] = mix(green, 33 + 0.53 * mottle + 6.0 * v, navy) - 12 * shaftShade;
        pigment[k + 2] = mix(blue, 76 + 0.85 * mottle + 13.0 * v, navy) - 19 * shaftShade;
      }
    }

    const w = 512, h = 256;
    const pixels = new Uint8Array(w * h * 4), relief = new Uint8Array(w * h * 4);
    const lobe = new Float32Array(1024), fine = new Float32Array(1024), ridge = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const a = tau * i / 1024, ca = Math.cos(a);
      lobe[i] = 19.8 * Math.max(0, ca) ** 3 -
        21.3 * Math.max(0, Math.cos(a + 1.39)) ** 4 + 3.8 * Math.cos(a - 0.36);
      ridge[i] = 62 * Math.max(0, ca) ** 3 + 16 * Math.cos(a - 0.37) -
        21 * Math.max(0, Math.cos(a + 1.51)) ** 7;
      fine[i] = 2.28 * ca + 1.28 * Math.sin(a * 2 + 0.3);
    }
    const cols = [];
    for (let x = 0; x < w; x++) {
      const t = x / (w - 1), gx = t * (bw - 1), ix = Math.min(bw - 2, Math.floor(gx));
      const b = t * (top ? 179 - 24 * t : 179 - 23 * t) +
        0.23 * Math.sin(t * 51) + 0.095 * Math.sin(t * 153 + side);
      const strand = Math.floor(b + 0.5);
      cols.push([
        3 * ix, gx - ix, 1024 * b, 1024 * (0.76 * b + 0.14 * Math.sin(t * 89)),
        1024 * (0.17 * Math.sin(t * 29) + 0.074 * Math.sin(t * 143)),
        (0.80 + 0.53 * hash(strand, 27 + side)) * (1 - 0.30 * smooth(0.76, 1, t)),
        (hash(strand, 83 + side) - 0.5) * 7.4 + 1.65 * Math.sin(b * 0.87),
        1024 * (fract(b * 0.28) + 0.17 * hash(strand, 19))
      ]);
    }

    const gleam = new Float32Array(w), hollow = new Float32Array(w);
    for (let y = 0; y < h; y++) {
      const v = y / (h - 1), gy = v * (bh - 1), iy = Math.min(bh - 2, Math.floor(gy));
      const dv = gy - iy, low = iy * bw * 3, high = low + bw * 3;
      const bend = 1024 * ((top ? 0.128 : 0.177) * Math.sin(v * (top ? 8.6 : 7.3)) +
        0.032 * Math.sin(v * 21.3));
      const offset = 1024 * (0.18 * v - 0.074 * Math.sin(v * 17));
      const amp = 0.45 + 0.55 * smooth(0.018, 0.39, v);
      gleam.fill(0);
      hollow.fill(0);
      for (const c of clefts) {
        if (v <= c[3]) continue;
        const center = centerOfCleft(c, v), gap = opening(c, v);
        const fade = c[5] * smooth(c[3], c[3] + Math.min(0.13, (1 - c[3]) * 0.55), v);
        const a = gap * 0.76 + 0.00115, b = gap + 0.00115;
        const lo = Math.max(0, Math.floor((center - a - 0.0045) * (w - 1)));
        const hi = Math.min(w - 1, Math.ceil((center + b + 0.0045) * (w - 1)));
        for (let x = lo; x <= hi; x++) {
          const d = x / (w - 1) - center;
          const cutLight = bell((d - b) * 338) + 0.40 * bell((d + a) * 409);
          gleam[x] += cutLight * fade * (top ? 29 : 38) *
            (0.54 + 0.46 * smooth(c[3], 1, v));
          hollow[x] += 12.0 * fade * bell(d * 400) * (1 - smooth(0.0002, 0.0028, gap));
        }
      }
      for (let x = 0; x < w; x++) {
        const c = cols[x], a = low + c[0], b = high + c[0];
        const phase = Math.floor(c[2] + bend + c[4] * v) & 1023;
        const secondary = fine[Math.floor(c[3] + offset) & 1023];
        const barbules = 0.62 * fine[Math.floor(c[7] + 1024 * (v * 34 + 0.24 * v * v)) & 1023];
        const noise = hash(x + side, y) - 0.5;
        const detail = amp * (lobe[phase] * c[5] + secondary + barbules + c[6]) + noise * 3.15;
        const rim = gleam[x], seam = hollow[x];
        const k = (y * w + x) * 4;
        pixels[k] = clamp(mix(mix(pigment[a], pigment[a + 3], c[1]),
          mix(pigment[b], pigment[b + 3], c[1]), dv) + 0.38 * detail + 0.72 * rim - 0.34 * seam, 3, 122);
        pixels[k + 1] = clamp(mix(mix(pigment[a + 1], pigment[a + 4], c[1]),
          mix(pigment[b + 1], pigment[b + 4], c[1]), dv) + detail + rim - seam, 16, 215);
        pixels[k + 2] = clamp(mix(mix(pigment[a + 2], pigment[a + 5], c[1]),
          mix(pigment[b + 2], pigment[b + 5], c[1]), dv) + 1.05 * detail + 0.91 * rim - 1.07 * seam, 52, 255);
        pixels[k + 3] = 255;
        const height = clamp(111 + amp * (ridge[phase] * c[5] + 4 * secondary + barbules * 2) +
          0.59 * rim - seam + 3.2 * noise, 0, 255);
        relief[k] = relief[k + 1] = relief[k + 2] = height;
        relief[k + 3] = 255;
      }
    }
    return [texture(w, h, pixels, false), texture(w, h, relief, true)];
  }

  function makeVane(side, clefts) {
    const pos = [], idx = [], uv = [];
    const limits = [null, ...clefts, null];
    const across = [];
    for (let j = 0; j <= 25; j++) across.push(j / 25);
    for (const c of clefts) if (c[5] >= 0.75) across.push(c[1]);
    across.sort((a, b) => a - b);
    const stride = across.length, last = stride - 1;
    const fissures = across.map(v => clefts.map(c => [
      centerOfCleft(c, v), opening(c, v), c[5] * smooth(c[3], 1, v)
    ]));
    function vertex(u, j, face) {
      const v = across[j], p = vanePoint(u, v, side);
      const thickness = 0.29 + 0.64 * Math.sin(u * Math.PI) * (1 - v * 0.78);
      let curl = 0;
      for (const s of fissures[j]) {
        if (s[2] <= 0) continue;
        const d = u - s[0];
        curl += s[2] * (1.21 * bell((d - s[1] - 0.0017) * 150) -
          0.57 * bell((d + s[1] + 0.0018) * 175));
      }
      pos.push(p.x, p.y, p.z + curl + thickness * face);
      uv.push(u, v);
    }
    function quad(a, b, c, d, wind) {
      if (wind) idx.push(a, b, c, c, b, d);
      else idx.push(a, c, b, c, d, b);
    }
    for (let band = 0; band < limits.length - 1; band++) {
      const l = limits[band], r = limits[band + 1];
      const steps = Math.max(4, Math.ceil(222 * ((r ? r[0] : 1) - (l ? l[0] : 0))));
      const base = pos.length / 3, count = (steps + 1) * stride;
      for (let face = 1; face >= -1; face -= 2) {
        const start = pos.length / 3;
        for (let i = 0; i <= steps; i++) {
          for (let j = 0; j <= last; j++) {
            const v = across[j];
            const a = l ? centerOfCleft(l, v) + opening(l, v) : 0;
            const b = r ? centerOfCleft(r, v) - opening(r, v) * 0.76 : 1;
            vertex(mix(a, b, i / steps), j, face);
            if (i < steps && j < last) {
              const k = start + i * stride + j;
              quad(k, k + stride, k + 1, k + stride + 1, side === face);
            }
          }
        }
      }
      for (let i = 0; i < steps; i++) {
        const k = base + i * stride + last;
        quad(k, k + count, k + stride, k + count + stride, side < 0);
      }
      for (let j = 0; j < last; j++) {
        if (l && across[j + 1] > l[1]) {
          const k = base + j;
          quad(k, k + 1, k + count, k + count + 1, side > 0);
        }
        if (r && across[j + 1] > r[1]) {
          const k = base + steps * stride + j;
          quad(k, k + 1, k + count, k + count + 1, side < 0);
        }
      }
    }
    const maps = featherMaps(side, clefts);
    const material = new THREE.MeshPhysicalMaterial({
      map: maps[0], bumpMap: maps[1], bumpScale: 0.00039,
      side: THREE.DoubleSide, roughness: 0.64, metalness: 0,
      specularIntensity: 0.43, sheen: 0.24,
      sheenColor: new THREE.Color(0x2965ad), sheenRoughness: 0.73
    });
    mesh(pos, idx, uv, null, material,
      side > 0 ? "Ribbed azure vane with parted upper barbs" : "Cobalt vane with satin sweep and long cleft");
  }
  makeVane(1, upperClefts);
  makeVane(-1, lowerClefts);

  {
    const pos = [], idx = [], col = [], n = 154, rn = 32;
    const size = table([[0, 5.96], [0.042, 5.49], [0.18, 4.03], [0.39, 2.81],
      [0.64, 1.76], [0.85, 1.04], [0.97, 0.43], [1, 0.082]]);
    const ink = new THREE.Color(0x091e40), lake = new THREE.Color(0x124b9d);
    const rim = new THREE.Color(0x2466b9), shine = new THREE.Color(0x589fe8);
    const tip = new THREE.Color(0x387abc), c = new THREE.Color();
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = rachis(t);
      p.z += smooth(0.20, 0.83, t) * (0.72 - 0.40 * smooth(0.89, 1, t));
      const d = rachis(Math.min(1, t + 0.003)).sub(rachis(Math.max(0, t - 0.003))).normalize();
      const normal = new THREE.Vector3(-d.y, d.x, 0).normalize(), binormal = d.clone().cross(normal);
      const r = size(t, 1) + 0.34 * Math.sin(Math.PI * t);
      const lustre = 0.83 - 0.17 * smooth(0.11, 0.90, t) +
        0.025 * Math.sin(37 * t + 0.4) + 0.012 * Math.sin(96 * t);
      for (let j = 0; j <= rn; j++) {
        const a = j / rn * tau, s = Math.sin(a), z = Math.cos(a);
        const u = s * (1 - 0.095 * Math.abs(z)), v = z * (0.93 + 0.11 * s);
        pos.push(p.x + r * (normal.x * u + binormal.x * v),
          p.y + r * (normal.y * u + binormal.y * v), p.z + r * binormal.z * v);
        const crest = Math.max(0, (0.50 + 0.034 * Math.sin(t * 8)) * s + 0.851 * Math.abs(z));
        const light = 0.34 * crest ** 5 + 0.66 * crest ** 15;
        const dark = 0.25 + 0.68 * smooth(0.0, 0.88, -s);
        c.copy(lake).lerp(ink, dark).lerp(rim, 0.49 * crest ** 4);
        c.lerp(shine, light * lustre);
        c.lerp(tip, smooth(0.67, 1, t) * (0.12 + 0.28 * light));
        col.push(c.r, c.g, c.b);
        if (i < n && j < rn) {
          const k = i * (rn + 1) + j;
          idx.push(k, k + rn + 1, k + 1, k + 1, k + rn + 1, k + rn + 2);
        }
      }
    }
    for (let j = 1; j < rn - 1; j++) {
      idx.push(0, j, j + 1);
      const k = n * (rn + 1);
      idx.push(k, k + j + 1, k + j);
    }
    mesh(pos, idx, null, col, new THREE.MeshPhysicalMaterial({
      vertexColors: true, roughness: 0.41, specularIntensity: 0.39,
      clearcoat: 0.12, clearcoatRoughness: 0.42
    }), "Dark blue rachis with slender electric-blue crest", 3, rn + 1);
  }

  {
    const pos = [], idx = [], col = [], steps = 30, sides = 10;
    const profiles = [
      [510, 492, 553, 463, 552, 417, 575.8, 355.6, 3.92, 4.6, 4.3],
      [517, 489, 549, 466, 565, 444, 563.4, 398.0, 2.18, 4.0, 3.1],
      [520, 485, 539, 466, 547, 429, 553.4, 415.0, 1.56, -3.8, -5.0],
      [574, 505, 608, 499, 630, 510, 656, 505.0, 0.89, -1.5, -3.8]
    ];
    const leaf = table([[0, 0.26], [0.20, 0.77], [0.44, 1], [0.59, 0.89],
      [0.74, 0.52], [0.90, 0.22], [1, 0.015]]);
    const dark = new THREE.Color(0x092e70), light = new THREE.Color(0x1767b8), c = new THREE.Color();
    for (let i = 0; i < profiles.length; i++) {
      const f = profiles[i], points = [];
      for (let j = 0; j < 4; j++) {
        points.push(local(f[j * 2], f[j * 2 + 1], mix(f[9], f[10], j / 3) +
          1.4 * Math.sin(j * Math.PI / 3)));
      }
      const path = new THREE.CubicBezierCurve3(...points);
      const base = pos.length / 3;
      for (let j = 0; j <= steps; j++) {
        const t = j / steps, p = path.getPoint(t), d = path.getTangent(t);
        const normal = new THREE.Vector3(-d.y, d.x, 0).normalize(), binormal = d.clone().cross(normal);
        const width = f[8] * leaf(t, 1);
        const roll = 0.23 * Math.sin(t * 4 + i * 0.57);
        for (let k = 0; k <= sides; k++) {
          const a = k / sides * tau, sa = Math.sin(a), ca = Math.cos(a);
          const u = width * (sa * Math.cos(roll) - 0.30 * ca * Math.sin(roll));
          const v = width * (sa * Math.sin(roll) + 0.30 * ca * Math.cos(roll));
          pos.push(p.x + normal.x * u + binormal.x * v,
            p.y + normal.y * u + binormal.y * v, p.z + binormal.z * v);
          c.copy(dark).lerp(light, 0.21 + 0.48 * smooth(-0.45, 0.94, sa) +
            0.15 * Math.abs(ca) + 0.13 * smooth(0.62, 1, t));
          col.push(c.r, c.g, c.b);
          if (j < steps && k < sides) {
            const m = base + j * (sides + 1) + k;
            idx.push(m, m + sides + 1, m + 1, m + 1, m + sides + 1, m + sides + 2);
          }
        }
      }
      const end = base + steps * (sides + 1);
      for (let j = 1; j < sides - 1; j++) {
        idx.push(base, base + j, base + j + 1, end, end + j + 1, end + j);
      }
    }
    mesh(pos, idx, null, col, new THREE.MeshPhysicalMaterial({
      vertexColors: true, roughness: 0.58, specularIntensity: 0.40,
      sheen: 0.17, sheenColor: new THREE.Color(0x2564ae)
    }), "Long separated pointed barbs at the feather heel", 3, sides + 1);
  }

  const hairPos = [], hairCol = [], hairIdx = [];
  const pale = new THREE.Color(0x8dbbdf), medium = new THREE.Color(0x267fc2);
  const deep = new THREE.Color(0x124087);
  function trail(curve, width, opacity, dark, steps, roll) {
    const start = hairPos.length / 3;
    const c = new THREE.Color();
    let last = curve.getPoint(0);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, p = curve.getPoint(t);
      const next = k < steps ? curve.getPoint((k + 1) / steps) : p;
      const dx = next.x - last.x, dy = next.y - last.y;
      const m = Math.sqrt(dx * dx + dy * dy) || 1;
      const taper = width * (0.91 + 0.29 * Math.sin(t * Math.PI)) *
        (1 - 0.984 * t) ** (dark ? 0.87 : 0.77);
      const soft = dark ? 1.30 : 1.57;
      const nx = -dy / m * taper * Math.cos(roll) * soft;
      const ny = dx / m * taper * Math.cos(roll) * soft;
      const nz = Math.sin(roll) * taper * soft;
      c.copy(dark ? deep : medium).lerp(dark ? medium : pale,
        smooth(0.12, 0.98, t) * (dark ? 0.60 : 0.91));
      const strength = dark ? 1.27 : width > 1 ? 1.44 : 1.25;
      const alpha = clamp(opacity * strength *
        (0.83 + 0.17 * smooth(0.03, 0.40, t)) *
        (1 - 0.94 * smooth(dark ? 0.79 : 0.76, 1, t)), 0, 0.99);
      hairPos.push(p.x + nx, p.y + ny, p.z + nz, p.x, p.y, p.z,
        p.x - nx, p.y - ny, p.z - nz);
      hairCol.push(c.r, c.g, c.b, 0, c.r, c.g, c.b, alpha, c.r, c.g, c.b, 0);
      if (k < steps) {
        const a = start + 3 * k;
        hairIdx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3,
          a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
      }
      last = p;
    }
  }

  // Each lock has a shared foot, a soft core and barbules that peel
  // away from it at different heights rather than starting at the socket.
  function downLock(points, width, opacity, dark, seed) {
    const guide = new THREE.CubicBezierCurve3(...points);
    const blue = new THREE.Color(dark ? 0x134b97 : 0x2979be);
    const ice = new THREE.Color(dark ? 0x4c97d0 : 0x94bde0);
    const c = new THREE.Color();
    const columns = [-1, -0.44, 0, 0.44, 1];
    const density = [0, 0.52, 1, 0.54, 0];

    function plume(start, end, spread, curl, height, radius, alpha, phase) {
      const base = hairPos.length / 3, n = 20;
      for (let j = 0; j <= n; j++) {
        const s = j / n, t = mix(start, end, s);
        const p = guide.getPoint(t), d = guide.getTangent(t);
        const inv = 1 / (Math.hypot(d.x, d.y) || 1);
        const nx = -d.y * inv, ny = d.x * inv;
        const arc = Math.sin(Math.PI * s);
        const offset = spread * s * s + curl * arc * s +
          0.085 * spread * Math.sin(s * 7.3 + phase) * arc;
        p.x += nx * offset;
        p.y += ny * offset;
        p.z += height * s + arc * Math.sin(phase) * 1.7;
        const w = radius * (0.92 + 0.40 * arc) *
          (0.08 + 0.92 * (1 - smooth(0.35, 1, s)));
        c.copy(blue).lerp(ice, 0.14 + 0.76 * smooth(0.12, 0.98, t));
        for (let k = 0; k < 5; k++) {
          const u = columns[k];
          hairPos.push(p.x + nx * u * w, p.y + ny * u * w,
            p.z + 0.22 * w * (1 - u * u));
          hairCol.push(c.r, c.g, c.b, density[k] * alpha *
            (1 - 0.68 * smooth(0.74, 1, s)));
          if (j < n && k < 4) {
            const a = base + j * 5 + k;
            hairIdx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
          }
        }
      }
    }

    plume(0, 1, 0, 0, 0, width * 2.45, Math.min(0.93, opacity * 1.30), 0);
    const count = dark ? 9 : 16;
    for (let i = 0; i < count; i++) {
      const sign = i % 2 ? 1 : -1;
      const a = hash(seed, i + 8), b = hash(seed + 11, i);
      const foot = i < 4 ? 0 : 0.04 + 0.59 * hash(i, seed + 63);
      const end = foot + (1 - foot) * (0.39 + 0.59 * b);
      plume(foot, end, sign * (3 + 9 * a) * (1 - foot),
        sign * (4 + 12 * b), (a - 0.5) * 11,
        width * (0.56 + 0.67 * a), opacity * (0.41 + 0.34 * b), tau * a);
    }
  }

  const tufts = [
    [505, 497, 490, 457, 490, 412, 449, 424, 1.58, 0.54, 0],
    [509, 495, 499, 466, 493, 424, 475, 411, 1.12, 0.43, 0],
    [507, 495, 486, 460, 479, 433, 463, 418, 1.37, 0.51, 0],
    [506, 493, 500, 453, 477, 452, 470, 465, 1.19, 0.43, 0],
    [507, 491, 489, 460, 519, 433, 516, 468, 1.07, 0.62, 0],
    [507, 496, 504, 454, 484, 398, 520, 417, 1.53, 0.55, 0],
    [512, 491, 526, 452, 527, 417, 511, 400, 1.48, 0.55, 0],
    [514, 491, 547, 444, 522, 391, 502, 367.5, 1.73, 0.68, 0],
    [519, 486, 540, 454, 540, 426, 534, 410, 1.48, 0.56, 0],
    [520, 486, 541, 460, 546, 433, 549, 410, 1.06, 0.81, 1],
    [515, 490, 516, 470, 511, 450, 520, 444, 0.95, 0.66, 1],
    [518, 491, 501, 472, 496, 448, 487, 444, 1.09, 0.53, 0],
    [506, 497, 532, 513, 518, 533, 508, 544, 1.29, 0.46, 0],
    [509, 498, 538, 507, 545, 530, 545, 550, 1.43, 0.55, 0],
    [512, 496, 542, 509, 572, 525, 563, 551, 1.42, 0.50, 0],
    [518, 498, 552, 518, 580, 524, 592, 550, 1.56, 0.57, 0],
    [521, 498, 553, 502, 592, 510, 604, 554, 1.72, 0.67, 0],
    [529, 499, 568, 500, 613, 523, 625, 553, 1.62, 0.68, 0],
    [541, 503, 568, 512, 590, 510, 606, 520, 1.40, 0.56, 0],
    [565, 505, 604, 500, 632, 508, 657, 505, 1.20, 0.62, 1],
    [508, 497, 526, 511, 519, 518, 532, 532, 1.29, 0.55, 0],
    [515, 498, 542, 503, 555, 506, 575, 522, 1.52, 0.59, 0],
    [511, 493, 520, 479, 502, 459, 509, 447, 0.90, 0.72, 0]
  ];
  for (let i = 0; i < tufts.length; i++) {
    const row = tufts[i], pts = [];
    for (let k = 0; k < 4; k++) {
      const z = (hash(i + 16, k * 2) - 0.5) * (k === 0 ? 10 : 19);
      pts.push(local(row[k * 2], row[k * 2 + 1], z));
    }
    downLock(pts, row[8], row[9], row[10], i + 44);
  }

  function featherEnd(t, side, ext, seed, width, opacity) {
    const p0 = vanePoint(t - 0.0017, 0.964, side);
    const p1 = vanePoint(t, 0.992, side);
    const d = p1.clone().sub(p0).normalize();
    const p2 = p1.clone().addScaledVector(d, ext * 0.54);
    const p3 = p1.clone().addScaledVector(d, ext);
    p3.y += side * (hash(seed + 1, 22) - 0.40);
    p3.z += (hash(seed, 83) - 0.47) * 2.5;
    trail(new THREE.CubicBezierCurve3(p0, p1, p2, p3), width, opacity, t > 0.66, 7, 0.45);
  }

  for (let i = 0; i < 108; i++) {
    const side = i % 2 ? 1 : -1;
    const t = mix(0.137, 0.991, (i + hash(i, 73)) / 108);
    const ext = (i % 7 === 0 ? 3.9 : 2.3) * (0.44 + hash(i, 45));
    featherEnd(t, side, ext, i, 0.25 + 0.25 * hash(i, 1), 0.33 + 0.23 * hash(i, 2));
  }
  for (const side of [1, -1]) {
    const cuts = side > 0 ? upperClefts : lowerClefts;
    for (let i = 0; i < cuts.length; i++) {
      const c = cuts[i];
      if (c[5] < 0.40) continue;
      featherEnd(c[0] - c[2] - 0.0024, side, 4.3 * c[5], i + side * 23, 0.36, 0.59);
      featherEnd(c[0] + c[2] + 0.0015, side, 3.2 * c[5], i + side * 37, 0.31, 0.52);
    }
  }

  const wisps = mesh(hairPos, hairIdx, null, hairCol, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.DoubleSide, transparent: true,
    depthWrite: false, forceSinglePass: true
  }), "Soft airy blue down, curved wisps and fine unzipped ends", 4);
  wisps.renderOrder = 2;
  return root;
}