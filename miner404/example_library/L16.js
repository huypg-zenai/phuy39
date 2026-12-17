export default function generate(THREE) {
  const root = new THREE.Group();
  const garment = new THREE.Group();
  garment.name = "Champagne lamé molded one-shoulder bra";
  garment.rotation.y = -0.648;
  root.add(garment);

  const pi = Math.PI, tau = 2 * pi;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const sq = x => x * x;
  const bell = x => Math.exp(-x * x);
  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function textileMaps() {
    const n = 256, mask = n - 1;
    const field = new Float32Array(n * n);
    const relief = new Float32Array(n * n);
    const tint = new Uint8Array(4 * n * n);
    const rough = new Uint8Array(4 * n * n);
    const normal = new Uint8Array(4 * n * n);
    const weave = new Float32Array(n);
    let seed = 9751351;
    for (let k = 0; k < field.length; k++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      field[k] = (seed >>> 16) / 32767.5 - 1;
    }
    for (let i = 0; i < n; i++) weave[i] = Math.cos(tau * i / n);
    const at = (data, x, y) => data[(y & mask) * n + (x & mask)];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const k = y * n + x;
        relief[k] = 0.73 * field[k] + 0.087 * (
          at(field, x - 1, y) + at(field, x + 1, y) +
          at(field, x, y - 1) + at(field, x, y + 1)) +
          0.043 * weave[(71 * x + 23 * y) & mask] * weave[(89 * y - 9 * x) & mask];
      }
    }
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const k = y * n + x, j = 4 * k, h = relief[k];
        const dx = at(relief, x + 1, y) - at(relief, x - 1, y);
        const dy = at(relief, x, y + 1) - at(relief, x, y - 1);
        const tone = 245 + 10.1 * h + 1.8 * (dx - dy);
        tint[j] = clamp(Math.round(tone), 0, 255);
        tint[j + 1] = clamp(Math.round(tone - 0.5), 0, 255);
        tint[j + 2] = clamp(Math.round(tone - 1.2 + h), 0, 255);
        tint[j + 3] = 255;
        const r = Math.round(215 - 23 * h + 3 * field[k]);
        rough[j] = rough[j + 1] = rough[j + 2] = r;
        rough[j + 3] = 255;
        const nx = -0.302 * dx, ny = -0.297 * dy;
        const d = 127.5 / Math.sqrt(1 + nx * nx + ny * ny);
        normal[j] = Math.round(127.5 + nx * d);
        normal[j + 1] = Math.round(127.5 + ny * d);
        normal[j + 2] = Math.round(127.5 + d);
        normal[j + 3] = 255;
      }
    }
    function texture(bytes) {
      const t = new THREE.DataTexture(bytes, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
      t.colorSpace = THREE.NoColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.magFilter = THREE.LinearFilter;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return t;
    }
    return { tint: texture(tint), rough: texture(rough), normal: texture(normal) };
  }

  const maps = textileMaps();
  const lame = new THREE.MeshPhysicalMaterial({
    color: 0xcbb18a, metalness: 0.728, roughness: 0.338,
    map: maps.tint, roughnessMap: maps.rough, normalMap: maps.normal,
    normalScale: new THREE.Vector2(0.56, 0.53),
    clearcoat: 0.28, clearcoatRoughness: 0.225,
    clearcoatNormalMap: maps.normal, clearcoatNormalScale: new THREE.Vector2(0.31, 0.30),
    sheen: 0.060, sheenColor: 0xd7b98c, sheenRoughness: 0.53, vertexColors: true
  });
  const lining = new THREE.MeshPhysicalMaterial({
    color: 0xb69b77, metalness: 0.19, roughness: 0.61,
    map: maps.tint, normalMap: maps.normal, normalScale: new THREE.Vector2(0.25, 0.25),
    sheen: 0.23, sheenColor: 0xcfaf86, sheenRoughness: 0.65, vertexColors: true
  });
  const edgeCloth = new THREE.MeshPhysicalMaterial({
    color: 0xbea27c, metalness: 0.64, roughness: 0.348,
    clearcoat: 0.19, clearcoatRoughness: 0.27
  });
  const topThread = new THREE.MeshStandardMaterial({
    color: 0xbfa380, metalness: 0.55, roughness: 0.41
  });
  const stitching = new THREE.MeshStandardMaterial({
    color: 0x957851, metalness: 0.39, roughness: 0.49
  });
  const strapCloth = new THREE.MeshPhysicalMaterial({
    color: 0xcbb18a, metalness: 0.71, roughness: 0.349,
    map: maps.tint, roughnessMap: maps.rough, normalMap: maps.normal,
    normalScale: new THREE.Vector2(0.49, 0.46),
    clearcoat: 0.25, clearcoatRoughness: 0.246,
    sheen: 0.09, sheenColor: 0xcea978, sheenRoughness: 0.52, vertexColors: true
  });
  const facing = new THREE.MeshPhysicalMaterial({
    color: 0xc2a683, metalness: 0.68, roughness: 0.363,
    map: maps.tint, roughnessMap: maps.rough, normalMap: maps.normal,
    normalScale: new THREE.Vector2(0.44, 0.42),
    clearcoat: 0.22, clearcoatRoughness: 0.25, vertexColors: true, side: THREE.DoubleSide
  });
  const underlap = new THREE.MeshStandardMaterial({
    color: 0x473422, metalness: 0.48, roughness: 0.46, side: THREE.DoubleSide
  });
  const sliderMetal = new THREE.MeshPhysicalMaterial({
    color: 0xa1845e, metalness: 0.78, roughness: 0.268,
    clearcoat: 0.24, clearcoatRoughness: 0.25
  });

  function mesh(pos, uv, ids, colors, normals, mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    if (colors) g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    if (normals) g.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    g.setIndex(ids);
    if (!normals) g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    garment.add(m);
    return m;
  }

  function profile(points, x) {
    if (x <= points[0][0]) return points[0][1];
    let i = 0;
    while (i < points.length - 2 && x > points[i + 1][0]) i++;
    const a = points[i], b = points[i + 1], w = b[0] - a[0];
    const t = clamp((x - a[0]) / w, 0, 1), d = (b[1] - a[1]) / w;
    const p = i > 0 ? (a[1] - points[i - 1][1]) / (a[0] - points[i - 1][0]) : 0;
    const q = i + 2 < points.length ? (points[i + 2][1] - b[1]) / (points[i + 2][0] - b[0]) : 0;
    const m = d * p > 0 ? 2 * d * p / (d + p) : 0;
    const n = d * q > 0 ? 2 * d * q / (d + q) : 0;
    return mix(a[1], b[1], t * t * (3 - 2 * t)) + w * t * (1 - t) * (m * (1 - t) - n * t);
  }

  const rightTop = [
    [0, 0.489], [0.105, 0.525], [0.29, 0.666], [0.492, 0.773],
    [0.596, 0.774], [0.807, 0.693], [1.035, 0.546], [1.265, 0.382],
    [1.51, 0.233], [1.78, 0.127], [2.089, 0.060], [2.385, -0.005],
    [2.70, -0.050], [pi, -0.049]
  ];
  const leftTop = [
    [0, 0.489], [0.11, 0.516], [0.27, 0.612], [0.47, 0.704],
    [0.63, 0.796], [0.749, 0.900], [0.851, 0.995], [0.922, 1.013],
    [1.014, 0.940], [1.136, 0.665], [1.325, 0.321], [1.59, 0.119],
    [1.92, 0.016], [2.28, -0.043], [2.68, -0.057], [pi, -0.049]
  ];
  const hem = [
    [0, -0.780], [0.28, -0.787], [0.60, -0.807], [0.80, -0.809],
    [1.08, -0.788], [1.38, -0.751], [1.71, -0.711],
    [2.08, -0.678], [2.39, -0.634], [2.77, -0.579], [pi, -0.559]
  ];
  // Each drag line has a curved axis and separate trough and shoulder widths.
  const folds = [
    [1.103, 0.935, 0.36, 0.08, 0.047, 0.133, 0.019, 0.116],
    [1.248, 0.480, 0.69, -0.34, 0.067, 0.267, 0.046, 0.170],
    [1.495, 0.658, 0.38, 0.22, 0.117, 0.219, 0.037, 0.139],
    [1.711, 0.947, 0.27, -0.09, 0.047, 0.126, 0.016, 0.104],
    [1.306, 0.142, 0.73, 0.34, 0.111, 0.124, 0.021, 0.070],
    [1.791, 0.250, 0.28, 0.11, 0.088, 0.140, 0.009, 0.040],
    [-1.273, 0.68, -0.39, 0.12, 0.132, 0.21, 0.015, 0.055],
    [-1.555, 0.32, -0.25, 0.06, 0.137, 0.24, 0.011, 0.045],
    [2.659, 0.34, 0.18, -0.08, 0.137, 0.24, 0.009, 0.041],
    [-2.349, 0.80, 0.13, 0.10, 0.134, 0.17, 0.010, 0.043]
  ];
  const nearBowl = [0.512, 0.824, 0.605, 0.080, 0.791, 0.902, 1];
  const farBowl = [-0.569, 0.919, 0.583, 0.133, 0.795, 0.932, 0.72];

  function wingMask(theta) {
    return smooth(0.89, 1.54, theta) * (1 - smooth(2.20, 2.90, theta));
  }
  function fasteningTheta(t) {
    return 1.730 + 0.270 * t - 0.023 * Math.sin(pi * t);
  }
  function upperY(theta) {
    const top = profile(theta < 0 ? leftTop : rightTop, Math.abs(theta));
    return top - 0.043 * wingMask(theta) - 0.017 * bell((theta - 2.00) / 0.31);
  }
  function lowerY(theta) {
    return profile(hem, Math.abs(theta)) - 0.036 * bell((theta - 1.62) / 0.63) *
      smooth(0.54, 1.14, theta);
  }
  function hemLevel(theta) {
    return (0.024 + 0.003 * wingMask(theta)) / (upperY(theta) - lowerY(theta));
  }

  function crease(theta, t, shade) {
    let displacement = 0;
    for (const f of folds) {
      const dt = t - f[1];
      if (Math.abs(dt) > f[5] * 2.6) continue;
      const du = theta - f[0] - f[2] * dt - f[3] * dt * dt;
      const w = f[4] * (1 + 0.24 * clamp(dt / f[5], -1, 1));
      if (Math.abs(du) > w * 3.6) continue;
      const waist = bell(dt / f[5]);
      const hollow = bell(du / (w * 0.92));
      const bank = bell((du + w * 1.07) / (w * 1.33));
      displacement += waist * (shade ? f[7] * (0.46 * bank - hollow) :
        f[6] * (0.58 * bank - hollow));
    }
    return displacement;
  }

  function bowl(theta, y, b, shade) {
    const shift = theta - b[0];
    const outer = shift * Math.sign(b[0]);
    const v0 = y - b[3] + 0.046 * outer;
    const v = v0 / (v0 < 0 ? b[4] : b[5]);
    const reach = 1 + 0.091 * clamp(v, -1, 1) + 0.118 * smooth(0, 0.56, outer);
    const u = shift / (b[2] * reach);
    const r2 = u * u + v * v;
    if (r2 > 1.88) return 0;
    const r = Math.sqrt(r2);
    const low = (1 - smooth(-0.30, 0.13, y)) * smooth(-0.52, -0.12, outer) *
      (1 - smooth(0.87, 1.23, Math.abs(u)));
    if (shade) {
      return b[6] * low * (0.052 * bell((r - 1.107) / 0.130) -
        0.106 * bell((r - 0.984) / 0.083));
    }
    const a = Math.max(0, 1 - r2);
    const core = a / Math.sqrt(a + 0.248) * smooth(0, 0.53, a);
    const flare = Math.pow(Math.max(0, 1 - r2 / 1.285), 1.72);
    const blend = mix(0.57, 0.39, smooth(-0.15, 0.48, outer));
    // The lower roll is pressed into the same fabric, not an applied cup rim.
    const seat = b[6] * low * (
      0.033 * bell((r - 0.798) / 0.184) -
      0.025 * bell((r - 0.992) / 0.100) +
      0.013 * bell((r - 1.110) / 0.129));
    return b[1] * (blend * core + (1 - blend) * 0.895 * flare) + seat;
  }

  function surface(theta, t, backing = true) {
    const a = Math.abs(theta), s = Math.sin(theta), c = Math.cos(theta);
    const top = upperY(theta), bottom = lowerY(theta);
    let y = mix(bottom, top, t);
    const lap = theta - fasteningTheta(t);
    const wing = wingMask(theta);
    const draw = smooth(-0.47, 0.20, lap) * (1 - smooth(0.23, 0.86, lap));
    const tuck = backing ? smooth(0.058, 0.38, lap) * (1 - smooth(2.62, 3.08, theta)) : 0;
    const welt = 0.0072 * bell((t - 0.017) / 0.036) + 0.0032 * bell((t - 0.994) / 0.022);
    const pressed = 0.0039 * bell((t - (0.024 + 0.003 * wing) / (top - bottom)) / 0.009);
    const edgeCrease = backing ? 0.018 * bell((lap + 0.008) / 0.024) : 0;
    const ease = 0.0040 * Math.sin(4 * theta + 1.4) * Math.sin(pi * t) +
      crease(theta, t, false) + welt - pressed - edgeCrease;
    const rx = 1.492 + 0.252 * (t - 0.43) * sq(s);
    const rz = 0.873 + 0.030 * (t - 0.5) - 0.045 * smooth(2.09, 3.02, a);

    let cup = 0, fan = 0;
    if (a < 1.73) {
      const near = bowl(theta, y, nearBowl, false);
      const far = bowl(theta, y, farBowl, false);
      const bridge = 0.106 * bell(theta / 0.276) * smooth(-0.73, -0.30, y) *
        (1 - 0.14 * smooth(0.33, 0.63, y));
      cup = near + far + bridge;
      fan = 0.245 * near * smooth(0.012, 0.75, theta) -
        0.352 * far * smooth(0.013, 0.75, -theta);
    }
    const frontRise = 0.238 * bell((theta + 0.890) / 0.244) * smooth(0.40, 1.01, y);
    const shoulderFill = 0.052 * bell((theta + 0.66) / 0.42) *
      smooth(0.46, 0.89, t) * (1 - 0.30 * smooth(0.94, 1, t));
    const underband = 0.038 * bell((theta - 0.38) / 0.99) * bell((t - 0.055) / 0.145);
    y -= 0.010 * cup * (1 - smooth(0.45, 0.95, t));
    y -= Math.pow(t, 7) * (0.006 * bell((theta - 1.125) / 0.060) +
      0.006 * bell((theta - 1.724) / 0.053));
    y += 0.0015 * Math.cos(7 * theta + 0.26) * sq(2 * t - 1);
    return V((rx + ease) * s + fan + 0.124 * wing +
      mix(0.184, 0.282, t) * draw + 0.018 * bell((lap - 0.115) / 0.137) -
      mix(0.225, 0.246, t) * tuck,
      y,
      (rz + ease) * c + cup + frontRise + shoulderFill + underband -
      mix(0.112, 0.142, t) * wing - mix(0.144, 0.166, t) * draw +
      mix(0.156, 0.126, t) * tuck);
  }

  function normal(theta, t, backing = true) {
    const u = surface(theta + 0.0016, t, backing).sub(surface(theta - 0.0016, t, backing));
    const v = surface(theta, Math.min(1, t + 0.003), backing)
      .sub(surface(theta, Math.max(0, t - 0.003), backing));
    return u.cross(v).normalize();
  }
  function thickness(theta, t) {
    const neckJoin = bell((theta + 0.89) / 0.28) * smooth(0.89, 1, t);
    return 0.027 + (1 - smooth(0.72, 1.49, Math.abs(theta))) *
      (0.015 + 0.016 * Math.sin(pi * t) - 0.004 * smooth(0.94, 1, t)) - 0.009 * neckJoin;
  }
  function innerPoint(theta, t) {
    return surface(theta, t).addScaledVector(normal(theta, t), -thickness(theta, t));
  }

  const keyNear = V(0.525, 0.438, 0.731).normalize();
  const keyFar = V(0.246, 0.407, 0.880).normalize();
  const topKey = V(0.177, 0.914, 0.365).normalize();
  const returnNear = V(0.989, -0.055, 0.139).normalize();
  const returnFar = V(-0.566, 0.027, 0.824).normalize();
  const sideReturn = V(0.931, 0.314, 0.186).normalize();

  function exteriorTone(theta, t, p, n) {
    const a = Math.abs(theta), near = smooth(-0.12, 0.27, theta);
    const cupArea = (1 - smooth(0.958, 1.27, a)) *
      smooth(0.103, 0.35, t) * mix(0.72, 1, smooth(0.019, 0.31, a));
    const rightDark = smooth(0.710, 0.997, n.dot(returnNear)) *
      bell((p.y - 0.094) / 0.387);
    const leftDark = smooth(0.677, 0.997, n.dot(returnFar)) *
      bell((p.y - 0.117) / 0.404);
    const dark = mix(0.56 * leftDark + 0.10 * rightDark, 0.80 * rightDark, near);
    const roll = smooth(0.764, 0.997, n.dot(sideReturn)) * smooth(0.12, 0.54, p.y) * near;
    const keyFacing = mix(n.dot(keyFar), n.dot(keyNear), near);
    const reflection = (0.40 * smooth(0.689, 0.962, keyFacing) +
      0.60 * smooth(0.839, 0.997, keyFacing)) *
      bell((p.y - mix(0.390, 0.346, near)) / 0.345);
    const topReflection = smooth(0.798, 0.997, n.dot(topKey)) * smooth(0.34, 0.68, p.y);
    const key = cupArea * mix(1.38, 1.76, near) * reflection * (1 - 0.56 * dark);
    const glint = cupArea * 0.98 * topReflection * (1 - 0.65 * dark);
    const returning = (1 - cupArea * dark) * (1 - 0.25 * cupArea * roll);
    const hemShade = 0.067 * bell((t - 0.091) / 0.066) * bell((theta - 0.74) / 0.68);
    const hemLight = 0.082 * bell((t - 0.021) / 0.043) * bell((theta - 0.42) / 0.91);
    const seam = 0.31 * bell((theta - fasteningTheta(t) + 0.006) / 0.026);
    const sewLine = 0.073 * bell((t - hemLevel(theta)) / 0.0105);
    const rollTone = a < 1.5 ? bowl(theta, p.y, nearBowl, true) + bowl(theta, p.y, farBowl, true) : 0;
    const wingField = 0.067 * bell((theta - 1.73) / 0.44) * bell((t - 0.35) / 0.51);
    const ground = 0.987 + 0.008 * Math.sin(8 * theta + 9 * t) * (1 - cupArea) +
      crease(theta, t, true) + rollTone - hemShade + hemLight - sewLine - seam + wingField;
    const body = Math.max(0.16, ground * returning);
    return [body + key + glint,
      0.984 * body + 1.16 * key + 1.126 * glint,
      0.955 * body + 1.49 * key + 1.42 * glint];
  }

  function interiorTone(theta, t) {
    const cupArea = (1 - smooth(0.94, 1.31, Math.abs(theta))) * smooth(0.064, 0.30, t);
    return 0.976 - 0.158 * cupArea * Math.sin(pi * t) +
      0.025 * (1 - smooth(0.022, 0.132, t)) -
      0.078 * bell((theta - fasteningTheta(t) - 0.12) / 0.148) * Math.sin(pi * t);
  }
  const shellU = (theta, t) => 15 * (theta + pi) / tau + 0.139 * Math.sin(theta) * t;
  const shellV = p => (p.y + 0.84) * 2.24 + 0.163 * p.z;
  const shellN = 360, shellM = 54;
  const joinL = 122, joinR = 137;
  const thetaAt = i => -pi + tau * i / shellN;
  const joinA = thetaAt(joinL), joinB = thetaAt(joinR);

  function buildShell() {
    const N = shellN, M = shellM;
    const out = [], inn = [], tex = [], front = [], back = [];
    const col = [], inside = [], norm = [], innerNorm = [];
    for (let i = 0; i <= N; i++) {
      const theta = thetaAt(i);
      for (let j = 0; j <= M; j++) {
        const s = j / M, t = 0.72 * s + 0.14 * (1 - Math.cos(pi * s));
        const p = surface(theta, t), n = normal(theta, t);
        const q = p.clone().addScaledVector(n, -thickness(theta, t));
        out.push(p.x, p.y, p.z);
        inn.push(q.x, q.y, q.z);
        norm.push(n.x, n.y, n.z);
        innerNorm.push(-n.x, -n.y, -n.z);
        tex.push(shellU(theta, t), shellV(p));
        col.push(...exteriorTone(theta, t, p, n));
        const line = interiorTone(theta, t);
        inside.push(1.012 * line, line, 0.969 * line);
        if (i < N && j < M) {
          const k = i * (M + 1) + j, l = k + M + 1;
          front.push(k, l, k + 1, l, l + 1, k + 1);
          back.push(k, k + 1, l, l, k + 1, l + 1);
        }
      }
    }
    mesh(out, tex, front, col, norm, lame, "Seamless molded champagne exterior");
    mesh(inn, tex, back, inside, innerNorm, lining, "Concave cup lining and continuous lined back");
    const wall = [], ids = [], K = 4;
    for (const edge of [0, M]) {
      const start = wall.length / 3;
      for (let i = 0; i <= N; i++) {
        const j = 3 * (i * (M + 1) + edge);
        const theta = thetaAt(i), upper = edge === M;
        const dir = surface(theta, edge / M).sub(surface(theta, upper ? 0.987 : 0.013)).normalize();
        for (let u = 0; u <= K; u++) {
          const f = u / K;
          const arc = Math.sin(pi * f) * (upper ? 0.0065 : 0.009);
          wall.push(mix(out[j], inn[j], f) + dir.x * arc,
            mix(out[j + 1], inn[j + 1], f) + dir.y * arc,
            mix(out[j + 2], inn[j + 2], f) + dir.z * arc);
          if (i < N && u < K && !(upper && i >= joinL && i < joinR)) {
            const a = start + i * (K + 1) + u, b = a + K + 1;
            if (upper) ids.push(a, b, a + 1, b, b + 1, a + 1);
            else ids.push(a, a + 1, b, b, a + 1, b + 1);
          }
        }
      }
    }
    mesh(wall, null, ids, null, null, edgeCloth, "Turned neckline and lower fabric edge");
  }
  buildShell();

  function cord(samples, radius, sides, mat, closed, name) {
    const pos = [], ids = [];
    const count = samples.length;
    for (let i = 0; i < count; i++) {
      const a = closed ? (i + count - 1) % count : Math.max(0, i - 1);
      const b = closed ? (i + 1) % count : Math.min(count - 1, i + 1);
      const d = samples[b].clone().sub(samples[a]).normalize();
      const h = (Math.abs(d.y) < 0.91 ? V(0, 1, 0) : V(1, 0, 0)).cross(d).normalize();
      const q = d.clone().cross(h);
      for (let j = 0; j < sides; j++) {
        const an = j / sides * tau;
        const p = samples[i].clone().addScaledVector(h, radius * Math.cos(an))
          .addScaledVector(q, radius * Math.sin(an));
        pos.push(p.x, p.y, p.z);
        if (closed || i < count - 1) {
          const k = i * sides + j, l = ((i + 1) % count) * sides + j;
          const next = (j + 1) % sides;
          ids.push(k, i * sides + next, l, l, i * sides + next, ((i + 1) % count) * sides + next);
        }
      }
    }
    return mesh(pos, null, ids, null, null, mat, name);
  }

  function stitchBatch(segments, mat, name) {
    const pos = [], ids = [];
    for (const [pa, pb, side, radius] of segments) {
      const d = pb.clone().sub(pa).normalize();
      const h = d.clone().cross(side).normalize(), n = h.clone().cross(d).normalize();
      const k = pos.length / 3;
      for (let end = 0; end < 2; end++) {
        const p = end === 0 ? pa : pb;
        for (let j = 0; j < 5; j++) {
          const an = tau * j / 5;
          const v = p.clone().addScaledVector(h, radius * Math.cos(an))
            .addScaledVector(n, radius * Math.sin(an));
          pos.push(v.x, v.y, v.z);
          if (!end) {
            const next = (j + 1) % 5;
            ids.push(k + j, k + 5 + j, k + next, k + next, k + 5 + j, k + 5 + next);
          }
        }
      }
    }
    return mesh(pos, null, ids, null, null, mat, name);
  }

  {
    const lower = [], upper = [], stitches = [];
    for (let i = 0; i < shellN; i++) {
      const theta = thetaAt(i);
      lower.push(surface(theta, 0).addScaledVector(normal(theta, 0), -0.0054));
    }
    for (let i = joinR; i <= joinL + shellN; i++) {
      const theta = thetaAt(i % shellN);
      upper.push(surface(theta, 1).addScaledVector(normal(theta, 1), -0.0060));
    }
    for (let i = 0; i < 465; i++) {
      const th = -pi + tau * i / 465, t = hemLevel(th);
      const lap = th - fasteningTheta(t);
      if (lap > -0.018 && lap < 0.148) continue;
      const n = normal(th, t);
      const a = surface(th - 0.00445, t).addScaledVector(n, 0.00133);
      const b = surface(th + 0.00445, t + 0.0007).addScaledVector(n, 0.00133);
      stitches.push([a, b, n, 0.00205]);
    }
    cord(lower, 0.0074, 7, edgeCloth, true, "Low rolled hem welt");
    cord(upper, 0.0048, 6, topThread, false, "Fine folded neckline binding");
    stitchBatch(stitches, stitching, "Fine spaced hem topstitching");
  }

  function flapPoint(u, t, inside) {
    const a = fasteningTheta(t);
    const f = a + 0.009 + u * mix(0.116, 0.156, t) + 0.005 * Math.sin(pi * t) * u;
    const p = surface(f, t, false);
    const n = normal(a - 0.072, t, false);
    const turn = smooth(0.50, 1, u), top = Math.pow(t, 8);
    let lift = 0.023 + 0.032 * Math.pow(Math.sin(pi * u), 0.81) +
      0.017 * bell((u - 0.16) / 0.19);
    lift += 0.022 * top * bell((u - 0.09) / 0.18) + 0.015 * turn;
    if (inside) lift -= 0.019 + 0.008 * bell((u - 0.12) / 0.24);
    p.addScaledVector(n, lift);
    p.x -= (0.018 + 0.014 * t) * turn;
    p.z += mix(0.009, -0.022, t) * turn;
    p.y += 0.027 * top * bell((u - 0.12) / 0.24) + 0.066 * top * turn;
    p.y -= 0.013 * bell(t / 0.12) * Math.sin(pi * u);
    return p;
  }
  {
    const U = 20, T = 56;
    const pos = [], uv = [], ids = [], col = [];
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i <= U; i++) {
        const u = i / U;
        for (let j = 0; j <= T; j++) {
          const t = j / T, p = flapPoint(u, t, layer === 1);
          pos.push(p.x, p.y, p.z);
          uv.push(u * 0.61, t * 1.78);
          const glow = layer === 0 ? 0.963 + 0.175 * bell((u - 0.27) / 0.31) -
            0.262 * bell(u / 0.090) + 0.041 * sq(t) : 0.65 + 0.11 * smooth(0.19, 1, u);
          col.push(glow * 1.012, glow, glow * 0.955);
        }
      }
    }
    const size = (U + 1) * (T + 1);
    for (let i = 0; i <= U; i++) {
      for (let j = 0; j <= T; j++) {
        const a = i * (T + 1) + j, b = a + T + 1;
        if (i < U && j < T) {
          ids.push(a, b, a + 1, b, b + 1, a + 1);
          ids.push(a + size, a + 1 + size, b + size, b + size, a + 1 + size, b + 1 + size);
        }
        if (i === 0 && j < T) ids.push(a, a + size, a + 1, a + 1, a + size, a + 1 + size);
        if (i === U && j < T) ids.push(a, a + 1, a + size, a + size, a + 1, a + 1 + size);
        if (j === 0 && i < U) ids.push(a, b, a + size, b, b + size, a + size);
        if (j === T && i < U) ids.push(a, a + size, b, b, a + size, b + size);
      }
    }
    mesh(pos, uv, ids, col, null, facing, "Raised champagne facing with curled corners");

    const seam = [], seamIds = [], welt = [], turn = [], topRoll = [], sewing = [];
    for (let j = 0; j <= T; j++) {
      const t = j / T, a = fasteningTheta(t), n = normal(a - 0.072, t, false);
      const foot = surface(a - 0.025 - 0.009 * Math.sin(pi * t), t).addScaledVector(n, 0.004);
      const lip = flapPoint(0.023, t, true).addScaledVector(n, 0.006);
      seam.push(foot.x, foot.y, foot.z, lip.x, lip.y, lip.z);
      welt.push(flapPoint(0.050, t, false).addScaledVector(n, -0.0068));
      turn.push(flapPoint(0.978, t, false).addScaledVector(n, -0.0100));
      if (j < T) seamIds.push(2 * j, 2 * j + 1, 2 * j + 2, 2 * j + 1, 2 * j + 3, 2 * j + 2);
      if (j > 2 && j < T - 2) {
        const p = flapPoint(0.30, t - 0.0052, false).addScaledVector(n, 0.0012);
        const q = flapPoint(0.30, t + 0.0052, false).addScaledVector(n, 0.0012);
        sewing.push([p, q, n, 0.00155]);
      }
    }
    for (let i = 0; i <= 16; i++) {
      const u = 0.01 + 0.28 * i / 16;
      const p = flapPoint(u, 1, false);
      p.y -= 0.004;
      topRoll.push(p);
    }
    for (let i = 0; i < 15; i++) {
      const u = (i + 0.4) / 15, t = 0.034;
      const n = normal(fasteningTheta(t) - 0.07, t, false);
      sewing.push([
        flapPoint(u - 0.018, t, false).addScaledVector(n, 0.0012),
        flapPoint(u + 0.018, t, false).addScaledVector(n, 0.0012), n, 0.0018
      ]);
    }
    mesh(seam, null, seamIds, null, null, underlap, "Recessed dark overlap seam");
    cord(welt, 0.0091, 7, edgeCloth, false, "Rounded lip over the overlap seam");
    cord(turn, 0.0098, 7, edgeCloth, false, "Turned outer return of the wing");
    cord(topRoll, 0.0087, 7, edgeCloth, false, "Small curled finish at top of overlap");
    stitchBatch(sewing, stitching, "Closure and facing hem topstitching");
  }

  const joinCenter = (joinA + joinB) * 0.5;
  const frontAnchor = surface(joinCenter, 1).addScaledVector(normal(joinCenter, 1), -0.014);
  const rearTheta = -2.185;
  const rearAnchor = surface(rearTheta, 0.805).addScaledVector(normal(rearTheta, 0.805), 0.008);
  const strapPath = new THREE.CatmullRomCurve3([
    frontAnchor,
    V(frontAnchor.x - 0.004, 1.135, frontAnchor.z + 0.015),
    V(-1.275, 1.269, 0.856),
    V(-1.274, 1.428, 0.871),
    V(-1.270, 1.578, 0.869),
    V(-1.265, 1.674, 0.851),
    V(-1.249, 1.713, 0.803),
    V(-1.215, 1.668, 0.749),
    V(-1.157, 1.567, 0.699),
    V(-1.087, 1.405, 0.621),
    V(-1.058, 1.191, 0.511),
    V(-1.074, 0.943, 0.360),
    V(-1.107, 0.657, 0.158),
    V(-1.157, 0.366, -0.086),
    V(rearAnchor.x + 0.019, 0.057, rearAnchor.z + 0.062),
    rearAnchor
  ]);

  function strapFrame(t) {
    const d = strapPath.getTangent(t).normalize();
    const twist = 0.10 * (1 - smooth(0.075, 0.28, t)) -
      0.253 * smooth(0.31, 0.65, t) + 0.407 * smooth(0.81, 1, t);
    const across = V(1, 0, twist);
    across.addScaledVector(d, -across.dot(d)).normalize();
    return [strapPath.getPoint(t), across, across.clone().cross(d).normalize(), d];
  }
  function strapWidth(t) {
    return 0.165 + 0.006 * bell((t - 0.39) / 0.22) + 0.018 * smooth(0.90, 1, t);
  }
  function flatStrap(t, u, inside, tail, frame) {
    const f = frame || strapFrame(t);
    const crown = 1 - sq(2 * u - 1);
    const tailWidth = 0.925 - 0.030 * smooth(0.763, 0.777, t);
    const width = strapWidth(t) * (tail ? tailWidth : 1);
    const offset = tail ? -0.020 - 0.004 * smooth(0.747, 0.779, t) : 0;
    const depth = tail ? 0.0079 + 0.0013 * crown : 0.0124 + 0.0037 * crown;
    return f[0].clone().addScaledVector(f[1], (u - 0.5) * width + (tail ? 0.007 : 0))
      .addScaledVector(f[2], offset + (inside ? -depth : depth));
  }
  const weld = 0.211;
  function graft(t, u, inside) {
    const theta = mix(joinA, joinB, u);
    const onLining = inside ? innerPoint(theta, 1) : surface(theta, 1);
    const below = inside ? innerPoint(theta, 0.986) : surface(theta, 0.986);
    const end = flatStrap(weld, u, inside, false);
    const closeA = surface(theta - 0.0018, 1), closeB = surface(theta + 0.0018, 1);
    const across = closeB.sub(closeA).normalize();
    const rise = Math.max(0.16, end.y - onLining.y);
    const edge = smooth(0.19, 0.50, Math.abs(u - 0.50));
    const d0 = onLining.clone().sub(below).normalize().multiplyScalar(rise * (0.97 - 0.57 * edge))
      .addScaledVector(across, (0.5 - u) * (0.12 + 0.25 * edge) * rise / 0.38);
    const d1 = flatStrap(weld + 0.001, u, inside, false)
      .sub(flatStrap(weld - 0.001, u, inside, false)).multiplyScalar(weld / 0.002);
    const s = t / weld, s2 = s * s, s3 = s2 * s;
    return onLining.multiplyScalar(1 - 3 * s2 + 2 * s3)
      .addScaledVector(d0, s3 - 2 * s2 + s)
      .addScaledVector(end, 3 * s2 - 2 * s3)
      .addScaledVector(d1, s3 - s2);
  }
  function strapPoint(t, u, inside, tail, frame) {
    return !tail && t < weld ? graft(t, u, inside) : flatStrap(t, u, inside, tail, frame);
  }

  function makeRibbon(start, end, tail) {
    const N = tail ? 19 : 129, W = 12;
    const pos = [], uv = [], idx = [], col = [], frames = [];
    for (let i = 0; i <= N; i++) frames.push(strapFrame(mix(start, end, i / N)));
    const layerSize = (N + 1) * (W + 1);
    for (let layer = 0; layer < 2; layer++) {
      const inside = layer === 1;
      for (let i = 0; i <= N; i++) {
        const t = mix(start, end, i / N), f = frames[i];
        const fade = tail ? 0 : 1 - smooth(0.015, 0.204, t);
        for (let j = 0; j <= W; j++) {
          const u = j / W, theta = mix(joinA, joinB, u);
          const p = strapPoint(t, u, inside, tail, f);
          pos.push(p.x, p.y, p.z);
          const stripU = shellU(joinCenter, 1) + (u - 0.5) * 4.1 * strapWidth(t);
          uv.push(mix(stripU, shellU(theta, 1), fade),
            mix(t * 8.04 + 3.98, shellV(p), fade));
          const gleam = inside ? 0.078 * bell((t - 0.377) / 0.148) :
            0.64 * bell((t - 0.238) / 0.135) * (1 - 0.21 * sq(2 * u - 1));
          const body = (inside ? 0.675 - 0.044 * smooth(0.52, 0.82, t) : 0.987) -
            (tail ? 0.049 : 0);
          const edge = fade > 0 && !inside ?
            exteriorTone(theta, 1, surface(theta, 1), normal(theta, 1)) : [0.81, 0.79, 0.74];
          col.push(mix(body + gleam, edge[0], fade),
            mix(0.982 * body + 1.14 * gleam, edge[1], fade),
            mix(0.948 * body + 1.41 * gleam, edge[2], fade));
          if (i < N && j < W) {
            const k = layer * layerSize + i * (W + 1) + j, l = k + W + 1;
            if (inside) idx.push(k, l, k + 1, l, l + 1, k + 1);
            else idx.push(k, k + 1, l, l, k + 1, l + 1);
          }
        }
      }
    }
    const m = mesh(pos, uv, idx, col, null, strapCloth,
      tail ? "Doubled strap beneath the slider" : "Continuous shoulder tape lofted into the cup");
    if (!tail) {
      const attr = m.geometry.attributes.normal;
      for (let j = 0; j <= W; j++) {
        const n = normal(mix(joinA, joinB, j / W), 1);
        attr.setXYZ(j, n.x, n.y, n.z);
        attr.setXYZ(j + layerSize, -n.x, -n.y, -n.z);
      }
      attr.needsUpdate = true;
    }

    const walls = [], wallIds = [], K = 4;
    function putRound(a, b, dir, radius) {
      for (let k = 0; k <= K; k++) {
        const s = k / K;
        const p = a.clone().lerp(b, s).addScaledVector(dir, radius * Math.sin(pi * s));
        walls.push(p.x, p.y, p.z);
      }
    }
    function roundFaces(base, count, reverse) {
      for (let i = 0; i < count; i++) {
        for (let j = 0; j < K; j++) {
          const a = base + i * (K + 1) + j, b = a + K + 1;
          if (reverse) wallIds.push(a, a + 1, b, b, a + 1, b + 1);
          else wallIds.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    for (const u of [0, 1]) {
      const base = walls.length / 3;
      for (let i = 0; i <= N; i++) {
        const t = mix(start, end, i / N), f = frames[i];
        const a = strapPoint(t, u, false, tail, f), b = strapPoint(t, u, true, tail, f);
        const dir = f[1].clone().multiplyScalar(u === 0 ? -1 : 1);
        let radius = tail ? 0.0039 : 0.0051;
        if (!tail && t < weld) {
          const e = mix(joinA, joinB, u), blend = 1 - smooth(0, 0.129, t);
          dir.lerp(surface(e, 1).sub(surface(e, 0.987)).normalize(), blend).normalize();
          radius = mix(radius, 0.0065, blend);
        }
        putRound(a, b, dir, radius);
      }
      roundFaces(base, N, u === 1);
    }
    for (const t of tail ? [start, end] : [end]) {
      const base = walls.length / 3, f = strapFrame(t);
      const dir = f[3].clone().multiplyScalar(t === start ? -1 : 1);
      for (let j = 0; j <= W; j++) {
        const u = j / W;
        putRound(strapPoint(t, u, false, tail, f), strapPoint(t, u, true, tail, f), dir, 0.0037);
      }
      roundFaces(base, W, t === start);
    }
    mesh(walls, null, wallIds, null, null, edgeCloth, tail ?
      "Turned tip of the adjustment tail" : "Soft sealed selvedges of the shoulder loop");
  }

  makeRibbon(0, 1, false);
  makeRibbon(0.677, 0.778, true);

  {
    const f = strapFrame(0.684);
    const base = f[0].clone().addScaledVector(f[2], -0.024);
    const w = 0.087, h = 0.040, r = 0.012;
    const outline = [], bar = [];
    const corners = [
      [w - r, h - r, 0], [-w + r, h - r, 0.5 * pi],
      [-w + r, -h + r, pi], [w - r, -h + r, 1.5 * pi]
    ];
    for (const c of corners) {
      for (let j = 0; j <= 5; j++) {
        const a = c[2] + 0.5 * pi * j / 5;
        outline.push(base.clone().addScaledVector(f[1], c[0] + r * Math.cos(a))
          .addScaledVector(f[3], c[1] + r * Math.sin(a)));
      }
    }
    for (let i = 0; i <= 12; i++) {
      bar.push(base.clone().addScaledVector(f[1], mix(-w, w, i / 12))
        .addScaledVector(f[2], -0.0075 * Math.sin(pi * i / 12)));
    }
    cord(outline, 0.0076, 9, sliderMetal, true, "Flat champagne slider");
    cord(bar, 0.0072, 8, sliderMetal, false, "Slider center bar");
  }

  {
    const strapSewing = [];
    for (const t of [0.766, 0.773, 0.980, 0.990]) {
      const tail = t < 0.90, f = strapFrame(t);
      const n = f[2].clone().multiplyScalar(tail ? -1 : 1);
      for (let j = 0; j < 13; j++) {
        const a = mix(0.079, 0.921, j / 13), b = mix(0.079, 0.921, (j + 0.70) / 13);
        const p = flatStrap(t, a, tail, tail, f).addScaledVector(n, 0.0014);
        const q = flatStrap(t, b, tail, tail, f).addScaledVector(n, 0.0014);
        strapSewing.push([p, q, n, 0.0017]);
      }
    }
    stitchBatch(strapSewing, stitching, "Adjustment-tail and rear attachment bar tacks");
  }

  return root;
}