export default function generate(THREE) {
  const root = new THREE.Group();
  root.name = 'Lime green coiled snake';

  const turn = -0.270;
  const ct = Math.cos(turn);
  const st = Math.sin(turn);
  const tau = 2 * Math.PI;
  const unit = 0.310;
  const neckDrop = 0.072;
  const sealT = 0.673;

  function clamp(t) {
    return Math.max(0, Math.min(1, t));
  }

  function ease(t) {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  }

  function bell(t) {
    return Math.exp(-t * t);
  }

  function hash(n) {
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function putPoint(array, x, y, z) {
    array.push(
      unit * (ct * x + st * z),
      unit * (y - 1.532),
      unit * (ct * z - st * x)
    );
  }

  function sealAt(a) {
    return sealT + 0.00155 * Math.sin(a + 0.48) + 0.00090 * Math.sin(3 * a);
  }

  function makeVinyl(onCoil) {
    const w = onCoil ? 512 : 256;
    const h = onCoil ? 512 : 256;
    const albedo = new Uint8Array(w * h * 4);
    const finish = new Uint8Array(w * h * 4);
    const seed = onCoil ? 13711 : 60869;
    const front = new Float32Array(w);
    const pads = new Float32Array(w);
    const temples = new Float32Array(w);
    const sealCenter = new Float32Array(w);

    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w;
      const a = tau * (u - 0.5);
      const f = a + turn;
      const c = Math.max(0, Math.cos(f + 0.055));
      const breaks = 0.76 + 0.16 * Math.sin(6.7 * f + 0.7) +
        0.08 * Math.sin(16.1 * f + 2.1);
      front[x] = c * c * c * c * breaks;
      pads[x] = bell((u - 0.454) / 0.038) + bell((u - 0.546) / 0.038);
      temples[x] = bell((Math.abs(a) - 1.20) / 0.33);
      sealCenter[x] = sealAt(a) + 0.0009;
    }

    const sealFalloff = new Float32Array(129);
    for (let i = 0; i < sealFalloff.length; i++) {
      sealFalloff[i] = bell(i / 32);
    }

    for (let y = 0; y < h; y++) {
      const t = (y + 0.5) / h;
      const fade = ease(t / 0.055) * ease((1 - t) / 0.055);
      const shoulder = bell((t - 0.410) / 0.127);
      const padHeight = onCoil ? 0 : bell((t - 0.477) / 0.073);
      const templeHeight = onCoil ? 0 : bell((t - 0.643) / 0.083);
      const rowPolish = onCoil ? 12 * shoulder : 3.5 * shoulder;
      const r = onCoil ? 146 + 2.8 * shoulder : 146;
      const g = onCoil ? 182 + 2.9 * shoulder : 183;
      const b = onCoil ? 22 - 2.0 * shoulder : 23;
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        const i = p * 4;
        const grain = (hash(seed + p) - 0.5) * fade;
        const satin = (hash(seed * 3 + (y >> 2) * (w >> 2) + (x >> 2)) - 0.5) * fade;
        let edge = 0;
        if (onCoil && Math.abs(t - sealT) < 0.032) {
          const k = Math.round(Math.abs(t - sealCenter[x]) * 32 / 0.0040);
          edge = k < sealFalloff.length ? sealFalloff[k] * front[x] : 0;
        }
        albedo[i] = Math.round(r + 2.3 * grain + 1.35 * satin + 20 * edge);
        albedo[i + 1] = Math.round(g + 2.1 * grain + 1.15 * satin + 21 * edge);
        albedo[i + 2] = Math.round(b + 3.1 * grain + 1.7 * satin + 31 * edge);
        albedo[i + 3] = 255;
        finish[i] = Math.round(128 + 31 * grain + 8 * satin);
        finish[i + 1] = Math.round(134 - rowPolish - 15 * padHeight * pads[x] -
          5 * templeHeight * temples[x] - 33 * edge + 9 * grain + 6 * satin);
        finish[i + 2] = 255;
        finish[i + 3] = 255;
      }
    }

    function wear(u0, v0, u1, v1, radius, strength, tint) {
      const x0 = u0 * w - 0.5;
      const x1 = u1 * w - 0.5;
      const y0 = v0 * h - 0.5;
      const y1 = v1 * h - 0.5;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const stretch = onCoil ? 1.59 : 1.19;
      const sx = stretch * stretch;
      const length2 = sx * dx * dx + dy * dy;
      const pad = 2.5 * radius;
      const factor = 1.35 / (radius * radius);
      const minY = Math.max(0, Math.floor(Math.min(y0, y1) - pad));
      const maxY = Math.min(h - 1, Math.ceil(Math.max(y0, y1) + pad));
      const minX = Math.floor(Math.min(x0, x1) - pad);
      const maxX = Math.ceil(Math.max(x0, x1) + pad);
      const rubR = tint < 0 ? 108 : 209;
      const rubG = tint < 0 ? 127 : 220;
      const rubB = tint < 0 ? 18 : 153;
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const s = length2 > 0
            ? clamp((sx * (x - x0) * dx + (y - y0) * dy) / length2)
            : 0;
          const ex = x - x0 - s * dx;
          const ey = y - y0 - s * dy;
          const f = strength * Math.exp(-factor * (sx * ex * ex + ey * ey));
          const i = (y * w + (x + w) % w) * 4;
          albedo[i] = Math.round(albedo[i] + (rubR - albedo[i]) * f);
          albedo[i + 1] = Math.round(albedo[i + 1] + (rubG - albedo[i + 1]) * f);
          albedo[i + 2] = Math.round(albedo[i + 2] + (rubB - albedo[i + 2]) * f);
          finish[i + 1] = Math.round(finish[i + 1] + 27 * f);
        }
      }
    }

    if (onCoil) {
      wear(0.5450, 0.3470, 0.5447, 0.3445, 1.03, 0.28);
      wear(0.5447, 0.3448, 0.5457, 0.3414, 1.24, 0.43);
      wear(0.5457, 0.3414, 0.5479, 0.3395, 1.11, 0.38);
      wear(0.5479, 0.3395, 0.5501, 0.3390, 0.90, 0.21);
      wear(0.6718, 0.3218, 0.6720, 0.3198, 1.03, 0.33);
      wear(0.3829, 0.3440, 0.3829, 0.3440, 1.02, 0.30);
      wear(0.6587, 0.4431, 0.6587, 0.4431, 0.87, 0.30);
      wear(0.6882, 0.2938, 0.6882, 0.2938, 1.05, 0.16);
      wear(0.3963, 0.3624, 0.3963, 0.3624, 0.93, 0.17);
      wear(0.6132, 0.6901, 0.6132, 0.6901, 1.08, 0.29);
      wear(0.7112, 0.6901, 0.7114, 0.6888, 1.24, 0.45);
      wear(0.6342, 0.6204, 0.6348, 0.6205, 0.77, 0.23);
      wear(0.6270, 0.6173, 0.6270, 0.6173, 0.81, 0.17);
      wear(0.4833, 0.4200, 0.4833, 0.4200, 0.92, 0.19);
      wear(0.6914, 0.4000, 0.6915, 0.3989, 0.92, 0.15, -1);
      wear(0.6161, 0.4551, 0.6161, 0.4551, 0.86, 0.11, -1);
      wear(0.4370, 0.7470, 0.4395, 0.7410, 0.65, 0.24);
      wear(0.4395, 0.7410, 0.4420, 0.7380, 0.52, 0.18);
      wear(0.4890, 0.6810, 0.4915, 0.6800, 0.61, 0.31);
      wear(0.5410, 0.6790, 0.5430, 0.6795, 0.57, 0.28);
      wear(0.5780, 0.6780, 0.5780, 0.6780, 0.68, 0.26);
      wear(0.6010, 0.6860, 0.6010, 0.6860, 0.56, 0.22);
    } else {
      wear(0.6307, 0.6738, 0.6332, 0.6663, 0.92, 0.17);
      wear(0.6332, 0.6663, 0.6340, 0.6624, 0.68, 0.15);
      wear(0.5562, 0.8219, 0.5562, 0.8219, 0.66, 0.27);
      wear(0.6107, 0.5951, 0.6107, 0.5951, 0.67, 0.15);
      wear(0.6790, 0.6640, 0.6800, 0.6610, 0.81, 0.12);
      wear(0.5667, 0.5693, 0.5690, 0.5655, 0.93, 0.11);
    }

    const count = onCoil ? 48 : 17;
    for (let n = 0; n < count; n++) {
      const k = seed + n * 117;
      const u = hash(k);
      const t = onCoil ? 0.24 + 0.60 * hash(k + 3) : 0.24 + 0.55 * hash(k + 3);
      const radius = (onCoil ? 0.89 : 0.54) + 0.43 * hash(k + 7);
      wear(u, t, u, t, radius, 0.07 + 0.16 * hash(k + 13),
        hash(k + 21) < 0.23 ? -1 : 1);
    }

    function texture(data, colorSpace) {
      const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
      tex.colorSpace = colorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.magFilter = THREE.LinearFilter;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      return tex;
    }

    const sheen = texture(finish, THREE.NoColorSpace);
    return new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      map: texture(albedo, THREE.SRGBColorSpace),
      roughness: 0.94,
      roughnessMap: sheen,
      bumpMap: sheen,
      bumpScale: onCoil ? 0.00016 : 0.00020,
      metalness: 0,
      ior: 1.46,
      specularIntensity: onCoil ? 0.79 : 0.81,
      clearcoat: onCoil ? 0.20 : 0.18,
      clearcoatRoughness: onCoil ? 0.36 : 0.38
    });
  }

  const coilVinyl = makeVinyl(true);
  const headVinyl = makeVinyl(false);
  const eyeColor = new THREE.Color(0x2a2a29);
  const eyeMaterial = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    metalness: 0,
    roughness: 0.41,
    ior: 1.46,
    specularIntensity: 0.67,
    clearcoat: 0.14,
    clearcoatRoughness: 0.35
  });

  function buildSurface(name, rings, sides, point, material, softenedNormals, parameter) {
    const positions = [];
    const finishPositions = [];
    const colors = [];
    const indices = [];
    const uv = [];
    const rowT = [];

    for (let j = 0; j <= rings; j++) {
      const polar = j === 0 || j === rings;
      const count = polar ? 1 : sides;
      const t = parameter ? parameter(j / rings) : j / rings;
      rowT.push(t);
      for (let i = 0; i < count; i++) {
        const a = polar ? 0 : ((i + sides / 2) % sides) * tau / sides;
        const p = point(t, a);
        putPoint(positions, p[0], p[1], p[2]);
        if (softenedNormals) putPoint(finishPositions, p[6], p[7], p[8]);
        colors.push(p[3], p[4], p[5]);
        uv.push(polar ? 0.5 : i / sides, t);
      }
    }

    const last = 1 + (rings - 1) * sides;
    for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides;
      indices.push(0, 1 + k, 1 + i);
      for (let j = 1; j < rings - 1; j++) {
        const a = 1 + (j - 1) * sides;
        const b = a + sides;
        indices.push(a + i, a + k, b + i, a + k, b + k, b + i);
      }
      const a = last - sides;
      indices.push(a + i, a + k, last);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(softenedNormals ? finishPositions : positions, 3)
    );
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const normals = Array.from(geometry.getAttribute('normal').array);
    for (let j = 1; j < rings; j++) {
      const i = (1 + (j - 1) * sides) * 3;
      positions.push(positions[i], positions[i + 1], positions[i + 2]);
      colors.push(colors[i], colors[i + 1], colors[i + 2]);
      normals.push(normals[i], normals[i + 1], normals[i + 2]);
      uv.push(1, rowT[j]);
    }
    for (let k = (sides - 1) * (rings - 1) * 6; k < indices.length; k++) {
      const i = indices[k];
      if (i > 0 && i < last && (i - 1) % sides === 0) {
        indices[k] = last + 1 + (i - 1) / sides;
      }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    root.add(mesh);
  }

  const bodySection = [
    [0, 0.029, 0], [0.264, 0.023, 0], [0.505, 0.010, 0],
    [0.706, 0.003, 0], [0.853, 0.009, 0], [1.035, 0.037, 0],
    [1.188, 0.089, 0], [1.318, 0.171, 0], [1.417, 0.275, 0],
    [1.469, 0.394, 0], [1.485, 0.523, 0], [1.467, 0.654, 0],
    [1.417, 0.775, 0], [1.343, 0.879, 0], [1.242, 0.952, 0],
    [1.136, 0.981, 0], [1.017, 0.967, 0], [0.905, 0.913, 0.002],
    [0.812, 0.841, 0.006], [0.728, 0.779, 0.010],
    [0.650, 0.740, 0.015], [0.588, 0.732, 0.018],
    [0.547, 0.745, 0.018], [0.530, 0.779, 0.017],
    [0.520, 0.834, 0.013], [0.507, 0.916, 0.004],
    [0.478, 1.020, -0.008], [0.438, 1.150, -0.022],
    [0.402, 1.283, -0.033], [0.375, 1.419, -0.040],
    [0.360, 1.555, -0.039], [0.361, 1.689, -0.024],
    [0.345, 1.832, 0.002], [0.265, 1.945, 0.039],
    [0, 1.994, 0.061]
  ];
  const section = new THREE.CatmullRomCurve3(
    bodySection.map(p => new THREE.Vector3(p[0], p[1], p[2])),
    false, 'centripetal'
  );

  function pigmentCloud(x, y, z) {
    return 0.010 * Math.sin(6.7 * x - 5.2 * z + 4.1 * y) *
      Math.cos(7.5 * z + 4.6 * y + 1.3 * x) +
      0.0040 * Math.sin(16.2 * x + 7.4 * z - 11.6 * y) *
      Math.sin(9.6 * x - 17.4 * z + 15.9 * y);
  }

  function coilParameter(t) {
    if (t < 0.59) return t * (0.645 / 0.59);
    if (t < 0.725) return 0.645 + (t - 0.59) * (0.061 / 0.135);
    return 0.706 + (t - 0.725) * (0.294 / 0.275);
  }

  let bodyT = -1;
  let bodyRow = section.getPoint(0);
  buildSurface('Rounded coil with molded neck collar', 166, 112, (t, a) => {
    if (t !== bodyT) {
      bodyT = t;
      bodyRow = section.getPoint(t);
    }
    const sec = bodyRow;
    const neck = ease((t - 0.57) / 0.20);
    const s = Math.sin(a);
    const c = Math.cos(a);
    const crest = bell((t - 0.421) / 0.114);
    const waist = 0.0045 * Math.sin(2 * a - 0.41) * Math.sin(Math.PI * t);
    const seam = sealAt(a);
    const lip = bell((t - seam) / 0.0065);
    const crease = bell((t - seam + 0.0098) / 0.0069);
    const rounding = bell((t - 0.472) / 0.117);
    const nearSide = (0.5 + 0.5 * Math.cos(a + turn - 0.08)) ** 2;
    const seamShape = 0.83 + 0.16 * Math.cos(a + 0.22) + 0.035 * Math.sin(5.2 * a);
    const r = sec.x + seamShape * (0.0046 * lip - 0.0013 * crease);
    const outerFlatten = 0.115 * ease((sec.x - 0.62) / 0.48);
    const h = sec.y * (1 - outerFlatten) +
      seamShape * (0.0044 * lip - 0.00125 * crease) +
      0.0065 * crest * Math.sin(2 * a + 0.6) - 0.023 * rounding * nearSide -
      neckDrop * ease((t - 0.709) / 0.226);
    const x = r * s * (1 + waist) + neck * 0.034;
    const z = r * c * (0.993 + 0.007 * neck) + sec.z;

    const hollow = bell((t - 0.615) / 0.070);
    const neckFoot = bell((t - 0.693) / 0.044);
    const underside = 1 - ease((t - 0.121) / 0.161);
    const cloud = pigmentCloud(x, h, z);
    const hollowDepth = hollow * (0.96 - 0.13 * Math.cos(a + turn + 0.18));
    const frontLight = nearSide * (0.73 + 0.23 * Math.sin(4.5 * a + 1.1));
    const moldedGlint = lip * frontLight;
    const value = 0.987 - 0.188 * hollowDepth - 0.071 * neckFoot -
      0.018 * crease + 0.056 * moldedGlint - 0.074 * underside + 0.025 * crest + cloud;
    return [
      x, h, z,
      value * (1 + 0.016 * crest - 0.055 * hollowDepth - 0.025 * neckFoot -
        0.013 * neck + 0.008 * c * r + 0.015 * moldedGlint),
      value * (1 + 0.016 * crest + 0.012 * moldedGlint),
      value * (1 - 0.080 * crest - 0.25 * hollowDepth - 0.18 * neckFoot +
        0.27 * moldedGlint + 2.2 * cloud)
    ];
  }, coilVinyl, false, coilParameter);

  const low = 1.651;
  const high = 3.134;
  const headSection = [
    [low,   0,     0,     0.219,  0.025],
    [1.685, 0.212, 0.228, 0.230,  0.029],
    [1.743, 0.344, 0.372, 0.225,  0.034],
    [1.828, 0.447, 0.500, 0.212,  0.040],
    [1.937, 0.526, 0.585, 0.188,  0.049],
    [2.055, 0.575, 0.630, 0.167,  0.055],
    [2.186, 0.599, 0.643, 0.143,  0.062],
    [2.322, 0.605, 0.634, 0.106,  0.064],
    [2.467, 0.611, 0.630, 0.065,  0.061],
    [2.617, 0.605, 0.606, 0.030,  0.056],
    [2.766, 0.567, 0.557, -0.002, 0.054],
    [2.901, 0.485, 0.467, -0.034, 0.052],
    [3.008, 0.369, 0.365, -0.057, 0.050],
    [3.092, 0.224, 0.224, -0.071, 0.048],
    [high,  0,     0,     -0.075, 0.047]
  ];
  const end = headSection.length - 1;

  for (let i = 1; i < end; i++) {
    const row = headSection[i];
    const factor = Math.sqrt((row[0] - low) * (high - row[0]));
    row[1] /= factor;
    row[2] /= factor;
  }
  for (let j = 1; j <= 2; j++) {
    headSection[0][j] = headSection[1][j] + 0.31 * (headSection[1][j] - headSection[2][j]);
    headSection[end][j] = headSection[end - 1][j] +
      0.26 * (headSection[end - 1][j] - headSection[end - 2][j]);
  }

  function skullAt(y) {
    let k = 0;
    while (k < end - 1 && y > headSection[k + 1][0]) k++;
    const a = headSection[k];
    const b = headSection[k + 1];
    const before = headSection[Math.max(0, k - 1)];
    const after = headSection[Math.min(end, k + 2)];
    const span = b[0] - a[0];
    const t = (y - a[0]) / span;
    const tt = t * t;
    const ttt = tt * t;
    const part = [];
    for (let j = 1; j <= 4; j++) {
      const da = (b[j] - before[j]) * span / (b[0] - before[0]);
      const db = (after[j] - a[j]) * span / (after[0] - a[0]);
      part.push((2 * ttt - 3 * tt + 1) * a[j] + (ttt - 2 * tt + t) * da +
        (3 * tt - 2 * ttt) * b[j] + (ttt - tt) * db);
    }
    const factor = Math.sqrt(Math.max(0, (y - low) * (high - y)));
    part[0] *= factor;
    part[1] *= factor;
    return part;
  }

  const eyeAngle = 1.229;
  const eyeLevel = 2.603;
  const eyeHalfAngle = 0.118;
  const eyeHalfHeight = 0.147;
  const eyeSweep = 0.012;
  const eyeSlant = 0.008;
  const eyeTaper = -0.069;

  function skin(y, angle, part, lift) {
    const a = angle > Math.PI ? angle - tau : angle;
    const abs = Math.abs(a);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const w = part[0];
    const d = part[1];
    const fullness = bell((y - 2.161) / 0.299);
    let x = part[3] + w * s * (1 + 0.048 * c * fullness);
    let z = part[2] + d * (c + 0.065 * c * (1 - c * c) * fullness);
    let h = y - neckDrop;
    let push = 0;
    let normalOffset = 0;
    let value = 1;
    let olive = 0;

    if (abs < 0.80 && y > 2.02 && y < 2.54) {
      const side = a < 0 ? -1 : 1;
      const na = (abs - 0.285 - 0.006 * side) / (0.052 + 0.003 * side);
      const ny = (y - 2.243 - 0.0065 * side) / (0.043 + 0.002 * side) + 0.12 * na;
      const padX = (abs - 0.303) / 0.181;
      const padY = (y - 2.313 - 0.004 * side) / 0.129;
      const nose = Math.exp(-0.74 * (padX * padX + padY * padY));
      const dimple = Math.exp(-1.04 * (na * na + ny * ny));
      const core = Math.exp(-2.10 * ((na + 0.08) ** 2 + (ny - 0.06) ** 2));
      const rim = Math.exp(-1.55 * (na * na + (ny + 1.04) ** 2));
      const nostrilRim = bell((Math.sqrt(na * na + ny * ny) - 1.12) / 0.33);
      const edgeFade = ease((0.80 - abs) / 0.16) *
        ease((y - 2.02) / 0.095) * ease((2.54 - y) / 0.096);
      push += edgeFade * (0.028 * nose - 0.038 * dimple - 0.0075 * core +
        0.0020 * rim + 0.0012 * nostrilRim);
      normalOffset += edgeFade * (0.0055 * dimple + 0.0015 * core);

      const pocket = Math.exp(-1.12 * (((na + 0.06) * 0.94) ** 2 + ((ny - 0.04) * 0.91) ** 2));
      value += edgeFade * (0.036 * nose - 0.152 * pocket - 0.077 * core +
        0.008 * rim + 0.004 * nostrilRim);
      olive += edgeFade * (0.190 * pocket + 0.065 * core);
    }

    if (abs < 1.56 && y > 1.79 && y < 2.35) {
      const u = abs / 1.36;
      const uu = u * u;
      const lineY = 1.815 + 0.147 * uu + 0.235 * uu * uu +
        0.045 * (1 - ease(abs / 1.20)) +
        0.007 * ease((abs - 1.04) / 0.30) + 0.0058 * Math.sin(1.7 * a);
      const taper = 1 - ease((abs - 1.18) / 0.22);
      const width = 0.0168 + 0.0030 * uu + 0.0008 * Math.sin(3 * a + 0.4);
      const g = (y - lineY) / width;
      const crease = Math.exp(-1.24 * g * g) * taper;
      const lowerLip = bell((g + 1.12) / 1.48) * taper *
        (1 - 0.60 * ease((abs - 0.79) / 0.57));
      const upperEdge = bell((g - 1.24) / 1.34) * taper;
      const cheekDist = (abs - 1.344) / 0.058;
      const cheekUp = (y - 2.223 - 0.019 * cheekDist - 0.0045 * Math.sin(a)) / 0.063;
      const corner = Math.exp(-(cheekDist * cheekDist + cheekUp * cheekUp));
      const cornerCore = Math.exp(-2.0 * ((cheekDist + 0.07) ** 2 + (cheekUp - 0.02) ** 2));
      push += 0.0022 * lowerLip + 0.0007 * upperEdge -
        0.0104 * crease - 0.0375 * corner - 0.0055 * cornerCore;
      normalOffset += 0.0020 * crease + 0.0056 * corner + 0.0015 * cornerCore;
      value += 0.0060 * lowerLip + 0.0028 * upperEdge - 0.046 * crease -
        0.107 * corner - 0.040 * cornerCore - 0.005 * Math.exp(-0.31 * g * g) * taper;
      olive += 0.057 * crease + 0.103 * corner;
    }

    if (abs > 0.86 && abs < 1.60 && y > 2.32 && y < 2.89) {
      const across = (abs - eyeAngle) / eyeHalfAngle;
      const sweep = eyeSweep / eyeHalfAngle;
      const up = (y - eyeLevel + eyeSlant * across) / (eyeHalfHeight + eyeSlant * sweep);
      const ea = (across - sweep * up) / (1 + eyeTaper * up);
      const r = Math.sqrt(ea * ea + up * up);
      const recess = 1 - ease((r - 0.78) / 0.58);
      const insetEdge = bell((r - 1.038) / 0.139);
      const rim = bell((r - 1.28) / 0.285);
      const brow = 0.36 + 0.64 * ease((up + 0.36) / 1.47);
      const lid = bell((r - 1.23) / 0.191) * ease((up - 0.05) / 0.76);
      const lowerSeat = bell((r - 1.15) / 0.17) * ease((-up - 0.14) / 0.86);
      push += 0.0114 * rim * brow + 0.0029 * lid + 0.0018 * lowerSeat - 0.0235 * recess;
      normalOffset -= 0.0040 * rim * brow;
      normalOffset += 0.0040 * recess;
      value -= 0.007 * rim + 0.122 * recess + 0.037 * insetEdge;
      value += 0.016 * lid + 0.008 * lowerSeat;
      olive += 0.083 * recess + 0.036 * insetEdge;
    }

    const bump = push + lift;
    x += bump * s;
    z += bump * c;
    h += bump * 0.09;
    const cloud = pigmentCloud(x + 0.58, y, z - 0.16);
    const forward = Math.max(0, z - part[2]);
    const muzzle = ease(forward / 0.59) * bell((y - 2.210) / 0.293);
    const cheeks = bell((abs - 0.44) / 0.43) * bell((y - 2.262) / 0.247);
    const crown = ease((y - 2.43) / 0.66);
    const chin = 1 - ease((y - 1.69) / 0.46);
    value += cloud + 0.019 * muzzle + 0.019 * cheeks - 0.021 * chin - 0.010 * crown;
    const headSize = 1.055;
    x = 0.040 + headSize * (x - 0.040);
    h = low - neckDrop + headSize * (h - low + neckDrop);
    z = 0.080 + headSize * (z - 0.080);
    normalOffset *= headSize;
    return [
      x, h, z,
      value * (1 + 0.022 * muzzle - 0.008 * crown - 0.037 * olive),
      value * (1 + 0.012 * crown),
      value * (1 - olive - 0.26 * muzzle + 0.18 * crown + 1.7 * cloud),
      x + normalOffset * s, h + normalOffset * 0.09, z + normalOffset * c
    ];
  }

  let headT = -1;
  let rowY = low;
  let rowSkull = skullAt(low);
  buildSurface('Full rounded head with nostril dimples and faint mouth crease', 184, 208, (t, a) => {
    if (headT !== t) {
      headT = t;
      rowY = low + (high - low) * (0.5 - 0.5 * Math.cos(Math.PI * t));
      rowSkull = skullAt(rowY);
    }
    return skin(rowY, a, rowSkull, 0);
  }, headVinyl, true);

  function makeEye(side) {
    const subdivisions = 15;
    const around = 64;
    const positions = [];
    const colors = [];
    const triangles = [];
    for (let j = 0; j <= subdivisions; j++) {
      const r = j / subdivisions;
      const count = j === 0 ? 1 : around;
      for (let i = 0; i < count; i++) {
        const a = i * tau / around;
        const across = r * Math.cos(a);
        const up = r * Math.sin(a);
        const ang = side * (eyeAngle + eyeSweep * up) +
          eyeHalfAngle * across * (1 + eyeTaper * up);
        const y = eyeLevel + eyeHalfHeight * up -
          side * eyeSlant * across * (1 + eyeTaper * up);
        const relief = 0.0037 + 0.0230 * (1 - r * r) + 0.0018 * up * (1 - r);
        const p = skin(y, ang, skullAt(y), relief);
        putPoint(positions, p[0], p[1], p[2]);
        const tone = 0.961 - 0.105 * r * r -
          0.11 * ease((r - 0.76) / 0.24) + 0.012 * up;
        const reflected = 0.0052 * bell((across - side * 0.37) / 0.37) *
          bell((up - 0.50) / 0.48) * (1 - 0.60 * ease((r - 0.80) / 0.20));
        const softLow = 0.0018 * bell((across + side * 0.25) / 0.47) *
          bell((up + 0.46) / 0.31);
        const satin = 0.00056 * Math.sin(10.2 * across + 2.1 * up) *
          Math.sin(8.3 * up - 4.5 * across) * (1 - r * r);
        colors.push(
          eyeColor.r * tone + reflected + softLow + satin,
          eyeColor.g * tone + 0.99 * reflected + 0.99 * softLow + satin,
          eyeColor.b * tone + 0.96 * reflected + 0.93 * softLow + satin
        );
      }
    }

    for (let i = 0; i < around; i++) {
      const k = (i + 1) % around;
      triangles.push(0, 1 + i, 1 + k);
      for (let j = 1; j < subdivisions; j++) {
        const a = 1 + (j - 1) * around;
        const b = a + around;
        triangles.push(a + i, b + i, b + k, a + i, b + k, a + k);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(triangles);
    geometry.computeVertexNormals();
    const eye = new THREE.Mesh(geometry, eyeMaterial);
    eye.name = side > 0 ? 'Right inset charcoal oval eye' : 'Left inset charcoal oval eye';
    root.add(eye);
  }

  makeEye(1);
  makeEye(-1);
  return root;
}