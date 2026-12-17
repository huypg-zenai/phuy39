function section(profile, steps, ar, ay, br, by, cr, cy, tone, rough, spec) {
  const start = profile[profile.length - 1];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const s = 1 - t;
    const w0 = s * s * s;
    const w1 = 3 * s * s * t;
    const w2 = 3 * s * t * t;
    const w3 = t * t * t;
    const blend = t * t * (3 - 2 * t);
    profile.push({
      r: w0 * start.r + w1 * ar + w2 * br + w3 * cr,
      y: w0 * start.y + w1 * ay + w2 * by + w3 * cy,
      dr: 3 * (s * s * (ar - start.r) + 2 * s * t * (br - ar) + t * t * (cr - br)),
      dy: 3 * (s * s * (ay - start.y) + 2 * s * t * (by - ay) + t * t * (cy - by)),
      tone: start.tone + (tone - start.tone) * blend,
      rough: start.rough + (rough - start.rough) * blend,
      spec: start.spec + (spec - start.spec) * blend
    });
  }
}

function vesselProfile() {
  const p = [{r: 0, y: 0.024, dr: 1, dy: 0, tone: 0.75, rough: 0.77, spec: 0.55}];

  // Recessed underside and the slightly smoother standing band.
  section(p, 14, 0.22, 0.024, 0.52, 0.024, 0.694, 0.024, 0.75, 0.77, 0.55);
  section(p,  8, 0.732, 0.024, 0.748, 0.002, 0.775, 0.002, 0.68, 0.74, 0.58);
  section(p,  6, 0.791, 0.002, 0.806, 0.002, 0.818, 0.009, 0.66, 0.66, 0.65);
  const footStart = p.length - 1;
  section(p, 12, 0.841, 0.022, 0.868, 0.060, 0.874, 0.111, 0.97, 0.59, 0.78);
  section(p,  9, 0.879, 0.153, 0.878, 0.190, 0.872, 0.211, 0.94, 0.60, 0.79);
  const footEnd = p.length - 1;
  section(p,  7, 0.868, 0.226, 0.857, 0.240, 0.856, 0.258, 0.62, 0.64, 0.61);
  section(p,  8, 0.855, 0.276, 0.857, 0.297, 0.857, 0.324, 1.00, 0.66, 0.75);

  // The charcoal body is matte, with just enough sheen to show its curvature.
  const wallStart = p.length - 1;
  section(p, 40, 0.868, 0.769, 0.894, 1.514, 0.904, 1.997, 1.00, 0.66, 0.77);
  const wallEnd = p.length - 1;

  // A shaded hairline below the lip gives way to the soft satin shoulder.
  section(p,  5, 0.905, 2.013, 0.904, 2.021, 0.905, 2.026, 0.72, 0.64, 0.62);
  section(p,  5, 0.906, 2.031, 0.914, 2.035, 0.924, 2.039, 0.84, 0.58, 0.74);
  const rimStart = p.length - 1;
  section(p, 10, 0.952, 2.048, 0.975, 2.058, 0.988, 2.075, 0.99, 0.55, 0.85);
  section(p,  9, 0.997, 2.087, 1.0, 2.099, 1.0, 2.113, 1.09, 0.49, 0.92);
  section(p, 10, 1.0, 2.137, 0.979, 2.164, 0.949, 2.174, 1.21, 0.46, 0.96);
  section(p, 10, 0.924, 2.182, 0.891, 2.182, 0.862, 2.177, 1.17, 0.48, 0.92);
  const rimEnd = p.length - 1;
  section(p, 10, 0.828, 2.172, 0.799, 2.153, 0.779, 2.134, 0.91, 0.55, 0.77);
  section(p, 10, 0.760, 2.116, 0.748, 2.091, 0.744, 2.063, 0.45, 0.64, 0.53);

  // The soft rim reflection falls away into the light-absorbing cavity.
  section(p, 11, 0.740, 2.034, 0.741, 1.988, 0.740, 1.947, 0.21, 0.75, 0.32);
  section(p, 13, 0.738, 1.879, 0.736, 1.801, 0.734, 1.724, 0.13, 0.81, 0.25);
  section(p, 30, 0.725, 1.341, 0.711, 0.569, 0.705, 0.264, 0.12, 0.84, 0.21);
  section(p, 14, 0.704, 0.205, 0.673, 0.157, 0.611, 0.152, 0.10, 0.85, 0.20);
  section(p, 18, 0.527, 0.145, 0.279, 0.147, 0, 0.147, 0.15, 0.83, 0.23);

  let length = 0;
  p[0].v = 0;
  for (let i = 1; i < p.length; i++) {
    length += Math.hypot(p[i].r - p[i - 1].r, p[i].y - p[i - 1].y);
    p[i].v = length;
  }
  for (let i = 1; i < p.length; i++) p[i].v /= length;

  return {
    p, length,
    foot: [p[footStart].v, p[footEnd].v],
    wall: [p[wallStart].v, p[wallEnd].v],
    rim: [p[rimStart].v, p[rimEnd].v]
  };
}

function smooth01(t) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

function revolve(THREE, profile) {
  const around = 192;
  const stride = around + 1;
  const n = profile.length * stride;
  const positions = new Float32Array(n * 3);
  const normals = new Float32Array(n * 3);
  const colors = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const indices = [];
  const scale = 0.434;
  for (let i = 0; i < profile.length; i++) {
    const p = profile[i];
    const length = Math.hypot(p.dr, p.dy);
    const radial = p.dy / length;
    const vertical = -p.dr / length;
    const underLip = p.r > 0.88 && p.y <= 2.026
      ? 1 - 0.12 * smooth01((p.y - 1.86) / 0.166)
      : 1;
    const tone = p.tone * underLip;
    for (let j = 0; j <= around; j++) {
      const fraction = j / around;
      const angle = j === around ? 0 : fraction * Math.PI * 2;
      const sn = Math.sin(angle);
      const cs = Math.cos(angle);
      const k = i * stride + j;
      const h = 3 * k;
      positions[h] = scale * sn * p.r;
      positions[h + 1] = scale * (p.y - 1.092);
      positions[h + 2] = scale * cs * p.r;
      normals[h] = sn * radial;
      normals[h + 1] = vertical;
      normals[h + 2] = cs * radial;
      colors[h] = tone;
      colors[h + 1] = tone;
      colors[h + 2] = tone;
      uv[2 * k] = fraction;
      uv[2 * k + 1] = p.v;
      if (j < around && i < profile.length - 1) {
        const next = k + stride;
        if (p.r > 0) indices.push(k, k + 1, next);
        if (profile[i + 1].r > 0) indices.push(k + 1, next + 1, next);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(indices);
  return geo;
}

function noiseHash(x, y, seed) {
  let h = (Math.imul(x + 99, 1597334677) ^ Math.imul(y + 285, 3812015801) ^ seed) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function periodicNoise(x, y, cells, seed) {
  const ix = Math.floor(x * cells);
  const iy = Math.floor(y * cells);
  let u = x * cells - ix;
  let v = y * cells - iy;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const jx = (ix + 1) % cells;
  const jy = (iy + 1) % cells;
  const a = noiseHash(ix, iy, seed);
  const b = noiseHash(jx, iy, seed);
  const c = noiseHash(ix, jy, seed);
  const d = noiseHash(jx, jy, seed);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

function finishTexture(THREE, data, width, height, space, tileV) {
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = tileV ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.colorSpace = space;
  texture.needsUpdate = true;
  return texture;
}

function addFinishMarks(data, side, range, count, seed, amount, radius, darkBias) {
  for (let j = 0; j < count; j++) {
    const cx = side * noiseHash(j, 5, seed) - 0.5;
    const v = 0.09 + 0.82 * noiseHash(j, 6, seed);
    const cy = side * (range[0] + (range[1] - range[0]) * v) - 0.5;
    const rx = radius * (0.66 + 0.56 * noiseHash(j, 7, seed));
    const ry = rx * (0.68 + 0.55 * noiseHash(j, 11, seed));
    const sign = noiseHash(j, 21, seed) < darkBias ? -1 : 1;
    const strength = sign * amount * (0.50 + 0.50 * noiseHash(j, 53, seed));
    for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(side - 1, Math.ceil(cy + ry)); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const weight = Math.max(0, 1 - dx * dx - dy * dy);
        const delta = Math.round(strength * weight * weight);
        const i = 4 * (y * side + (x + side) % side);
        data[i] += delta;
        data[i + 1] += delta;
        data[i + 2] += delta;
      }
    }
  }
}

function makeTint(THREE, surface) {
  const side = 512;
  const data = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const i = 4 * (y * side + x);
      const value = Math.round(63 + 3.4 * (noiseHash(x, y, 109517) - 0.5));
      data[i] = value;
      data[i + 1] = value;
      data[i + 2] = value + 2;
      data[i + 3] = 255;
    }
  }
  // Pinprick finish variation, not painted markings or large wear patches.
  addFinishMarks(data, side, surface.rim, 43, 81103, 12, 1.12, 0.87);
  addFinishMarks(data, side, surface.wall, 24, 73651, 9, 0.97, 0.24);
  addFinishMarks(data, side, surface.foot, 13, 65033, 7, 1.12, 0.58);
  return finishTexture(THREE, data, side, side, THREE.SRGBColorSpace, false);
}

function makeRelief(THREE, length) {
  const side = 256;
  const data = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const u = x / side;
      const v = y / side;
      const grain = periodicNoise(u, v, 86, 73709) - 0.5;
      const fine = periodicNoise(u, v, 137, 54139) - 0.5;
      const tooth = noiseHash(x, y, 92839) - 0.5;
      const h = Math.round(128 + 53 * grain + 27 * fine + 14 * tooth);
      const i = 4 * (y * side + x);
      data[i] = h;
      data[i + 1] = h;
      data[i + 2] = h;
      data[i + 3] = 255;
    }
  }
  const texture = finishTexture(THREE, data, side, side, THREE.NoColorSpace, true);
  texture.repeat.set(4, length * 0.72);
  return texture;
}

function makeReflectance(THREE, p) {
  const width = 4;
  const height = 512;
  const data = new Uint8Array(width * height * 4);
  let segment = 0;
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    while (segment < p.length - 2 && p[segment + 1].v < v) segment++;
    const a = p[segment];
    const b = p[segment + 1];
    const t = (v - a.v) / (b.v - a.v);
    const rough = Math.round(255 * (a.rough + (b.rough - a.rough) * t));
    const spec = Math.round(255 * (a.spec + (b.spec - a.spec) * t));
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x);
      data[i] = 255;
      data[i + 1] = rough;
      data[i + 2] = 255;
      data[i + 3] = spec;
    }
  }
  return finishTexture(THREE, data, width, height, THREE.NoColorSpace, false);
}

export default function generate(THREE) {
  const root = new THREE.Group();
  const surface = vesselProfile();
  const reflectance = makeReflectance(THREE, surface.p);
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: makeTint(THREE, surface),
    bumpMap: makeRelief(THREE, surface.length),
    bumpScale: 0.00165,
    vertexColors: true,
    roughness: 1,
    roughnessMap: reflectance,
    metalness: 0,
    specularIntensity: 1,
    specularIntensityMap: reflectance
  });
  const vessel = new THREE.Mesh(revolve(THREE, surface.p), material);
  vessel.name = "Charcoal vessel with satin rolled lip and foot";
  root.add(vessel);
  return root;
}