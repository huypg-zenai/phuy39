export default function generate(THREE) {
  const root = new THREE.Group();
  root.name = "Silver oval-link necklace with pavé crescents";

  const pi = Math.PI;
  const frontAxis = new THREE.Vector3(0, 0, 1);
  const point = (x, y, z = 0) => new THREE.Vector3(x, -y, z);
  const unit = 0.001;
  const originX = 555, originY = 391;

  function smooth(a, b, x) {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  function placeGeometry(g) {
    g.translate(-originX, originY, 0);
    g.scale(unit, unit, unit);
    return g;
  }

  function reflectionMap() {
    const w = 256, h = 128, peak = 6.1;
    const rgba = new Uint8Array(w * h * 4);
    const up = new THREE.Vector3(0, 1, 0);
    const cards = [
      [-0.53, 0.42, 0.74, 0.32, 0.65, 0.073, 1.69, -0.30],
      [0.61, 0.35, 0.71, 0.25, 0.61, 0.061, 1.44, 0.28],
      [-0.09, 0.96, 0.25, 0.63, 0.32, 0.090, 1.88, 0.07],
      [-0.73, 0.20, 0.65, 0.055, 0.72, 0.016, 5.94, -0.36],
      [0.84, 0.26, 0.48, 0.074, 0.48, 0.018, 5.54, 0.32],
      [0.34, -0.39, 0.85, 0.45, 0.057, 0.022, 3.61, 0.16],
      [-0.31, 0.29, 0.91, 0.032, 0.24, 0.018, 3.42, -0.34],
      [0.07, 0.63, -0.78, 0.56, 0.31, 0.064, 1.77, 0.09],
      [-0.87, 0.08, -0.49, 0.096, 0.64, 0.026, 3.81, 0.40],
      [0.72, 0.03, -0.70, 0.16, 0.69, 0.043, 2.67, -0.20],
      [0.06, -0.64, 0.76, 0.58, 0.13, 0.061, 0.81, 0.03],
      [-0.25, -0.80, -0.52, 0.47, 0.16, 0.068, 1.03, 0.14],
      [-0.43, -0.33, -0.84, 0.36, 0.061, 0.022, 2.97, -0.11]
    ].map(c => {
      const n = new THREE.Vector3(c[0], c[1], c[2]).normalize();
      const a = new THREE.Vector3().crossVectors(up, n).normalize();
      const b = new THREE.Vector3().crossVectors(n, a).normalize();
      const r = a.multiplyScalar(Math.cos(c[7])).addScaledVector(b, Math.sin(c[7]));
      return [n, r, new THREE.Vector3().crossVectors(n, r), c[3], c[4], c[5], c[6]];
    });
    const az = Array.from({ length: w }, (_, i) => {
      const a = 2 * pi * ((i + 0.5) / w - 0.5);
      return [Math.cos(a), Math.sin(a)];
    });
    const d = new THREE.Vector3();
    for (let y = 0; y < h; y++) {
      const lat = pi * ((y + 0.5) / h - 0.5);
      const cl = Math.cos(lat), sl = Math.sin(lat);
      for (let x = 0; x < w; x++) {
        d.set(cl * az[x][0], sl, cl * az[x][1]);
        let val = 0.18 + 0.272 * smooth(-0.88, 0.78, d.y);
        val -= 0.209 * smooth(0.82, 0.998, 0.979 * d.z + 0.197 * d.x - 0.065 * d.y);
        val -= 0.161 * smooth(0.80, 0.996, -0.977 * d.z - 0.21 * d.y);
        val -= 0.115 * smooth(0.77, 0.996, -0.82 * d.y + 0.57 * d.x);
        for (const c of cards) {
          const f = d.dot(c[0]);
          if (f < 0.45) continue;
          const a = Math.abs(d.dot(c[1]) / f);
          const b = Math.abs(d.dot(c[2]) / f);
          const e = Math.max(a - c[3], b - c[4]) / c[5];
          val += Math.max(0, c[6] - val) * (1 - smooth(-0.22, 1.11, e));
        }
        const k = 4 * (y * w + x);
        rgba[k] = rgba[k + 1] = rgba[k + 2] =
          Math.round(Math.max(0, Math.min(255, val * 255 / peak)));
        rgba[k + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(rgba, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.name = "Neutral softboxes, white strips and black cards";
    tex.mapping = 303;
    tex.colorSpace = THREE.LinearSRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  const env = reflectionMap();
  const silver = new THREE.MeshPhysicalMaterial({
    color: 0xdcdcdc, metalness: 0.64, roughness: 0.044,
    clearcoat: 0.16, clearcoatRoughness: 0.025,
    envMap: env, envMapIntensity: 6.05, vertexColors: true
  });
  const rimSilver = silver.clone();
  rimSilver.vertexColors = false;
  rimSilver.color.setHex(0xf0f0ef);
  rimSilver.roughness = 0.042;
  rimSilver.envMapIntensity = 6.27;
  const wireMat = silver.clone();
  wireMat.color.setHex(0xd4d4d3);
  wireMat.metalness = 0.70;
  wireMat.roughness = 0.043;
  wireMat.envMapIntensity = 6.07;
  const faceSilver = silver.clone();
  faceSilver.color.setHex(0xe2e2e1);
  faceSilver.roughness = 0.052;
  const settingSilver = new THREE.MeshStandardMaterial({
    color: 0xe7e7e6, metalness: 0.64, roughness: 0.038,
    envMap: env, envMapIntensity: 6.02, vertexColors: true
  });
  const prongSilver = rimSilver.clone();
  prongSilver.color.setHex(0xe2e2e1);
  prongSilver.roughness = 0.066;

  function quietMaterial(mat, opacity) {
    const m = mat.clone();
    m.transparent = true;
    m.opacity = opacity;
    m.depthWrite = false;
    return m;
  }

  function wireBuffers() { return { p: [], n: [], c: [], i: [] }; }
  let wire = wireBuffers();
  function oval(x, y, z, angle, a, b, gauge, tilt, pitch, tone = 1, gap = 0, drawn = 0, seam = 0) {
    const u = point(Math.cos(angle), Math.sin(angle), pitch).normalize();
    const w = new THREE.Vector3().crossVectors(frontAxis, u).normalize();
    const f = new THREE.Vector3().crossVectors(u, w).normalize();
    w.multiplyScalar(Math.cos(tilt)).addScaledVector(f, Math.sin(tilt));
    f.crossVectors(u, w).normalize();
    const p = point(x, y, z), center = new THREE.Vector3();
    const radial = new THREE.Vector3(), n = new THREE.Vector3();
    const M = gap ? 58 : 48, N = 14, base = wire.p.length / 3;
    const squash = 0.947 + 0.039 * Math.sin(x * 0.18 + y * 0.38);
    const shoulder = 0.29 * drawn, end = 0.074 * drawn;
    const tStart = seam + gap / 2;
    const weldAt = Math.cos(0.83 + 0.76 * Math.sin(x * 0.078));
    const weldSide = Math.sin(y * 0.04) < 0 ? -1 : 1;

    function frame(t) {
      const ct = Math.cos(t), st = Math.sin(t);
      const cs = ct * ct, ss = st * st;
      center.copy(p).addScaledVector(u, a * ct * (1 + end * ss))
        .addScaledVector(w, b * st * (1 + shoulder * cs));
      radial.copy(u).multiplyScalar(b * ct * (1 + shoulder * cs - 2 * shoulder * ss))
        .addScaledVector(w, a * st * (1 + end * ss - 2 * end * cs)).normalize();
      return cs;
    }
    for (let i = 0; i <= M; i++) {
      const t = tStart + (2 * pi - gap) * i / M;
      const cs = frame(t);
      const fuse = drawn > 0.4 && Math.sin(t) * weldSide > 0 ?
        1 - smooth(0.017, 0.134, Math.abs(Math.cos(t) - weldAt)) : 0;
      const g = gauge * (1 - 0.060 * cs + 0.021 * Math.cos(3 * t + x) + 0.059 * fuse);
      for (let j = 0; j < N; j++) {
        const c = Math.cos(2 * pi * j / N), s = Math.sin(2 * pi * j / N);
        const radialScale = 1 + 0.074 * drawn * c * c;
        wire.p.push(center.x + g * (radial.x * c * radialScale + f.x * s * squash),
          center.y + g * (radial.y * c * radialScale + f.y * s * squash),
          center.z + g * (radial.z * c * radialScale + f.z * s * squash));
        n.copy(radial).multiplyScalar(c / (1 + 0.222 * drawn * c * c))
          .addScaledVector(f, s / squash).normalize();
        wire.n.push(n.x, n.y, n.z);
        const inset = smooth(-0.20, 0.91, -c);
        const shade = tone * (1 - 0.64 * inset - 0.063 * fuse);
        wire.c.push(shade, shade, shade);
        if (i < M) {
          const k = base + i * N + j, q = base + i * N + (j + 1) % N;
          wire.i.push(k, k + N, q, q, k + N, q + N);
        }
      }
    }
    if (gap) {
      for (let cap = 0; cap < 2; cap++) {
        const t = tStart + (cap ? 2 * pi - gap : 0);
        const ring = base + (cap ? M * N : 0), sgn = cap ? 1 : -1;
        frame(t);
        n.crossVectors(f, radial).multiplyScalar(sgn).normalize();
        const c = wire.p.length / 3;
        wire.p.push(center.x, center.y, center.z);
        wire.n.push(n.x, n.y, n.z);
        wire.c.push(0.68 * tone, 0.68 * tone, 0.68 * tone);
        for (let j = 0; j < N; j++) {
          const q = 3 * (ring + j);
          wire.p.push(wire.p[q], wire.p[q + 1], wire.p[q + 2]);
          wire.n.push(n.x, n.y, n.z);
          wire.c.push(tone, tone, tone);
        }
        for (let j = 0; j < N; j++) {
          const q = c + 1 + j, r = c + 1 + (j + 1) % N;
          if (cap) wire.i.push(c, r, q);
          else wire.i.push(c, q, r);
        }
      }
    }
  }

  function installWire(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(wire.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(wire.n, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(wire.c, 3));
    g.setIndex(wire.i);
    const part = new THREE.Mesh(placeGeometry(g), mat);
    part.name = name;
    root.add(part);
    wire = wireBuffers();
  }

  function cable(points, size, phase) {
    for (let i = 0; i < points.length; i++) {
      const p = points[i], q = points[Math.min(i + 1, points.length - 1)];
      const l = points[Math.max(0, i - 1)];
      const angle = Math.atan2(q[1] - l[1], q[0] - l[0]);
      const d0 = Math.hypot(p[0] - l[0], p[1] - l[1]);
      const dx = q[0] - p[0], dy = q[1] - p[1], d1 = Math.hypot(dx, dy);
      const wiggle = Math.sin(phase + 1.81 * i);
      const pitch = (q[2] - l[2]) / Math.max(1, d0 + d1);
      const a = Math.max(size * 0.93, Math.max(d0, d1) * 0.252 + 1.69);
      const gauge = 2.55 + size * 0.030 + 0.11 * Math.cos(i * 2.12 + phase);
      const roll = 0.12 + 0.27 * Math.sin(i * 1.27 + phase);
      oval(p[0], p[1], p[2] + 1.31 * wiggle, angle + 0.043 * wiggle,
        a, size * (0.715 + 0.030 * wiggle), gauge,
        roll, pitch + 0.062 * wiggle, 0.989 + 0.011 * Math.cos(i * 2.23), 0, 0.72);
      if (i + 1 === points.length) continue;
      const an = Math.atan2(dy, dx);
      oval((p[0] + q[0]) * 0.5 - Math.sin(an) * 0.91 * wiggle,
        (p[1] + q[1]) * 0.5 + Math.cos(an) * 0.91 * wiggle,
        (p[2] + q[2]) * 0.5 + 0.94 * Math.cos(i * 1.4), an + 0.039 * wiggle,
        Math.max(size * 0.88, d1 * 0.255 + 1.68),
        size * (0.646 + 0.029 * Math.cos(i * 1.39)), gauge * 0.945,
        1.29 + 0.23 * Math.sin(i * 1.89 + phase) + 0.33 * roll,
        (q[2] - p[2]) / Math.max(1, d1) + 0.078 * Math.cos(i * 1.45), 0.981, 0, 0.78);
    }
  }

  cable([
    [105, 3, -2], [124, 36, -2], [144, 67, -1.7], [165, 98, -1],
    [185, 130, -0.5], [204, 161, 0], [224, 192, 0.5], [243, 222, 0],
    [259, 250, 0], [275, 278, 1], [291, 308, 1], [303, 342, 2],
    [312, 375, 2], [318, 409, 3], [325, 445, 3], [333, 481.5, 4.5],
    [339, 515, 4]
  ], 11.6, 0.7);
  cable([
    [444, 529, 4], [479.3, 498.7, 3], [518.1, 462.1, 2], [557.6, 425.5, 0.5],
    [597.1, 387.9, -1], [628.5, 358.2, -2], [655.8, 330, -3], [687.7, 302.6, -4],
    [722, 267.3, -4.5], [762.8, 225.5, -6], [801.7, 188.6, -6.5], [837.1, 152.8, -7.5],
    [865.4, 125.8, -9], [894.8, 101.8, -9.5], [930.1, 64.4, -10], [967.8, 25.8, -11],
    [1005.1, -3.2, -11.5]
  ].map(([x, y, z]) => [
    444 + (x - 444) * 1.05,
    529 + (y - 529) * 0.985,
    z
  ]), 13.05, 2.2);
  installWire("Interlocked long oval cable links", wireMat);

  const rings = [
    [343, 536.5, 2, 1.03, 21.3, 16, 3.37, -0.28, 0.065, 0.99, 0.17, 0, 2.53],
    [326, 541, 7, -0.71, 16, 12.7, 3.03, 0.42, -0.05, 1],
    [311.5, 553, 8.4, -0.70, 13.6, 6.4, 2.68, -0.83, 0.10, 0.98],
    [373.7, 549.2, 0, 0.16, 29.5, 15, 3.23, 0.44, 0.01, 1, 0, 0.21],
    [385.3, 551.1, -4, 0.10, 23.5, 12.9, 2.04, 0.58, -0.04, 0.94, 0.39, 0, 1.28],
    [419.5, 551, 4, -1.18, 22.4, 16.4, 3.49, 0.40, 0.04, 1],
    [424, 554.5, 8.7, -1.58, 18.4, 9.8, 2.54, 0.54, -0.06, 0.97, 0.17, 0, 4.71],
    [426.2, 579, 4, -1.40, 17, 10.1, 2.85, 0.66, 0.14, 1],
    [428.3, 597.6, 2, 1.22, 16.6, 10.1, 2.76, -0.64, -0.07, 0.98],
    [432, 612.5, 2, 0.33, 18.9, 14.4, 3.14, 0.52, 0.07, 1, 0.085, 0, 3.30],
    [431.2, 627.5, -2, 1.30, 10.7, 6.2, 1.52, 1.04, -0.10, 0.91, 0.22],
    [524, 582, 3, 0.39, 13.3, 8.45, 2.39, 0.89, -0.06, 1],
    [539.5, 590, 4, 0.40, 15, 9.4, 2.55, -0.16, 0.10, 0.99],
    [559, 601.5, 4.5, 0.70, 15, 8.3, 2.41, 0.88, -0.11, 0.99],
    [576, 614.6, 5, 0.63, 16.1, 9.1, 2.58, -0.29, -0.05, 1],
    [593, 628.3, 6.3, 0.70, 16, 10.8, 2.79, 0.46, 0.13, 0.99],
    [601, 637.5, 7.1, 1.04, 11.5, 7.6, 2.37, 0.94, 0.07, 1],
    [650.6, 544.9, -6.6, 0.16, 10.5, 6, 2.05, -0.94, 0.05, 0.96],
    [666.4, 546.2, -6.7, 0.22, 18.2, 10.5, 2.56, 0.28, -0.03, 1],
    [684.8, 551.1, -5.3, 0.40, 13.7, 7.65, 2.35, 1.08, 0.04, 0.98],
    [699, 559.2, -5.4, 0.40, 16.6, 11.7, 2.72, -0.43, -0.07, 1],
    [720.4, 570.9, -3.7, 0.42, 15.1, 10.2, 2.72, 0.36, 0.10, 1],
    [727.3, 577.5, -0.7, 0.91, 11.7, 7.2, 2.32, 0.94, 0.06, 1]
  ];
  for (const r of rings) {
    const ring = r.slice();
    ring[6] *= 1.07;
    oval(...ring);
  }
  installWire("Polished jump rings and short extension chains", wireMat);
  oval(435.5, 641.6, -6.5, -0.24, 16.9, 11.4, 1.55, 0.52, 0.15, 0.98, 0.11);
  installWire("Turned link beneath the junction", quietMaterial(wireMat, 0.25));

  const stones = [], beads = [], seats = [], eyeRims = [];
  const basis = new THREE.Matrix4();

  function mountStone(p, radius, normal, direction, spin) {
    const lateral = new THREE.Vector3().crossVectors(normal, direction).normalize();
    const along = new THREE.Vector3().crossVectors(lateral, normal).normalize();
    const ta = along.clone().multiplyScalar(Math.cos(spin)).addScaledVector(lateral, Math.sin(spin));
    const tb = new THREE.Vector3().crossVectors(normal, ta);
    basis.makeBasis(ta, tb, normal);
    const rot = new THREE.Quaternion().setFromRotationMatrix(basis);
    stones.push([p.clone().addScaledVector(normal, radius * 0.109), rot,
      radius, radius, radius * 0.92]);
    seats.push([p.clone().addScaledVector(normal, 0.04), rot, radius, radius, radius * 0.91]);
    for (let j = 0; j < 4; j++) {
      const a = pi * (0.25 + 0.5 * j) + 0.071 * Math.sin(spin + 1.7 * j);
      const stride = radius * (1.022 + 0.023 * Math.sin(j * 2.1 + spin));
      const pin = p.clone().addScaledVector(along, Math.cos(a) * stride)
        .addScaledVector(lateral, Math.sin(a) * stride)
        .addScaledVector(normal, 0.71 + radius * 0.086);
      const s = 0.99 + 0.14 * Math.sin(2 * j + spin);
      const w = 0.65 + radius * 0.054;
      beads.push([pin, rot, w * s, w * 0.95 * s, 1.10 + 0.058 * radius]);
    }
  }

  function finishBody(g, depth, bevel, pockets, bores) {
    const pos = g.attributes.position, uv = g.attributes.uv;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      x0 = Math.min(x0, pos.getX(i)); x1 = Math.max(x1, pos.getX(i));
      y0 = Math.min(y0, pos.getY(i)); y1 = Math.max(y1, pos.getY(i));
    }
    const n = 160, pad = 4;
    const sx = (n - 2 * pad) / (x1 - x0), sy = (n - 2 * pad) / (y1 - y0);
    const rgba = new Uint8Array(n * n * 4);
    const color = new Float32Array(pos.count * 3);
    rgba.fill(255);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (z >= depth + bevel - 0.01) {
        uv.setXY(i, (pad + (x - x0) * sx) / n, (pad + (y - y0) * sy) / n);
      } else {
        uv.setXY(i, 0.5 / n, 0.5 / n);
      }
      let v = 1;
      if (z < depth + bevel - 0.01 && z > -bevel + 0.01) {
        const lip = smooth(0, bevel, Math.max(z - depth, -z));
        v = 0.83 + 0.17 * lip;
        for (const h of bores) {
          if (Math.abs(x - h[0]) > h[2] + 1.5 || Math.abs(y - h[1]) > h[2] + 1.5) continue;
          if ((x - h[0]) ** 2 + (y - h[1]) ** 2 < (h[2] + 1.45) ** 2)
            v = Math.min(v, 0.46 + 0.47 * lip);
        }
        for (const p of pockets) {
          const r = 0.73 * p[2] + 1;
          if (Math.abs(x - p[0]) > r || Math.abs(y - p[1]) > r) continue;
          if ((x - p[0]) ** 2 + (y - p[1]) ** 2 < r * r)
            v = Math.min(v, 0.51 + 0.38 * lip);
        }
      }
      color[3 * i] = color[3 * i + 1] = color[3 * i + 2] = v;
    }
    uv.needsUpdate = true;
    g.setAttribute("color", new THREE.BufferAttribute(color, 3));

    function shadePockets(list, scale, tone) {
      for (const [x, y, r] of list) {
        const radius = r * scale;
        const cx = pad + (x - x0) * sx - 0.5, cy = pad + (y - y0) * sy - 0.5;
        const rx = radius * sx, ry = radius * sy;
        for (let iy = Math.max(1, Math.ceil(cy - ry)); iy <= Math.min(n - 1, Math.floor(cy + ry)); iy++) {
          const dy = (iy - cy) / ry;
          for (let ix = Math.max(1, Math.ceil(cx - rx)); ix <= Math.min(n - 1, Math.floor(cx + rx)); ix++) {
            const dx = (ix - cx) / rx, r2 = dx * dx + dy * dy;
            if (r2 >= 1) continue;
            const falloff = smooth(0.44 + 0.048 * dx - 0.062 * dy, 0.995, r2);
            const value = Math.round(tone + (255 - tone) * falloff);
            const k = 4 * (iy * n + ix);
            if (value < rgba[k]) rgba[k] = rgba[k + 1] = rgba[k + 2] = value;
          }
        }
      }
    }
    shadePockets(pockets, 1.285, 71);
    shadePockets(bores, 1.36, 89);
    const map = new THREE.DataTexture(rgba, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
    map.name = "Fine contact shading in the drilled bearings";
    map.colorSpace = THREE.SRGBColorSpace;
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    map.needsUpdate = true;
    const mat = faceSilver.clone();
    mat.map = map;
    return mat;
  }

  function smoothBevels(g) {
    const pos = g.attributes.position, accum = new Map(), references = [];
    const ps = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 3) {
      for (let j = 0; j < 3; j++) ps[j].fromBufferAttribute(pos, i + j);
      a.subVectors(ps[1], ps[0]);
      b.subVectors(ps[2], ps[0]);
      n.crossVectors(a, b).normalize();
      for (let j = 0; j < 3; j++) {
        const p = ps[j];
        const key = Math.round(p.x * 8192) + ":" + Math.round(p.y * 8192) + ":" + Math.round(p.z * 8192);
        let sum = accum.get(key);
        if (!sum) {
          sum = new THREE.Vector3();
          accum.set(key, sum);
        }
        a.subVectors(ps[(j + 1) % 3], p).normalize();
        b.subVectors(ps[(j + 2) % 3], p).normalize();
        sum.addScaledVector(n, Math.acos(Math.max(-1, Math.min(1, a.dot(b)))));
        references.push(sum);
      }
    }
    for (const nrm of accum.values()) nrm.normalize();
    const normals = new Float32Array(pos.count * 3);
    for (let i = 0; i < references.length; i++) references[i].toArray(normals, i * 3);
    g.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  }

  function ribbon(name, coords, height, sx, sy, width, eyeStart, eyeEnd, depth, count, blankStart, blankEnd) {
    depth *= 0.88;
    const path = new THREE.CatmullRomCurve3(coords.map(p => point(p[0], p[1])));
    path.arcLengthDivisions = 360;
    const len = path.getLength(), steps = Math.max(16, Math.ceil(len / 3.2));
    const bevel = 1.05, front = depth * 0.5 + bevel;
    const normal = new THREE.Vector3(-sx, -sy, 1).normalize();
    const p0 = path.getPointAt(0), p1 = path.getPointAt(1);
    const t0 = path.getTangentAt(0), t1 = path.getTangentAt(1);
    function plane(x, y) {
      return height + sx * (x - p0.x) + sy * (y - p0.y);
    }
    function halfWidth(t) {
      let w = width * (0.976 + 0.033 * Math.sin(t * pi));
      if (eyeStart) w += 2.22 * (1 - smooth(0, 21, t * len));
      if (eyeEnd) w += 1.27 * (1 - smooth(0, 15, (1 - t) * len));
      return w;
    }
    function edge(t, sign, inset = 0) {
      const p = path.getPointAt(t), d = path.getTangentAt(t);
      const w = (halfWidth(t) - inset) * sign;
      return new THREE.Vector2(p.x - d.y * w, p.y + d.x * w);
    }

    const outline = new THREE.Shape();
    const first = edge(0, 1);
    outline.moveTo(first.x, first.y);
    for (let j = 1; j <= steps; j++) {
      const e = edge(j / steps, 1);
      outline.lineTo(e.x, e.y);
    }
    if (eyeEnd) {
      const r = halfWidth(1);
      for (let i = 1; i < 16; i++) {
        const a = pi * i / 16;
        outline.lineTo(p1.x - t1.y * r * Math.cos(a) + t1.x * r * Math.sin(a),
          p1.y + t1.x * r * Math.cos(a) + t1.y * r * Math.sin(a));
      }
    }
    for (let j = steps; j >= 0; j--) {
      const e = edge(j / steps, -1);
      outline.lineTo(e.x, e.y);
    }
    if (eyeStart) {
      const r = halfWidth(0);
      for (let i = 1; i < 16; i++) {
        const a = pi * (1 - i / 16);
        outline.lineTo(p0.x - t0.y * r * Math.cos(a) - t0.x * r * Math.sin(a),
          p0.y + t0.x * r * Math.cos(a) - t0.y * r * Math.sin(a));
      }
    }
    outline.closePath();

    function opening(p, r, ry, segments) {
      const h = new THREE.Path();
      h.moveTo(p.x + r, p.y);
      for (let i = 1; i < segments; i++) {
        const a = -2 * pi * i / segments;
        h.lineTo(p.x + r * Math.cos(a), p.y + ry * Math.sin(a));
      }
      h.closePath();
      outline.holes.push(h);
    }

    const bores = [];
    function bore(p, r) {
      bores.push([p.x, p.y, r]);
      opening(p, r, r * 0.95, 32);
      const rot = new THREE.Quaternion().setFromUnitVectors(frontAxis, normal);
      eyeRims.push([new THREE.Vector3(p.x, p.y, plane(p.x, p.y) + front - 0.31),
        rot, r, 0.95 * r, 1.04 * r]);
      eyeRims.push([new THREE.Vector3(p.x, p.y, plane(p.x, p.y) - front + 0.31),
        rot, r, 0.95 * r, 0.88 * r]);
    }
    if (eyeStart) bore(p0, eyeStart);
    if (eyeEnd) bore(p1, eyeEnd);

    const pockets = [], room = len - blankStart - blankEnd;
    const spacing = room / (count - 1);
    for (let j = 0; j < count; j++) {
      const offset = j > 0 && j < count - 1 ? 0.44 * Math.sin(j * 2.01 + p0.x) : 0;
      const u = (blankStart + j * spacing + offset) / len;
      const p = path.getPointAt(u), t = path.getTangentAt(u);
      t.z = sx * t.x + sy * t.y;
      t.normalize();
      const r = Math.min(width * 0.875, spacing * 0.493) *
        (1 + 0.035 * Math.sin(j * 1.73 + p0.x));
      pockets.push([p.x, p.y, r]);
      const aperture = r * 0.67;
      opening(p, aperture, aperture * 0.95, 16);
      p.z = plane(p.x, p.y) + front - 0.44;
      const stoneNormal = normal.clone()
        .addScaledVector(t, 0.056 * Math.sin(j * 2.2 + p0.x)).normalize();
      mountStone(p, r, stoneNormal, t, j * 1.039 + 0.67 * Math.sin(j * 2.25 + p0.x));
    }

    const g = new THREE.ExtrudeGeometry(outline, {
      depth, steps: 1, curveSegments: 12, bevelEnabled: true,
      bevelSize: 1.02, bevelThickness: bevel, bevelSegments: 4
    });
    const mat = finishBody(g, depth, bevel, pockets, bores);
    const data = g.attributes.position;
    for (let i = 0; i < data.count; i++) {
      data.setZ(i, data.getZ(i) - depth * 0.5 + plane(data.getX(i), data.getY(i)));
    }
    data.needsUpdate = true;
    smoothBevels(g);
    const body = new THREE.Mesh(placeGeometry(g), [mat, silver]);
    body.name = name;
    root.add(body);

    const a0 = Math.max(0.011, (blankStart - 9.9) / len);
    const a1 = 1 - Math.max(0.98, blankEnd - 8.0) / len;
    const rails = [];
    for (const sign of [-1, 1]) {
      const guide = [];
      for (let j = 0; j <= 36; j++) {
        const p = edge(a0 + (a1 - a0) * j / 36, sign, 0.62);
        guide.push(new THREE.Vector3(p.x, p.y, plane(p.x, p.y) + front - 0.28));
      }
      rails.push(guide);
      const rail = new THREE.Mesh(placeGeometry(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(guide), Math.ceil(len / 2.8), 0.68, 10, false)), rimSilver);
      rail.name = name + " polished raised border";
      root.add(rail);
    }
    if (!eyeEnd) {
      const a = rails[0][36], b = rails[1][36];
      const m = a.clone().lerp(b, 0.5).addScaledVector(t1, 0.24);
      const rail = new THREE.Mesh(placeGeometry(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([a, m, b]), 8, 0.68, 10, false)), rimSilver);
      rail.name = name + " flat-cut polished end";
      root.add(rail);
    }
  }

  ribbon("Left pavé crescent", [
    [301, 556], [290, 569], [267, 577], [241, 590], [222, 607],
    [209.2, 626], [207.5, 648], [213.0, 668.5], [226.0, 683.5],
    [246, 693.1], [272.3, 695.9]
  ], 3.2, 0.030, 0.033, 10.55, 6.25, 0, 6.44, 15, 29.2, 7.5);

  ribbon("Stone-set bridge at the junction", [
    [436, 554], [453, 557.8], [477, 562.2], [496, 566.8], [514.8, 574]
  ], 0, 0.043, 0.013, 8.18, 5.4, 4.5, 5.29, 6, 13.0, 11.5);

  ribbon("Lower right pavé crescent", [
    [601.3, 642.3], [613, 651.4], [634, 664.0], [654.2, 681.9],
    [667.0, 701.2], [668.7, 720.2], [660.3, 738.6], [643.0, 753.2], [622.8, 764.0]
  ], 4.4, 0.052, -0.028, 10.65, 6.00, 0, 6.24, 10, 25.0, 7.8);

  ribbon("Short outer pavé tab", [
    [649.1, 545.2], [634.5, 542.4], [616.5, 540.5], [597.5, 540.9]
  ], -7.8, -0.045, -0.02, 6.05, 3.9, 0, 4.30, 4, 12.5, 5.8);

  ribbon("Outer right pavé crescent", [
    [728.2, 581.2], [741, 589.7], [762.8, 598.2], [782.7, 610.5],
    [798.8, 626.5], [806.8, 644.0], [803.3, 662.5], [789.6, 679.5], [765.8, 693.0]
  ], -3.5, 0.054, 0.014, 10.20, 5.55, 0, 5.97, 10, 24.7, 7.8);

  const swing = new THREE.CatmullRomCurve3([
    point(433.4, 637, -6.4), point(440.3, 651.8, -10.2), point(449.4, 672.5, -14.1),
    point(455.0, 696.3, -18.4), point(453.4, 721.4, -20.2), point(443.6, 747.6, -18.5),
    point(424.2, 769.7, -14.4), point(400.3, 783.5, -10.9), point(376.6, 790.1, -8.0)
  ]);
  swing.arcLengthDivisions = 260;
  function swingFrame(u) {
    const p = swing.getPointAt(u), t = swing.getTangentAt(u);
    const w = new THREE.Vector3().crossVectors(frontAxis, t).normalize();
    const n = new THREE.Vector3().crossVectors(t, w).normalize();
    const roll = 1.56 - 1.37 * smooth(0.45, 0.96, u);
    w.multiplyScalar(Math.cos(roll)).addScaledVector(n, Math.sin(roll));
    n.crossVectors(t, w).normalize();
    const width = 2.12 + 6.94 * smooth(0.48, 0.97, u) + 0.9 * (1 - smooth(0, 0.18, u));
    return [p, t, w, n, width];
  }

  const section = [
    [1, -0.49], [1, 0.49], [0.89, 0.82], [0.69, 1],
    [-0.69, 1], [-0.89, 0.82], [-1, 0.49], [-1, -0.49],
    [-0.89, -0.82], [-0.69, -1], [0.69, -1], [0.89, -0.82]
  ];
  const ap = [], ai = [], ac = [], armSteps = 80, ns = section.length;
  for (let i = 0; i <= armSteps; i++) {
    const u = i / armSteps, a = swingFrame(u);
    for (let j = 0; j < ns; j++) {
      const xy = section[j];
      const p = a[0].clone().addScaledVector(a[2], a[4] * xy[0])
        .addScaledVector(a[3], (1.49 + 0.75 * smooth(0.52, 1, u)) * xy[1]);
      ap.push(p.x, p.y, p.z);
      if (i < armSteps) {
        const k = i * ns + j, q = i * ns + (j + 1) % ns;
        ai.push(k, q, k + ns, q, q + ns, k + ns);
      }
    }
  }
  for (let j = 1; j < ns - 1; j++) {
    ai.push(0, j + 1, j, armSteps * ns, armSteps * ns + j, armSteps * ns + j + 1);
  }
  const armGeo = new THREE.BufferGeometry();
  armGeo.setAttribute("position", new THREE.Float32BufferAttribute(ap, 3));
  armGeo.setIndex(ai);
  armGeo.computeVertexNormals();
  for (let k = 0; k < ap.length / 3; k++) {
    const u = Math.floor(k / ns) / armSteps;
    const tip = smooth(0.64, 0.99, u), shoulder = 1 - smooth(0, 0.23, u);
    const rear = smooth(0.02, 0.84, -armGeo.attributes.normal.getZ(k));
    ac.push(1, 1, 1, Math.min(1, 0.065 + 0.10 * shoulder + 0.82 * tip + 0.38 * rear * (1 - tip)));
  }
  armGeo.setAttribute("color", new THREE.Float32BufferAttribute(ac, 4));
  const armMat = quietMaterial(silver, 1);
  armMat.color.setHex(0xdcdcdc);
  armMat.roughness = 0.074;
  const arm = new THREE.Mesh(placeGeometry(armGeo), armMat);
  arm.name = "Fine turned central crescent";
  root.add(arm);

  const glintGuide = [];
  for (let j = 0; j <= 32; j++) {
    const a = swingFrame(0.47 + 0.52 * j / 32);
    glintGuide.push(a[0].clone().addScaledVector(a[2], -a[4] + 0.51).addScaledVector(a[3], 1.53));
  }
  const glintGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(glintGuide), 39, 1.08, 8, false);
  const glintColor = [];
  for (let j = 0; j < 40; j++) {
    const u = j / 39;
    for (let k = 0; k <= 8; k++) {
      glintColor.push(1, 1, 1, 0.39 * smooth(0.13, 0.78, u));
    }
  }
  glintGeo.setAttribute("color", new THREE.Float32BufferAttribute(glintColor, 4));
  const glintMat = quietMaterial(rimSilver, 1);
  glintMat.vertexColors = true;
  const glint = new THREE.Mesh(placeGeometry(glintGeo), glintMat);
  glint.name = "Burnished edge on the turned crescent";
  root.add(glint);

  const armStone = stones.length, armSeat = seats.length, armBead = beads.length;
  for (let j = 0; j < 5; j++) {
    const a = swingFrame(0.719 + j * 0.061);
    mountStone(a[0].clone().addScaledVector(a[3], 1.94), 3.65 + j * 0.44, a[3], a[1], j * 0.76);
  }

  const finish = [
    [0xffffff, 32, 255, 255], [0xffffff, 38, 255, 230], [0xdde0e1, 56, 238, 128],
    [0xb2b5b7, 68, 215, 52], [0x777a7c, 88, 178, 12], [0x424547, 105, 148, 2],
    [0xf4f4f5, 46, 252, 198], [0xc6c9cb, 66, 222, 83], [0xffffff, 34, 255, 255],
    [0x7d8082, 94, 170, 18], [0xbcbec0, 73, 211, 65], [0xffffff, 35, 255, 250]
  ];
  const finData = new Uint8Array(4 * finish.length), glowData = new Uint8Array(4 * finish.length);
  for (let i = 0; i < finish.length; i++) {
    const k = i * 4, f = finish[i];
    finData[k] = finData[k + 2] = 255;
    finData[k + 1] = f[1];
    finData[k + 3] = f[2];
    glowData[k] = glowData[k + 1] = glowData[k + 2] = f[3];
    glowData[k + 3] = 255;
  }
  function finishTexture(data) {
    const t = new THREE.DataTexture(data, finish.length, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.colorSpace = THREE.NoColorSpace;
    t.minFilter = t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  }
  const polish = finishTexture(finData), scatter = finishTexture(glowData);
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, vertexColors: true, metalness: 0.035,
    roughness: 0.052, roughnessMap: polish, ior: 2.42,
    specularIntensity: 1, specularIntensityMap: polish,
    clearcoat: 0.30, clearcoatRoughness: 0.018,
    emissive: 0xffffff, emissiveMap: scatter, emissiveIntensity: 0.30,
    envMap: env, envMapIntensity: 6.60
  });
  const table = [0, 1, 11, 1, 1, 6, 1, 0];
  const star = [6, 3, 0, 7, 1, 9, 8, 2];
  const kite = [8, 9, 6, 2, 4, 11, 1, 7];
  const split = [5, 1, 4, 0, 3, 6, 9, 11];
  const gp = [], facets = [];
  function cutPoint(r, a, z) {
    return [r * Math.cos(a), r * Math.sin(a), z];
  }
  function facet(a, b, c, choices, step, alt) {
    gp.push(...a, ...b, ...c);
    facets.push([choices, step, alt]);
  }
  const apex = [0, 0, -0.62], center = [0, 0, 0.44];
  for (let i = 0; i < 8; i++) {
    const a = i * pi / 4, b = (i + 1) * pi / 4, m = (a + b) / 2;
    const t0 = cutPoint(0.55, a, 0.44), t1 = cutPoint(0.55, b, 0.44);
    const s = cutPoint(0.775, m, 0.292);
    const g0 = cutPoint(1, a, 0.049), g1 = cutPoint(1.005, m, 0.054), g2 = cutPoint(1, b, 0.049);
    const l0 = cutPoint(0.994, a, -0.055), l1 = cutPoint(0.996, m, -0.046), l2 = cutPoint(0.994, b, -0.055);
    facet(center, t0, t1, table, i % 3 === 0 ? 1 : 0, 2);
    facet(t0, s, t1, star, i, 3);
    facet(t0, g0, s, kite, i, 1);
    facet(s, g0, g1, split, i + 2, 3);
    facet(s, g1, g2, split, i + 5, 1);
    facet(s, g2, t1, kite, i + 1, 1);
    facet(g0, l0, l1, kite, i + 1, 2);
    facet(g0, l1, g1, kite, i + 1, 2);
    facet(g1, l1, l2, split, i + 3, 2);
    facet(g1, l2, g2, split, i + 3, 2);
    facet(l0, apex, l1, kite, i + 5, 1);
    facet(l1, apex, l2, star, i + 2, 1);
  }
  const gem = new THREE.BufferGeometry();
  gem.setAttribute("position", new THREE.Float32BufferAttribute(gp, 3));
  gem.computeVertexNormals();
  const palette = finish.map(p => new THREE.Color(p[0]));
  function gemVariant(k) {
    const g = new THREE.BufferGeometry(), rgb = [], uv = [];
    g.setAttribute("position", gem.attributes.position);
    g.setAttribute("normal", gem.attributes.normal);
    for (const f of facets) {
      const i = f[0][(f[1] + k * f[2]) % 8], c = palette[i];
      for (let j = 0; j < 3; j++) {
        rgb.push(c.r, c.g, c.b);
        uv.push((i + 0.5) / finish.length, 0.5);
      }
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(rgb, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }

  function settingGeometry() {
    const profile = [
      [0.565, -0.225, 0.45], [0.68, -0.16, 0.52], [0.82, -0.042, 0.62],
      [0.964, 0.065, 0.88], [1.018, 0.112, 1], [1.047, 0.091, 0.98],
      [1.072, 0.041, 0.73], [1.039, -0.091, 0.55], [0.565, -0.225, 0.45]
    ];
    const p = [], c = [], ix = [], n = 32;
    for (let j = 0; j < profile.length; j++) {
      const f = profile[j];
      for (let i = 0; i < n; i++) {
        const a = 2 * pi * i / n, q = Math.cos(4 * a);
        const r = f[0] * (1 + 0.016 * q);
        p.push(r * Math.cos(a), r * Math.sin(a), f[1] + 0.014 * q);
        const shade = f[2] * (0.945 + 0.055 * q);
        c.push(shade, shade, shade);
        if (j + 1 < profile.length) {
          const k = n * j + i, l = n * j + (i + 1) % n;
          ix.push(k, k + n, l, l, k + n, l + n);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }

  function instances(geo, mat, pieces, name) {
    if (!pieces.length) return;
    const im = new THREE.InstancedMesh(geo, mat, pieces.length);
    im.name = name;
    const m = new THREE.Matrix4(), s = new THREE.Vector3(), t = new THREE.Vector3();
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      s.set(p[2] * unit, p[3] * unit, p[4] * unit);
      t.set((p[0].x - originX) * unit, (p[0].y + originY) * unit, p[0].z * unit);
      m.compose(t, p[1], s);
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingBox();
    root.add(im);
  }

  const seat = settingGeometry();
  const bead = new THREE.LatheGeometry([
    [0, -0.89], [0.58, -0.88], [0.79, -0.59], [0.92, -0.22],
    [1, 0.15], [0.89, 0.53], [0.60, 0.80], [0.29, 0.93], [0, 0.96]
  ].map(p => new THREE.Vector2(p[0], p[1])), 14);
  bead.rotateX(pi / 2);
  const eye = new THREE.TorusGeometry(1.048, 0.128, 12, 36);
  instances(eye, rimSilver, eyeRims, "Beveled collars on both faces of the attachment eyes");
  instances(seat, settingSilver, seats.slice(0, armSeat), "Recessed and burnished stone bearings");
  instances(bead, prongSilver, beads.slice(0, armBead), "Raised silver grains between the stones");
  instances(seat, quietMaterial(settingSilver, 0.38), seats.slice(armSeat), "Turned crescent bearings");
  instances(bead, quietMaterial(prongSilver, 0.41), beads.slice(armBead), "Turned crescent grains");
  const quietGem = quietMaterial(gemMat, 0.60);
  quietGem.envMapIntensity = 5.19;
  quietGem.emissiveIntensity = 0.18;
  for (let k = 0; k < 4; k++) {
    const g = gemVariant(k);
    const variant = i => (i + Math.floor(i / 5)) % 4;
    instances(g, gemMat, stones.slice(0, armStone).filter((p, i) => variant(i) === k),
      "Round brilliant pavé stones " + (k + 1));
    instances(g, quietGem, stones.slice(armStone).filter((p, i) => variant(i + armStone) === k),
      "Round brilliants on the turned lower tip " + (k + 1));
  }

  return root;
}