export default function generate(THREE) {
  const root = new THREE.Group();
  const brush = new THREE.Group();
  root.add(brush);
  brush.rotation.set(-0.55, 0.37, 0.646, 'ZYX');

  const pi = Math.PI, tau = 2 * pi;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const ramp = t => smooth(clamp(t, 0, 1));
  let seed = 87241531;
  function rng() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function hash(x, y) {
    let n = Math.imul(x + 12757, 374761393) ^ Math.imul(y + 5137, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = smooth(x - ix), fy = smooth(y - iy);
    return mix(mix(hash(ix, iy), hash(ix + 1, iy), fx),
               mix(hash(ix, iy + 1), hash(ix + 1, iy + 1), fx), fy);
  }
  function dataTexture(bytes, w, h, colorSpace) {
    const tex = new THREE.DataTexture(bytes, w, h, THREE.RGBAFormat);
    tex.colorSpace = colorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }
  function texture(w, h, sample, paired = false) {
    const bytes = new Uint8Array(w * h * 4);
    const surface = paired ? new Uint8Array(bytes.length) : null;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const c = sample((i + 0.5) / w, (j + 0.5) / h, i, j);
        const k = 4 * (j * w + i);
        bytes[k] = clamp(c[0], 0, 255);
        bytes[k + 1] = clamp(c[1], 0, 255);
        bytes[k + 2] = clamp(c[2], 0, 255);
        bytes[k + 3] = c[3] === undefined ? 255 : clamp(c[3], 0, 255);
        if (surface) {
          surface[k] = clamp(c[4], 0, 255);
          surface[k + 1] = clamp(c[5], 0, 255);
          surface[k + 2] = 128;
          surface[k + 3] = 255;
        }
      }
    }
    const color = dataTexture(bytes, w, h, THREE.SRGBColorSpace);
    return surface ? [color, dataTexture(surface, w, h, THREE.NoColorSpace)] : color;
  }
  function geometry(p, indices, uv, colors, normals) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    if (indices) g.setIndex(indices);
    if (normals) g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    else g.computeVertexNormals();
    return g;
  }
  function add(g, m) {
    const o = new THREE.Mesh(g, m);
    brush.add(o);
    return o;
  }
  function joinNormals(g, n, rings) {
    const norm = g.getAttribute('normal');
    for (let j = 0; j < rings; j++) {
      const a = j * (n + 1), b = a + n;
      const x = norm.getX(a) + norm.getX(b);
      const y = norm.getY(a) + norm.getY(b);
      const z = norm.getZ(a) + norm.getZ(b);
      const d = Math.hypot(x, y, z) || 1;
      norm.setXYZ(a, x / d, y / d, z / d);
      norm.setXYZ(b, x / d, y / d, z / d);
    }
  }

  const [timber, woodSurface] = texture(512, 512, (u, v, i, j) => {
    const end = ramp((0.159 - u) / 0.035);
    const vv = v - 0.48;
    const s = v + 0.0038 * Math.sin(6.4 * u + 8.9 * v) +
      0.0016 * Math.sin(17 * u + 27 * v) +
      0.0023 * (noise(2.9 * u + 5, 17 * v) - 0.5) +
      end * (0.46 * vv * vv + 0.29 * (u - 0.125));
    const broad = noise(2.8 * u + 17, s * 27);
    const ribbon = noise(4 * u + 6, s * 115);
    const fiber = noise(9 * u + 41, s * 219);
    const g = 84 * s + 1.52 * noise(1.55 * u + 24, 19 * s);
    const ring = Math.round(g), r = g - ring;
    const seam = ramp(1 - (2.7 + 3.4 * hash(ring, 12)) * Math.abs(r));
    const streak = seam * (7 + 48 * hash(ring, 15)) *
      (0.56 + 0.44 * noise(4.3 * u, ring + 0.4));
    const early = ramp(1 - 3.1 * Math.abs(r - 0.30)) * (2 + 7 * hash(ring, 81));
    const py = 137 * s;
    const row = Math.floor(py);
    const px = u * (69 + 21 * end) + hash(row, 95);
    const column = Math.floor(px);
    const center = 0.28 + 0.43 * hash(column, row + 381);
    const dv = Math.abs(py - row - center - 0.15 * (px - column - 0.5));
    const du = Math.abs(px - column - (0.28 + 0.40 * hash(column + 41, row)));
    const dash = ramp(1 - dv * 4.2) * ramp(1 - du * (2.1 + 1.8 * hash(column, row)));
    const edge = Math.max(
      ramp(1 - Math.abs(v - 0.333) / 0.078),
      ramp(1 - Math.abs(v - 0.667) / 0.078)
    );
    const pore = dash * clamp((hash(column + 293, row) - 0.43) * 2.5, 0, 1);
    const ray = Math.max(0, noise(141 * u + 32, s * 117) - 0.83);
    const dust = hash(i + 8, j + 33) - 0.5;
    const warm = 7 * (noise(4 * u + 37, 26 * s) - 0.5);
    const board = 20 * (broad - 0.5) + 12 * (ribbon - 0.5) + 8 * (fiber - 0.5) + early;
    const cut = streak + (41 + 39 * edge + 14 * end) * pore + 34 * ray;
    return [
      231 + board - 0.83 * cut + warm + 2 * dust,
      193 + board * 1.04 - 1.12 * cut + warm * 0.62 - 8 * end + 2 * dust,
      157 + board * 1.08 - 1.27 * cut + warm * 0.13 - 10 * end + 2 * dust,
      255,
      151 + 10 * (fiber - 0.5) + 4 * dust - 22 * seam - (51 + 22 * edge) * pore - 27 * ray,
      145 + 14 * (ribbon - 0.5) + 16 * seam + 25 * pore + 5 * dust
    ];
  }, true);
  const wood = new THREE.MeshStandardMaterial({
    map: timber, roughness: 1, roughnessMap: woodSurface,
    bumpMap: woodSurface, bumpScale: 0.0030, vertexColors: true
  });

  function contour(move, segments) {
    const loop = [move];
    let last = move;
    for (const s of segments) {
      for (let j = 1; j <= s[6]; j++) {
        const t = j / s[6], a = 1 - t;
        loop.push([
          a * a * a * last[0] + 3 * a * a * t * s[0] + 3 * a * t * t * s[2] + t * t * t * s[4],
          a * a * a * last[1] + 3 * a * a * t * s[1] + 3 * a * t * t * s[3] + t * t * t * s[5]
        ]);
      }
      last = [s[4], s[5]];
    }
    loop.pop();
    return loop;
  }

  const headOutline = contour([-3.824, -0.781], [
    [-3.824, -0.867, -3.765, -0.926, -3.674, -0.927, 14],
    [-3.294, -0.930, -2.849, -0.892, -2.440, -0.858, 16],
    [-1.710, -0.798, -1.139, -0.719, -0.542, -0.667, 18],
    [-0.124, -0.630, 0.295, -0.643, 0.589, -0.649, 14],
    [0.712, -0.651, 0.813, -0.571, 0.813, -0.451, 12],
    [0.813, -0.163, 0.813, 0.178, 0.813, 0.454, 12],
    [0.813, 0.570, 0.712, 0.652, 0.589, 0.653, 12],
    [0.216, 0.652, -0.127, 0.630, -0.542, 0.669, 14],
    [-1.140, 0.725, -1.725, 0.807, -2.456, 0.868, 18],
    [-2.895, 0.904, -3.310, 0.935, -3.674, 0.935, 16],
    [-3.766, 0.935, -3.824, 0.870, -3.824, 0.784, 14],
    [-3.824, 0.294, -3.824, -0.333, -3.824, -0.781, 18]
  ]);
  const gripOutline = contour([1.528, -0.440], [
    [1.528, -0.546, 1.592, -0.643, 1.702, -0.652, 14],
    [2.089, -0.685, 2.514, -0.768, 2.988, -0.803, 18],
    [3.509, -0.843, 4.091, -0.878, 4.601, -0.856, 18],
    [4.920, -0.842, 5.068, -0.721, 5.132, -0.489, 16],
    [5.188, -0.288, 5.197, 0.223, 5.133, 0.491, 16],
    [5.071, 0.724, 4.930, 0.853, 4.604, 0.864, 16],
    [4.055, 0.883, 3.518, 0.855, 2.984, 0.814, 18],
    [2.465, 0.774, 2.085, 0.692, 1.702, 0.656, 18],
    [1.592, 0.646, 1.528, 0.546, 1.528, 0.450, 14],
    [1.528, 0.208, 1.528, -0.203, 1.528, -0.440, 14]
  ]);

  const headDepth = 0.363, gripDepth = 0.370;
  const bore = { x: 4.375, y: 0.020, opening: 0.255 };
  function woodUV(x, y, z, depth, isHead, amount) {
    const f = z / depth;
    const v = 0.502 + 0.200 * y + 0.074 * f;
    const u = (x + 5.61) / 11.02 + 0.009 * (1 - f);
    if (isHead && x < -3.66) {
      const t = ramp((-3.66 - x) / 0.164) * amount;
      return [u - 0.054 * t * (0.80 + 0.20 * f), v + 0.045 * t * f];
    }
    return [u, v];
  }
  function woodenBlank(outline, depth, fillet, inlayHole, isHead) {
    const n = outline.length;
    const nx = [], ny = [];
    for (let j = 0; j < n; j++) {
      const a = outline[(j + n - 1) % n], b = outline[(j + 1) % n];
      const tx = b[0] - a[0], ty = b[1] - a[1];
      const d = Math.hypot(tx, ty);
      nx.push(-ty / d);
      ny.push(tx / d);
    }
    const sections = [];
    const radiusZ = isHead ? 0.105 : 0.143;
    for (const sign of [-1, 1]) {
      for (let j = 0; j <= 10; j++) {
        const a = (pi / 20) * (sign < 0 ? 10 - j : j);
        const ca = Math.cos(a), sa = Math.sin(a);
        const len = Math.hypot(ca / fillet, sa / radiusZ);
        sections.push([fillet * (1 - ca), sign * (depth - radiusZ * (1 - sa)),
                       ca / (fillet * len), sign * sa / (radiusZ * len)]);
      }
    }
    const p = [], uv = [], norm = [], col = [], ind = [];
    for (let i = 0; i < sections.length; i++) {
      const [inset, z, outward, front] = sections[i];
      for (let j = 0; j < n; j++) {
        const x = outline[j][0] + inset * nx[j];
        const y = outline[j][1] + inset * ny[j];
        p.push(x, y, z);
        uv.push(...woodUV(x, y, z, depth, isHead, outward));
        norm.push(-nx[j] * outward, -ny[j] * outward, front);
        const end = isHead ? Math.max(0, nx[j]) * outward : 0.28 * Math.max(0, -nx[j]) * outward;
        const flank = Math.abs(ny[j]) * outward * outward;
        col.push(1 - 0.048 * end - 0.030 * flank,
                 1 - 0.105 * end - 0.063 * flank,
                 1 - 0.152 * end - 0.098 * flank);
        if (i < sections.length - 1) {
          const a = i * n + j, b = i * n + (j + 1) % n;
          ind.push(a, b, b + n, a, b + n, a + n);
        }
      }
    }
    add(geometry(p, ind, uv, col, norm), wood);

    const shape = new THREE.Shape();
    for (let j = 0; j < n; j++) {
      const x = outline[j][0] + nx[j] * fillet, y = outline[j][1] + ny[j] * fillet;
      if (j === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    if (inlayHole) {
      const opening = new THREE.Path();
      for (let j = 0; j < 72; j++) {
        const a = -tau * j / 72;
        const x = bore.x + bore.opening * Math.cos(a);
        const y = bore.y + bore.opening * Math.sin(a);
        if (j === 0) opening.moveTo(x, y);
        else opening.lineTo(x, y);
      }
      opening.closePath();
      shape.holes.push(opening);
    }
    const planar = new THREE.ShapeGeometry(shape);
    const positions = planar.getAttribute('position');
    for (const sign of [-1, 1]) {
      const fp = [], fuv = [], fc = [], fn = [], fi = [];
      for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i), y = positions.getY(i);
        fp.push(x, y, depth * sign);
        fuv.push(...woodUV(x, y, depth * sign, depth, false, 0));
        fn.push(0, 0, sign);
        fc.push(1, 1, 1);
      }
      const source = planar.index.array;
      for (let i = 0; i < source.length; i += 3) {
        fi.push(source[i], source[i + (sign > 0 ? 1 : 2)], source[i + (sign > 0 ? 2 : 1)]);
      }
      add(geometry(fp, fi, fuv, fc, fn), wood);
    }
    planar.dispose();
  }

  woodenBlank(headOutline, headDepth, 0.108, false, true);
  woodenBlank(gripOutline, gripDepth, 0.140, true, false);

  function drillWall() {
    const profile = [
      [-1, bore.opening, 1], [-0.995, 0.244, 0.98], [-0.979, 0.234, 0.94],
      [-0.953, 0.225, 0.88], [-0.917, 0.218, 0.82], [-0.857, 0.214, 0.76],
      [-0.63, 0.213, 0.71], [-0.25, 0.213, 0.65], [0.25, 0.213, 0.66],
      [0.63, 0.213, 0.73], [0.857, 0.214, 0.81], [0.917, 0.218, 0.86],
      [0.953, 0.225, 0.91], [0.979, 0.234, 0.95], [0.995, 0.244, 0.99], [1, bore.opening, 1]
    ];
    const p = [], uv = [], c = [], inds = [], norms = [];
    for (let j = 0; j < profile.length; j++) {
      const [f, r, shade] = profile[j];
      const z = f * gripDepth;
      const before = profile[Math.max(j - 1, 0)], after = profile[Math.min(j + 1, profile.length - 1)];
      let dr = after[1] - before[1], dz = (after[0] - before[0]) * gripDepth;
      if (j === 0 || j === profile.length - 1) dz = 0;
      const len = Math.hypot(dr, dz);
      dr /= len;
      dz /= len;
      for (let k = 0; k < 72; k++) {
        const t = tau * k / 72, cx = Math.cos(t), sy = Math.sin(t);
        const x = bore.x + r * cx, y = bore.y + r * sy;
        p.push(x, y, z);
        norms.push(-dz * cx, -dz * sy, dr);
        const coords = woodUV(x, y, z, gripDepth, false, 0);
        const fade = ramp((1 - Math.abs(f)) * 6);
        uv.push(coords[0] + fade * (0.020 * cx + 0.024 * z),
                coords[1] + fade * 0.039 * sy);
        const fiber = 1 - fade * (0.025 + 0.095 * noise(3.0 * cx + 4, 8.5 * sy + 22));
        const cut = shade * fiber;
        c.push(cut, cut * (0.89 + 0.11 * shade), cut * (0.77 + 0.23 * shade));
        if (j < profile.length - 1) {
          const a = j * 72 + k, b = j * 72 + (k + 1) % 72;
          inds.push(a, b + 72, b, a, a + 72, b + 72);
        }
      }
    }
    add(geometry(p, inds, uv, c, norms), wood);
  }
  drillWall();

  function segDist(x, y, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    return Math.hypot(x - ax - t * dx, y - ay - t * dy);
  }
  const stampLines = [
    [0.18, 0.23, 0.73, 0.23], [0.73, 0.23, 0.82, 0.34],
    [0.82, 0.34, 0.82, 0.78], [0.82, 0.78, 0.31, 0.78],
    [0.31, 0.78, 0.18, 0.64], [0.18, 0.64, 0.18, 0.23],
    [0.31, 0.36, 0.67, 0.36], [0.35, 0.49, 0.68, 0.49],
    [0.38, 0.61, 0.67, 0.61], [0.48, 0.32, 0.48, 0.68],
    [0.70, 0.78, 0.70, 0.88], [0.23, 0.80, 0.31, 0.80]
  ];
  const ink = texture(64, 64, (u, v, i, j) => {
    let d = 1;
    const spread = 0.040 + 0.011 * (noise(u * 18, v * 20) - 0.5);
    for (const s of stampLines) d = Math.min(d, segDist(u, v, s[0], s[1], s[2], s[3]));
    const pressed = 0.42 + 0.31 * hash(i, j) + 0.24 * noise(u * 25, v * 11);
    const alpha = clamp((spread - d) * 64, 0, 1) * pressed;
    const fleck = 16 * hash(i + 64, j);
    return [78 + fleck, 89 + fleck, 96 + fleck, 181 * alpha];
  });
  const mark = add(new THREE.PlaneGeometry(0.377, 0.354), new THREE.MeshStandardMaterial({
    map: ink, transparent: true, depthWrite: false, roughness: 0.84,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  }));
  mark.position.set(3.905, 0.021, gripDepth + 0.0007);
  mark.rotation.z = -0.064;

  const collarX = x => 0.559 + (x - 0.272) * 1.006;
  const [galvanize, nickelSurface] = texture(256, 256, (u, v, i, j) => {
    const x = 0.26 + 1.26 * u;
    const tooth = hash(i + 736, j);
    const fleck = noise(u * 121 + 18, v * 227 + 2);
    const satin = noise(u * 24, v * 175 + 36);
    const cloud = noise(u * 11, v * 26);
    const scratch = Math.max(0, noise(u * 189 + 41, v * 31 + 1) - 0.79);
    const pressed = ramp(1 - Math.abs(x - 0.472 - 0.006 * Math.cos(tau * v)) / 0.135);
    const hem = ramp(1 - Math.abs(x - 0.307) / 0.045);
    const lip = ramp(1 - Math.abs(x - 1.472) / 0.047);
    const groove = ramp(1 - Math.abs(x - 0.369) / 0.042);
    const shadow = ramp(1 - Math.abs(x - 0.564) / 0.063);
    const glint = 17 * pressed + 13 * hem + 7 * lip - 6 * shadow - 7 * groove;
    const gray = 184 + glint + 18 * (tooth - 0.5) + 17 * (fleck - 0.5) +
      5 * (satin - 0.5) + 10 * (cloud - 0.5) - 31 * scratch;
    return [
      gray - 1.1, gray + 0.5, gray + 2, 255,
      137 + 20 * (tooth - 0.5) + 23 * (fleck - 0.5) + 8 * (satin - 0.5) - 41 * scratch,
      74 - 36 * pressed - 33 * hem - 18 * lip + 9 * (fleck - 0.5) +
        7 * (cloud - 0.5) + 7 * (tooth - 0.5) + 31 * scratch
    ];
  }, true);
  const nickel = new THREE.MeshPhysicalMaterial({
    map: galvanize, metalness: 0.64, roughness: 1, roughnessMap: nickelSurface,
    bumpMap: nickelSurface, bumpScale: 0.00122,
    clearcoat: 0.15, clearcoatRoughness: 0.21, vertexColors: true
  });

  function roundedSection(w, h, r) {
    const result = [];
    for (let q = 0; q < 4; q++) {
      const a = q * pi / 2;
      const sy = q === 0 || q === 3 ? 1 : -1;
      const sz = q === 0 || q === 1 ? 1 : -1;
      for (let k = 0; k <= 12; k++) {
        const t = a + k * pi / 24;
        result.push([sy * (w - r) + r * Math.cos(t), sz * (h - r) + r * Math.sin(t)]);
      }
      const nextY = q === 0 || q === 1 ? -1 : 1;
      const nextZ = q === 0 || q === 3 ? 1 : -1;
      const t = a + pi / 2;
      const y = nextY * (w - r) + r * Math.cos(t);
      const z = nextZ * (h - r) + r * Math.sin(t);
      const last = result[result.length - 1];
      for (let k = 1; k < 29; k++) result.push([mix(last[0], y, k / 29), mix(last[1], z, k / 29)]);
    }
    return result;
  }

  const collarDepthAdd = x => mix(0.023, 0.020, ramp((x - 0.272) / 1.232));
  function ferrule() {
    const profile = [
      [0.272, 0.637, 0.322, 0.126, 0.75],
      [0.272, 0.651, 0.343, 0.133, 0.88],
      [0.280, 0.666, 0.362, 0.143, 1.01],
      [0.293, 0.677, 0.374, 0.151, 1.07],
      [0.309, 0.680, 0.379, 0.155, 1.08],
      [0.326, 0.679, 0.376, 0.152, 1.02],
      [0.347, 0.674, 0.367, 0.149, 0.94],
      [0.362, 0.673, 0.360, 0.150, 0.88],
      [0.378, 0.673, 0.360, 0.151, 0.88],
      [0.393, 0.677, 0.366, 0.153, 0.95],
      [0.408, 0.684, 0.379, 0.156, 1.01],
      [0.427, 0.693, 0.395, 0.160, 1.07],
      [0.451, 0.697, 0.407, 0.164, 1.12],
      [0.475, 0.698, 0.410, 0.165, 1.13],
      [0.499, 0.695, 0.406, 0.163, 1.08],
      [0.522, 0.690, 0.396, 0.161, 1.00],
      [0.546, 0.685, 0.386, 0.159, 0.95],
      [0.570, 0.681, 0.375, 0.157, 0.92],
      [0.602, 0.679, 0.368, 0.157, 0.96],
      [0.661, 0.679, 0.369, 0.158, 1.00],
      [0.770, 0.681, 0.370, 0.159, 1.00],
      [0.947, 0.683, 0.371, 0.159, 1.00],
      [1.120, 0.688, 0.372, 0.160, 1.00],
      [1.288, 0.692, 0.373, 0.163, 1.00],
      [1.406, 0.697, 0.373, 0.167, 1.00],
      [1.458, 0.699, 0.375, 0.169, 1.03],
      [1.482, 0.698, 0.375, 0.168, 1.04],
      [1.498, 0.692, 0.369, 0.166, 0.96],
      [1.504, 0.680, 0.356, 0.160, 0.84],
      [1.504, 0.655, 0.331, 0.146, 0.74]
    ];
    const rings = [profile[0]];
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1], b = profile[i];
      const steps = Math.max(1, Math.ceil((b[0] - a[0]) / 0.024));
      for (let j = 1; j <= steps; j++) rings.push(b.map((v, k) => mix(a[k], v, j / steps)));
    }
    const p = [], uv = [], c = [], ind = [];
    const section = roundedSection(0.68, 0.37, 0.16);
    const n = section.length;
    let length = 0;
    const distances = [0];
    for (let k = 1; k <= n; k++) {
      const a = section[k - 1], b = section[k % n];
      length += Math.hypot(a[0] - b[0], a[1] - b[1]);
      distances.push(length);
    }
    for (let i = 0; i < rings.length; i++) {
      const [x, w, h, r, shade] = rings[i];
      const fullH = h + collarDepthAdd(x);
      const s = roundedSection(w, fullH, r);
      for (let k = 0; k <= n; k++) {
        const q = k % n;
        const y = s[q][0], z = s[q][1];
        const draw = ramp(1 - Math.abs(x - 0.468) / 0.195);
        const dx = draw * (0.013 * Math.sin(5.9 * y + 4.5 * z) + 0.006 * Math.sin(15 * y - 9 * z));
        const crimp = 0.0019 * Math.sin(11 * x + 7 * y + 15 * z);
        const face = ramp((z - 0.23) / 0.14);
        const recess = face * (
          0.020 * ramp(1 - Math.hypot((x - 1.164) / 0.081, (y + 0.226) / 0.073)) +
          0.014 * ramp(1 - Math.hypot((x - 0.430) / 0.114, (y - 0.307) / 0.130))
        );
        p.push(collarX(x + dx), y + crimp * y, z + crimp * z - recess);
        uv.push((x - 0.26) / 1.26, distances[k] / length);
        const side = 1 - 0.046 * Math.abs(y / w) * (1 - Math.abs(z / fullH));
        const tone = shade * side;
        c.push(tone, tone, tone);
        if (i < rings.length - 1 && k < n) {
          const a = i * (n + 1) + k, b = a + n + 1;
          ind.push(a, a + 1, b + 1, a, b + 1, b);
        }
      }
    }
    const g = geometry(p, ind, uv, c);
    joinNormals(g, n, rings.length);
    add(g, nickel);
  }
  ferrule();

  const nailMetal = new THREE.MeshStandardMaterial({ color: 0xd4d7d8, metalness: 0.67, roughness: 0.23 });
  const nailRim = new THREE.MeshStandardMaterial({ color: 0x92979a, metalness: 0.63, roughness: 0.31 });
  const pressDark = new THREE.MeshStandardMaterial({ color: 0x67696a, metalness: 0.60, roughness: 0.37 });
  const nailShape = [[0, 0], [0.83, 0], [1, 0.073], [0.99, 0.17], [0.86, 0.315],
                     [0.57, 0.412], [0.23, 0.451], [0, 0.454]];
  function tack(x, y, z, r, sign, height) {
    const collar = add(new THREE.TorusGeometry(r * 0.92, r * 0.119, 8, 28), nailRim);
    collar.position.set(collarX(x), y, z + sign * collarDepthAdd(x));
    const head = add(new THREE.LatheGeometry(nailShape.map(s =>
      new THREE.Vector2(s[0] * r, s[1] * r * height)), 28), nailMetal);
    head.position.copy(collar.position);
    head.rotation.x = sign * pi / 2;
  }
  tack(1.153, 0.244, 0.374, 0.094, 1, 0.85);
  tack(0.430, 0.307, 0.396, 0.067, 1, 0.45);
  tack(1.156, -0.234, -0.374, 0.068, -1, 0.61);
  tack(0.515, -0.254, -0.389, 0.052, -1, 0.51);

  function punched(x, y, z, r, sx, sy, side, turn) {
    const face = new THREE.Group();
    brush.add(face);
    face.position.set(collarX(x), y, side ? z : z + collarDepthAdd(x) - 0.004);
    if (side) face.rotation.x = side * pi / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.147, 8, 26), nailRim);
    const inset = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 26), pressDark);
    rim.scale.set(sx, sy, 0.62);
    inset.scale.set(sx, sy, 1);
    if (!side) inset.position.z = -0.004;
    rim.rotation.z = turn;
    inset.rotation.z = turn;
    face.add(rim, inset);
  }
  punched(1.164, -0.226, 0.374, 0.048, 1.02, 0.94, 0, 0.12);
  punched(1.297, -0.692, 0.017, 0.041, 0.79, 1.30, 1, -0.34);
  punched(1.296, 0.6925, -0.024, 0.033, 0.93, 1.16, -1, 0.21);

  const [tuftTint, tuftSurface] = texture(256, 128, (u, v, i, j) => {
    const tip = ramp((v - 0.43) / 0.54);
    const warm = 1 - 0.87 * tip - 0.13 * v;
    const drift = u + 0.006 * Math.sin(3.2 * v + 13 * u) +
      0.0027 * Math.sin(6 * v + 37 * u);
    const bundles = noise(drift * 53, v * 1.65 + 41);
    const silk = noise(drift * 192 + 12, v * 2.6);
    const furrow = ramp((0.56 - bundles) / 0.49) * (1 - 0.84 * tip);
    const grain = (22 * (bundles - 0.5) + 20 * (silk - 0.5)) * (1 - 0.77 * tip);
    return [
      240 + 13 * tip + grain - 12 * furrow,
      232 + 16 * tip + grain - 13 * furrow - 4 * warm,
      216 + 24 * tip + grain - 14 * furrow - 6 * warm,
      255, 143 + 49 * (silk - 0.5) - 17 * furrow, 147 + 25 * (bundles - 0.5)
    ];
  }, true);
  const coreMat = new THREE.MeshPhysicalMaterial({
    map: tuftTint, roughness: 1, roughnessMap: tuftSurface,
    bumpMap: tuftSurface, bumpScale: 0.0023,
    sheen: 0.31, sheenColor: 0xf6ebd0, sheenRoughness: 0.76,
    emissive: 0xb9ac91, emissiveIntensity: 0.051
  });

  const signedPower = (x, y) => Math.sign(x) * Math.pow(Math.abs(x), y);
  function lockLane(y, z) {
    const lane = y + 0.016 * Math.sin(12 * y + 4 * z) + 0.023 * z;
    return noise(17 * lane + 28, 2.2 * z + 17);
  }
  function trimmed(y, z) {
    const yy = y * y, zz = z * z;
    return -5.259 + 0.154 * yy * yy * yy + 0.134 * zz * zz * zz + 0.026 * y - 0.039 * z;
  }
  function tuftSection(t, y, z) {
    const bow = Math.sin(pi * t);
    const w = mix(0.798, 0.959, t) + 0.027 * bow;
    const h = 0.256 + 0.106 * smooth(t) + 0.028 * bow;
    const lock = (lockLane(y, z) - 0.48) * 0.073 * (0.35 + 0.65 * bow) * z * z;
    const lift = -0.008 - 0.041 * t * t + 0.028 * t * y - 0.034 * t * y * y;
    return [y * w, z * (h + lock) + lift];
  }
  function makeCore() {
    const rings = [
      [0, 0.982], [0.12, 0.958], [0.26, 0.944], [0.43, 0.937], [0.60, 0.927],
      [0.73, 0.908], [0.82, 0.872], [0.879, 0.806], [0.919, 0.695],
      [0.944, 0.530], [0.961, 0.349], [0.972, 0.157], [0.977, 0.003]
    ];
    const n = 96;
    const p = [], uv = [], ind = [];
    for (let j = 0; j < rings.length; j++) {
      const [t, r] = rings[j];
      for (let k = 0; k <= n; k++) {
        const a = -tau * k / n;
        const y = r * signedPower(Math.cos(a), 0.64);
        const z = r * signedPower(Math.sin(a), 0.65);
        const yz = tuftSection(t, y, z);
        const ripple = t * t * 0.019 * (noise((k % n) * 0.31 + 7, 3) - 0.5);
        p.push(mix(-3.684, trimmed(y, z) + 0.046, t) + ripple, yz[0], yz[1]);
        uv.push(k / n, t);
        if (j < rings.length - 1 && k < n) {
          const b = j * (n + 1) + k, d = b + n + 1;
          ind.push(b, b + 1, d + 1, b, d + 1, d);
        }
      }
    }
    const g = geometry(p, ind, uv);
    joinNormals(g, n, rings.length);
    add(g, coreMat);
  }
  makeCore();

  function makeFibers() {
    const p = [], n = [], c = [], idx = [];
    const fiberMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true, roughness: 0.55, specularIntensity: 0.64,
      sheen: 0.46, sheenColor: 0xfff0d7, sheenRoughness: 0.67,
      emissive: 0xc5b99d, emissiveIntensity: 0.096
    });
    const cream = new THREE.Color(0xfbf3dd);
    const straw = new THREE.Color(0xc8a86c);
    const pallid = new THREE.Color(0xfffcf5);
    const shades = new THREE.Color();
    const tValues = [0, 0.23, 0.47, 0.70, 0.86, 0.952, 1];
    const sides = 5, count = 5250;
    const path = [], ringCos = [], ringSin = [];
    for (let h = 0; h < count; h++) {
      const fly = h >= count - 52;
      const ribbon = h < 820;
      const theta = tau * rng();
      const rr = h < 2930 || fly ? 0.941 + 0.092 * rng() : Math.sqrt(rng()) * 1.014;
      const yy = signedPower(Math.cos(theta), 0.64) * rr;
      const zz = signedPower(Math.sin(theta), 0.65) * rr;
      const bundle = lockLane(yy, zz);
      const bend = noise(yy * 12 + 47, zz * 4.5 + 15) - 0.5;
      const lockZ = noise(yy * 14 + 21, zz * 5 + 32) - 0.5;
      const stray = rng();
      const spanY = 0.176 * bend + (rng() - 0.5) * 0.049 +
        (fly ? Math.sign(yy) * rng() * (0.18 + 0.16 * stray) : 0);
      const spanZ = 0.171 * lockZ + (rng() - 0.5) * 0.097 +
        (fly ? (rng() - 0.62) * 0.71 : 0);
      const bowY = 0.085 * bend + (rng() - 0.5) * 0.023;
      const bowZ = 0.068 * (bundle - 0.5) + (rng() - 0.5) * 0.031;
      const endNoise = rng() + rng() - 1;
      const cut = trimmed(yy, zz) + (bundle - 0.5) * 0.084 +
        endNoise * (fly ? 0.17 : 0.064) - (fly ? 0.055 + 0.27 * stray * stray : 0);
      const start = -3.684 + 0.055 * (rng() - 0.5);
      const diameter = rng();
      const thick = fly ? mix(0.0021, 0.0039, diameter) :
        ribbon ? mix(0.0064, 0.0106, diameter) : mix(0.0026, 0.0061, diameter * diameter);
      const pigment = rng();
      const lit = 0.94 + 0.09 * rng();
      const phase = tau * rng();
      const shadeLock = 1 - bundle;
      const gold = 0.018 + 0.64 * shadeLock * shadeLock * shadeLock + 0.19 * pigment * pigment +
        0.27 * ramp((pigment - 0.92) / 0.08);
      for (let k = 0; k < sides; k++) {
        const a = phase + tau * k / sides;
        ringCos[k] = Math.cos(a);
        ringSin[k] = Math.sin(a);
      }
      for (let j = 0; j < tValues.length; j++) {
        const t = tValues[j];
        const spread = t * t * (1.45 - 0.45 * t);
        const yz = tuftSection(t, yy + spanY * spread, zz + spanZ * spread);
        const bow = Math.sin(pi * t);
        path[j * 3] = mix(start, cut, t);
        path[j * 3 + 1] = yz[0] + bow * bowY;
        path[j * 3 + 2] = yz[1] + bow * bowZ - 0.020 * stray * t * t;
      }
      const first = p.length / 3;
      for (let j = 0; j < tValues.length; j++) {
        const t = tValues[j];
        const q = j * 3;
        const previous = Math.max(0, j - 1) * 3;
        const next = Math.min(tValues.length - 1, j + 1) * 3;
        const dx = path[next] - path[previous];
        const dy = path[next + 1] - path[previous + 1];
        const dz = path[next + 2] - path[previous + 2];
        const length = Math.hypot(dx, dy, dz);
        const tx = dx / length, ty = dy / length, tz = dz / length;
        const across = Math.hypot(tx, ty);
        const ax = ty / across, ay = -tx / across;
        const bx = -tz * ay, by = tz * ax, bz = -across;
        const rad = thick * (j === 6 ? 0.20 : j === 5 ? (fly ? 0.52 : 0.78) : j === 4 ? 0.92 : 1);
        const tip = ramp((t - 0.56) / 0.44);
        shades.copy(cream).lerp(straw, gold * (1 - 0.20 * t - 0.60 * tip));
        shades.lerp(pallid, 0.11 * t + 0.59 * tip + (fly ? 0.13 * t : 0));
        const rootTone = 0.89 + 0.11 * ramp(t * 3.2);
        const lockTone = 1 - 0.14 * ramp((0.54 - bundle) / 0.44) * (1 - tip);
        shades.multiplyScalar(mix(lit, 0.98 + 0.04 * pigment, tip) * rootTone * lockTone);
        const edge = j === 6 ? 0.55 : j === 5 ? 0.10 : 0;
        const normLen = Math.sqrt(1 + edge * edge);
        for (let k = 0; k < sides; k++) {
          const co = ringCos[k], si = ringSin[k];
          const ux = ax * co + bx * si, uy = ay * co + by * si, uz = bz * si;
          p.push(path[q] + rad * ux, path[q + 1] + rad * uy, path[q + 2] + rad * uz);
          n.push((ux + tx * edge) / normLen, (uy + ty * edge) / normLen, (uz + tz * edge) / normLen);
          c.push(shades.r, shades.g, shades.b);
          if (j < tValues.length - 1) {
            const v = first + j * sides + k;
            const w = first + j * sides + (k + 1) % sides;
            idx.push(v, w, w + sides, v, w + sides, v + sides);
          }
        }
        if (j === tValues.length - 1) {
          const b = first + j * sides;
          for (let k = 1; k < sides - 1; k++) idx.push(b, b + k, b + k + 1);
        }
      }
    }
    add(geometry(p, idx, null, c, n), fiberMat);
  }
  makeFibers();

  return root;
}