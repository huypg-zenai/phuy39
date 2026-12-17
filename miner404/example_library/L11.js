const TAU = 2 * Math.PI;

function clamp(x) {
  return Math.max(0, Math.min(1, x));
}

function fade(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function hash(x, y, seed) {
  let n = Math.imul(x + 97, 374761393) ^ Math.imul(y + 131, 668265263) ^
    Math.imul(seed + 19, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function angleDelta(a, b) {
  const d = a - b;
  return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d;
}

function texture(THREE, pixels, w, h, color, repeat) {
  const tex = new THREE.DataTexture(pixels, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function reflectionRoom(THREE) {
  const w = 512, h = 128;
  const pixels = new Float32Array(w * h * 4);
  // Two long, unequal panels separated by black flags, with softer return light at the back.
  const cards = [
    [-1.750, .430, .720, .964, -.221, -1.227, 8.8],
    [1.850, .520, .820, 1.035, .219, -1.278, 6.5],
    [-2.655, .169, .321, .946, .121, -1.229, 4.7],
    [2.695, .196, .371, .998, -.127, -1.252, 5.2]
  ];
  const columns = cards.map(c => {
    const row = new Float32Array(w * 3);
    for (let x = 0; x < w; x++) {
      const p = ((x + .5) / w - .5) * TAU;
      const a = angleDelta(Math.atan2(Math.cos(p), Math.sin(p)), c[0]);
      const softbox = 1 - fade(c[1], c[2], Math.abs(a));
      const face = .74 + .26 * (1 - fade(.030, c[2], Math.abs(a + .075)));
      row[3 * x] = c[6] * face * softbox;
      row[3 * x + 1] = c[3] + c[4] * a - .337 * a * a;
      row[3 * x + 2] = c[5] + .232 * a * a;
    }
    return row;
  });

  for (let y = 0; y < h; y++) {
    const e = ((y + .5) / h - .5) * Math.PI;
    const vertical = .71 + .29 * fade(-.83, .55, e);
    const room = .010 + .045 * (1 - fade(-1.30, -.56, e)) + .019 * fade(.99, 1.48, e);
    for (let x = 0; x < w; x++) {
      let light = 0;
      for (let k = 0; k < columns.length; k++) {
        const c = columns[k], top = c[3 * x + 1], bot = c[3 * x + 2];
        light += c[3 * x] * fade(bot - .188, bot + .183, e) *
          (1 - fade(top - .042, top + .048, e));
      }
      light *= vertical;
      const i = (y * w + x) * 4;
      pixels[i] = room * .95 + light * .966;
      pixels[i + 1] = room * .99 + light * .986;
      pixels[i + 2] = room * 1.07 + light;
      pixels[i + 3] = 1;
    }
  }

  const tex = new THREE.DataTexture(pixels, w, h, THREE.RGBAFormat, THREE.FloatType);
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.mapping = 303;
  tex.wrapS = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function glassU(a) {
  if (a < -1.25) return .145 * (a + Math.PI) / (Math.PI - 1.25);
  if (a < 1.24) return .145 + .709 * (a + 1.25) / 2.49;
  return .854 + .146 * (a - 1.24) / (Math.PI - 1.24);
}

function glassAngle(u) {
  if (u < .145) return -Math.PI + (Math.PI - 1.25) * u / .145;
  if (u < .854) return -1.25 + 2.49 * (u - .145) / .709;
  return 1.24 + (Math.PI - 1.24) * (u - .854) / .146;
}

function glassV(y) {
  return y < .78 ? .30 * y / .78 : .30 + .70 * (y - .78) / 8.42;
}

function glassY(v) {
  return v < .30 ? .78 * v / .30 : .78 + 8.42 * (v - .30) / .70;
}

function heelMarks() {
  const impressions = [
    [-.996, .312, .025, .030, -.20, .0115],
    [-.930, .291, .026, .031, -.09, .0124],
    [-.840, .273, .029, .032, .14, .0136],
    [-.722, .262, .033, .035, -.12, .0142],
    [-.525, .247, .039, .036, .16, .0158],
    [.172, .240, .037, .030, -.17, .0144],
    [.328, .249, .036, .032, .10, .0140]
  ];
  return impressions.map(p => {
    const r = 1.204;
    return {
      a: Math.asin(p[0] / r), y: p[1],
      wa: 1.08 * p[2] / Math.sqrt(r * r - p[0] * p[0]), wy: 1.08 * p[3],
      tilt: p[4], depth: 1.12 * p[5]
    };
  });
}

function markRelief(a, y, marks) {
  for (const p of marks) {
    const v = (y - p.y) / p.wy;
    const u = (a - p.a) / p.wa + p.tilt * v;
    const q = u * u + v * v;
    if (q < 1.38) {
      return -p.depth * (1 - fade(.12, .75, q)) +
        .0042 * fade(.48, .77, q) * (1 - fade(.93, 1.38, q));
    }
  }
  return 0;
}

function glassFinish(THREE, marks) {
  const w = 512, h = 384, sw = 64;
  const color = new Uint8Array(w * h * 4);
  const polish = new Uint8Array(sw * h * 4);
  // Broad low-frequency fill, independent of the sharper view-dependent reflections.
  const strips = [
    [-.760, .240, .440, 194, 6.165, -.94, -.660, .165, .335, 132, 6.566, .73],
    [.880, .300, .510, 150, 6.391, -.88, .770, .190, .390, 103, 6.547, -.95],
    [-2.346, .179, .375, 88, 6.211, -.76, -2.358, .153, .278, 73, 6.573, .50],
    [2.408, .184, .380, 96, 6.259, -.77, 2.402, .157, .290, 81, 6.552, -.64]
  ];
  const columns = [];
  for (let i = 0; i < w; i++) {
    const a = glassAngle((i + .5) / w);
    const c = strips[a < -1.47 ? 2 : a < .045 ? 0 : a < 1.62 ? 1 : 3];
    const d = angleDelta(a, c[0]);
    const front = angleDelta(a, .036) / .56;
    const left = angleDelta(a, -1.23) / .56;
    const right = angleDelta(a, 1.47) / .50;
    const back = angleDelta(a, Math.PI) / .58;
    const shadowEnd = Math.min(2.25 + .12 * Math.cos(2 * a - .3),
      1.62 + .64 * front * front, 1.79 + .56 * left * left,
      1.85 + .53 * right * right, 1.76 + .55 * back * back);
    columns.push({
      a, c, inward: c[0] < 0 ? 1 : -1,
      verge: shadowEnd + .005 * Math.sin(37 * a) + .004 * Math.cos(61 * a + .7),
      lowFill: .77 + .23 * (1 - fade(.035, .59, Math.abs(d))),
      foot: 1.6 * Math.cos(2 * a + .51) + 1.0 * Math.sin(3 * a - .71),
      dots: marks.filter(m => Math.abs(a - m.a) < 1.43 * m.wa)
    });
  }

  for (let j = 0; j < h; j++) {
    const y = glassY((j + .5) / h);
    const shoulder = fade(4.77, 6.40, y);
    const neckRoll = 1 - fade(6.55, 7.28, y);
    const neckTop = 1 - fade(7.78, 7.96, y);
    const low = 1 - fade(.23, 2.12, y);
    const toe = fade(.009, .167, y);
    const tensionLine = fade(.052, .076, y) * (1 - fade(.088, .115, y));
    const lipGlint = fade(.102, .115, y) * (1 - fade(.128, .155, y));
    const wall = .54 + .127 * fade(.43, 2.19, y) + .077 * fade(2.47, 4.50, y) +
      .27 * fade(4.54, 5.86, y);
    const heelRoll = fade(.068, .252, y) * (1 - fade(.52, 1.36, y));
    const amber = fade(7.20, 7.49, y) * (1 - fade(7.71, 7.96, y));

    for (let i = 0; i < w; i++) {
      const col = columns[i], a = col.a, c = col.c, sign = col.inward;
      const grain = hash(i, j, 45);
      let light = 0;
      if (y < 6.69) {
        const d = angleDelta(a, c[0] + sign * .123 * shoulder - sign * .026 * low);
        const b = Math.abs(d);
        const top = c[4] + c[5] * d - .30 * b - .91 * d * d;
        const inwardEdge = sign * d > 0;
        const skirt = c[2] - .051 * shoulder + .019 * low -
          (inwardEdge ? .075 : .025);
        const edge = 1 - fade(c[1] - .041 * shoulder - .036 * low +
          (inwardEdge ? .018 : 0), skirt, b);
        const face = .82 + .18 * (1 - fade(.023, c[1] + .135, Math.abs(d + .054)));
        const start = .12 + .73 * d * d;
        light = c[3] * edge * face * wall * fade(start, .81 + start, y) *
          (.48 + .52 * fade(1.15, 2.85, y)) *
          (1 - fade(top - .042, top + .061, y));
      }
      if (y > 6.38 && y < 7.96) {
        const d = angleDelta(a, c[6] - sign * .052 * neckRoll);
        const tip = c[10] + c[11] * d + 1.62 * d * d;
        const width = 1 - fade(c[7] - .035 * neckRoll, c[8], Math.abs(d));
        light += c[9] * width * fade(tip - .028, tip + .044, y) * neckTop *
          (.83 + .17 * (1 - fade(.018, c[8], Math.abs(d + .023))));
      }

      // Retain a subdued diffuse return while the glossy material supplies
      // the broad, view-dependent pair of studio reflections.
      light *= .56;
      const foot = 1 - fade(col.verge - .220, col.verge + .210, y + .009 * (grain - .5));
      const graphite = (28.2 + col.foot) * foot * col.lowFill + 3.6 * heelRoll;
      const speck = y > .48 && y < 7.63 && grain > .99918 ? 6 + 8 * hash(i, j, 44) : 0;
      const edgeGlint = lipGlint * (3.4 + 3.8 * col.lowFill) * (.93 + .07 * grain);
      const heel = toe * (1 - .30 * tensionLine);
      const wine = 4.9 * amber * (1 - .60 * fade(.11, .51, Math.abs(a + .04)));
      let red = (1.43 + .963 * light + .865 * graphite + speck + wine) * heel + .93 * edgeGlint;
      let green = (1.32 + .980 * light + .952 * graphite + .93 * speck + .64 * wine) * heel + .97 * edgeGlint;
      let blue = (1.27 + 1.018 * light + 1.094 * graphite + .83 * speck + .19 * wine) * heel + edgeGlint;
      if (y > .187 && y < .357) {
        for (const m of col.dots) {
          const v = (y - m.y) / m.wy, u = (a - m.a) / m.wa + m.tilt * v;
          const q = u * u + v * v;
          if (q > 1.38) continue;
          const dark = .043 + .957 * fade(.18, .80, q);
          const edge = fade(.49, .75, q) * (1 - fade(.85, 1.38, q));
          const rim = edge * (3 + 101 * fade(.13, 1.05, -.62 * u + .80 * v) +
            17 * fade(.49, 1.04, .39 * u - .88 * v));
          red = red * dark + .94 * rim;
          green = green * dark + .98 * rim;
          blue = blue * dark + rim;
        }
      }
      const k = (j * w + i) * 4;
      color[k] = Math.min(255, Math.round(red));
      color[k + 1] = Math.min(255, Math.round(green));
      color[k + 2] = Math.min(255, Math.round(blue));
      color[k + 3] = 255;
    }

    const fold = fade(6.22, 6.43, y) * (1 - fade(6.55, 6.76, y));
    const strength = (.30 + .36 * fade(.20, 1.71, y) + .30 * fade(2.29, 4.85, y)) *
      (1 - .49 * fold) * (.70 + .30 * toe) *
      (.30 + .70 * fade(1.55, 3.10, y));
    for (let i = 0; i < sw; i++) {
      const r = .190 - .025 * fade(5.96, 7.19, y) + .060 * low + .060 * fold +
        .057 * (1 - fade(.071, .35, y)) + (hash(i, j, 71) - .5) * (.004 + .008 * low);
      const k = (j * sw + i) * 4;
      polish[k] = polish[k + 1] = polish[k + 2] = Math.round(255 * r);
      polish[k + 3] = Math.round(255 * strength);
    }
  }
  const tone = texture(THREE, color, w, h, true, true);
  tone.name = 'Black glass with graded heel and fine molded dot rims';
  return { tone, polish: texture(THREE, polish, sw, h, false, true) };
}

function capsuleFinish(THREE) {
  const w = 192, h = 160;
  const tone = new Uint8Array(w * h * 4);
  const sat = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) {
    const y = 7.60 + 1.62 * (j + .5) / h;
    const roll = fade(8.755, 8.885, y);
    const hem = fade(7.649, 7.661, y) * (1 - fade(7.672, 7.693, y));
    const hemFace = fade(7.671, 7.683, y) * (1 - fade(7.707, 7.735, y));
    const underRoll = fade(8.724, 8.771, y) * (1 - fade(8.814, 8.865, y));
    for (let i = 0; i < w; i++) {
      const a = TAU * (i + .5) / w - Math.PI;
      const noise = hash(i, j, 26) - .5;
      const overlap = 1 - fade(.004, .031, Math.abs(angleDelta(a, 2.88)));
      const grain = .43 * Math.cos(17 * a) + .23 * Math.sin(37 * a + 1.4 * y);
      const satinLight = 3.7 * (1 - fade(.09, 1.06, Math.abs(angleDelta(a, -.66))));
      const edgeSheen = hemFace * (2.1 + 1.35 * Math.cos(a + .69));
      const v = Math.round(39.8 + satinLight + grain + .9 * noise -
        3.8 * underRoll - 6.2 * hem + 1.4 * roll - 3.1 * overlap + edgeSheen);
      const r = Math.round(255 * (.392 - .118 * roll + .030 * underRoll -
        .050 * hem + .010 * Math.cos(7 * a + .11 * y) + .020 * noise + .030 * overlap));
      const k = (j * w + i) * 4;
      tone[k] = tone[k + 1] = tone[k + 2] = v;
      sat[k] = sat[k + 1] = sat[k + 2] = r;
      tone[k + 3] = sat[k + 3] = 255;
    }
  }
  return {
    albedo: texture(THREE, tone, w, h, true, true),
    satin: texture(THREE, sat, w, h, false, true)
  };
}

function corkFinish(THREE, end) {
  const w = end ? 192 : 256, h = end ? 192 : 176;
  const nx = end ? 11 : 32, ny = end ? 11 : 6;
  const seed = end ? 197 : 83;
  const stride = nx + 4;
  const sites = [];
  for (let j = -2; j < ny + 2; j++) {
    for (let i = -2; i < nx + 2; i++) {
      const x = end ? i : (i + nx) % nx;
      sites.push([
        i + .03 + .94 * hash(x, j, seed),
        j + .05 + .90 * hash(x, j, seed + 1),
        hash(x, j, seed + 2), hash(x, j, seed + 3),
        hash(x, j, seed + 4), hash(x, j, seed + 5)
      ]);
    }
  }
  const data = new Uint8Array(w * h * 4);
  const bump = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) {
    const v0 = (j + .5) / h;
    const contact = end ? 1 : .72 + .28 * fade(.014, .181, v0);
    for (let i = 0; i < w; i++) {
      const u0 = (i + .5) / w, a = TAU * u0;
      const pin = hash(i, j, seed + 8);
      const fibre = hash(i >> 1, j >> 2, seed + 7);
      const grain = hash(i >> 2, j >> 1, seed + 6);
      const u = u0 * nx + .208 * Math.sin(19 * a + 15.1 * v0) +
        .091 * Math.sin(38 * a - 22.8 * v0) + .055 * Math.sin(71 * a + 49.2 * v0);
      const v = v0 * ny + .155 * Math.sin(13 * a + 8.6 * v0) +
        .079 * Math.sin(27 * a - 21.3 * v0) + .041 * Math.cos(57 * a + 45.7 * v0);
      const ix = Math.floor(u), iy = Math.floor(v);
      let d1 = 8, d2 = 8, first = sites[0], second = first;
      for (let dy = -1; dy <= 1; dy++) {
        const row = (iy + dy + 2) * stride + ix + 1;
        for (let dx = 0; dx < 3; dx++) {
          const s = sites[row + dx], du = u - s[0], dv = v - s[1];
          const d = du * du + dv * dv;
          if (d < d1) {
            second = first;
            first = s;
            d2 = d1;
            d1 = d;
          } else if (d < d2) {
            second = s;
            d2 = d;
          }
        }
      }
      const gap = Math.sqrt(d2) - Math.sqrt(d1);
      const seamTone = .46 * Math.min(first[3], second[3]) + .54 * Math.max(first[3], second[3]);
      const torn = .5 + .5 * Math.sin(10.3 * u - 11.6 * v + .72 * Math.sin(22.5 * v + 3.1 * u));
      const opening = (1 - fade(.28, .79, seamTone)) * (.43 + .57 * torn);
      const edge = .020 + .145 * opening + .035 * (fibre - .5);
      const crack = (1 - fade(edge * .31, edge + .016, gap)) * (.12 + 1.10 * opening);
      const woodyEdge = (1 - fade(edge * .57, edge + .117, gap)) * (.055 + .26 * opening);
      const xx = u - first[0] - (first[5] - .5) * .32;
      const yy = v - first[1] - (first[4] - .5) * .28;
      const shear = xx + (first[2] - .45) * .94 * yy;
      const fissure = shear * shear * (.97 - .47 * first[5]) +
        yy * yy * (2.43 + 1.43 * first[2]);
      const pit = (1 - fade(.003, .064 + .045 * first[5], fissure)) *
        fade(.55, .91, first[4]) * (.82 + .18 * grain);
      const grainX = xx + .18 - .44 * yy;
      const grainY = yy - .21 + .30 * first[5];
      const poreShape = grainX * grainX * (2.8 + 1.9 * first[2]) +
        grainY * grainY * (.81 + .66 * first[3]);
      const lenticel = fade(.32, .86, first[3]) * (1 - fade(.003, .037, poreShape)) *
        (.65 + .35 * fibre);
      const flecks = fade(.78, .995, fibre) * fade(.35, .89, pin) * .42 +
        fade(.891, .995, pin) * (.14 + .27 * grain);

      let split = 0;
      if (!end && u0 > .435 && u0 < .668) {
        const t = (u0 - .435) / .233;
        const track = .373 + .171 * t + .052 * Math.sin(16.7 * t) + .025 * Math.sin(39 * t);
        const shape = fade(.00, .24, t) * (1 - fade(.75, 1, t));
        const tornEdge = .45 + .55 * fade(-.83, .78, Math.sin(48 * t + .9 * fibre));
        split = .58 * shape * tornEdge *
          (1 - fade(.005, .021 + .014 * fibre, Math.abs(v0 - track)));
        const branch = track + .94 * (t - .47) + .042 * Math.sin(32 * t);
        const fork = .55 + 1.51 * (t - .70) + .036 * Math.sin(47 * t - .8);
        split += .58 * fade(.45, .54, t) * (1 - fade(.66, .79, t)) *
          (1 - fade(.004, .031, Math.abs(v0 - branch)));
        split += .65 * fade(.68, .75, t) * (1 - fade(.92, 1, t)) *
          (1 - fade(.005, .029, Math.abs(v0 - fork)));
      }
      const dark = clamp(1.22 * crack + woodyEdge + 1.05 * pit + .53 * flecks + .46 * lenticel + split);
      const patch = (first[2] - .5) * 44 + (grain - .5) * 17 +
        (fibre - .5) * 16 + (pin - .5) * 15;
      const amber = 5 * Math.sin(2 * a - 3.5 * v0) + 3.2 * Math.cos(5 * a + 11 * v0);
      const straw = fade(.82, .99, grain) * fade(.46, .95, pin) * 10;
      const k = (j * w + i) * 4;
      data[k] = Math.min(255, Math.round(contact * ((214 + patch + straw) * (1 - dark) + 47 * dark)));
      data[k + 1] = Math.round(contact * ((148 + amber + patch * .92 + straw) * (1 - dark) + 24 * dark));
      data[k + 2] = Math.round(contact * ((88 + .60 * amber + patch * .73 + .84 * straw) * (1 - dark) + 13 * dark));
      data[k + 3] = 255;
      const z = clamp(.72 + .105 * (first[2] - .5) + .093 * (fibre - .5) +
        .046 * (grain - .5) - .44 * crack - .46 * pit - .18 * flecks - .25 * lenticel - .43 * split);
      bump[k] = bump[k + 1] = bump[k + 2] = Math.round(255 * z);
      bump[k + 3] = 255;
    }
  }
  return {
    albedo: texture(THREE, data, w, h, true, !end),
    relief: texture(THREE, bump, w, h, false, !end)
  };
}

function profile(first, curves) {
  const rows = [];
  let p = first;
  for (let j = 0; j < curves.length; j++) {
    const [ax, ay, bx, by, ex, ey, count] = curves[j];
    for (let i = j ? 1 : 0; i <= count; i++) {
      const t = i / count, u = 1 - t, uu = u * u, tt = t * t;
      rows.push([
        p[0] * uu * u + 3 * ax * uu * t + 3 * bx * u * tt + ex * tt * t,
        p[1] * uu * u + 3 * ay * uu * t + 3 * by * u * tt + ey * tt * t,
        (ax - p[0]) * uu + 2 * (bx - ax) * u * t + (ex - bx) * tt,
        (ay - p[1]) * uu + 2 * (by - ay) * u * t + (ey - by) * tt
      ]);
    }
    p = [ex, ey];
  }
  return rows;
}

function lathe(THREE, rows, slices, kind, marks) {
  const az = [];
  for (let i = 0; i <= slices; i++) az.push(i * TAU / slices - Math.PI);
  if (marks) {
    for (const p of marks) {
      for (let i = -6; i <= 6; i++) az.push(p.a + p.wa * i * .198);
    }
    az.sort((a, b) => a - b);
  }
  const n = az.length;
  const sine = az.map(a => Math.sin(a)), cosine = az.map(a => Math.cos(a));
  const pos = new Float32Array(n * rows.length * 3);
  const nor = new Float32Array(pos.length);
  const uv = new Float32Array(n * rows.length * 2);
  const col = marks ? new Float32Array(pos.length) : null;
  const ind = [];
  const cork = kind === 2 || kind === 3;
  for (let j = 0; j < rows.length; j++) {
    const [r, y, dr, dy] = rows[j];
    const near = marks && y > .188 && y < .359 && r > 1.14;
    const foot = fade(.067, .28, y) * (1 - fade(.59, 2.19, y));
    for (let i = 0; i < n; i++) {
      const a = az[i], s = sine[i], c = cosine[i];
      let rad = r, yy = y, nr = dr, na = 0, albedo = .079 + .117 * foot;
      if (near && a > -1.075 && a < .35) {
        const d = markRelief(a, y, marks);
        if (d !== 0) {
          rad += d;
          na = (markRelief(a + .0002, y, marks) - markRelief(a - .0002, y, marks)) / .0004;
          nr += dy * (markRelief(a, y + .0002, marks) - markRelief(a, y - .0002, marks)) / .0004;
          albedo *= 1 + 52 * Math.min(0, d);
        }
      }
      if (cork) {
        rad += r * (.0042 * Math.cos(3 * a + .38) + .0021 * Math.sin(7 * a + 4 * y) +
          .0012 * Math.sin(13 * a - 8 * y) + .0013 * Math.cos(a - .6));
        yy += r * (.0049 * Math.cos(a + .6) + .0027 * Math.sin(5 * a + .2));
      }
      const idx = j * n + i, k = idx * 3, m = idx * 2;
      pos[k] = rad * s;
      pos[k + 1] = yy;
      pos[k + 2] = rad * c;
      const nx = dy * (s - na * c / Math.max(.001, rad));
      const nz = dy * (c + na * s / Math.max(.001, rad));
      const l = Math.sqrt(nx * nx + nz * nz + nr * nr) || 1;
      nor[k] = nx / l;
      nor[k + 1] = -nr / l;
      nor[k + 2] = nz / l;
      if (kind === 3) {
        uv[m] = .5 + pos[k] / .886;
        uv[m + 1] = .5 + pos[k + 2] / .886;
      } else {
        uv[m] = kind === 0 ? glassU(a) : (a + Math.PI) / TAU;
        uv[m + 1] = kind === 0 ? clamp(glassV(y)) : kind === 2 ?
          clamp((y - 9.144) / .440) : clamp((y - 7.60) / 1.62);
      }
      if (col) {
        col[k] = albedo * (1 - .037 * foot);
        col[k + 1] = albedo;
        col[k + 2] = albedo * (1 + .088 * foot);
      }
      if (j < rows.length - 1 && i < n - 1) {
        ind.push(idx, idx + 1, idx + n + 1, idx, idx + n + 1, idx + n);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(ind);
  return g;
}

function capsuleStamp(THREE, env) {
  const positions = [], normals = [], indices = [];
  const wide = .374, high = .149;
  function point(x, v) {
    const a = -1.150 + .762 * x;
    const y = 7.802 + high * v;
    const r = .4912 - .023 * (y - 7.802);
    positions.push(r * Math.sin(a), y, r * Math.cos(a));
    normals.push(Math.sin(a), .023, Math.cos(a));
  }
  function ink(coords, weight) {
    for (let j = 0; j < coords.length - 1; j++) {
      const a = coords[j], b = coords[j + 1];
      const dx = (b[0] - a[0]) * wide, dy = (b[1] - a[1]) * high;
      const l = Math.sqrt(dx * dx + dy * dy);
      const sx = -dy * weight / (l * wide), sy = dx * weight / (l * high);
      const k = positions.length / 3;
      point(a[0] - sx, a[1] - sy);
      point(b[0] - sx, b[1] - sy);
      point(b[0] + sx, b[1] + sy);
      point(a[0] + sx, a[1] + sy);
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    for (const p of coords) {
      const k = positions.length / 3;
      point(p[0], p[1]);
      for (let i = 0; i < 8; i++) {
        const f = i * TAU / 8;
        point(p[0] + weight * Math.cos(f) / wide, p[1] + weight * Math.sin(f) / high);
        indices.push(k, k + 1 + i, k + 1 + (i + 1) % 8);
      }
    }
  }

  ink([[.025,.146],[.022,.855],[.088,.891],[.168,.893],[.197,.829],[.211,.706],
    [.216,.342],[.207,.245],[.185,.173],[.094,.146],[.025,.146]], .0071);
  ink([[.002,.133],[.081,.133]], .0043);
  ink([[.259,.766],[.354,.924],[.367,.918],[.370,.132]], .0077);
  ink([[.307,.125],[.433,.125]], .0054);
  ink([[.454,.782],[.550,.940],[.563,.929],[.574,.133]], .0071);
  ink([[.508,.124],[.638,.124]], .0053);
  ink([[.664,.239],[.671,.142],[.766,.145],[.720,.321],[.694,.500],[.692,.675],
    [.716,.819],[.754,.908],[.800,.948],[.850,.937],[.890,.868],[.918,.740],
    [.925,.580],[.914,.404],[.884,.232],[.855,.145],[.965,.145],[.980,.241]], .0077);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setIndex(indices);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf3cb7c, metalness: .55, roughness: .32,
    envMap: env, envMapIntensity: .202,
    emissive: 0xd5a45e, emissiveIntensity: .76,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
  });
  const stamp = new THREE.Mesh(g, mat);
  stamp.name = 'Tiny warm gold stamp on the front-left of the sleeve';
  return stamp;
}

export default function generate(THREE) {
  const root = new THREE.Group();
  root.name = 'Upright unlabeled black glass wine bottle with raised cork';
  const env = reflectionRoom(THREE);
  const marks = heelMarks();
  const finish = glassFinish(THREE, marks);
  const foil = capsuleFinish(THREE);
  const side = corkFinish(THREE, false), end = corkFinish(THREE, true);

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x2a2929, vertexColors: true, metalness: .004,
    roughness: 1, roughnessMap: finish.polish, ior: 1.53,
    specularIntensity: .32, specularIntensityMap: finish.polish,
    clearcoat: .003, clearcoatRoughness: .221,
    emissive: 0xffffff, emissiveMap: finish.tone, emissiveIntensity: 1,
    envMap: env, envMapIntensity: .95
  });
  glass.name = 'Near-black polished glass with paired vertical highlights';

  const capsule = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, map: foil.albedo, metalness: .32,
    roughness: 1, roughnessMap: foil.satin,
    ior: 1.47, specularIntensity: .39, clearcoat: .031, clearcoatRoughness: .33,
    envMap: env, envMapIntensity: .219
  });
  capsule.name = 'Satin black neck foil with a fine folded hem';

  const lip = new THREE.MeshPhysicalMaterial({
    color: 0x292829, metalness: .057, roughness: .161,
    ior: 1.54, specularIntensity: .42, clearcoat: .091, clearcoatRoughness: .171,
    envMap: env, envMapIntensity: .410
  });
  const inside = new THREE.MeshStandardMaterial({ color: 0x2a2523, roughness: .86 });
  const bark = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: side.albedo, bumpMap: side.relief, bumpScale: .0075, roughness: .94
  });
  const cut = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: end.albedo, bumpMap: end.relief, bumpScale: .0021, roughness: .96
  });

  function put(name, start, curves, slices, kind, material, dots) {
    const mesh = new THREE.Mesh(lathe(THREE, profile(start, curves), slices, kind, dots), material);
    mesh.name = name;
    root.add(mesh);
  }

  put('Bottle wall, recessed glass punt, and molded ••••• and ••', [0, .282], [
    [.25, .282, .478, .242, .682, .136, 11],
    [.788, .081, .876, .013, .965, .004, 9],
    [1.012, -.001, 1.062, -.002, 1.101, .020, 8],
    [1.131, .036, 1.154, .068, 1.172, .111, 12],
    [1.201, .180, 1.213, .299, 1.214, .454, 48],
    [1.216, .748, 1.217, 1.230, 1.221, 1.874, 13],
    [1.226, 2.546, 1.232, 3.195, 1.238, 3.958, 12],
    [1.242, 4.392, 1.256, 4.755, 1.253, 5.016, 14],
    [1.249, 5.342, 1.163, 5.680, 1.037, 5.944, 18],
    [.916, 6.197, .758, 6.353, .649, 6.546, 18],
    [.566, 6.693, .518, 6.885, .495, 7.067, 14],
    [.471, 7.259, .466, 7.464, .464, 7.674, 12],
    [.460, 8.011, .445, 8.445, .446, 8.750, 8],
    [.447, 8.914, .455, 8.986, .452, 9.024, 6],
    [.449, 9.058, .427, 9.077, .402, 9.079, 5],
    [.377, 9.081, .363, 9.055, .362, 9.018, 5],
    [.360, 8.934, .358, 8.833, .358, 8.753, 5]
  ], 128, 0, glass, marks);

  put('Fitted foil sleeve and rounded pressure collar', [.464, 7.650], [
    [.474, 7.650, .487, 7.647, .492, 7.651, 4],
    [.494, 7.653, .494, 7.667, .492, 7.681, 4],
    [.483, 8.071, .457, 8.503, .461, 8.697, 16],
    [.462, 8.735, .458, 8.761, .471, 8.779, 6],
    [.488, 8.801, .504, 8.820, .506, 8.850, 6],
    [.509, 8.918, .509, 8.991, .505, 9.018, 6],
    [.502, 9.038, .490, 9.050, .469, 9.051, 5],
    [.458, 9.052, .449, 9.050, .445, 9.044, 3],
    [.442, 9.029, .445, 8.991, .446, 8.953, 3]
  ], 96, 1, capsule);

  put('Exposed polished lip and return into the neck bore', [.445, 8.994], [
    [.456, 9.000, .462, 9.021, .465, 9.046, 5],
    [.468, 9.078, .467, 9.106, .463, 9.128, 6],
    [.459, 9.149, .437, 9.158, .414, 9.159, 6],
    [.395, 9.161, .379, 9.156, .369, 9.142, 5],
    [.362, 9.131, .360, 9.111, .361, 9.085, 5],
    [.362, 9.054, .360, 9.007, .360, 8.970, 4]
  ], 96, 1, lip);

  put('Recess below the inserted stopper', [0, 8.771], [
    [.120, 8.771, .311, 8.771, .366, 8.771, 3],
    [.367, 8.779, .367, 8.792, .365, 8.801, 3],
    [.310, 8.801, .120, 8.801, 0, 8.801, 3]
  ], 48, 1, inside);

  put('Natural honey-brown cork, fissures and fine pores', [0, 8.936], [
    [.130, 8.936, .248, 8.936, .334, 8.936, 3],
    [.353, 8.936, .362, 8.955, .362, 8.986, 5],
    [.364, 9.056, .377, 9.114, .402, 9.158, 9],
    [.431, 9.217, .452, 9.321, .455, 9.413, 14],
    [.458, 9.478, .453, 9.542, .438, 9.569, 11]
  ], 112, 2, bark);

  put('Flat cork crown and softened end-grain edge', [.438, 9.569], [
    [.428, 9.583, .404, 9.590, .376, 9.593, 7],
    [.328, 9.599, .274, 9.600, .221, 9.601, 7],
    [.150, 9.603, .075, 9.603, 0, 9.603, 8]
  ], 112, 3, cut);

  root.add(capsuleStamp(THREE, env));
  return root;
}