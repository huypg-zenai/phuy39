export default function generate(THREE) {
  const root = new THREE.Group();
  const tau = 2 * Math.PI;
  const unit = 0.95 / 842;
  const centerY = 499;

  root.rotation.z = -0.00845;

  const profile = [
    [78,0],[78.13,4],[78.48,8],[79.12,12],[80.15,16.8],
    [81.8,21.8],[84.25,27.5],[87.5,32.4],[91.7,36.6],[97.1,39.6],
    [103.3,41],[110,41.35],[119,41],[134,40.05],[152,38.85],
    [177,37.1],[204,35.65],[228,34.65],[244,34.45],[250,34.65],
    [252.5,35.23],[253.8,35.55],[255,34.89],[256.3,35.42],[259,37.02],
    [261.5,38.17],[263.8,38.92],[265.3,38.42],[266.3,38.22],
    [267.5,39.21],[270,40.09],[273.2,40.25],[275.6,40.04],
    [277,39.00],[278,38.70],[279.7,39.49],[282.4,39.28],
    [285,38.37],[287.6,36.85],[290,36.23],[304,35.98],[344,35.44],
    [398,34.53],[450,33.67],[500,32.84],[550,32.21],[605,31.62],
    [665,31.02],[718,30.67],[746,30.49],[750.7,30.59],[752.7,30.63],
    [753.55,30.83],[754.65,32.66],[755.9,33.34],[759,33.59],
    [761.75,33.33],[763.6,32.39],[764.6,31.19],[765.55,31.16],
    [767.7,30.58],[775,29.52],[786,28.57],[800.8,28.19],
    [802.5,28.22],[803.5,27.62],[804.5,28.15],[820,27.98],
    [842,28.12],[862,28.96],[882,30.43],[898,32.27],[906,33.45],
    [911,33.90],[914.5,33.43],[917.2,31.99],[918.8,29.16],
    [919.6,24.8],[920,18.3]
  ];
  const slopes = profile.map((b, i) => {
    const a = profile[Math.max(0, i - 1)];
    const c = profile[Math.min(i + 1, profile.length - 1)];
    const p = i ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
    const q = i < profile.length - 1 ? (c[1] - b[1]) / (c[0] - b[0]) : 0;
    if (!i) return q * 1.65;
    if (i === profile.length - 1) return p;
    return p * q > 0 ? 2 * p * q / (p + q) : 0;
  });

  function radiusAt(t) {
    if (t <= 78) return 0;
    if (t >= 920) return 18.3;
    let lo = 0, hi = profile.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (profile[m][0] > t) hi = m;
      else lo = m;
    }
    const a = profile[lo], b = profile[hi], d = b[0] - a[0];
    const f = (t - a[0]) / d, g = f * f, h = f * g;
    const radius = (2 * h - 3 * g + 1) * a[1] + (h - 2 * g + f) * d * slopes[lo] +
      (-2 * h + 3 * g) * b[1] + (h - g) * d * slopes[hi];
    return radius;
  }

  function incl(t) {
    return (radiusAt(t + 0.03) - radiusAt(t - 0.03)) / 0.06;
  }

  const holes = [
    [298,13.62,11.96],[397.9,13.95,12.27],[487.2,13.85,12.24],
    [583.35,14.07,12.42],[705.15,14.47,12.89]
  ];
  const grooves = [
    [254.9,2.18,0.65,0.42],[265.68,2.44,0.73,0.60],[277.8,2.80,0.79,0.68],
    [753.52,1.65,0.59,0.34],[764.58,2.19,0.72,0.42],[803.52,1.27,0.82,0.39]
  ];
  const halfSamples = 44;

  function patina(t, angle) {
    let v = 1;
    for (let i = 0; i < grooves.length; i++) {
      const g = grooves[i], delta = t - g[0], d = Math.abs(delta);
      if (d >= 7) continue;
      const core = 1 - smooth((d - g[1] * 0.14) / (g[1] * 1.08));
      const shoulder = 1 - smooth(Math.abs(delta + g[3]) / (i === 5 ? 2.45 : 5.85));
      const wornEdge = 1 - smooth(Math.abs(delta - g[1] * 1.14) / 1.48);
      const modulation = 1 + 0.065 * Math.sin(angle * 9 + i * 0.82) +
        0.035 * Math.sin(angle * 23 + i * 1.73);
      v *= (1 - 0.78 * g[2] * modulation * core) * (1 - 0.15 * shoulder) *
        (1 + (i === 5 ? 0.026 : 0.095) * wornEdge);
    }
    const upperBeads = smooth((t - 248) / 9) * (1 - smooth((t - 279) / 12));
    v *= 1 - 0.092 * upperBeads;
    v *= 1 - 0.068 * smooth((t - 750) / 6) * (1 - smooth((t - 763) / 8));
    v *= 0.56 + 0.44 * smooth((t - 78) / 28);
    v *= 1 - 0.50 * smooth((t - 907.5) / 12.5);
    return v;
  }

  function rimWear(x, y, k) {
    const glazed = 0.5 + 0.5 * (0.50 * x - 0.866 * y);
    const ripples = Math.sin(x * 13 + y * 8 + k * 1.71) *
      Math.sin(y * 10 - x * 7 - k * 0.83);
    return (0.035 + 0.175 * glazed * glazed + ripples * 0.022) *
      (k === 4 ? 1.13 : 1);
  }

  const maps = makeWood(THREE);
  const wood = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: maps[0],
    bumpMap: maps[1],
    roughnessMap: maps[1],
    bumpScale: 0.000075,
    vertexColors: true,
    roughness: 0.445,
    metalness: 0,
    ior: 1.47,
    specularIntensity: 0.76,
    clearcoat: 0.36,
    clearcoatRoughness: 0.32,
    clearcoatRoughnessMap: maps[1]
  });
  const bevelWood = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: maps[0],
    roughnessMap: maps[1],
    vertexColors: true,
    roughness: 0.405,
    metalness: 0,
    ior: 1.47,
    specularIntensity: 0.74,
    clearcoat: 0.34,
    clearcoatRoughness: 0.29
  });
  const innerWood = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: maps[0],
    vertexColors: true,
    roughness: 0.88,
    metalness: 0,
    specularIntensity: 0.033
  });
  const footWood = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: makeEndGrain(THREE),
    vertexColors: true,
    roughness: 0.63,
    metalness: 0,
    specularIntensity: 0.22
  });

  function buffers() {
    return {p: [], n: [], u: [], c: [], i: []};
  }

  function vertex(b, x, y, z, nx, ny, nz, u, v, tint, warmth = 0) {
    const yaw = -0.171 - y * 0.000232;
    const cb = Math.cos(yaw), sb = Math.sin(yaw);
    const px = x * cb + z * sb, pz = z * cb - x * sb;
    const ax = nx * cb + nz * sb, az = nz * cb - nx * sb;
    const ay = ny + (ax * pz - az * px) * 0.000232;
    const l = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
    b.p.push(px * unit, y * unit, pz * unit);
    b.n.push(ax / l, ay / l, az / l);
    b.u.push(u, v);
    b.c.push(tint * (1 + 0.18 * warmth), tint, tint * (1 - 0.25 * warmth));
  }

  function mesh(b, mat, name, groups) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(b.u, 2));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(b.c, 3));
    geo.setIndex(b.i);
    if (groups) {
      for (let i = 0; i < groups.length; i++) {
        const g = groups[i];
        geo.addGroup(g[0], g[1], g[2]);
      }
    }
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    root.add(m);
  }

  const side = buffers();
  const times = [];
  function gather(t) {
    for (let i = 0; i < holes.length; i++) {
      if (Math.abs(t - holes[i][0]) < holes[i][2] + 0.000001) return;
    }
    times.push({t: t, gap: 0});
  }

  for (let i = 0; i < profile.length - 1; i++) {
    const a = profile[i][0], b = profile[i + 1][0], n = Math.ceil((b - a) / 5.5);
    for (let j = 0; j < n; j++) gather(a + (b - a) * j / n);
  }
  gather(920);
  for (let i = 0; i < grooves.length; i++) {
    const g = grooves[i];
    for (let j = -6; j <= 6; j++) gather(g[0] + g[1] * j / 5);
  }
  for (let i = 0; i < holes.length; i++) {
    const h = holes[i];
    for (let j = 0; j <= halfSamples; j++) {
      const a = Math.PI * j / halfSamples;
      times.push({
        t: h[0] - h[2] * Math.cos(a),
        gap: j === 0 || j === halfSamples ? 0 : h[1] * Math.sin(a)
      });
    }
    for (let j = 1; j <= 4; j++) {
      gather(h[0] - h[2] - 0.43 * j);
      gather(h[0] + h[2] + 0.43 * j);
    }
  }
  times.sort((a, b) => a.t - b.t);
  const rows = [];
  const divisions = [36,26,26,36];
  const split = 0.635;
  const pairs = [[0,1],[1,2],[3,4],[4,5]];
  for (let i = 0; i < times.length; i++) {
    const t = times[i].t;
    if (i > 0 && t - times[i - 1].t < 0.000001) continue;
    const r = radiusAt(t), d = incl(t);
    const a = r > 0 ? Math.asin(times[i].gap / r) : 0;
    const angles = [-Math.PI, -split, -a, a, split, Math.PI];
    let bore = -1;
    let Y = 0;
    for (let k = 0; k < holes.length; k++) {
      const q = (holes[k][0] - t) / holes[k][2];
      if (Math.abs(q) < 1.17) {
        bore = k;
        Y = q;
        break;
      }
    }
    const starts = [];
    for (let s = 0; s < 4; s++) {
      starts.push(side.p.length / 3);
      for (let j = 0; j <= divisions[s]; j++) {
        let f = j / divisions[s], g = s === 1 ? 1 - f : f;
        if (bore >= 0 && (s === 1 || s === 2)) {
          g = g * (0.57 + 0.43 * g);
          f = s === 1 ? 1 - g : g;
        }
        const p = angles[pairs[s][0]] +
          (angles[pairs[s][1]] - angles[pairs[s][0]]) * f;
        const x = Math.sin(p), z = Math.cos(p), base = patina(t, p);
        let edge = 0;
        if (bore >= 0 && Math.abs(p) < split) {
          const X = r * x / holes[bore][1];
          const D = Math.sqrt(X * X + Y * Y);
          if (D > 0 && D < 1.15) {
            edge = rimWear(X / D, Y / D, bore) * (1 - smooth((D - 1) / 0.118));
          }
        }
        vertex(side, r * x, centerY - t, r * z, t === 78 ? 0 : x,
          t === 78 ? 1 : d, t === 78 ? 0 : z,
          0.5 + p / tau, (t - 78) / 842, base * (1 + edge), (1 - base) * 0.67 - edge * 0.52);
      }
    }
    rows.push(starts);
  }
  for (let i = 0; i < rows.length - 1; i++) {
    for (let s = 0; s < 4; s++) {
      const a = rows[i][s], b = rows[i + 1][s];
      for (let j = 0; j < divisions[s]; j++) {
        side.i.push(a+j,b+j,a+j+1,a+j+1,b+j,b+j+1);
      }
    }
  }
  mesh(side, wood, "Polished turned hardwood and cut collars");

  const foot = [
    [920,18.3,0.65],[919.96,16.6,0.60],[919.55,15.2,0.50],
    [918.55,14.18,0.36],[916.8,13.8,0.23],[913.2,13.6,0.14],
    [905,13.6,0.065],[887,13.45,0.029],[866,13.45,0.019],[865.8,0,0.016]
  ];
  const end = buffers();
  const sectors = 112;
  for (let i = 0; i < foot.length; i++) {
    const a = foot[Math.max(0, i - 1)], b = foot[i];
    const c = foot[Math.min(foot.length - 1, i + 1)];
    const dy = a[0] - c[0], dr = c[1] - a[1];
    for (let j = 0; j <= sectors; j++) {
      const angle = (j / sectors - 0.5) * tau;
      const x = Math.sin(angle), z = Math.cos(angle);
      vertex(end, b[1] * x, centerY - b[0], b[1] * z, -dy * x, dr, -dy * z,
        0.5 + b[1] * x / 38.4, 0.5 + b[1] * z / 38.4, b[2], 0.26);
    }
  }
  for (let i = 0; i < foot.length - 1; i++) {
    const a = i * (sectors + 1), b = a + sectors + 1;
    for (let j = 0; j < sectors; j++) end.i.push(a+j,b+j,a+j+1,a+j+1,b+j,b+j+1);
  }
  mesh(end, footWood, "Rounded end grain and deep underside bore");

  const wells = buffers();
  const groups = [];
  const cuts = [
    [1,0,0,0,1],
    [0.992,0.070,0.14,0.08,1.045],
    [0.969,0.247,0.45,0.236,1.29],
    [0.934,0.525,0.78,0.414,1.34],
    [0.900,0.888,1,0.55,1.25],
    [0.881,1.375,1,0.715,0.98],
    [0.869,2.025,1,0.85,0.359],
    [0.865,2.930,1,0.945,0.139],
    [0.862,4.35,1,1,0.064],
    [0.860,7.1,1,1,0.027],
    [0.856,12.3,1,1,0.014],
    [0.844,19.65,1,0.93,0.0097],
    [0.804,23.5,1,0.68,0.0084],
    [0.651,25.25,1,0.19,0.008],
    [0,25.7,1,0,0.008]
  ];
  const n = 2 * halfSamples;
  for (let k = 0; k < holes.length; k++) {
    const [yc, rx, ry] = holes[k], start = wells.p.length / 3;
    for (let h = 0; h < cuts.length; h++) {
      const c = cuts[h];
      for (let j = 0; j <= n; j++) {
        const a = tau * j / n, x = Math.cos(a), y = Math.sin(a);
        const glaze = 0.5 + 0.5 * (0.52 * x - 0.854 * y);
        const worked = 1 - smooth((c[1] - 1.18) / 2.5);
        const subtle = h === 0 ? 0 : (1 - c[0]) * worked *
          (-0.38 * glaze + 0.13 + 0.135 * Math.sin(2 * a + k * 0.83) +
            0.068 * Math.sin(7 * a + k * 2.12));
        const xpos = rx * x * (c[0] + subtle), t = yc - ry * y * (c[0] + subtle);
        const surface = radiusAt(t), z0 = Math.sqrt(surface * surface - xpos * xpos);
        const depth = c[1] * (1 + worked * (0.22 * y - 0.075 * x));
        const z = z0 - depth, slope = incl(t);
        const ux = xpos / surface, uz = z0 / surface, f = c[3];
        const p = Math.atan2(xpos, z0);
        const base = patina(t, p);
        const wear = rimWear(x, y, k) * (1 - smooth(depth / 1.76));
        const lit = 0.56 * glaze * glaze - 0.28 * y - 0.25;
        const cutFiber = 0.063 * Math.sin(17 * a + k * 2.41 + h * 0.18) +
          0.035 * Math.cos(9 * a - k * 1.16) + 0.026 * Math.sin(32 * a - k * 0.92);
        const shadowLine = (1 - glaze) * (1 - smooth(Math.abs(depth - 1.29) / 0.92));
        const shade = base * c[4] * (1 + wear + c[2] * (lit + cutFiber)) *
          (1 - 0.34 * shadowLine);
        const warmth = (1 - base) * 0.67 - wear * 0.52 +
          c[2] * (0.15 + 0.61 * smooth((depth - 0.45) / 1.4) - 0.14 * glaze * worked);
        vertex(wells, xpos, centerY - t, z,
          ux * (1 - f) - x * f * ry / rx, slope * (1 - f) - y * f, uz * (1 - f),
          0.5 + p / tau, (t - 78 + depth * 0.42) / 842, shade, warmth);
      }
    }
    const first = wells.i.length;
    for (let h = 0; h < cuts.length - 1; h++) {
      const a = start + h * (n + 1), b = a + n + 1;
      for (let j = 0; j < n; j++) wells.i.push(a+j,a+j+1,b+j,a+j+1,b+j+1,b+j);
    }
    const bevelCount = 6 * n * 6;
    groups.push([first, bevelCount, 0], [first + bevelCount, wells.i.length - first - bevelCount, 1]);
  }
  mesh(wells, [bevelWood, innerWood], "Five eased drillings with burnished lips and recessed dark walls", groups);

  return root;
}

function smooth(s) {
  const t = Math.max(0, Math.min(1, s));
  return t * t * (3 - 2 * t);
}

function noise(x, y, s) {
  let n = Math.imul(x + 337, 1597334677) ^ Math.imul(y + 198, 3812015801) ^
    Math.imul(s + 57, 1103515245);
  n = Math.imul(n ^ (n >>> 16), 2246822519);
  n = Math.imul(n ^ (n >>> 13), 3266489917);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function grid(nx, ny, s) {
  const data = new Float32Array(nx * (ny + 1));
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i < nx; i++) data[j * nx + i] = noise(i, j, s);
  }
  return [nx, ny, data];
}

function field(g, u, v) {
  const x = (u - Math.floor(u)) * g[0];
  const y = Math.min(0.999999, Math.max(0, v)) * g[1];
  const ix = Math.floor(x), iy = Math.floor(y), f = x - ix, t = y - iy;
  const a = f * f * (3 - 2 * f), b = t * t * (3 - 2 * t);
  const next = (ix + 1) % g[0], i = iy * g[0], j = i + g[0], p = g[2];
  const l = p[i + ix] + (p[i + next] - p[i + ix]) * a;
  const r = p[j + ix] + (p[j + next] - p[j + ix]) * a;
  return l + (r - l) * b;
}

function texture(THREE, data, w, h, colorSpace, wrap) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = colorSpace;
  t.wrapS = wrap;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.generateMipmaps = true;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

function makeWood(THREE) {
  const w = 512, h = 512, small = 256, mask = w - 1;
  const albedo = new Uint8ClampedArray(w * h * 4);
  const relief = new Uint8ClampedArray(w * h * 4);
  const variation = new Float32Array(small * small);
  const amber = new Float32Array(small * small);
  const glaze = new Float32Array(small * small);
  const warp = new Float32Array(small * small);
  const fibers = new Float32Array(w * h);
  const pores = new Float32Array(w * h);

  const flow = grid(13, 12, 19);
  const heart = grid(9, 6, 62);
  const growth = grid(24, 5, 20);
  const grain = grid(79, 13, 23);
  const threads = grid(163, 32, 34);
  const ribbons = grid(31, 24, 91);
  const patch = grid(38, 61, 165);
  const ray = grid(207, 10, 237);
  const rayBreak = grid(71, 37, 241);
  const buds = grid(24, 22, 254);

  const knots = [
    [0.446,0.157,0.0166,0.0138,2.02],
    [0.472,0.659,0.0086,0.016,0.88],
    [0.535,0.375,0.008,0.0105,0.29],
    [0.664,0.343,0.015,0.021,0.61],
    [0.183,0.695,0.013,0.022,0.62],
    [0.903,0.891,0.019,0.023,0.72]
  ];

  for (let j = 0; j < small; j++) {
    const v = (j + 0.25) / small;
    const sway = 0.00115 * Math.sin(13.7 * v) + 0.00076 * Math.sin(28 * v + 0.3);
    const laneMid = 0.502 - 0.031 * v + 0.0031 * Math.sin(15.7 * v + 0.48) +
      0.0017 * Math.sin(v * 31);
    const ribbonStrength = 0.84 + 0.16 * Math.cos(v * 7 - 0.74);
    const scars = [];
    for (let k = 0; k < knots.length; k++) {
      const a = knots[k], y = (v - a[1]) / a[3];
      if (Math.abs(y) < 2.32) scars.push([a,y]);
    }
    for (let i = 0; i < small; i++) {
      const u = (i + 0.25) / small;
      const drift = field(flow, u, v) - 0.5;
      const gnarled = field(buds, u, v) - 0.5;
      let f = u + drift * 0.010 + sway + gnarled * 0.0025;
      let scar = 0, curl = 0;
      for (let k = 0; k < scars.length; k++) {
        const a = scars[k][0], y = scars[k][1];
        const x = (u - a[0]) / a[2] - 0.40 * y;
        const rr = x * x + y * y * 0.82;
        if (rr >= 4) continue;
        const fall = 1 - rr * 0.25;
        f += a[4] * a[2] * (0.84 * x + 0.25 * y) * fall * fall;
        const slit = x + 0.34 * y + 0.58 * y * y;
        const seam = Math.max(0, 1 - 4.1 * Math.abs(slit)) * Math.max(0, 1 - 1.14 * Math.abs(y));
        const arc = Math.max(0, 1 - 6.1 * Math.abs(rr - 0.68 - 0.23 * x + 0.13 * y));
        const outer = Math.max(0, 1 - 6.0 * Math.abs(rr - 1.22 - 0.21 * y));
        const eye = Math.max(0, 1 - 5.3 * (slit * slit + (y + 0.19) * (y + 0.19)));
        const broken = 0.76 + 0.24 * Math.cos(x * 13 + y * 9);
        scar += a[4] * (80 * seam + 32 * arc * fall * broken + 24 * eye + 6 * fall * fall);
        curl += a[4] * outer * fall * 21;
      }
      const g = field(growth, f, v) - 0.5;
      const m = field(grain, f, v) - 0.5;
      const l = field(threads, f, v) - 0.5;
      const cloud = field(ribbons, f, v) - 0.5;
      const sugar = field(heart, f, v) - 0.5;
      const rayValue = field(ray, f, v);
      const fine = (rayValue - 0.47) * (0.42 + field(rayBreak, f, v));
      const late = smooth((0.32 - rayValue) / 0.32);
      const figure = ribbonStrength * (1 - smooth(Math.abs(f - laneMid) / 0.069));
      const figureFine = ribbonStrength * (1 - smooth(Math.abs(f - laneMid + 0.004) / 0.037));
      const ochre = (1 - smooth(Math.abs(f - laneMid - 0.073) / 0.086)) *
        (0.86 + 0.14 * Math.sin(12 * v));
      const irregular = field(patch, f, v) - 0.5;
      const index = j * small + i;
      const grainStrength = 0.28 + 1.62 * field(buds, f, v);
      variation[index] = g * 7 + (m * 12 + l * 15 + fine * 24 - late * 20) * grainStrength +
        cloud * 11 + sugar * 15 + irregular * 13 + figure * 7 -
        ochre * 5 + curl - scar + gnarled * 6;
      amber[index] = g * 5 + m * 5 + drift * 7 - sugar * 10 + cloud * 5 -
        figure * 2.8 + fine * 3 - late * 3 - scar * 0.095 + gnarled * 4;
      glaze[index] = figureFine * (0.87 + 0.19 * l + 0.17 * fine) +
        figure * 0.15 - ochre * 0.11;
      warp[index] = (f - u) * w;
    }
  }

  function drawStock(data, x, y, length, radius, value, lean, bend, tapering) {
    const inv = 1 / length;
    for (let j = 0; j < length; j++) {
      const row = y + j;
      if (row < 0 || row >= h) continue;
      const f = (j + 0.5) * inv;
      let taper = Math.min(1, tapering * f, tapering * (1 - f));
      taper *= 2 - taper;
      const cx = x + lean * f + bend * f * (1 - f);
      const width = radius * (0.61 + 0.39 * taper);
      const low = Math.ceil(cx - width), high = Math.floor(cx + width);
      const offset = row * w, tone = value * taper;
      for (let px = low; px <= high; px++) {
        const q = 1 - Math.abs(px - cx) / width;
        data[offset + (px & mask)] += q * (0.73 + 0.27 * q) * tone;
      }
    }
  }

  const lanes = 257;
  const laneX = new Float32Array(lanes);
  const laneWeight = new Float32Array(lanes);
  const laneBreak = new Float32Array(lanes);
  for (let i = 0; i < lanes; i++) {
    laneX[i] = (i + 0.09 + 0.82 * noise(i, 15, 37)) * w / lanes;
    laneWeight[i] = 0.37 + 1.36 * noise(i, 51, 81);
    laneBreak[i] = noise(i, 66, 83);
  }

  for (let i = 0; i < 3400; i++) {
    const lane = Math.floor(noise(i, 17, 5) * lanes) % lanes;
    const y = Math.floor(noise(i, 9, 15) * (h + 142)) - 103;
    const a = noise(i, 21, 83), b = noise(i, 3, 33), c = noise(i, 33, 38);
    const x = laneX[lane] + (noise(i, 7, 42) - 0.5) * 2.3;
    const len = 6 + Math.floor(a * a * (b < 0.10 ? 186 : 92));
    const tint = b < 0.43 ? -(4 + 12 * c * c) : 5 + 25 * c * c;
    drawStock(fibers, x, y, len, 0.40 + 0.67 * noise(i, 5, 21),
      tint * laneWeight[lane], (noise(i, 31, 51) - 0.5) * 1.96,
      (noise(i, 32, 88) - 0.5) * 2.9, 4.3);
  }

  for (let i = 0; i < 14500; i++) {
    const lane = Math.floor(noise(i, 8, 134) * lanes) % lanes;
    const a = noise(i, 18, 31), b = noise(i, 1, 17), c = noise(i, 27, 23);
    const x = laneX[lane] + (noise(i, 6, 28) - 0.5) * (b > 0.77 ? 4.6 : 1.65);
    const y = Math.floor(noise(i, 5, 116) * h);
    const local = 0.70 + 0.30 * Math.sin(y * 0.073 + laneBreak[lane] * 6.28318530718);
    const cluster = field(buds, x / w, y / h);
    const grouped = 0.12 + 2.52 * cluster * cluster;
    const len = 1 + Math.floor(4.5 * a * a + (b > 0.86 ? 7.1 * c : 0));
    const dark = (17 + 81 * c * c + (b > 0.94 ? 46 * a : 0)) * laneWeight[lane] * local * grouped;
    drawStock(pores, x, y, len, 0.38 + 0.43 * b,
      dark, (noise(i, 39, 9) - 0.5) * (len > 6 ? 2.1 : 1.32), 0.53, 6.2);
  }

  for (let i = 0; i < 960; i++) {
    const lane = Math.floor(noise(i, 7, 130) * lanes) % lanes;
    const x = i < 244 ? noise(i, 11, 142) * w :
      laneX[lane] + (noise(i, 10, 161) - 0.5) * 2.8;
    const y = Math.floor(noise(i, 3, 101) * h);
    const a = noise(i, 17, 52), b = noise(i, 2, 181);
    const grainTone = 0.70 + 0.57 * field(patch, x / w, y / h);
    drawStock(pores, x, y, 3 + Math.floor(18 * a * a),
      0.43 + 0.49 * b, (31 + b * 72) * grainTone,
      (a - 0.5) * 1.8, -0.38, 4.1);
  }

  for (let i = 0; i < 208; i++) {
    const lane = Math.floor(noise(i, 32, 292) * lanes) % lanes;
    const x = laneX[lane] + 2.1 * (noise(i, 2, 76) - 0.5);
    const y = Math.floor(noise(i, 29, 312) * h);
    const len = 11 + Math.floor(36 * noise(i, 31, 312));
    const slope = 2.2 * (noise(i, 30, 312) - 0.5);
    drawStock(fibers, x, y, len, 0.87 + 0.42 * noise(i, 12, 312),
      10 + 15 * noise(i, 17, 312), slope, 0.81, 3.65);
    const count = 2 + Math.floor(6 * noise(i, 28, 298));
    for (let j = 0; j < count; j++) {
      const f = (j + 0.25 + 0.46 * noise(i, j, 11)) / count;
      drawStock(pores, x + slope * f + 0.89 * (noise(i, j, 10) - 0.5),
        y + Math.floor(len * f), 1 + Math.floor(4.2 * noise(i, j, 13)),
        0.50 + 0.58 * noise(i, j, 14), 20 + 33 * noise(i, j, 158), slope / count, 0.1, 5);
    }
  }

  const rowV = new Float32Array(small + 1);
  const rowA = new Float32Array(small + 1);
  const rowL = new Float32Array(small + 1);
  const rowW = new Float32Array(small + 1);
  for (let y = 0; y < h; y++) {
    const a = (y >> 1) * small, b = Math.min(small - 1, (y >> 1) + 1) * small;
    const f = (y & 1) * 0.5;
    for (let i = 0; i < small; i++) {
      rowV[i] = variation[a+i] + (variation[b+i] - variation[a+i]) * f;
      rowA[i] = amber[a+i] + (amber[b+i] - amber[a+i]) * f;
      rowL[i] = glaze[a+i] + (glaze[b+i] - glaze[a+i]) * f;
      rowW[i] = warp[a+i] + (warp[b+i] - warp[a+i]) * f;
    }
    rowV[small] = rowV[0];
    rowA[small] = rowA[0];
    rowL[small] = rowL[0];
    rowW[small] = rowW[0];
    const off = y * w, tip = 0.22 + 0.78 * smooth(y / 12);
    const endCurves = 1 - smooth(y / 20);
    const toe = smooth((y - 498) / 13);
    for (let x = 0; x < w; x++) {
      const i = x >> 1, q = (x & 1) * 0.5;
      const px = x + rowW[i] + (rowW[i+1] - rowW[i]) * q;
      const left = Math.floor(px), lerp = px - left;
      const i0 = off + (left & mask), i1 = off + ((left + 1) & mask);
      const fiber = Math.max(-28, Math.min(52, fibers[i0] + (fibers[i1] - fibers[i0]) * lerp));
      const pore = Math.min(108, pores[i0] + (pores[i1] - pores[i0]) * lerp);
      const t = rowV[i] + (rowV[i+1] - rowV[i]) * q;
      const honey = rowA[i] + (rowA[i+1] - rowA[i]) * q;
      const gloss = rowL[i] + (rowL[i+1] - rowL[i]) * q;
      const tooth = (noise(x, y, 72) - 0.5) * 6.5;
      const endFiber = endCurves === 0 ? 0 :
        endCurves * ((field(patch, x / w, (y + 0.5) / 44) - 0.51) * 24 +
          (field(ray, x / w + y * 0.0017, (y + 0.5) / 44) - 0.5) * 9);
      const body = tip * (t * 0.73 - fiber * 0.46) + tooth * 0.60 + endFiber;
      const glint = gloss * tip * (1 - toe * 0.26);
      const fleck = pore * 0.91 * tip * (1 + 0.11 * Math.max(0, glint));
      const k = (off + x) * 4;
      albedo[k] = 194 + body + honey * 0.38 + glint * 17 - fleck * 0.93;
      albedo[k+1] = 134 + body * 0.99 + honey * 1.04 + glint * 19 - fleck * 1.015;
      albedo[k+2] = 66 + body * 0.82 + honey * 1.54 + glint * 17 - fleck * 0.80;
      albedo[k+3] = 255;
      const height = 153 + t * 0.33 - fiber * 1.12 - fleck * 2.05 + tooth * 1.11;
      relief[k] = height;
      relief[k+1] = 212 + fiber * 0.43 + fleck * 1.28 - t * 0.26 -
        glint * 43 + tooth * 0.74 + toe * 11;
      relief[k+2] = height;
      relief[k+3] = 255;
    }
  }

  return [
    texture(THREE, new Uint8Array(albedo.buffer), w, h, THREE.SRGBColorSpace, THREE.RepeatWrapping),
    texture(THREE, new Uint8Array(relief.buffer), w, h, THREE.NoColorSpace, THREE.RepeatWrapping)
  ];
}

function makeEndGrain(THREE) {
  const size = 128;
  const data = new Uint8ClampedArray(size * size * 4);
  const broad = grid(10, 11, 103);
  const fine = grid(39, 44, 106);
  const growth = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const t = i * 0.366 + 0.37 * Math.sin(i * 0.112) + 0.18 * Math.sin(i * 0.37);
    const f = t - Math.floor(t);
    const ridge = Math.max(0, 1 - 3.8 * Math.abs(f - 0.25));
    growth[i] = 9 * Math.sin(t * 6.28318530718) - 18 * ridge * ridge +
      6 * (noise(i, 9, 108) - 0.5);
  }
  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size;
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size;
      const a = u + 0.32, b = (v - 0.24) * 1.22;
      const r = Math.sqrt(a * a + b * b);
      const cloudy = field(broad, u, v), f = field(fine, u, v);
      const p = 18 + r * 87 + (cloudy - 0.5) * 2.65;
      const j = Math.floor(p);
      const late = growth[j] + (growth[j + 1] - growth[j]) * (p - j);
      const pore = Math.max(0, f - 0.68) * 114;
      const shade = late + (cloudy - 0.5) * 19 + (noise(x, y, 109) - 0.5) * 8 - pore;
      const k = (y * size + x) * 4;
      data[k] = 164 + shade;
      data[k+1] = 108 + shade * 0.93;
      data[k+2] = 55 + shade * 0.70;
      data[k+3] = 255;
    }
  }
  return texture(THREE, new Uint8Array(data.buffer), size, size,
    THREE.SRGBColorSpace, THREE.ClampToEdgeWrapping);
}