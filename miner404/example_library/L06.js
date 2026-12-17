export default function generate(THREE) {
  const root = new THREE.Group();
  root.name = "Cobalt glazed ceramic mug with two loop handles";

  const height = 2.455;
  const unit = 0.25;
  const tau = 2 * Math.PI;

  function mix(a, b, t) {
    return a + (b - a) * t;
  }

  function smooth(x) {
    const t = Math.max(0, Math.min(1, x));
    return t * t * (3 - 2 * t);
  }

  function bez(a, b, c, d, t) {
    const w = 1 - t;
    return w * w * w * a + 3 * w * w * t * b + 3 * w * t * t * c + t * t * t * d;
  }

  function slope(a, b, c, d, t) {
    const w = 1 - t;
    return 3 * (w * w * (b - a) + 2 * w * t * (c - b) + t * t * (d - c));
  }

  const profile = [];
  let previous = [0, 0.074];
  let profileLength = 0;

  function section(b, c, d, steps, interior = false) {
    const a = previous;
    for (let i = profile.length ? 1 : 0; i <= steps; i++) {
      const t = i / steps;
      const r = bez(a[0], b[0], c[0], d[0], t);
      const y = bez(a[1], b[1], c[1], d[1], t);
      const dr = slope(a[0], b[0], c[0], d[0], t);
      const dy = slope(a[1], b[1], c[1], d[1], t);
      const n = Math.hypot(dr, dy);
      if (profile.length) {
        const p = profile[profile.length - 1];
        profileLength += Math.hypot(r - p.r, y - p.y);
      }
      profile.push({ r, y, nr: dy / n, ny: -dr / n, arc: profileLength, interior });
    }
    previous = d;
  }

  // A glazed recess and a narrow, bare bearing surface under the rounded heel.
  section([0.249, 0.074], [0.568, 0.077], [0.710, 0.068], 11);
  section([0.749, 0.06553], [0.772, 0.054], [0.786, 0.034], 9);
  const clayStart = profile.length - 1;
  section([0.7993, 0.015], [0.796, 0], [0.815, 0], 9);
  section([0.831, 0], [0.845, 0.001], [0.858, 0.023], 11);
  const glazeStart = profile.length - 1;

  section([0.8846, 0.068], [0.911, 0.088], [0.927, 0.155], 17);
  section([0.946, 0.2346], [0.949, 0.349], [0.955, 0.484], 17);
  section([0.9622, 0.646], [0.969, 0.958], [0.980, 1.233], 19);
  section([0.991, 1.508], [0.994, 1.890], [1.002, 2.212], 20);
  section([1.004, 2.2925], [1.009, 2.341], [1.008, 2.377], 12);

  // The drinking edge turns continuously over the crown into the glazed bowl.
  section([1.007, 2.413], [0.984, height], [0.951, height], 18);
  const crown = profile.length - 1;
  section([0.921, height], [0.8955, 2.425], [0.892, 2.385], 18, true);
  section([0.8895, 2.3564], [0.892, 2.330], [0.891, 2.296], 10, true);
  section([0.8895, 2.245], [0.890, 2.187], [0.888, 2.107], 10, true);
  section([0.883, 1.907], [0.881, 1.543], [0.875, 1.221], 17, true);
  section([0.869, 0.899], [0.860, 0.555], [0.845, 0.386], 16, true);
  section([0.835, 0.27333], [0.804, 0.218], [0.724, 0.194], 15, true);
  section([0.634, 0.167], [0.234, 0.177], [0, 0.177], 16, true);

  const clayArc = profile[clayStart].arc;
  const glazeArc = profile[glazeStart].arc;

  function glazeV(p) {
    return 0.035 + 0.93 * (p.arc - glazeArc) / (profileLength - glazeArc);
  }

  const crownV = glazeV(profile[crown]);

  function rise(sign) {
    return sign > 0 ? 0.020 : -0.017;
  }

  function rootY(top, sign) {
    return (top ? 2.029 : 0.576) + rise(sign);
  }

  function jointDistance(y, cosine, sign) {
    const top = y > 1.30;
    const dy = (y - rootY(top, sign)) / (top ? 0.246 : 0.239);
    const dc = cosine / (top ? 0.252 : 0.244);
    return dy * dy + dc * dc;
  }

  function outerTone(y, joint) {
    const heel = 1 - smooth((y - 0.024) / 0.52);
    const lip = smooth((y - 2.313) / 0.142);
    const pool = smooth(1 - 0.80 * joint);
    return [
      (1 - 0.09 * heel + 0.14 * lip) * (1 - 0.24 * pool),
      (1 - 0.137 * heel + 0.103 * lip) * (1 - 0.32 * pool),
      (1 - 0.081 * heel + 0.053 * lip) * (1 - 0.21 * pool)
    ];
  }

  function innerTone(y) {
    const depth = height - y;
    const lip = smooth(1 - depth / 0.142);
    const shade = smooth((depth - 0.033) / 0.218);
    const deep = smooth((depth - 0.225) / 1.73);
    const pool = smooth((depth - 0.051) / 0.087) *
      (1 - smooth((depth - 0.16) / 0.23));
    return [
      (1 + 0.14 * lip) * (1 - 0.63 * shade - 0.144 * deep - 0.049 * pool),
      (1 + 0.103 * lip) * (1 - 0.678 * shade - 0.137 * deep - 0.064 * pool),
      (1 + 0.053 * lip) * (1 - 0.568 * shade - 0.154 * deep - 0.041 * pool)
    ];
  }

  function radiusAt(y) {
    if (y <= profile[glazeStart].y) return profile[glazeStart].r;
    if (y >= height) return profile[crown].r;
    let lo = glazeStart;
    let hi = crown;
    while (hi - lo > 1) {
      const k = (lo + hi) >> 1;
      if (profile[k].y <= y) lo = k;
      else hi = k;
    }
    const a = profile[lo];
    const b = profile[hi];
    return mix(a.r, b.r, (y - a.y) / (b.y - a.y));
  }

  const swell = 0.013;

  function wallX(y, z, sign) {
    const r0 = radiusAt(y);
    let r = r0;
    for (let i = 0; i < 3; i++) {
      r = r0 + swell * smooth(1 - jointDistance(y, z / r, sign));
    }
    return Math.sqrt(Math.max(0, r * r - z * z));
  }

  function hash(x, y, seed) {
    let n = Math.imul(x + 19, 374761393) ^ Math.imul(y + 43, 668265263) ^ seed;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function fade(t) {
    return t * t * t * (t * (6 * t - 15) + 10);
  }

  function noise(u, v, nx, ny, seed) {
    const px = (u - Math.floor(u)) * nx;
    const py = (v - Math.floor(v)) * ny;
    const x = Math.floor(px);
    const y = Math.floor(py);
    const xx = (x + 1) % nx;
    const yy = (y + 1) % ny;
    const s = fade(px - x);
    const t = fade(py - y);
    return mix(
      mix(hash(x, y, seed), hash(xx, y, seed), s),
      mix(hash(x, yy, seed), hash(xx, yy, seed), s),
      t
    ) - 0.5;
  }

  function makeMap(data, width, length, colorSpace) {
    const m = new THREE.DataTexture(
      data, width, length, THREE.RGBAFormat, THREE.UnsignedByteType
    );
    m.colorSpace = colorSpace;
    m.wrapS = THREE.RepeatWrapping;
    m.wrapT = THREE.RepeatWrapping;
    m.magFilter = THREE.LinearFilter;
    m.minFilter = THREE.LinearMipmapLinearFilter;
    m.generateMipmaps = true;
    m.anisotropy = 4;
    m.needsUpdate = true;
    return m;
  }

  function firedSurface(isHandle) {
    const w = isHandle ? 96 : 512;
    const h = 192;
    const rgb = new Uint8Array(4 * w * h);
    const coat = new Uint8Array(rgb.length);
    const flow = new Float32Array(w);
    const loading = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      const a = tau * (x + 0.5) / w;
      flow[x] = Math.sin(3 * a + 0.4) + 0.35 * Math.sin(7 * a);
      loading[x] = 0.85 * Math.cos(2 * a - 0.6) + 0.55 * Math.cos(5 * a + 0.2);
    }
    for (let y = 0; y < h; y++) {
      const v = (y + 0.5) / h;
      const roll = isHandle ? 0 : 1 - smooth(Math.abs(v - crownV) / 0.034);
      const inside = isHandle ? 0 : smooth((v - crownV) / 0.035);
      const front = isHandle ? 0 :
        smooth((v - 0.034) / 0.006) * smooth((crownV - v) / 0.009);
      const axis = 0.841 + 0.0012 * Math.sin(8 * v - 1);
      const layer = 0.75 * Math.sin(13 * v + 0.31);
      for (let x = 0; x < w; x++) {
        const u = (x + 0.5) / w;
        const grain = hash(x, y, 9173);
        const fleck = 6.8 * (grain - 0.5) - (grain < 0.035 ? 4.5 : 0);
        const deposit = loading[x] + flow[x] * layer +
          2.1 * noise(u, v, isHandle ? 12 : 72, 53, 3307);
        const tone = fleck + deposit;
        const d = Math.abs(u - axis);
        const streak = front * (1 - smooth((d - 0.009) / 0.003));
        const k = 4 * (x + w * y);
        rgb[k] = mix(5 + 0.23 * tone, 219 + fleck, streak);
        rgb[k + 1] = mix(75 + tone - 7 * inside, 232 + fleck, streak);
        rgb[k + 2] = mix(149 + 1.2 * tone + 2 * roll, 241 + fleck, streak);
        rgb[k + 3] = 255;
        coat[k] = 240 + 2.2 * fleck;
        coat[k + 1] = 205 + 2 * tone + 7 * inside - 9 * roll;
        coat[k + 2] = 255;
        coat[k + 3] = 255;
      }
    }
    return {
      pigment: makeMap(rgb, w, h, THREE.SRGBColorSpace),
      finish: makeMap(coat, w, h, THREE.NoColorSpace)
    };
  }

  function glazedMaterial(maps, loop) {
    return new THREE.MeshPhysicalMaterial({
      name: loop ? "Glossy cobalt on the pulled handles" : "Fired cobalt glaze",
      color: 0xffffff,
      map: maps.pigment,
      vertexColors: true,
      metalness: 0,
      roughness: loop ? 0.137 : 0.147,
      roughnessMap: maps.finish,
      bumpMap: maps.finish,
      bumpScale: loop ? 0.000071 : 0.000105,
      ior: 1.55,
      specularIntensity: 1,
      specularColor: 0xf9fbff,
      clearcoat: 1,
      clearcoatMap: maps.finish,
      clearcoatRoughness: loop ? 0.036 : 0.038,
      clearcoatRoughnessMap: maps.finish
    });
  }

  function makeClay() {
    const w = 160;
    const h = 24;
    const data = new Uint8Array(w * h * 4);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const grain = hash(i, j, 8237);
        const fleck = 13 * (grain - 0.5) + 6 * noise(i / w, j / h, 47, 8, 9967)
          - (grain < 0.035 ? 7 : 0);
        const edge = smooth((j / h - 0.63) / 0.35);
        const k = 4 * (j * w + i);
        data[k] = Math.round(184 + fleck - 3 * edge);
        data[k + 1] = Math.round(171 + 0.92 * fleck - 4 * edge);
        data[k + 2] = Math.round(153 + 0.78 * fleck - 5 * edge);
        data[k + 3] = 255;
      }
    }
    return new THREE.MeshStandardMaterial({
      name: "Bare buff ceramic at the bearing edge",
      map: makeMap(data, w, h, THREE.SRGBColorSpace),
      metalness: 0,
      roughness: 0.88
    });
  }

  const mainMaps = firedSurface(false);
  const glaze = glazedMaterial(mainMaps, false);
  const loopGlaze = glazedMaterial(firedSurface(true), true);
  const clay = makeClay();
  const underneath = new THREE.MeshPhysicalMaterial({
    name: "Blue glaze in the foot recess",
    color: 0xffffff,
    vertexColors: true,
    metalness: 0,
    roughness: 0.275,
    ior: 1.52,
    specularIntensity: 0.79,
    clearcoat: 0.30,
    clearcoatRoughness: 0.15
  });

  function bodyMesh() {
    const sides = 160;
    const cols = sides + 1;
    const angles = [];
    for (let j = 0; j <= sides; j++) {
      const a = j === sides ? 0 : tau * j / sides;
      angles.push({
        s: Math.sin(a),
        c: Math.cos(a),
        wipe: 0.00165 * Math.sin(13 * a + 0.77)
          + 0.0011 * Math.sin(31 * a + 1.21) + 0.0007 * Math.sin(57 * a + 0.49)
      });
    }

    const pos = [];
    const normals = [];
    const uv = [];
    const colors = [];
    const faces = [];
    const geo = new THREE.BufferGeometry();

    function surface(start, end, part) {
      const firstVertex = pos.length / 3;
      const firstFace = faces.length;

      for (let i = start; i <= end; i++) {
        const p = profile[i];
        const wipe = smooth(p.y / 0.023) * (1 - smooth((p.y - 0.023) / 0.057))
          * smooth((p.r - 0.809) / 0.045);
        const outside = part === 2 && !p.interior;
        const insideTone = p.interior ? innerTone(p.y) : null;
        const v = part === 2 ? glazeV(p) : part === 1
          ? 0.11 + 0.80 * (p.arc - clayArc) / (glazeArc - clayArc)
          : 0.14 + 0.66 * p.arc / clayArc;

        for (let j = 0; j <= sides; j++) {
          const { s, c, wipe: jag } = angles[j];
          const side = s < 0 ? -1 : 1;
          const d = outside ? jointDistance(p.y, c, side) : 2;
          const q = 1 - d;
          const delta = wipe * jag;
          const r = p.r - delta * p.ny + swell * smooth(q);
          const y = p.y + delta * p.nr;
          pos.push(unit * r * s, unit * (y - height / 2), unit * r * c);
          uv.push(j / sides, v);

          if (q > 0 && p.nr > 0.1) {
            const top = p.y > 1.30;
            const wy = top ? 0.246 : 0.239;
            const wc = top ? 0.252 : 0.244;
            const change = 6 * swell * q * (1 - q);
            const ry = -p.ny / p.nr - 2 * change * (p.y - rootY(top, side)) / (wy * wy);
            const ra = 2 * change * c * s / (wc * wc);
            const nx = r * s - ra * c;
            const ny = -r * ry;
            const nz = r * c + ra * s;
            const n = Math.hypot(nx, ny, nz);
            normals.push(nx / n, ny / n, nz / n);
          } else {
            normals.push(p.nr * s, p.ny, p.nr * c);
          }

          if (outside) {
            const t = outerTone(p.y, d);
            colors.push(t[0], t[1], t[2]);
          } else if (p.interior) {
            colors.push(insideTone[0], insideTone[1], insideTone[2]);
          } else if (part === 0) {
            colors.push(0.004, 0.058, 0.255);
          } else {
            colors.push(1, 1, 1);
          }
        }
      }

      for (let k = start + 1; k <= end; k++) {
        for (let j = 0; j < sides; j++) {
          const a = firstVertex + (k - start - 1) * cols + j;
          const b = a + cols;
          if (profile[k - 1].r > 0) faces.push(a, a + 1, b);
          if (profile[k].r > 0) faces.push(a + 1, b + 1, b);
        }
      }
      geo.addGroup(firstFace, faces.length - firstFace, part);
    }

    surface(0, clayStart, 0);
    surface(clayStart, glazeStart, 1);
    surface(glazeStart, profile.length - 1, 2);

    geo.setIndex(faces);
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));

    const mesh = new THREE.Mesh(geo, [underneath, clay, glaze]);
    mesh.name = "Rounded heel, rolled rim, and deep ceramic bowl";
    return mesh;
  }

  const route = [
    [[1.077, 2.062], [1.149, 2.084], [1.220, 2.115], [1.315, 2.112]],
    [[1.315, 2.112], [1.558, 2.104], [1.713, 1.902], [1.738, 1.631]],
    [[1.738, 1.631], [1.765, 1.338], [1.628, 0.996], [1.418, 0.805]],
    [[1.418, 0.805], [1.295, 0.693], [1.168, 0.620], [1.054, 0.607]]
  ];
  const breadth = [0.120, 0.117, 0.084, 0.110, 0.137];
  const depth = [0.120, 0.119, 0.107, 0.115, 0.133];

  function loopPath(sign) {
    const points = [];
    const offset = rise(sign);
    const spread = sign > 0 ? 1 : 0.997;
    const steps = 28;
    let arc = 0;

    for (let k = 0; k < route.length; k++) {
      const [a, b, c, d] = route[k];
      for (let i = k === 0 ? 0 : 1; i <= steps; i++) {
        const t = i / steps;
        const x = 1 + spread * (bez(a[0], b[0], c[0], d[0], t) - 1);
        const y = bez(a[1], b[1], c[1], d[1], t) + offset;
        const dx = spread * slope(a[0], b[0], c[0], d[0], t);
        const dy = slope(a[1], b[1], c[1], d[1], t);
        const n = Math.hypot(dx, dy);
        const s = smooth(t);
        if (points.length) {
          const p = points[points.length - 1];
          arc += Math.hypot(x - p.x, y - p.y);
        }
        points.push({
          x, y, arc, tx: dx / n, ty: dy / n,
          a: mix(breadth[k], breadth[k + 1], s) * (sign > 0 ? 1 : 0.988),
          b: mix(depth[k], depth[k + 1], s) * (sign > 0 ? 1 : 0.991)
        });
      }
    }
    return points;
  }

  function sectionPoint(p, c, s) {
    const inPlane = p.a * c * (1 + 0.023 * c);
    return [
      p.x - p.ty * inPlane,
      p.y + p.tx * inPlane,
      p.b * s * (1 + 0.043 * c)
    ];
  }

  // The pressed ends flare onto the curved wall rather than ending on flat pads.
  function socketPoint(p, top, sign, t, c, s) {
    const dir = top ? 1 : -1;
    const center = rootY(top, sign);
    const h = (top ? 0.170 : 0.162) + (top ? 0.009 : 0.006) * c;
    const w = (top ? 0.172 : 0.164) * (1 + 0.042 * c) * (sign > 0 ? 1 : 0.992);
    const ay = center + dir * h * c;
    const az = w * s;
    const by = center + dir * (h - 0.043) * c;
    const bz = (w - 0.042) * s;
    const ax = wallX(ay, az, sign) - 0.0018;
    const bx = wallX(by, bz, sign) - 0.0007;
    const d = sectionPoint(p, c, s);
    const neck = top ? 0.033 : 0.038;
    return [
      bez(ax, bx, d[0] - dir * p.tx * neck, d[0], t),
      bez(ay, by, d[1] - dir * p.ty * neck, d[1], t),
      bez(az, bz, d[2], d[2], t)
    ];
  }

  function handleMesh(sign) {
    const path = loopPath(sign);
    const end = path[path.length - 1];
    const sides = 54;
    const cols = sides + 1;
    const blend = 19;
    const rows = path.length + 2 * blend;
    const topLength = 0.10;
    const bottomLength = 0.115;
    const fullLength = topLength + end.arc + bottomLength;
    const pos = [];
    const uv = [];
    const colors = [];
    const index = [];

    for (let i = 0; i < rows; i++) {
      let arc;
      let t = 0;
      const top = i < blend;
      const bottom = i >= blend + path.length;
      const p = top ? path[0] : bottom ? end : path[i - blend];
      if (top) {
        t = i / blend;
        arc = topLength * t;
      } else if (bottom) {
        t = (rows - 1 - i) / blend;
        arc = fullLength - bottomLength * t;
      } else {
        arc = topLength + p.arc;
      }

      const fromWall = Math.min(arc, fullLength - arc);
      const match = 1 - smooth(fromWall / 0.213);
      const throat = smooth(fromWall / 0.087) * (1 - smooth((fromWall - 0.084) / 0.235));

      for (let j = 0; j <= sides; j++) {
        const a = j === sides ? 0 : tau * j / sides;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const q = top || bottom ? socketPoint(p, top, sign, t, c, s) : sectionPoint(p, c, s);
        pos.push(sign * unit * q[0], unit * (q[1] - height / 2), unit * q[2]);
        uv.push(j / sides + (sign < 0 ? 0.376 : 0), 0.027 + 0.946 * arc / fullLength);

        const inner = smooth((0.22 - c) / 1.22);
        let r = 0.985 - inner * (0.179 + 0.072 * throat);
        let g = 0.960 - inner * (0.258 + 0.103 * throat);
        let b = 0.953 - inner * (0.182 + 0.079 * throat);
        if (match > 0) {
          const wd = jointDistance(q[1], q[2] / radiusAt(q[1]), sign);
          const wallTone = outerTone(q[1], wd);
          r = mix(r, wallTone[0], match);
          g = mix(g, wallTone[1], match);
          b = mix(b, wallTone[2], match);
        }
        colors.push(r, g, b);
      }
    }

    for (let i = 0; i < rows - 1; i++) {
      for (let j = 0; j < sides; j++) {
        const a = i * cols + j;
        const b = a + cols;
        if (sign > 0) {
          index.push(a, a + 1, b, a + 1, b + 1, b);
        } else {
          index.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setIndex(index);
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const norm = geo.getAttribute("normal");
    const e = 0.0025;
    for (let i = 0; i < rows; i++) {
      const first = i * cols;
      const seam = first + sides;
      const merge = 1 - smooth(Math.min(i, rows - 1 - i) / 10);
      for (let j = 0; j < sides; j++) {
        const k = first + j;
        let x = norm.getX(k);
        let y = norm.getY(k);
        let z = norm.getZ(k);

        if (j === 0) {
          x += norm.getX(seam);
          y += norm.getY(seam);
          z += norm.getZ(seam);
          const n = Math.hypot(x, y, z);
          x /= n;
          y /= n;
          z /= n;
        }

        if (merge > 0) {
          const py = pos[3 * k + 1] / unit + height / 2;
          const pz = pos[3 * k + 2] / unit;
          const wy = -(wallX(py + e, pz, sign) - wallX(py - e, pz, sign)) / (2 * e);
          const wz = -(wallX(py, pz + e, sign) - wallX(py, pz - e, sign)) / (2 * e);
          const n = Math.hypot(1, wy, wz);
          x = mix(x, sign / n, merge);
          y = mix(y, wy / n, merge);
          z = mix(z, wz / n, merge);
        }

        const n = Math.hypot(x, y, z);
        norm.setXYZ(k, x / n, y / n, z / n);
        if (j === 0) norm.setXYZ(seam, x / n, y / n, z / n);
      }
    }

    const mesh = new THREE.Mesh(geo, loopGlaze);
    mesh.name = sign > 0 ? "Right cobalt loop" : "Left cobalt loop";
    return mesh;
  }

  root.add(bodyMesh(), handleMesh(-1), handleMesh(1));
  return root;
}