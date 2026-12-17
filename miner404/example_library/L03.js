export default function generate(THREE) {
  const root = new THREE.Group();
  root.name = "Navy velvet and walnut loveseat";
  const unit = 0.418;
  const origin = [-0.008, 0.667, -0.035];

  const wood = [];
  for (let i = 0; i < 4; i++) {
    const tex = woodTexture(THREE, i);
    wood.push(new THREE.MeshPhysicalMaterial({
      map: tex.color, bumpMap: tex.finish, roughnessMap: tex.finish,
      roughness: 0.53, bumpScale: 0.00012, metalness: 0,
      specularIntensity: 0.70, clearcoat: 0.28, clearcoatRoughness: 0.34,
      vertexColors: true
    }));
  }
  const armWood = [1, 3].map(i => {
    const m = wood[i].clone();
    m.roughness = 0.445;
    m.clearcoat = 0.38;
    m.clearcoatRoughness = 0.255;
    m.bumpScale = 0.000085;
    return m;
  });
  const velvet = velvetTexture(THREE);
  const cloth = new THREE.MeshPhysicalMaterial({
    map: velvet.color, bumpMap: velvet.finish, roughnessMap: velvet.finish,
    bumpScale: 0.00020, roughness: 0.96, metalness: 0, specularIntensity: 0.24,
    sheen: 0.94, sheenColor: new THREE.Color(0x546f94), sheenRoughness: 0.69,
    sheenRoughnessMap: velvet.finish, vertexColors: true
  });
  const seam = new THREE.MeshPhysicalMaterial({
    color: 0x203858, roughness: 0.95, specularIntensity: 0.18,
    sheen: 0.49, sheenColor: new THREE.Color(0x405a7d), sheenRoughness: 0.82
  });
  const edgeSeam = seam.clone();
  edgeSeam.color.setHex(0x1a304f);
  const bottomSeam = seam.clone();
  bottomSeam.color.setHex(0x142641);
  bottomSeam.sheen = 0.33;
  const thread = seam.clone();
  thread.color.setHex(0x29435f);
  thread.sheen = 0.33;
  const decking = new THREE.MeshStandardMaterial({color: 0x22252c, roughness: 0.99});
  const glide = new THREE.MeshStandardMaterial({color: 0x30251e, roughness: 0.86});

  function locate(obj, parent, x, y, z) {
    const o = parent === root ? origin : [0, 0, 0];
    obj.position.set((x - o[0]) * unit, (y - o[1]) * unit, (z - o[2]) * unit);
    parent.add(obj);
    return obj;
  }
  function put(parent, geo, mat, name, x = 0, y = 0, z = 0) {
    geo.scale(unit, unit, unit);
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = true;
    m.receiveShadow = true;
    return locate(m, parent, x, y, z);
  }
  function group(name, x, y, z) {
    const g = new THREE.Group();
    g.name = name;
    return locate(g, root, x, y, z);
  }
  function sew(parent, form, axis, level, r, mat, name, sink, stitch = false) {
    const path = loopPath(THREE, form, axis, level, sink);
    const mesh = put(parent, new THREE.TubeGeometry(path, 300, r, 6, true), mat, name);
    mesh.castShadow = false;
    if (stitch) {
      const row = stitchRow(THREE, path, form.half, axis, r);
      put(parent, row, thread, "Fine tonal lockstitch at the panel turn").castShadow = false;
    }
  }

  function board(name, d, rad, pos, axis, cut, shape, grid, polished = false) {
    const form = roundedForm(d, rad, shape);
    const a = (axis + 1) % 3, b = (axis + 2) % 3;
    const strip = axis === 0 ? 0 : axis === 2 ? 1 : 2;
    function uv(p, k, sign) {
      const along = p[axis] / d[axis] + 0.5;
      const u = p[a] / d[a] + 0.5;
      const v = p[b] / d[b] + 0.5;
      if (k === axis && !polished) return [0.12 + 0.24 * cut[0] + 0.63 * u, 0.15 + 0.66 * v];
      if (polished && k === axis) {
        return [clamp(cut[0] + cut[1] * along, 0.005, 0.995), 0.45 + 0.40 * v];
      }
      const perimeter = k === a ? (sign > 0 ? 1 + v : 4 - v) : (sign > 0 ? 3 - u : u);
      const slice = 0.50 + 0.25 * (cut[2] - 0.5) +
        (0.63 + cut[3] * 0.28) * (perimeter * 0.25 - 0.625);
      return [clamp(cut[0] + cut[1] * along, 0.003, 0.997), clamp(slice, 0.045, 0.955)];
    }
    function tone(p) {
      const along = clamp(p[axis] / d[axis] + 0.5, 0, 1);
      let value = 0.991 + 0.040 * Math.sin(cut[2] * 15 + p[axis] * 2.6);
      if (axis === 1) value *= 0.85 + 0.18 * smooth(along);
      else if (!polished) value *= 0.964 + 0.052 * ramp(p[1], -d[1] / 2, d[1] / 2);
      if (polished) {
        const lower = ramp(-p[1], 0.001, 0.061);
        value *= 0.973 + 0.071 * bell((along - 0.71) * 2.95) - 0.16 * lower;
      }
      return [value * 1.011, value, value * 0.986];
    }
    return put(root, surface(THREE, form, grid, uv, tone, polished ? -1 : axis),
      polished ? armWood[0] : [wood[strip], wood[3]], name, ...pos);
  }

  board("Long-grain solid walnut front apron", [2.148, 0.128, 0.083], [0.010, 0.0058, 0.0068],
    [0, 0.381, 0.419], 0, [0.012, 0.966, 0.20, 0.55], null, [30, 5, 4]);
  board("Walnut rear apron", [2.151, 0.118, 0.080], [0.010, 0.006, 0.006],
    [0, 0.376, -0.424], 0, [0.097, 0.864, 0.055, 0.44], null, [24, 4, 3]);
  for (const s of [-1, 1]) {
    board(s < 0 ? "Left side apron" : "Right side apron", [0.079, 0.126, 0.877],
      [0.006, 0.0058, 0.008], [s * 1.065, 0.380, -0.003], 2,
      [0.19 + s * 0.13, 0.69, 0.49 - s * 0.105, 0.41], null, [3, 5, 21]);
  }

  function upright(s, rear) {
    const high = rear ? (s > 0 ? 1.105 : 1.027) : (s < 0 ? 0.954 : 0.447);
    const x = s * 1.065, z = rear ? -0.425 : 0.419;
    const d = [rear ? (s > 0 ? 0.100 : 0.084) : 0.082, high - 0.006, rear ? 0.091 : 0.086];
    function shape(p) {
      const y = p[1] + high / 2 + 0.003;
      const t = clamp(y / 0.348, 0, 1);
      const u = clamp((y - 0.411) / (high - 0.411), 0, 1);
      const tip = rear ? 0.63 : 0.65;
      const rake = rear ? (s > 0 ? 0.022 : 0.029) : 0.008;
      const thinning = s < 0 && !rear ? 0.14 * u : 0.018 * u;
      p[0] = p[0] * (tip + (1 - tip) * t - thinning) +
        s * (0.003 * (1 - t) + (rear ? 0.008 : 0.016) * u);
      p[2] = p[2] * (0.663 + 0.337 * t - 0.050 * u) +
        (rear ? -0.011 * (1 - t) - rake * u : 0.005 * (1 - t) - rake * u);
      return p;
    }
    board((rear ? "Rear " : "Front ") + (s < 0 ? "left tapered upright" : "right tapered upright"),
      d, [0.0044, 0.0054, 0.0048], [x, high / 2 + 0.003, z],
      1, [0.16 + 0.15 * s + (rear ? 0.085 : 0), 0.68, rear ? 0.30 : 0.64, 0.24],
      shape, [5, 22, 4]);
    const g = roundedForm([d[0] * 0.59, 0.007, d[2] * 0.61], [0.004, 0.002, 0.004]);
    put(root, surface(THREE, g, [2, 1, 2]), glide, "Recessed foot glide",
      x + s * 0.003, 0.004, z + (rear ? -0.011 : 0.005));
  }
  upright(-1, false);
  upright(1, false);
  upright(-1, true);
  upright(1, true);

  const support = roundedForm([2.112, 0.043, 0.851], [0.021, 0.009, 0.021]);
  put(root, surface(THREE, support, [8, 3, 5]), decking, "Inset dark upholstered suspension deck", 0, 0.426, 0.002);

  // The cantilever is carved as one piece, rather than a slab with a square end.
  // Its root thickens underneath and meets the inside face of the rear upright.
  const armD = [0.223, 0.142, 0.665];
  const carveArm = p => {
    const X = p[0] * 2 / armD[0];
    const u = 0.5 + p[1] / armD[1];
    const t = clamp(0.5 + p[2] / armD[2], 0, 1);
    const heel = 1 - ramp(t, 0.10, 0.56);
    const palm = bell((t - 0.54) * 3.35);
    const nose = ramp(t, 0.67, 1);
    const shoulder = ramp(X, -0.05, 0.93) * heel;
    const top = 0.036 + 0.0015 * palm - 0.0015 * nose - 0.0020 * X * X;
    const bottom = -0.042 - 0.017 * heel - 0.006 * shoulder +
      0.002 * nose + 0.0015 * X * X * (0.4 + 0.6 * nose);
    p[0] = p[0] * (0.93 + 0.07 * palm - 0.045 * nose) +
      0.004 * heel - 0.017 * t * t - 0.009 * palm - 0.009 * shoulder * u;
    const joint = bell((p[2] - 0.237) * 310);
    p[1] = mix(bottom, top, u) - 0.0009 * joint * ramp(u, 0.48, 1);
    p[2] -= 0.012 * nose * X + 0.005 * nose * X * X;
    return p;
  };
  board("Carved walnut arm with an elongated rounded handrest",
    armD, [0.041, 0.023, 0.075], [1.012, 1.050, -0.163],
    2, [0.082, 0.812, 0.32, 0.48], carveArm, [20, 13, 41], true);
  const carvedArmForm = roundedForm(armD, [0.041, 0.023, 0.075], carveArm);
  const armJointPath = loopPath(THREE, carvedArmForm, 2, 0.237, -0.00015);
  put(root, new THREE.TubeGeometry(armJointPath, 96, 0.00165, 5, true),
    new THREE.MeshStandardMaterial({color: 0x5f3827, roughness: 0.53}),
    "Fine transverse joint behind the rounded wooden hand end",
    1.012, 1.050, -0.163);

  function upholstery(parent, name, form, grid, seed, gain, uvScale, cut, hand = 0) {
    function uv(p, k, s, a, b) {
      return [
        p[k === 0 ? b : a] * uvScale + 0.254 * k + seed * 0.71,
        p[k === 0 ? a : b] * uvScale * 1.18 + 0.32 * s + seed * 0.47
      ];
    }
    function tint(p) {
      const x = p[0], y = p[1], z = p[2], ax = Math.abs(x), az = Math.abs(z);
      const nap = clouds(5.2 * x + 2.7 * seed, 5.2 * y + 3.2 * z + seed, 6.1 * z - 1.4 * y);
      const tips = clouds(27.5 * x + 2.4 * y + 1.9 * seed, 22.3 * y - 3.0 * z, 27.1 * z + 6.7);
      const drift = clouds(8.9 * x + seed, 7.4 * y + 2.9 * z, 8.6 * z + 1.7);
      const swipe = Math.sin(17.3 * x + 15.4 * z + 3.4 * seed) * (0.28 + 1.05 * drift);
      const streaks = clouds(18.9 * x + 6.2 * y + swipe + seed,
        5.6 * y + x * 2.1, 17.4 * z - 6.3 * y + 4.1 + swipe * 0.57);
      const wash = clouds(x * 8.7 + z * 2.6 + seed, 10.1 * z - 4.8 * x + 3.4, y * 3 + 0.76);
      const pile = 0.73 * streaks + 0.10 * tips + 0.17 * drift;
      const stain = ramp(pile, 0.53, 0.79);
      const fold = p[3] || 0;
      const stitched = p[4] || 0;
      let value = 1 + 0.161 * (nap - 0.5) + 0.064 * (tips - 0.5);
      let lift = 0;
      if (cut === "seat") {
        const crown = ramp(y, 0.059, 0.164);
        const under = ramp(-y, 0.081, 0.146);
        const rear = ramp(-z, 0.17, 0.42);
        const inner = bell((x * hand - 0.521) * 22);
        const breadth = bell((x + hand * 0.063) * 1.83) * bell((z - 0.082) * 2.13);
        const roll = bell((y - 0.109) * 19.1) * (0.47 + 0.53 * bell(x * 2.1));
        const topStain = ramp(0.79 * wash + 0.21 * tips, 0.55, 0.83);
        const side = ramp(ax, 0.419, 0.526);
        const outer = ramp(-x * hand, 0.389, 0.525);
        const droop = y + 0.052 * Math.sin(z * 14 + seed);
        const marks = clouds(14.1 * x - 5.9 * droop + seed + 0.9 * drift,
          6.4 * droop + z * 1.7, 13.9 * z + 7.3 * droop + 1.9);
        const skirtNap = ramp(0.53 * pile + 0.47 * marks, 0.49, 0.76);
        const corner = ramp(z, 0.16, 0.41) * outer;
        const drag = clouds((z + 0.18 * y * y) * 36 + y * (13 + 8 * drift) + seed,
          4.4 * y + x * 32, drift * 2.1 + 6);
        const trace = ramp(drag, 0.57, 0.82) - 0.56 * ramp(1 - drag, 0.56, 0.82);
        lift = crown * (0.365 + 0.38 * breadth - 0.31 * rear);
        value += lift + 0.077 * roll - 0.094 * under - 0.132 * inner;
        value -= mix((0.44 + 0.235 * outer + 0.088 * corner) * skirtNap, 0.28 * topStain, crown);
        value -= (1 - crown) * outer * 0.29 * trace;
        value += clamp(fold * (14 + 8 * side), -0.21, 0.105);
        value += side * 0.10 * (drift - 0.53);
      } else if (cut === "pillow") {
        const face = ramp(z, 0.009, 0.175);
        const down = bell((y + 0.295) * 7.8);
        const up = bell((y - 0.303) * 13.5);
        const inner = bell((x * hand - 0.508) * 16);
        const breadth = bell((x + 0.068 * hand) * 1.93) * bell((y - 0.071) * 3.50);
        const side = ramp(ax, 0.373, 0.528);
        const bruising = clouds(11.9 * x - 2.2 * y + seed,
          5.6 * y + 0.8 * drift, 7.7 * z + x * 3.4);
        const gusset = side * bell((z + 0.012) * 11.6);
        const brush = ramp(0.82 * bruising + 0.18 * pile, 0.55, 0.78);
        lift = 0.287 * breadth * face + 0.077 * up;
        value += lift - 0.226 * down - 0.156 * inner * (0.40 + 0.60 * face);
        value -= (0.245 + 0.118 * down + 0.089 * side) * stain;
        value += 0.104 * (bruising - 0.49) * (0.4 + 0.6 * face) - 0.162 * face * brush;
        value += gusset * (0.038 + 0.18 * (streaks - 0.5));
        value += clamp(fold * (19 + 6 * down), -0.29, 0.15);
      } else if (cut === "arm") {
        const rim = ramp(y, 0.129, 0.235);
        const edge = bell((az - 0.40) * 20);
        const foot = bell((y + 0.198) * 8.0);
        const inside = ramp(x, -0.025, 0.048);
        lift = 0.263 * rim;
        value += lift - 0.19 * foot - 0.051 * edge;
        value -= (0.47 + 0.10 * inside - 0.27 * rim) * stain;
        value += clamp(fold * 18, -0.19, 0.11);
      } else {
        const foot = bell((y + 0.274) * 9.5);
        const top = ramp(y, 0.205, 0.31);
        const insideRight = ramp(x, 0.71, 0.997) * ramp(z, -0.052, 0.063);
        value += 0.10 * top - 0.14 * foot - 0.23 * stain;
        value -= insideRight * (0.44 + 0.105 * ramp(y, -0.18, 0.18));
      }
      const light = gain * clamp(value - stitched, 0.35, 1.72);
      const migration = 0.042 * (nap - 0.5) + 0.027 * lift;
      return [light * (1.007 + migration), light, light * (1 - migration)];
    }
    return put(parent, surface(THREE, form, grid, uv, tint), cloth, name);
  }

  const back = group("Full upholstered back, set behind the open walnut arm", -0.005, 0.781, -0.428);
  back.rotation.x = -0.238;
  const backForm = roundedForm([2.126, 0.640, 0.141], [0.045, 0.039, 0.035], p => {
    const x = p[0] / 1.063, y = p[1] / 0.320;
    const front = ramp(p[2], -0.044, 0.068);
    const right = ramp(x, 0.73, 0.99);
    const mid = 1 - y * y;
    p[0] -= right * (0.010 + 0.019 * mid + front * (0.021 + 0.019 * mid));
    p[0] *= 1 - 0.008 * y;
    p[2] += Math.sign(p[2]) * 0.016 * (1 - x * x) * mid;
    p[2] -= right * front * (0.018 + 0.029 * mid);
    p[1] += 0.007 * (1 - x * x);
    p[1] -= 0.023 * right * ramp(y, 0.33, 1);
    p[4] = 0.072 * bell((p[2] + 0.052) * 142) * ramp(Math.max(Math.abs(x), Math.abs(y)), 0.73, 1);
    return p;
  });
  upholstery(back, "Continuous velvet inside and outside back", backForm, [35, 18, 7],
    2.2, 0.925, 1.42, "back");
  sew(back, backForm, 2, -0.051, 0.00164, edgeSeam, "Turned outside-back seam", 0.00035);

  const leftArm = group("Upholstered left arm between visible walnut uprights", -1.033, 0.827, -0.007);
  const armPleats = [
    [-0.71, 0.11, 0.38, 0.057, 0.0035, 0.11],
    [-0.27, -0.06, 0.47, 0.054, 0.0048, -0.16],
    [0.16, 0.17, 0.28, 0.047, 0.0037, 0.11],
    [0.66, -0.08, 0.62, 0.066, 0.0052, -0.38],
    [0.84, -0.14, 0.35, 0.032, 0.0030, 0.27]
  ];
  const armForm = roundedForm([0.159, 0.488, 0.878], [0.034, 0.034, 0.052], p => {
    const x = p[0] / 0.0795, y = p[1] / 0.244, z = p[2] / 0.439;
    const fold = pleats(z, 1 + y, armPleats);
    const edge = bell((p[0] - 0.049) * 140) * ramp(Math.max(Math.abs(z), Math.abs(y)), 0.74, 0.98);
    const frontPost = ramp(z, 0.73, 0.99) * bell((y - 0.46) * 2.5);
    p[0] -= 0.038 * y;
    p[0] += 0.017 * (1 - y * y) * (1 - z * z);
    p[0] += x * fold * (0.75 + 0.25 * x) + 0.008 * frontPost;
    p[0] += 0.007 * x * bell((y - 0.83) * 10) * (1 - z * z);
    p[1] += 0.012 * (1 - z * z) * ramp(y, 0.35, 1) - 0.014 * z - 0.0018 * y * edge;
    p[2] -= 0.046 * Math.max(0, -y) + 0.004 * frontPost;
    p[2] += 0.008 * ramp(y, 0.49, 1) * ramp(z, 0.39, 1) - 0.0017 * z * edge;
    p[3] = fold * Math.abs(x);
    p[4] = 0.123 * edge;
    return p;
  });
  upholstery(leftArm, "Velvet side panel with a rolled upper cap", armForm, [13, 24, 36],
    3.6, 0.973, 1.59, "arm");
  sew(leftArm, armForm, 0, 0.049, 0.00187, edgeSeam, "Inset inside arm seam", 0.00027);

  const frontFolds = [
    [
      [-0.84, 0.12, 0.88, 0.035, 0.0045, -0.12], [-0.71, 0.15, 0.65, 0.048, 0.0042, -0.18],
      [-0.49, 0.07, 0.77, 0.046, 0.0031, 0.08], [-0.16, -0.10, 1.14, 0.062, 0.0029, 0.06],
      [0.26, 0.09, 0.81, 0.053, 0.0034, 0.15], [0.77, -0.08, 0.65, 0.038, 0.0037, -0.11]
    ],
    [
      [-0.81, 0.13, 0.67, 0.036, 0.0025, 0.13], [-0.57, -0.04, 0.76, 0.051, 0.0039, 0.14],
      [-0.40, 0.10, 0.57, 0.044, 0.0025, -0.04], [0.09, 0.08, 0.81, 0.062, 0.0029, 0.18],
      [0.39, -0.12, 0.69, 0.051, 0.0033, 0.04], [0.74, -0.17, 0.58, 0.055, 0.0034, -0.14]
    ]
  ];
  const sideFolds = [
    [-0.89, 0.10, 0.70, 0.055, 0.0044, 0.14],
    [-0.65, 0.19, 0.82, 0.066, 0.0044, 0.22],
    [-0.39, 0.22, 1.01, 0.064, 0.0059, 0.13],
    [-0.21, 0.13, 0.65, 0.052, 0.0053, 0.17],
    [0.10, 0.10, 0.88, 0.069, 0.0041, 0.25],
    [0.45, 0.06, 0.79, 0.055, 0.0054, 0.14],
    [0.64, 0.04, 0.55, 0.027, 0.0030, 0.22],
    [0.82, -0.11, 0.71, 0.049, 0.0045, -0.21]
  ];

  for (let i = 0; i < 2; i++) {
    const sign = 2 * i - 1;
    const seat = group(i === 0 ? "Left loose seat cushion" : "Right loose seat cushion",
      i === 0 ? -0.530 : 0.535, 0.590 + 0.004 * i, 0.041 + 0.006 * i);
    seat.rotation.y = i === 0 ? 0.002 : -0.003;
    const d = [1.056 + 0.009 * i, 0.309 + 0.009 * i, 0.882 + 0.004 * i];
    const join = 0.106 + 0.004 * i;
    const hem = -0.136 - 0.003 * i;
    const f = roundedForm(d, [0.082 + 0.006 * i, 0.073 + 0.003 * i, 0.085 + 0.005 * i], p => {
      const x = 2 * p[0] / d[0], y = 2 * p[1] / d[1], z = 2 * p[2] / d[2];
      const xf = 1 - x * x, zf = 1 - z * z;
      const top = ramp(y, -0.12, 1);
      const bottom = ramp(-y, 0.16, 1);
      const crown = xf * zf * (0.036 + 0.006 * bell((z - 0.19) * 2.8));
      const impression = 0.008 * bell((x + 0.20 - i * 0.30) * 2.54) * bell((z + 0.34) * 2.37);
      const side = ramp(Math.max(Math.abs(x), Math.abs(z)), 0.71, 0.995);
      const lip = bell((p[1] - join) * 134) * side;
      const foot = bell((p[1] - hem) * 142) * side;
      p[1] += 0.0088 * z + top * (crown - impression);
      p[1] += 0.0025 * top * xf * bell((z - 0.72) * 4.25);
      p[1] -= 0.0035 * bottom * xf * zf;
      const boxing = bell((y + 0.075) * 1.39);
      const inner = ramp(-x * sign, 0.77, 1);
      const xBelly = 0.012 * boxing * zf * (1 - 0.79 * inner);
      p[0] += x * (xBelly - 0.0036 * top - 0.0083 * bottom * zf -
        0.0023 * lip - 0.0015 * foot - inner * (0.0028 + 0.0025 * ramp(z, 0.24, 1)));
      p[2] += z * (0.012 * boxing * xf - 0.0035 * bottom - 0.002 * top - 0.0026 * lip - 0.0015 * foot);
      const visFront = ramp(z, 0.54, 0.995);
      const visSide = ramp(x * sign, 0.66, 0.996);
      const foreFold = pleats(x, y + 0.98, frontFolds[i]) * visFront;
      const sideFold = pleats(z + 0.09 * (1 - i), y + 0.96, sideFolds) *
        visSide * (i === 0 ? 0.74 : 1.09);
      const shoulder = ramp(y, 0.25, 0.85);
      const sweep = pleats(z - 0.069 + 0.049 * y, 1.02 - y, sideFolds) * shoulder * visSide * 0.74;
      p[2] += foreFold;
      p[0] += sign * (sideFold + sweep);
      p[1] += 0.0011 * top * xf * Math.sin(z * 7.8 + x * 3.4 + i * 1.22);
      p[1] += 0.31 * sweep * shoulder;
      p[3] = foreFold + 1.03 * sideFold + sweep;
      p[4] = 0.126 * lip + 0.088 * foot;
      return p;
    });
    upholstery(seat, "Soft velvet crown, rolled corner and deep seat boxing", f, [48, 25, 43],
      0.51 + i * 1.31, 1.047, 1.38, "seat", -sign);
    sew(seat, f, 1, join, 0.00205, seam, "Fine turned upper boxing seam", 0.00036, true);
    sew(seat, f, 1, hem, 0.00143, bottomSeam, "Tucked lower boxing seam", 0.00039);
  }

  const pillowLow = [
    [
      [-0.92, 0.15, 0.31, 0.030, 0.0092, 0.19], [-0.74, 0.16, 0.44, 0.041, 0.0078, 0.23],
      [-0.49, 0.10, 0.62, 0.044, 0.0083, 0.13], [-0.28, -0.09, 0.74, 0.042, 0.0144, 0.12],
      [-0.18, -0.12, 0.40, 0.025, 0.0071, 0.23], [0.043, 0.06, 0.57, 0.039, 0.0129, -0.12],
      [0.26, -0.09, 0.40, 0.035, 0.0078, -0.20], [0.47, -0.11, 0.46, 0.046, 0.0108, -0.24],
      [0.73, -0.18, 0.35, 0.049, 0.0091, -0.18], [0.91, -0.22, 0.32, 0.034, 0.0079, -0.14]
    ],
    [
      [-0.91, 0.22, 0.35, 0.030, 0.0081, 0.04], [-0.71, 0.10, 0.37, 0.041, 0.0084, 0.12],
      [-0.60, 0.11, 0.58, 0.040, 0.0103, 0.13], [-0.39, -0.05, 0.42, 0.038, 0.0083, 0.16],
      [-0.18, 0.05, 0.79, 0.048, 0.0159, 0.07], [-0.066, 0.06, 0.50, 0.035, 0.0104, -0.02],
      [0.12, -0.08, 0.63, 0.048, 0.0132, -0.12], [0.32, 0.02, 0.48, 0.036, 0.0085, -0.19],
      [0.49, -0.12, 0.43, 0.041, 0.0127, -0.15], [0.58, -0.06, 0.29, 0.032, 0.0080, -0.12],
      [0.78, -0.14, 0.48, 0.039, 0.0096, -0.18], [0.92, -0.22, 0.35, 0.035, 0.0091, -0.07]
    ]
  ];
  const pillowHigh = [
    [
      [-0.92, 0.24, 0.38, 0.044, 0.0075, 0.18], [-0.62, 0.09, 0.26, 0.041, 0.0049, -0.10],
      [-0.27, -0.19, 0.28, 0.036, 0.0066, 0.15], [0.03, -0.36, 0.37, 0.035, 0.0084, -0.16],
      [0.18, -0.41, 0.31, 0.029, 0.0066, -0.13], [0.31, -0.32, 0.25, 0.026, 0.0055, -0.11],
      [0.71, -0.24, 0.23, 0.031, 0.0063, 0.09], [0.86, -0.20, 0.40, 0.044, 0.0090, -0.03]
    ],
    [
      [-0.90, 0.16, 0.35, 0.036, 0.0084, 0.14], [-0.70, 0.18, 0.24, 0.038, 0.0054, -0.15],
      [-0.31, -0.24, 0.33, 0.037, 0.0080, -0.24], [-0.21, -0.25, 0.43, 0.036, 0.0087, -0.17],
      [0.15, -0.27, 0.32, 0.030, 0.0079, -0.17], [0.31, -0.21, 0.23, 0.039, 0.0066, -0.05],
      [0.73, -0.18, 0.24, 0.036, 0.0059, 0.06], [0.92, -0.28, 0.36, 0.042, 0.0094, -0.12]
    ]
  ];
  const pillowEnd = [
    [-0.82, 0.21, 0.35, 0.071, 0.0064, 0.10], [-0.59, 0.20, 0.45, 0.062, 0.0069, 0.16],
    [-0.16, -0.03, 0.22, 0.070, 0.0038, 0.16], [0.65, -0.21, 0.25, 0.062, 0.0058, -0.15],
    [0.86, -0.21, 0.36, 0.068, 0.0077, -0.15]
  ];
  for (let i = 0; i < 2; i++) {
    const hand = 2 * i - 1;
    const pillow = group(i === 0 ? "Left loose back cushion" : "Right loose back cushion",
      i === 0 ? -0.525 : 0.522, 0.989 - 0.007 * i, -0.326 + 0.012 * i);
    pillow.rotation.x = -0.470 - i * 0.032;
    pillow.rotation.y = i === 0 ? -0.020 : 0.024;
    pillow.rotation.z = i === 0 ? -0.026 : -0.036;
    const d = [1.057 + 0.016 * i, 0.658 + 0.008 * i, 0.308 + 0.023 * i];
    const join = 0.078 + i * 0.011;
    const backJoin = -0.091 - i * 0.011;
    const topGathers = [];
    for (let j = 0; j < 15; j++) {
      topGathers.push([
        -0.88 + j * 0.124 + 0.012 * Math.sin(j * 2.7 + i),
        -0.29 + 0.14 * Math.sin(j * 1.9 + i),
        0.18 + 0.065 * (0.5 + 0.5 * Math.sin(j * 2.1)),
        0.027 + 0.007 * (0.5 + 0.5 * Math.sin(j * 3.2)),
        0.0045 + 0.0020 * (0.5 + 0.5 * Math.sin(j * 1.6 + i)),
        0.08 * Math.sin(j * 2.3)
      ]);
    }
    const f = roundedForm(d, [0.096 + 0.007 * i, 0.092 + 0.004 * i, 0.112 + 0.007 * i], p => {
      const x = p[0] * 2 / d[0], y = p[1] * 2 / d[1], z = p[2] * 2 / d[2];
      const ax = Math.abs(x), ay = Math.abs(y), xf = 1 - x * x, yf = 1 - y * y;
      const front = 0.5 + 0.5 * z;
      const rim = ramp(Math.max(ax, ay), 0.70, 0.997);
      const pinch = 1 - (1 - ramp(ax, 0.65, 1)) * (1 - ramp(ay, 0.70, 1));
      const lip = bell((p[2] - join) * 119) * rim;
      const backLip = bell((p[2] - backJoin) * 124) * rim;
      const waist = 0.0027 * lip + 0.0013 * backLip;
      const outer = ramp(x * hand, 0.59, 0.99);
      const lowerOuter = outer * ramp(-y, -0.09, 1);
      const centerTouch = ramp(-x * hand, 0.80, 1) * bell((y + 0.14) * 1.8);
      p[0] += (0.014 + 0.005 * i) * y +
        x * (0.014 * yf - (0.022 + 0.005 * i) * (0.5 - 0.5 * y) - waist);
      p[0] -= hand * (0.013 + 0.014 * i) * lowerOuter - hand * 0.004 * centerTouch;
      p[0] -= hand * outer * front * (0.010 + 0.008 * i) * yf;
      const top = ramp(y, 0.47, 1);
      const low = ramp(-y, 0.47, 1);
      const topTension = 0.0080 * bell((x + 0.80) * 5.7) +
        0.0068 * bell((x - 0.80) * 5.2) - 0.0064 * xf;
      p[1] += top * topTension + (0.0045 + 0.003 * i) * lowerOuter;
      p[1] -= low * xf * (0.010 + 0.0028 * Math.sin(5.8 * x + 1.7 * i));
      p[1] -= y * waist;
      const highShoulder = 0.021 * bell((y - 0.57) * 2.7) * xf;
      const fill = (0.092 + 0.008 * i) * xf * yf + 0.017 * xf + highShoulder;
      p[2] += z * (fill * (0.47 + 0.64 * front) - 0.023 * pinch);
      p[2] += 0.017 * front * xf * yf * bell((x + 0.14 - 0.28 * i) * 2.28);
      p[2] -= front * (0.014 * lowerOuter + 0.011 * centerTouch);
      p[2] += 0.0046 * (0.88 - ay) * Math.sin(2.6 * x + i * 2.2);
      const lower = pleats(x, 1 + y + 0.025 * Math.sin(5.9 * x + i), pillowLow[i]);
      const upper = pleats(x, 1 - y + 0.029 * x * hand, pillowHigh[i]);
      const gathers = pleats(x, 1 - y, topGathers);
      const side = pleats(y + 0.043 * Math.sign(x), 1 - ax, pillowEnd);
      const knee = 0.0061 * bell((x - 0.20 + 0.32 * i) * 4.1) * bell((y + 0.38) * 3.1);
      const fold = front * front * ((0.73 + 0.04 * i) * lower + 0.94 * upper +
        1.02 * gathers + side * (0.61 + 0.20 * x * hand) - 0.80 * knee);
      p[2] += fold;
      p[1] += 0.28 * upper * top - 0.14 * lower * low;
      p[3] = fold;
      p[4] = lip * 0.153 + backLip * 0.072;
      return p;
    });
    upholstery(pillow, "Crowned velvet back pillow with a contoured sewn gusset", f, [65, 38, 16],
      4.41 + i * 1.68, 0.990, 1.49, "pillow", -hand);
    sew(pillow, f, 2, join, 0.00191, edgeSeam, "Inset front gusset seam", 0.00034, true);
    sew(pillow, f, 2, backJoin, 0.00139, bottomSeam, "Turned rear gusset seam", 0.00043);
  }

  return root;
}

function clamp(x, a, b) {
  return Math.min(b, Math.max(a, x));
}

function bell(x) {
  const q = 1 + x * x;
  return 1 / (q * q);
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function ramp(x, low, high) {
  return smooth(clamp((x - low) / (high - low), 0, 1));
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function pleats(s, t, rows) {
  const distance = Math.max(0, t);
  let p = 0;
  for (const row of rows) {
    const u = distance / row[2];
    if (u > 1.67) continue;
    const center = row[0] + row[1] * distance + row[5] * distance * distance;
    const q = (s - center) / (row[3] * (0.82 + 0.37 * u));
    if (Math.abs(q) > 5.2) continue;
    const envelope = ramp(distance, 0, 0.10) * (1 - ramp(u, 0.20, 1.64)) * bell(u * 0.83 - 0.23);
    p += row[4] * envelope *
      (-bell(q * 1.17) + 0.52 * bell((q + 0.99) * 1.03) + 0.31 * bell((q - 1.04) * 0.87));
  }
  return p;
}

function hash(x, y, z) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function clouds(x, y, z) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z);
  const s = smooth(x - a), t = smooth(y - b), r = smooth(z - c);
  const p = mix(mix(hash(a, b, c), hash(a + 1, b, c), s),
    mix(hash(a, b + 1, c), hash(a + 1, b + 1, c), s), t);
  const q = mix(mix(hash(a, b, c + 1), hash(a + 1, b, c + 1), s),
    mix(hash(a, b + 1, c + 1), hash(a + 1, b + 1, c + 1), s), t);
  return mix(p, q, r);
}

function tileNoise(x, y, nx, ny, seed) {
  const j = Math.floor(x), k = Math.floor(y);
  const a = ((j % nx) + nx) % nx, b = ((k % ny) + ny) % ny;
  const c = (a + 1) % nx, d = (b + 1) % ny;
  const q = smooth(x - j), r = smooth(y - k);
  return mix(mix(hash(a, b, seed), hash(c, b, seed), q),
    mix(hash(a, d, seed), hash(c, d, seed), q), r);
}

function makeMap(THREE, pixels, w, h, color, repeat) {
  const tex = new THREE.DataTexture(pixels, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function velvetTexture(THREE) {
  const w = 256, h = 256;
  const data = new Uint8Array(w * h * 4), finish = new Uint8Array(data.length);
  for (let y = 0; y < h; y++) {
    const v = y / h;
    const bend = 0.98 * Math.sin(v * 6.2831853) + 0.42 * Math.sin(v * 18.849556);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const washed = tileNoise(u * 18 + bend * 0.69, v * 13, 18, 13, 37) - 0.5;
      const swept = tileNoise(u * 72 + bend, v * 26, 72, 26, 41) - 0.5;
      const tufts = tileNoise(u * 128 + bend * 1.7, v * 86, 128, 86, 59) - 0.5;
      const fine = hash(x, y, 85) - 0.5;
      const strand = hash(x, Math.floor(y * 0.57), 103) - 0.5;
      const tip = Math.max(0, tufts - 0.07);
      const shade = washed * 3.8 + swept * 5.1 + tufts * 4.8 + strand * 4.1 + fine * 4.6 + tip * tip * 6.0;
      const i = (y * w + x) * 4;
      data[i] = 19.8 + shade * 0.83;
      data[i + 1] = 42.6 + shade * 1.08;
      data[i + 2] = 75.0 + shade * 1.38;
      data[i + 3] = 255;
      finish[i] = 127 + fine * 31 + strand * 23 + tufts * 21;
      finish[i + 1] = 229 + washed * 15 + swept * 21 + tufts * 12;
      finish[i + 2] = 0;
      finish[i + 3] = 218 - washed * 28 + swept * 31 - tufts * 14;
    }
  }
  return {color: makeMap(THREE, data, w, h, true, true),
    finish: makeMap(THREE, finish, w, h, false, true)};
}

function woodTexture(THREE, tile) {
  const w = 256, h = 256;
  const data = new Uint8Array(w * h * 4), finish = new Uint8Array(data.length);
  const pre = new Float32Array(w * 7);
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1), i = x * 7;
    pre[i] = 0.019 * Math.sin(u * 7.0 + 0.5) + 0.007 * Math.sin(u * 18.4 + 1.7);
    pre[i + 1] = 0.032 * Math.sin(u * 6.4 + 0.5) + 0.013 * Math.sin(u * 12.1 - 0.4);
    pre[i + 2] = 0.017 * Math.sin(u * 8.1 + 0.7) + 0.007 * Math.sin(u * 14.4);
    pre[i + 3] = 0.97 * ramp(u, 0.68, 0.927);
    pre[i + 4] = Math.sin(u * 6.2 + 0.23);
    pre[i + 5] = bell((u - 0.119) * 24);
    pre[i + 6] = 0.81 * bell((u - 0.79) * 4.3);
  }
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1), j = x * 7;
      let p, rings, light, red, green, blue, contrast;
      if (tile === 0) {
        const a = v - 0.405 + 0.012 * Math.sin(9.4 * u);
        const b = (u - 0.950) * 0.62;
        const eye = 0.408 + Math.sqrt(a * a + b * b + 0.00049);
        const c = v - 0.433 + 0.022 * (u - 0.114);
        const d = (u - 0.119) * 1.14;
        const smallEye = 0.452 + Math.sqrt(c * c + d * d + 0.00054);
        const flow = v + 0.044 * u + pre[j] + 0.008 * Math.sin(v * 16.4 + u * 5);
        p = mix(mix(flow, smallEye, 0.72 * pre[j + 5] * bell((v - 0.432) * 17.2)), eye, pre[j + 3]);
        rings = 13.2;
        light = 2.55 * pre[j + 4] + 2.70 * Math.sin(17.2 * v + 2.1 * u);
        red = 127; green = 73; blue = 51;
        contrast = 0.92 + 0.44 * pre[j + 3] + 0.22 * pre[j + 5];
      } else if (tile === 1) {
        const a = v - 0.317 + pre[j + 1], b = (u - 0.841) * 0.70;
        const curve = 0.317 + Math.sqrt(a * a + b * b + 0.0035);
        p = mix(v + pre[j + 1] + u * 0.078, curve, pre[j + 6]);
        rings = 12.2;
        light = 3.3 * pre[j + 4] + 3.1 * Math.sin(17.6 * v + 2.2 * u);
        red = 126; green = 72; blue = 50;
        contrast = 0.73 + 0.25 * pre[j + 6];
      } else if (tile === 2) {
        p = v + pre[j + 2] + 0.046 * u + 0.010 * Math.sin(14.4 * v + u * 6.1);
        rings = 15.0;
        light = 2.8 * pre[j + 4] + 3.6 * Math.sin(v * 22.8 + u * 2.1);
        red = 120; green = 67; blue = 47;
        contrast = 0.80;
      } else {
        const a = (u - 0.26) * 0.78, b = v + 0.19 + pre[j];
        p = Math.sqrt(a * a + b * b);
        rings = 11.1;
        light = -2.0 + 2.6 * Math.sin(p * 18.0);
        red = 115; green = 66; blue = 46;
        contrast = 0.66;
      }
      const phase = 6.2831853 * (p * rings + 0.20 * Math.sin(p * 35.6 + u * 3.1)
        + 0.12 * Math.sin(p * 75 - u * 2.8));
      const late = 0.5 + 0.5 * Math.sin(phase);
      const band = late * late * late * late;
      const line = 0.5 + 0.5 * Math.sin(p * 455 + Math.sin(phase * 0.54) * 1.5 + u * 4.9);
      const poreField = 0.5 + 0.5 * Math.sin(p * 829 + Math.sin(phase * 0.31) * 2.1);
      const dash = hash(Math.floor(u * 125 + v * 4), Math.floor(p * 146), 29);
      const pore = poreField * poreField * poreField * (0.16 + 0.84 * dash);
      const fleck = hash(x, y, 77 + tile) - 0.5;
      const straw = Math.sin(p * 571 + 1.5 * Math.sin(u * 8 + p * 38));
      const ripple = 3.15 * Math.sin(phase * 0.49 + 0.2) + 1.95 * Math.sin(p * 196 + u * 3.1);
      const value = light + contrast * (ripple - 12.1 * band - 5.3 * line * line) - 7.1 * pore +
        2.2 * fleck + 1.6 * straw;
      const early = (1 - late) * (1 - late);
      const i = (y * w + x) * 4;
      data[i] = red + 1.12 * value + 1.4 * early;
      data[i + 1] = green + 0.96 * value + 1.1 * early;
      data[i + 2] = blue + 0.76 * value + 0.44 * early;
      data[i + 3] = 255;
      finish[i] = 143 - 20 * pore - 7 * line - 8 * band + 7 * fleck;
      finish[i + 1] = 189 + 23 * pore + 20 * band - 6.0 * early + 5 * fleck;
      finish[i + 2] = 0;
      finish[i + 3] = 255;
    }
  }
  return {color: makeMap(THREE, data, w, h, true, false),
    finish: makeMap(THREE, finish, w, h, false, false)};
}

function roundedForm(dimensions, radii, deform) {
  const half = dimensions.map(n => n * 0.5);
  const core = half.map((n, i) => n - radii[i]);
  function point(p) {
    const a = clamp(p[0], -core[0], core[0]);
    const b = clamp(p[1], -core[1], core[1]);
    const c = clamp(p[2], -core[2], core[2]);
    const dx = (p[0] - a) / radii[0], dy = (p[1] - b) / radii[1], dz = (p[2] - c) / radii[2];
    const m = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    const q = [a + radii[0] * dx / m, b + radii[1] * dy / m, c + radii[2] * dz / m];
    return deform ? deform(q) : q;
  }
  return {half, core, point};
}

function axisSamples(half, core, count, corners) {
  const pts = [];
  for (let i = 0; i < corners; i++) pts.push(mix(-half, -core, i / corners));
  for (let i = 0; i <= count; i++) pts.push(mix(-core, core, i / count));
  for (let i = 1; i <= corners; i++) pts.push(mix(core, half, i / corners));
  return pts;
}

function surface(THREE, form, grid, uvAt, colorAt, endAxis = -1) {
  const corners = Math.max(grid[0], grid[1], grid[2]) > 25 ? 6 : 4;
  const h = form.half;
  const samples = h.map((n, i) => axisSamples(n, form.core[i], grid[i], corners));
  const pos = [], uvs = [], colors = [], tris = [];
  const border = new Map();
  const geo = new THREE.BufferGeometry();
  for (let k = 0; k < 3; k++) {
    const a = (k + 1) % 3, b = (k + 2) % 3;
    const na = samples[a].length, nb = samples[b].length;
    const first = tris.length;
    for (const sign of [-1, 1]) {
      const start = pos.length / 3;
      for (let j = 0; j < nb; j++) {
        for (let i = 0; i < na; i++) {
          const raw = [0, 0, 0];
          raw[k] = h[k] * sign;
          raw[a] = samples[a][i];
          raw[b] = samples[b][j];
          const p = form.point(raw);
          const vert = pos.length / 3;
          pos.push(p[0], p[1], p[2]);
          if (uvAt) {
            const uv = uvAt(raw, k, sign, a, b);
            uvs.push(uv[0], uv[1]);
          }
          if (colorAt) {
            const col = colorAt(p);
            colors.push(col[0], col[1], col[2]);
          }
          if (i === 0 || j === 0 || i === na - 1 || j === nb - 1) {
            const key = [0, 0, 0];
            key[k] = sign < 0 ? 0 : samples[k].length - 1;
            key[a] = i;
            key[b] = j;
            const keyString = key.join(":");
            if (!border.has(keyString)) border.set(keyString, []);
            border.get(keyString).push(vert);
          }
          if (i < na - 1 && j < nb - 1) {
            const o = start + i + na * j;
            if (sign > 0) tris.push(o, o + 1, o + na + 1, o, o + na + 1, o + na);
            else tris.push(o, o + na + 1, o + 1, o, o + na, o + na + 1);
          }
        }
      }
    }
    if (endAxis >= 0) geo.addGroup(first, tris.length - first, k === endAxis ? 1 : 0);
  }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  if (uvAt) geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  if (colorAt) geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(tris);
  geo.computeVertexNormals();
  const normals = geo.attributes.normal;
  for (const ids of border.values()) {
    let x = 0, y = 0, z = 0;
    for (const i of ids) {
      x += normals.getX(i);
      y += normals.getY(i);
      z += normals.getZ(i);
    }
    const n = Math.sqrt(x * x + y * y + z * z) || 1;
    for (const i of ids) normals.setXYZ(i, x / n, y / n, z / n);
  }
  normals.needsUpdate = true;
  return geo;
}

function loopPath(THREE, form, axis, level, sink) {
  const a = (axis + 1) % 3, b = (axis + 2) % 3;
  const h = form.half, pts = [];
  for (let leg = 0; leg < 4; leg++) {
    const j = leg % 2 === 0 ? a : b;
    const k = leg % 2 === 0 ? b : a;
    const samples = axisSamples(h[j], form.core[j], 48, 8);
    for (let i = 0; i < samples.length - 1; i++) {
      const raw = [0, 0, 0];
      raw[axis] = level;
      raw[j] = leg < 2 ? samples[i] : samples[samples.length - 1 - i];
      raw[k] = (leg === 0 || leg === 3 ? -1 : 1) * h[k];
      const p = form.point(raw);
      const v1 = p[a] / h[a], v2 = p[b] / h[b];
      const n = Math.sqrt(v1 * v1 + v2 * v2) || 1;
      p[a] -= sink * v1 / n;
      p[b] -= sink * v2 / n;
      pts.push(new THREE.Vector3(p[0], p[1], p[2]));
    }
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, "centripetal");
  curve.arcLengthDivisions = 630;
  return curve;
}

function stitchRow(THREE, path, h, axis, radius) {
  const a = (axis + 1) % 3, b = (axis + 2) % 3;
  const length = path.getLength();
  const count = Math.ceil(length / 0.0103);
  const positions = [], indices = [];
  for (let i = 0; i < count; i++) {
    const start = positions.length / 3;
    const phase = 0.02 * Math.sin(i * 2.39);
    for (let ring = 0; ring < 3; ring++) {
      const p = path.getPointAt((i + 0.19 + phase + 0.26 * ring) / count);
      const coord = [p.x, p.y, p.z];
      const a0 = coord[a] / (h[a] * h[a]), b0 = coord[b] / (h[b] * h[b]);
      const normal = Math.sqrt(a0 * a0 + b0 * b0) || 1;
      const rr = ring === 1 ? 0.00048 : 0.00022;
      for (let j = 0; j < 5; j++) {
        const at = j * Math.PI * 0.4;
        const f = radius * 0.91 + Math.cos(at) * rr;
        const q = coord.slice();
        q[a] += a0 * f / normal;
        q[b] += b0 * f / normal;
        q[axis] += Math.sin(at) * rr + 0.00055;
        positions.push(q[0], q[1], q[2]);
      }
    }
    for (let ring = 0; ring < 2; ring++) {
      for (let j = 0; j < 5; j++) {
        const k = (j + 1) % 5, v = start + ring * 5;
        indices.push(v + j, v + k, v + 5 + k, v + j, v + 5 + k, v + 5 + j);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}