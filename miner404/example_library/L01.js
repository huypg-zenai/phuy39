export default function generate(THREE) {
  const root = new THREE.Group();
  root.name = 'Iridescent crystal songbird';
  const TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  const band = (x, c, r, f) => 1 - smooth(r, r + f, Math.abs(x - c));
  const color = x => new THREE.Color(x);
  const palette = a => a.map(color);
  const mat = p => new THREE.MeshPhysicalMaterial(p);
  const v3 = (x, y, z) => new THREE.Vector3(x - 511, 846 - y, z);

  function add(name, g, m) {
    const o = new THREE.Mesh(g, m);
    o.name = name;
    root.add(o);
    return o;
  }
  function ramp(t, a) {
    const x = clamp(t) * (a.length - 1);
    const i = Math.min(a.length - 2, Math.floor(x));
    return a[i].clone().lerp(a[i + 1], smooth(0, 1, x - i));
  }
  function interp(a, x, k) {
    let i = 0;
    const n = a.length - 1;
    if (x <= a[0][0]) return a[0][k];
    if (x >= a[n][0]) return a[n][k];
    while (a[i + 1][0] < x) i++;
    const p = a[i], q = a[i + 1];
    const d = q[0] - p[0], t = (x - p[0]) / d, sec = (q[k] - p[k]) / d;
    function slope(j) {
      if (j === 0 || j === n) return sec;
      const b = a[j - 1], c = a[j], e = a[j + 1];
      const u = (c[k] - b[k]) / (c[0] - b[0]);
      const v = (e[k] - c[k]) / (e[0] - c[0]);
      return u * v > 0 ? 2 * u * v / (u + v) : 0;
    }
    return mix(p[k], q[k], t * t * (3 - 2 * t)) +
      d * t * (1 - t) * (slope(i) * (1 - t) - slope(i + 1) * t);
  }
  function panel(x, y, cx, cy, dx, dy, slope, blur = 0.49) {
    const a = x - cx, b = y - cy;
    const u = (a + slope * b) / dx, v = (b - slope * a) / dy;
    const p = u * u, q = v * v;
    return 1 - smooth(1 - blur, 1 + blur, 0.5 * (p + q + p * p + q * q));
  }
  function patch(outline) {
    const sides = outline.map((a, i) => {
      const b = outline[(i + 1) % outline.length];
      const u = b[0] - a[0], v = b[1] - a[1], d = Math.hypot(u, v);
      return [a[0], a[1], -v / d, u / d];
    });
    let area = 0;
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const sign = area < 0 ? -1 : 1;
    return (x, y, feather) => {
      let d = 100;
      for (const e of sides) d = Math.min(d, sign * ((x - e[0]) * e[2] + (y - e[1]) * e[3]));
      return smooth(-feather, feather, d);
    };
  }
  function surface(name, rows, cols, shape, paint, material, reverse = false, alpha = false) {
    const n = (rows + 1) * (cols + 1), stride = cols + 1, channels = alpha ? 4 : 3;
    const positions = new Float32Array(n * 3);
    const colsArray = new Float32Array(n * channels);
    const uv = new Float32Array(n * 2);
    const indices = [];
    let i = 0, j = 0, k = 0;
    for (let r = 0; r <= rows; r++) {
      const t = r / rows;
      let first;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols, b = c === cols ? 0 : TAU * u;
        const p = shape(t, b);
        const rgb = c === cols ? first : paint(p, t, b);
        if (!c) first = rgb;
        positions[i++] = p[0] - 511;
        positions[i++] = 846 - p[1];
        positions[i++] = p[2];
        colsArray[j++] = rgb.r;
        colsArray[j++] = rgb.g;
        colsArray[j++] = rgb.b;
        if (alpha) colsArray[j++] = rgb.a;
        uv[k++] = t;
        uv[k++] = u;
        if (r < rows && c < cols) {
          const a = r * stride + c, e = a + 1, f = a + stride, g = f + 1;
          if (reverse) indices.push(a, f, e, e, f, g);
          else indices.push(a, e, f, e, g, f);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colsArray, channels));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const normals = g.attributes.normal;
    for (let r = 0; r <= rows; r++) {
      const a = r * stride, b = a + cols;
      const x = normals.getX(a) + normals.getX(b);
      const y = normals.getY(a) + normals.getY(b);
      const z = normals.getZ(a) + normals.getZ(b);
      const d = Math.hypot(x, y, z) || 1;
      normals.setXYZ(a, x / d, y / d, z / d);
      normals.setXYZ(b, x / d, y / d, z / d);
    }
    return add(name, g, material);
  }
  function tube(name, points, radius, material, steps = 38, closed = false, sides = 8) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => v3(p[0], p[1], p[2])), closed);
    return add(name, new THREE.TubeGeometry(curve, steps, radius, sides, closed), material);
  }
  function dataTexture(w, h, fn) {
    const data = new Uint8Array(w * h * 4);
    let cursor = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const c = fn(i / (w - 1), j / Math.max(1, h - 1));
      data[cursor++] = Math.round(255 * clamp(c[0]));
      data[cursor++] = Math.round(255 * clamp(c[1]));
      data[cursor++] = Math.round(255 * clamp(c[2]));
      data[cursor++] = 255;
    }
    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    tex.colorSpace = THREE.NoColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  const white = color(0xffffff), ice = color(0xeafaff), pearl = color(0xe1edea);
  const silver = color(0xb7c9c6), mint = color(0x84e8c1), lilac = color(0xb781dc);
  const rose = color(0xf19ccd), violet = color(0x773db3), orchid = color(0xd67bcc);
  const cream = color(0xffefd0), lemon = color(0xffd57f), goldColor = color(0xdca749);
  const brass = color(0xab752d), bronze = color(0x8c5c26), umber = color(0x50331a);
  const cyan = color(0x06c5d6), teal = color(0x007e89), jade = color(0x078a65);
  const spruce = color(0x205832), lime = color(0xaddb66), indigo = color(0x48329d);
  const blue = color(0x2257b2), sky = color(0xbfe9ed), paleGreen = color(0xd4f1a4);

  const thicknessMap = dataTexture(96, 48, (t, u) => {
    const y = 0.5 - 0.5 * Math.cos(Math.PI * t);
    const s = Math.abs(Math.sin(u * TAU));
    return [1, (0.18 + 0.49 * smooth(0.24, 0.76, y) + 0.24 * s) *
      (1 - 0.67 * smooth(0.92, 1, y)), 1];
  });
  const crystal = mat({
    vertexColors: true, color: 0xffffff,
    transmission: 1, ior: 1.49, thickness: 108, thicknessMap,
    attenuationColor: 0xf5fffb, attenuationDistance: 1.65,
    roughness: 0.021, clearcoat: 0.5, clearcoatRoughness: 0.011
  });
  if ('dispersion' in crystal) crystal.dispersion = 0.11;
  const dichroic = mat({
    vertexColors: true, transparent: true, depthWrite: false,
    roughness: 0.040, metalness: 0.13, ior: 1.48, clearcoat: 1,
    clearcoatRoughness: 0.012, iridescence: 0.66, iridescenceIOR: 1.43,
    iridescenceThicknessRange: [105, 422]
  });
  const featherFinish = dataTexture(96, 1, t => {
    const e = Math.abs(Math.cos(t * Math.PI));
    return [mix(0.48, 0.98, smooth(0.13, 0.72, e)), 0.51 + 0.36 * e, 0.86 + 0.14 * e];
  });
  const featherMat = mat({
    vertexColors: true, metalness: 0.60, metalnessMap: featherFinish,
    roughness: 0.05, roughnessMap: featherFinish, ior: 1.51,
    transmission: 0.28, thickness: 12, clearcoat: 1, clearcoatRoughness: 0.012,
    iridescence: 0.51, iridescenceMap: featherFinish, iridescenceIOR: 1.42,
    iridescenceThicknessRange: [104, 386]
  });
  const wingMat = featherMat.clone();
  wingMat.metalness = 0.51;
  wingMat.transmission = 0.35;
  wingMat.thickness = 22;
  const tailMat = featherMat.clone();
  tailMat.metalness = 0.57;
  tailMat.transmission = 0.19;
  tailMat.thickness = 16;
  const gilt = mat({
    vertexColors: true, metalness: 0.73, roughness: 0.066,
    clearcoat: 0.97, clearcoatRoughness: 0.016
  });
  const rolledGold = mat({
    color: 0xe9b969, metalness: 0.73, roughness: 0.067, clearcoat: 0.98,
    clearcoatRoughness: 0.016, transparent: true, opacity: 1, depthWrite: true
  });
  const brightRim = mat({
    color: 0xf0e3c9, metalness: 0.68, roughness: 0.057, clearcoat: 0.99,
    transparent: true, opacity: 1, depthWrite: true,
    iridescence: 0.34, iridescenceThicknessRange: [140, 320]
  });

  const profile = [
    [237, 745.95, 746.05, 0.09], [239, 721, 770, 17], [245, 698, 799, 34],
    [257, 674, 824, 50], [274, 655, 843, 64], [296, 636, 852, 76],
    [321, 622, 854, 82], [343, 611, 848, 85], [364, 599, 841, 85],
    [384, 583, 830, 85], [406, 552, 814, 88], [429, 510, 801, 96],
    [458, 465, 797, 108], [489, 417, 796, 122], [521, 375, 793, 135],
    [556, 326, 786, 145], [589, 281, 778, 149], [614, 258, 767, 147],
    [633, 258, 754, 142], [654, 278, 741, 133], [677, 323, 719, 120],
    [696, 369, 693, 105], [715, 401, 664, 89], [734, 431, 630, 73],
    [748, 461, 601, 56], [757, 486, 574, 41], [764, 507, 552, 25],
    [770, 529.94, 530.06, 0.08]
  ];
  function section(y) {
    const l = interp(profile, y, 1), r = interp(profile, y, 2);
    return [(l + r) / 2, (r - l) / 2, interp(profile, y, 3)];
  }
  function sideDepth(x, y, bed = false) {
    const [cx, rx, rz] = section(y);
    let q = Math.abs((x - cx) / rx);
    if (bed && q > 0.73) {
      const a = (q - 0.73) / 0.245;
      q = 0.73 + 0.245 * a / Math.sqrt(1 + a * a);
    }
    return rz * Math.sqrt(Math.max(0, 1 - q * q));
  }
  function hull(t, b, coat) {
    const y = 237 + 533 * (0.5 - 0.5 * Math.cos(Math.PI * t));
    const [x, w, d] = section(y);
    const a = b * 14 / TAU + 0.0040 * (y - 730);
    const f = a - Math.floor(a) - 0.5;
    const cut = (4 * f * f - 0.39) * 4.0 * band(y, 743, 17, 26);
    const prism = 1.1 * Math.cos(8 * b - 0.038 * y) * band(y, 694, 30, 28);
    const thick = (coat + cut + prism) * Math.sin(Math.PI * t);
    return [x + (w + thick) * Math.cos(b), y, (d + thick) * Math.sin(b)];
  }

  const capColors = palette([0xecaa7c, 0xc98b9f, 0x85688f, 0x507765,
    0x49967c, 0x98cba1, 0xffc675, 0xe98fc4, 0xb69bdb]);
  const throatCols = palette([0xffc08e, 0xf4a850, 0xbb702b, 0x214735,
    0x006887, 0x08b5ad, 0x92e574, 0xffd376, 0xf1a891]);
  const frontCols = palette([0xa9dce6, 0x96e3ea, 0x81e0c3, 0xc9e78f,
    0xf5cf74, 0xf496c5, 0xa369cf, 0x59ad96, 0xb3edc8]);
  const bellyCols = palette([0xb4d0c9, 0x8eddf3, 0x9fe5d4, 0xdfefb5,
    0xfcd3a0, 0xe9a4d6, 0xa1c7eb, 0xd2f1e4]);
  const backCols = palette([0xafd189, 0x478d70, 0x559aca, 0xa166cb, 0xeb9fce,
    0xefbd70, 0x45cabb, 0x218cb2, 0x995bb8]);
  const clearIce = color(0xfcfffe), edgeIce = color(0xe4f6ed), warmIce = color(0xfff0d9);
  const grayBlue = color(0xa4b4b1), grayGold = color(0xb5b39a), shadowEdge = color(0x3c4b42);
  const glintFace = patch([[633, 395], [659, 333], [681, 304], [711, 291],
    [720, 297], [696, 321], [678, 357], [656, 407], [637, 418], [625, 411]]);
  const glintNeck = patch([[621, 405], [642, 407], [658, 414], [665, 423],
    [650, 443], [643, 446], [626, 435], [615, 422]]);
  const breastWindow = patch([[696, 474], [713, 466], [723, 478], [728, 515],
    [720, 554], [710, 573], [689, 559], [689, 518]]);
  const breastBevel = patch([[680, 556], [709, 563], [694, 586], [675, 604], [653, 616], [643, 604], [660, 583]]);
  const bellyPane = patch([[385, 665], [433, 653], [542, 649], [630, 633],
    [673, 615], [672, 644], [617, 684], [539, 707], [468, 710], [415, 691]]);
  const bellyFacet = patch([[478, 715], [530, 706], [593, 693], [630, 691], [607, 712],
    [554, 735], [517, 741], [488, 735]]);
  const cutHeel = patch([[368, 654], [378, 653], [386, 665], [385, 686], [380, 696], [369, 688]]);
  const cutBlue = patch([[383, 691], [397, 694], [421, 715], [436, 729],
    [426, 731], [409, 719], [392, 709]]);
  const lowerCuts = [
    [427, 723, 12, 8, 0.59, 0xf3bc99, 0.78],
    [452, 741, 17, 4.8, 0.28, 0xffefcb, 0.98],
    [475, 727, 18, 5, 0.22, 0xeaa9dd, 0.72],
    [489, 749, 13, 4, 0.05, 0x64bda9, 0.82],
    [504, 756, 14, 4, -0.15, 0xabcc70, 0.89],
    [526, 761, 17, 3.8, 0.05, 0xfff4ce, 0.98],
    [545, 755, 14, 4, -0.14, 0xffffff, 0.99],
    [573, 749, 18, 4.6, -0.35, 0x77c0a3, 0.88],
    [596, 741, 16, 5, -0.30, 0x986aab, 0.91],
    [611, 732, 14, 4, -0.43, 0xffecda, 0.98],
    [632, 722, 12, 5.3, -0.60, 0xb46ca4, 0.95],
    [651, 711, 14, 4.3, -0.56, 0x287447, 0.97],
    [667, 701, 16, 3.4, -0.58, 0xfbffea, 0.97],
    [686, 687, 12, 4, -0.65, 0x7952b5, 0.88]
  ].map(p => [p[0], p[1], p[2], p[3], p[4], color(p[5]), p[6]]);
  const cheekFlecks = [
    [777, 354, 2.8, 1.6, -0.32, 0x8e816b, 0.66],
    [786, 361, 2.1, 1.3, 0.5, 0x746e65, 0.50],
    [769, 363, 2.5, 1.4, -0.32, 0xfff7e7, 0.92],
    [716, 360, 2.2, 1.4, -0.6, 0xffffff, 0.9],
    [704, 369, 4.7, 1.6, -0.75, 0x97815e, 0.46],
    [730, 378, 3.6, 1.5, -0.33, 0xf9ffff, 0.68],
    [685, 407, 3.3, 1.6, -0.63, 0xa99974, 0.42]
  ].map(p => [p[0], p[1], p[2], p[3], p[4], color(p[5]), p[6]]);
  const cutCyan = color(0x198fca), amberEdge = color(0xb4823d);

  function bodyPaint(p, t, b) {
    const e = 1 - smooth(0.08, 0.79, Math.abs(Math.sin(b)));
    return clearIce.clone().lerp(edgeIce, 0.08 + 0.24 * e)
      .lerp(warmIce, smooth(661, 768, p[1]) * 0.14);
  }
  function coating(p, t, b) {
    const [x, y] = p, q = Math.cos(b), s = Math.abs(Math.sin(b));
    const side = smooth(0.13, 0.73, s), edge = 1 - smooth(0.12, 0.60, s);
    const face = band(y, 344, 58, 54) * side;
    const drift = 0.5 + 0.5 * Math.sin(x * 0.018 - y * 0.018 + 2.4 * q);
    const c = silver.clone().lerp(pearl, 0.50 + 0.44 * drift);
    let alpha = 0.018 + 0.102 * edge + 0.038 * face + 0.023 * drift;
    function lay(k, a) {
      if (a <= 0.0001) return;
      a = clamp(a);
      alpha = a + alpha * (1 - a);
      c.lerp(k, a / alpha);
    }

    lay(pearl, panel(x, y, 776, 341, 48, 43, -0.20, 0.92) * side * 0.085);
    lay(sky, panel(x, y, 750, 385, 53, 19, -0.33, 0.84) * side * 0.16);
    lay(grayBlue, breastBevel(x, y, 4.6) * side * 0.24);
    lay(silver, panel(x, y, 704, 531, 24, 67, 0.16, 0.82) * side * 0.075);
    lay(ice, breastWindow(x, y, 3.9) * side * 0.32);
    lay(grayGold, panel(x, y, 692, 402, 2.0, 28, -0.68, 0.72) * side * 0.24);
    lay(cream, panel(x, y, 694, 397, 1.6, 22, -0.64, 0.59) * side * 0.34);
    lay(white, panel(x, y, 747, 365, 12, 3.7, -0.24, 0.40) * side * 0.88);
    lay(ice, panel(x, y, 759, 358, 7.8, 1.6, -0.25, 0.46) * side * 0.57);
    if (y > 340 && y < 424 && x > 665) for (const f of cheekFlecks) {
      lay(f[5], panel(x, y, f[0], f[1], f[2], f[3], f[4], 0.32) * f[6] * side);
    }

    const brow = 262 + 0.00605 * (x - 747) * (x - 747) + 1.8 * Math.sin((x - 718) * 0.055);
    const cap = 1 - smooth(brow - 3.6, brow + 8.5, y);
    const phase = 0.25 + (x - 651) / 260 + 0.15 * Math.sin(y * 0.084 + q * 1.92);
    lay(ramp(phase, capColors), cap * (0.73 + 0.24 * edge));
    lay(shadowEdge, band(y, brow - 0.9, 1.65, 2.9) * band(x, 731, 48, 30) * 0.89);
    const twinkle = 0.31 + 0.69 * smooth(-0.25, 0.59, Math.sin(x * 0.25) * Math.cos(x * 0.064 + y * 0.065));
    lay(lemon, band(y, brow + 4.9, 2.6, 3.8) * band(x, 740, 50, 23) * twinkle);
    lay(orchid, panel(x, y, 693, 273, 8, 5.2, -0.4) * side * 0.94);
    lay(goldColor, panel(x, y, 775, 264, 9.6, 5.1, 0.2) * side * 0.96);
    lay(mint, band(y, brow - 11.1, 2.3, 7.6) * band(x, 753, 55, 33) * 0.54);
    lay(white, band(y, brow + 14.8, 1.55, 3.2) * band(x, 765, 34, 24) * side * 0.89);

    const collar = smooth(278, 317, y) * (1 - smooth(407, 429, y));
    const nm = q + 0.832 + 0.039 * Math.sin((y - 295) * 0.043);
    lay(ramp(0.48 + 0.27 * Math.sin((y - 300) * 0.053) - nm * 1.53, capColors),
      band(nm, -0.074, 0.076, 0.065) * collar * 0.95);
    lay(umber, band(nm, 0.004, 0.0105, 0.017) * collar * 0.88);
    lay(lemon, band(nm, 0.034, 0.0145, 0.018) * collar * 0.97);
    lay(spruce, band(nm, -0.059, 0.008, 0.021) * collar * 0.81);

    const saddle = smooth(0.16, 0.87, -q) * band(y, 477, 58, 79);
    lay(ramp(0.35 + (y - 439) * 0.0025 + 0.24 * Math.sin(x * 0.017 + q * 5.3), backCols), saddle * 0.88);
    lay(goldColor, band(q + 0.04 * Math.sin(y * 0.077), -0.90, 0.022, 0.033) *
      band(y, 450, 37, 51) * 0.56);
    lay(indigo, panel(x, y, 638, 452, 14, 9.5, 0.47) * side * 0.79);

    const delta = q - (0.685 + (446 - y) * 0.00318 + 0.031 * Math.sin(y * 0.051));
    const hem = 473 + (x - 747) * 0.14 + 2.3 * Math.sin(x * 0.096);
    const bib = band(delta, 0.012, 0.157, 0.074) * smooth(365, 424, y) *
      (1 - smooth(hem - 2.5, hem + 4.1, y));
    lay(ramp(0.52 + delta * 2.60, throatCols), bib * 0.97);
    lay(lemon, panel(x, y, 738, 438, 25, 12, -0.62, 0.40) * 0.66 * side);
    lay(umber, band(delta, -0.128, 0.0075, 0.014) * band(y, 455, 8.2, 10.1) * 0.92);
    lay(bronze, band(delta, -0.188, 0.005, 0.011) * band(y, 446, 4.3, 6.8) * 0.69);
    lay(goldColor, band(delta, -0.151, 0.016, 0.017) * band(y, 448, 8.4, 10.5) * 0.77);
    lay(orchid, band(delta, 0.041, 0.118, 0.066) * smooth(hem - 1, hem + 7, y) *
      (1 - smooth(485, 509, y)) * 0.73);
    lay(cyan, panel(x, y, 729, 518, 7, 18, 0.26, 0.42) * side * 0.79);
    lay(indigo, panel(x, y, 725, 529, 3.4, 11, 0.35, 0.35) * side * 0.57);

    const curl = q + 0.061 * Math.sin((y - 511) * 0.018) - 0.018 * Math.sin((y - 558) * 0.049);
    const breast = smooth(0.49, 0.91, curl) * smooth(456, 524, y) * (1 - smooth(712, 764, y));
    lay(ramp((curl - 0.48) * 2.17 + 0.069 * Math.sin(y * 0.026), frontCols), breast * 0.69);
    const flange = q - (0.890 - 0.0000084 * (y - 555) * (y - 555));
    lay(paleGreen, band(flange, 0.008, 0.023, 0.034) * band(y, 617, 63, 48) * 0.80);
    lay(lilac, band(flange, 0.091, 0.014, 0.027) * band(y, 607, 66, 52) * 0.82);
    lay(mint, band(flange, -0.066, 0.013, 0.031) * band(y, 673, 30, 37) * 0.67);
    lay(ice, panel(x, y, 683, 657, 48, 8, -0.64) * side * 0.48);

    const belly = 0.46 + 0.22 * Math.sin(x * 0.016 + y * 0.027 + 1.58 * q) +
      0.17 * Math.sin(x * 0.012 - y * 0.066);
    lay(ramp(belly, bellyCols), smooth(636, 741, y) * (0.25 + 0.46 * edge));
    lay(edgeIce, bellyPane(x, y, 10) * side * 0.16);
    lay(sky, bellyFacet(x, y, 7) * side * 0.24);
    const sweep = 708 - 0.00101 * (x - 523) * (x - 523) - (x - 523) * 0.096;
    lay(mint, band(y, sweep, 6.4, 9.1) * band(x, 566, 104, 50) * 0.38);
    lay(lilac, band(y, sweep - 20, 4.3, 7.2) * band(x, 528, 56, 54) * 0.26);
    lay(sky, band(y, sweep + 13, 3.6, 5.6) * band(x, 549, 75, 55) * side * 0.45);
    lay(rose, panel(x, y, 533, 712, 24, 6.9, 0.15) * side * 0.43);
    lay(cream, panel(x, y, 552, 691, 21, 3.6, 0.07) * side * 0.65);
    lay(ice, panel(x, y, 424, 669, 11, 4.6, 0.61) * side * 0.61);
    lay(paleGreen, panel(x, y, 438, 677, 11, 3.6, 0.44) * side * 0.53);
    lay(amberEdge, cutHeel(x, y, 3.6) * side * 0.95);
    lay(cutCyan, cutBlue(x, y, 4.1) * side * 0.95);
    lay(ice, band(x, 379, 1.4, 2.0) * band(y, 672, 13, 7.2) * side * 0.88);
    if (y > 652) for (const f of lowerCuts) {
      if (Math.abs(x - f[0]) < 48 && Math.abs(y - f[1]) < 38) {
        lay(f[5], panel(x, y, f[0], f[1], f[2], f[3], f[4], 0.36) * f[6] * side);
      }
    }

    lay(ice, glintFace(x, y, 5.7) * side * 0.68);
    lay(white, glintFace(x + 1.4, y - 0.3, 2.4) * side * band(y, 349, 37, 31) * 0.80);
    lay(white, glintNeck(x, y, 3.0) * side * 0.91);
    lay(lilac, panel(x, y, 652, 435, 9.7, 4.8, -0.54) * side * 0.46);
    lay(sky, panel(x, y, 700, 319, 5.5, 13.8, 0.44) * side * 0.42);
    c.a = alpha;
    return c;
  }
  surface('Clear solid crystal bird', 108, 92, (t, b) => hull(t, b, 0), bodyPaint, crystal);
  const sheen = surface('Dichroic film with reflected facets and clear windows', 154, 132,
    (t, b) => hull(t, b, 1.15), coating, dichroic, false, true);
  sheen.renderOrder = 4;

  const tailProfile = [
    [39, 724.85, 725.1, 0.10], [42, 715, 732, 15], [49, 701, 739, 29],
    [69, 686, 737, 39], [102, 670, 731, 46], [148, 651, 720, 49],
    [204, 629, 704, 50], [262, 607, 686, 50], [319, 590, 664, 47],
    [375, 601, 674, 40], [420, 622, 693, 25], [448, 657.9, 658.1, 0.13]
  ];
  const tailColors = palette([0xd19849, 0xe0aa59, 0xffd894, 0x98692f, 0xe3f6ed,
    0x079386, 0x80b6e4, 0xd588bb, 0xe7a9ce, 0x70b18a, 0x9cd9cc, 0xc6a0d4]);
  surface('Rounded rainbow tail with integral lengthwise flutes and gilt bevel', 73, 72, (t, b) => {
    const x = 39 + 409 * (0.5 - 0.5 * Math.cos(Math.PI * t));
    const a = interp(tailProfile, x, 1), d = interp(tailProfile, x, 2);
    const h = Math.cos(b), s = Math.sin(b);
    const flutes = (1.95 * Math.cos(10.3 * s) + 1.25 * Math.cos(17.2 * s)) *
      smooth(0.25, 0.79, h) * Math.sin(t * Math.PI);
    return [x, (a + d) / 2 - (d - a) * h / 2 - flutes, interp(tailProfile, x, 3) * s];
  }, (p, t, b) => {
    const x = p[0], h = Math.cos(b), s = Math.abs(Math.sin(b));
    const v = h + 0.035 * Math.sin(x * 0.019) + 0.019 * Math.sin(x * 0.038);
    const c = ramp(0.5 + 0.5 * v, tailColors);
    c.lerp(cream, smooth(0.57, 0.96, -h) * 0.30);
    c.lerp(bronze, band(v, -0.49, 0.028, 0.051) * 0.88);
    c.lerp(lemon, band(v, -0.35, 0.075, 0.061) * 0.97);
    c.lerp(white, band(v, -0.16, 0.047, 0.048) * (0.92 + 0.076 * Math.sin(x * 0.031)));
    c.lerp(jade, band(v, 0.046, 0.044, 0.066) * band(x, 146, 104, 60) * 0.98);
    c.lerp(ice, band(v, 0.45, 0.029, 0.062) * band(x, 156, 105, 61) * 0.91);
    c.lerp(rose, band(v, 0.64, 0.047, 0.10) * (0.72 + 0.24 * Math.sin(x * 0.019)));
    c.lerp(ice, band(s, 0.40, 0.022, 0.045) * smooth(0.55, 0.92, h) * 0.92);
    c.lerp(teal, band(s, 0.53, 0.020, 0.035) * smooth(0.54, 0.80, h) * 0.70);
    return c;
  }, tailMat);

  function lens(name, outline, center, sign, base, lift, depth, paint, material, rows, cols, trim) {
    const path = new THREE.CatmullRomCurve3(
      outline.map(p => new THREE.Vector3(p[0], p[1], 0)), true, 'centripetal'
    );
    const points = [];
    for (let i = 0; i < cols; i++) points.push(path.getPoint(i / cols));
    let area = 0;
    const edges = points.map((a, i) => {
      const b = points[(i + 1) % cols];
      area += a.x * b.y - a.y * b.x;
      const dx = a.x - center[0], dy = a.y - center[1], ex = b.x - a.x, ey = b.y - a.y;
      return [dx, dy, ex, ey, dx * ey - dy * ex];
    });
    function height(x, y) {
      const dx = x - center[0], dy = y - center[1];
      if (Math.abs(dx) + Math.abs(dy) < 0.00001) return base(x, y) + lift;
      let hit = 0;
      for (const e of edges) {
        const d = dx * e[3] - dy * e[2];
        if (Math.abs(d) < 0.00001) continue;
        const u = (e[0] * dy - e[1] * dx) / d;
        const v = e[4] / d;
        if (u >= 0 && u <= 1 && v > hit) hit = v;
      }
      return base(x, y) + lift * (hit > 1 ? Math.sqrt(1 - 1 / (hit * hit)) : 0);
    }
    surface(name, rows, cols, (t, b) => {
      const p = points[Math.round(b / TAU * cols) % cols];
      const r = 0.0001 + 0.9999 * Math.sin(t * Math.PI), h = Math.cos(t * Math.PI);
      const x = mix(center[0], p.x, r), y = mix(center[1], p.y, r);
      return [x, y, sign * (base(x, y) + h * (h >= 0 ? lift : depth))];
    }, paint, material, (area > 0) !== (sign > 0));
    if (trim) {
      const h = trim[0], r = Math.sqrt(1 - h * h), coords = [];
      for (let i = 0; i < 56; i++) {
        const p = path.getPoint(i / 56);
        const x = mix(center[0], p.x, r), y = mix(center[1], p.y, r);
        coords.push([x, y, sign * (base(x, y) + h * lift)]);
      }
      const m = tube(name + ' — rounded polished lip', coords, trim[1], trim[2], 82, true);
      m.renderOrder = 3;
    }
    return height;
  }

  const wingColors = palette([0x60b58c, 0x7288bd, 0xab66c6, 0xe39bc4, 0xf3c582,
    0x38baa9, 0x2d74b9, 0xa356c4, 0xd499df]);
  const primary = palette([0xb57bd4, 0x7d80c6, 0xa0c7e9, 0xcb7fca]);
  const primaryDark = palette([0x15977f, 0x3648a0, 0x087fa7, 0x9845a4]);
  const primaryLight = palette([0xb8e882, 0x75edda, 0x96edf5, 0xffcb87]);
  const baseGreen = color(0xc5c763), seaGlass = color(0x64c9ad), deepBlue = color(0x254285);
  const lavenderWhite = color(0xece2ff), coolMirror = color(0xceeaf0);
  const flightHeights = [633, 609, 580, 554], flightSlopes = [-0.133, -0.25, -0.304, -0.394];
  const shoulderFlash = patch([[526, 510], [537, 502], [553, 498], [568, 488],
    [583, 483], [605, 483], [608, 491], [596, 503], [580, 514], [551, 524], [532, 520]]);
  const pinkFlash = patch([[471, 529], [495, 522], [516, 512], [536, 508],
    [541, 514], [524, 526], [491, 539], [475, 540]]);
  const covertFlash = patch([[458, 546], [480, 537], [500, 530], [515, 531], [512, 541],
    [495, 553], [469, 562], [459, 557]]);
  const covertGlint = patch([[605, 481], [616, 476], [628, 480], [634, 488],
    [629, 497], [620, 499], [610, 492]]);
  function wingPaint(p, t, b, type, i) {
    const [x, y] = p, h = Math.cos(t * Math.PI), r = Math.abs(h);
    let c;
    if (type === 0) {
      const d = y - (597 - 0.371 * (x - 250));
      c = ramp(0.43 + d * 0.0076 + 0.20 * Math.sin(x * 0.025 + y * 0.020), wingColors);
      c.lerp(pearl, 0.06);
      c.lerp(teal, panel(x, y, 484, 451, 37, 9, -0.58) * 0.87);
      c.lerp(blue, panel(x, y, 519, 439, 25, 7, -0.59) * 0.94);
      c.lerp(lemon, panel(x, y, 561, 429, 37, 8, 0.04) * 0.77);
      c.lerp(ice, panel(x, y, 473, 484, 52, 8.3, -0.51) * 0.96);
      c.lerp(white, panel(x, y, 533, 459, 35, 6.5, -0.23) * 0.93);
      c.lerp(spruce, panel(x, y, 225, 608, 24, 4.5, 0.06) * 0.86);
      c.lerp(cyan, panel(x, y, 244, 616, 25, 3.0, 0.24) * 0.81);
    } else if (type === 1) {
      const x0 = x - 419;
      const axis = flightHeights[i] + flightSlopes[i] * x0 - 0.00066 * x0 * x0;
      const v = y - axis + 2.6 * Math.sin(x0 * 0.016 + i * 0.94);
      const length = band(x, 382 + i * 16, 116 - i * 8, 72);
      c = primary[i].clone().lerp(i === 0 ? lilac : rose, 0.10 + 0.29 * smooth(278 + i * 11, 494, x));
      c.lerp(primaryDark[i], band(v, -5.7 + 0.79 * i, 5.4 + 0.55 * i, 4.1) * length * 0.99);
      c.lerp(i === 1 ? blue : primaryDark[i], band(v, -8.0, 2.3, 4.0) *
        band(x, 374 + i * 22, 76, 63) * 0.91);
      c.lerp(primaryLight[i], band(v, 3.2 - i * 0.89, 3.0 + i * 0.48, 4.6) * length * 0.99);
      c.lerp(ice, band(v, 6.7 - 1.23 * i, 1.6, 2.25) *
        band(x, 370 + i * 17, 93 - i * 6, 67) * (i === 3 ? 0.86 : 0.99));
      c.lerp(lemon, panel(x, y, 267 + i * 13, 624 - i * 11.8, 34, 5.2, -0.22) * 0.94);
      c.lerp(orchid, band(v, -18.3, 2.4, 4.9) * band(x, 316 + i * 15, 38, 37) * 0.52);
    } else if (i === 0) {
      c = baseGreen.clone().lerp(goldColor, 0.26 + 0.33 * Math.sin(x * 0.038 - y * 0.019));
      const d = x - 595;
      const bowl = 553 - 0.50 * d - 0.00255 * d * d;
      c.lerp(jade, band(y, bowl + 10, 19, 13) * band(x, 609, 65, 23) * 0.99);
      c.lerp(blue, panel(x, y, 594, 556, 54, 12.5, -0.52) * 0.99);
      c.lerp(indigo, panel(x, y, 613, 555, 35, 10.5, -0.54) * 0.99);
      c.lerp(cyan, panel(x, y, 565, 581, 28, 11.0, -0.60) * 0.99);
      c.lerp(spruce, panel(x, y, 633, 573, 24, 7.4, -0.44) * 0.98);
      c.lerp(lime, panel(x, y, 634, 567, 20, 3.6, -0.48) * 0.97);
      c.lerp(lemon, panel(x, y, 593, 608, 35, 5.3, -0.25) * 0.91);
      c.lerp(coolMirror, panel(x, y, 567, 604, 11, 3.1, 0.25) * 0.91);
      c.lerp(orchid, panel(x, y, 644, 516, 7.2, 11.4, -0.44) * 0.98);
      c.lerp(cream, panel(x, y, 650, 504, 6.3, 10, -0.72) * 0.98);
    } else if (i === 1) {
      c = seaGlass.clone().lerp(goldColor, 0.34 + 0.24 * Math.sin(x * 0.027 + y * 0.043));
      c.lerp(teal, panel(x, y, 546, 541, 67, 19.5, -0.38, 0.65) * 0.99);
      c.lerp(cyan, panel(x, y, 540, 557, 43, 10.9, -0.43, 0.60) * 0.99);
      c.lerp(spruce, panel(x, y, 591, 530, 34, 7.4, -0.68) * 0.98);
      c.lerp(umber, panel(x, y, 612, 508, 14, 5.4, -0.65) * 0.89);
      c.lerp(ice, covertFlash(x, y, 4.5) * 0.98);
      c.lerp(rose, panel(x, y, 500, 568, 14, 5.6, 0.20) * 0.94);
      c.lerp(cream, panel(x, y, 624, 494, 10.4, 8.5, 0.52) * 0.99);
    } else {
      const d = x - 509;
      const line = 515 - 0.39 * d - 0.00113 * d * d;
      c = goldColor.clone().lerp(teal, band(y, line, 19, 12.8) * 0.99);
      c.lerp(deepBlue, panel(x, y, 473, 523, 33, 9.4, -0.47) * 0.99);
      c.lerp(cyan, panel(x, y, 490, 517, 29, 6.7, -0.44) * 0.99);
      c.lerp(rose, pinkFlash(x, y, 3.4) * 0.99);
      c.lerp(spruce, panel(x, y, 610, 489, 16, 10, -0.69) * 0.97);
      c.lerp(violet, panel(x, y, 557, 506, 44, 13.5, -0.44) * 0.86);
      c.lerp(lavenderWhite, panel(x, y, 558, 503, 43, 10.8, -0.42) * 0.97);
      c.lerp(ice, shoulderFlash(x, y, 4.2) * 0.99);
      c.lerp(white, shoulderFlash(x + 1.5, y + 1.5, 2.4) * 0.98);
      c.lerp(lemon, covertGlint(x, y, 2.8) * 0.95);
      c.lerp(cream, panel(x, y, 623, 485, 5.8, 6.2, -0.45) * 0.91);
    }
    const flare = 0.5 + 0.5 * Math.sin(2.6 * b + 0.021 * x + 0.026 * y + i * 0.91);
    const rim = brass.clone().lerp(lemon, 0.31 + 0.64 * flare);
    rim.lerp(cream, band(h, 0.113, 0.038, 0.063) * (0.35 + 0.63 * flare));
    const w = type === 2 ? 0.339 : type === 1 ? 0.301 : 0.226;
    c.lerp(bronze, band(r, w, 0.018, 0.036) * (0.74 - 0.36 * flare));
    c.lerp(rim, (1 - smooth(0.104, w, r)) * (type === 0 ? 0.78 : 0.99));
    c.lerp(ice, band(h, w - 0.061, 0.015, 0.026) * flare *
      (type === 1 ? 0.98 : 0.78));
    return c;
  }

  const wingOutline = [
    [208, 589], [248, 573], [309, 549], [370, 519], [428, 479], [478, 447],
    [533, 416], [571, 413], [613, 426], [645, 448], [667, 482], [678, 524],
    [670, 567], [647, 603], [613, 629], [568, 649], [511, 660], [448, 661],
    [384, 655], [319, 649], [257, 637], [217, 623], [199, 607]
  ];
  const flights = [
    [[440, 634], [[269, 630], [303, 622], [332, 621], [411, 613], [493, 585], [565, 549],
      [620, 531], [642, 549], [626, 585], [592, 619], [529, 644],
      [454, 655], [375, 653], [309, 646], [278, 639]]],
    [[407, 611], [[215, 612], [233, 602], [268, 597], [330, 588], [399, 570], [471, 536],
      [544, 506], [600, 495], [625, 515], [610, 551], [559, 587],
      [491, 615], [415, 632], [333, 641], [254, 634], [223, 621]]],
    [[412, 576], [[230, 599], [254, 586], [279, 581], [335, 565], [399, 537], [465, 499],
      [524, 471], [581, 463], [608, 481], [595, 523], [539, 556],
      [482, 585], [417, 607], [345, 619], [268, 617], [239, 609]]],
    [[447, 533], [[257, 584], [276, 574], [312, 563], [373, 535], [441, 495], [494, 466],
      [551, 442], [599, 439], [625, 455], [615, 480], [567, 503],
      [511, 525], [448, 554], [395, 580], [340, 596], [285, 605], [260, 596]]]
  ];
  const coverts = [
    [[603, 552], [[515, 534], [544, 493], [582, 471], [620, 471], [650, 487],
      [665, 511], [669, 540], [660, 570], [638, 597], [605, 617],
      [577, 622], [552, 616], [536, 602], [531, 581], [520, 558]]],
    [[545, 542], [[446, 545], [475, 514], [523, 482], [572, 463], [609, 466],
      [635, 479], [647, 504], [637, 530], [612, 554], [574, 580],
      [538, 595], [501, 595], [470, 582], [451, 563]]],
    [[534, 505], [[429, 524], [448, 505], [491, 482], [534, 463], [573, 455],
      [606, 459], [627, 471], [631, 486], [613, 506], [585, 517],
      [542, 532], [499, 547], [461, 554], [439, 546]]]
  ];
  for (const sign of [-1, 1]) {
    const base = (x, y) => Math.max(sideDepth(x, y) + 2.9,
      sideDepth(x, y, true) + 3.5 - 9.5 * (1 - smooth(200, 347, x)));
    const top = lens('Full swept pearlescent wing', wingOutline, [462, 549], sign,
      base, 14.8, 24.7, (p, t, b) => wingPaint(p, t, b, 0, 0), wingMat, 29, 82);
    for (let i = 0; i < flights.length; i++) {
      const [c, a] = flights[i];
      lens('Layered curved flight feather ' + (i + 1), a, c, sign,
        (x, y) => top(x, y) + 1.9 + i * 3.35 + 2.8 * (1 - smooth(255, 415, x)),
        9.7 + 0.88 * i, 13.0 + i * 3.5,
        (p, t, b) => wingPaint(p, t, b, 1, i),
        featherMat, 24, 74, [0.132, [2.05, 2.23, 1.88, 2.21][i], i === 1 || i === 3 ? rolledGold : brightRim]);
    }
    for (let i = 0; i < coverts.length; i++) {
      const [c, a] = coverts[i];
      lens('Domed dichroic shoulder feather ' + (i + 1), a, c, sign,
        (x, y) => top(x, y) + 13.2 + i * 5.25,
        18.5 - 0.70 * i, 21.3 + i * 3.3,
        (p, t, b) => wingPaint(p, t, b, 2, i),
        featherMat, 28, 80, [0.146, 2.93 - i * 0.23, rolledGold]);
    }
    const shoulderArc = [[426, 520], [446, 501], [483, 480], [527, 459],
      [573, 449], [607, 454], [636, 469], [653, 489], [667, 518], [672, 541], [664, 567]];
    const bevel = shoulderArc.map(([x, y], i) => [x, y, sign * (top(x, y) +
      (i < 6 ? 16.3 + 3.0 * Math.sin(i / 6 * Math.PI) : 14.0 - 0.47 * (i - 6)))]);
    const edge = tube('Silver crest above the shoulder feathers', bevel, 1.57, brightRim, 61);
    edge.renderOrder = 3;
  }

  function goldPaint(h, drift) {
    const c = goldColor.clone().lerp(lemon, band(h, -0.42, 0.25, 0.35) * 0.92);
    c.lerp(brass, smooth(0.55, 1, -h) * 0.78);
    c.lerp(bronze, band(h, 0.34 + drift, 0.109, 0.139) * 0.94);
    c.lerp(umber, band(h, 0.241 + drift, 0.030, 0.056) * 0.98);
    c.lerp(cream, band(h, 0.62 + drift, 0.084, 0.111) * 0.99);
    c.lerp(white, band(h, 0.571 + drift, 0.032, 0.037) * 0.99);
    c.lerp(brass, smooth(0.83, 1, h) * 0.58);
    return c;
  }
  const bill = [
    [800, 339, 348, 11], [809, 333, 359, 24], [820, 318, 376, 34],
    [836, 302, 380, 41], [846, 301, 376, 42], [869, 309, 371, 37],
    [903, 317, 366, 30], [936, 324, 362, 22], [958, 329, 359, 15.6],
    [973, 334, 357, 10.0], [981, 338, 356, 6.0], [986, 342, 354.5, 3.6],
    [988, 346.9, 350.7, 1.5], [988.5, 348.7, 348.9, 0.08]
  ];
  const mouthH = t => Math.cos(1.70 - 0.20 * Math.sin(Math.PI * t) + 0.025 * t);
  function billPoint(t, b) {
    const x = 800 + 188.5 * t, h = Math.cos(b), s = Math.sin(b);
    const a = interp(bill, x, 1), d = interp(bill, x, 2);
    const active = smooth(0.018, 0.11, t) * (1 - smooth(0.91, 1, t));
    const notch = band(h, mouthH(t), 0.013, 0.063) * active * 1.65;
    const lip = band(h, mouthH(t) - 0.127, 0.046, 0.067) * active * 1.18;
    const backsweep = 16.7 * (1 - smooth(814, 890, x)) * h;
    return [x + backsweep, (a + d) / 2 - (d - a) * h / 2, (interp(bill, x, 3) + lip - notch) * s];
  }
  surface('Substantial tapered gold bill, inset mouth seam and rolled tip', 98, 80, billPoint, (p, t, b) => {
    const h = Math.cos(b), m = mouthH(t);
    const c = goldPaint(h, 0.022 * Math.sin(p[0] * 0.053) + 0.061 * (1 - t));
    c.lerp(brass, band(h, m + 0.14, 0.046, 0.093) * 0.76);
    c.lerp(umber, band(h, m, 0.016, 0.041) * (0.90 - 0.24 * t));
    c.lerp(cream, band(h, m - 0.099, 0.026, 0.043) * (0.98 - 0.17 * t));
    c.lerp(lemon, band(h, m - 0.25, 0.11, 0.13) * 0.48);
    c.lerp(bronze, band(h, 0.82, 0.036, 0.094) * (1 - smooth(0.13, 0.42, t)) * 0.69);
    return c;
  }, gilt);
  const seamMat = mat({ color: 0x654222, metalness: 0.66, roughness: 0.097 });
  for (const sign of [-1, 1]) {
    const slit = [], lower = [];
    for (let i = 0; i <= 36; i++) {
      const t = mix(0.052, 0.975, i / 36), h = mouthH(t);
      const a = billPoint(t, sign * Math.acos(h));
      const b = billPoint(t, sign * Math.acos(h - 0.122));
      slit.push([a[0], a[1], a[2] + sign * 0.70]);
      if (i > 0 && i < 36) lower.push([b[0], b[1], b[2] + sign * 0.56]);
    }
    tube('Recessed division between the two bill halves', slit, 1.03, seamMat, 46);
    tube('Bright rolled lower lip of the gold bill', lower, 1.06, rolledGold, 44).renderOrder = 3;
  }

  const eyeMount = mat({ color: 0x675d4e, metalness: 0.58, roughness: 0.106 });
  const eyeSilver = mat({
    vertexColors: true, color: 0xffffff, metalness: 0.69, roughness: 0.075,
    clearcoat: 0.95, clearcoatRoughness: 0.016
  });
  const eyeGold = mat({
    vertexColors: true, color: 0xffffff, metalness: 0.70, roughness: 0.078, clearcoat: 0.96
  });
  const iris = mat({
    color: 0xd5b16b, metalness: 0.55, roughness: 0.087,
    clearcoat: 0.98, clearcoatRoughness: 0.018
  });
  const pupil = mat({
    color: 0x202630, metalness: 0.17, roughness: 0.033, ior: 1.54,
    clearcoat: 1, clearcoatRoughness: 0.013
  });
  const pupilShine = new THREE.MeshBasicMaterial({ color: 0xf6fbff });
  const pupilIce = new THREE.MeshBasicMaterial({ color: 0xbacbdc });
  const pupilSky = new THREE.MeshBasicMaterial({ color: 0x465465 });
  for (const m of [eyeMount, eyeSilver, eyeGold, iris, pupil, pupilShine, pupilIce, pupilSky]) {
    m.transparent = true;
    m.opacity = 1;
    m.depthWrite = true;
  }
  const ball = new THREE.SphereGeometry(1, 30, 20);
  function ring(radius, thick, golden) {
    const g = new THREE.TorusGeometry(radius, thick, 10, 76);
    const p = g.attributes.position, rgb = new Float32Array(p.count * 3);
    const dark = color(golden ? 0x9a6b32 : 0x737572);
    const light = color(golden ? 0xf8ce83 : 0xe8e8dc);
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getY(i), p.getX(i));
      const shine = 0.52 + 0.30 * Math.cos(a - 1.45) + 0.18 * Math.sin(3 * a + 0.65);
      const c = dark.clone().lerp(light, clamp(shine));
      const facet = band(a, 2.13, 0.15, 0.15) + band(a, -0.75, 0.23, 0.17) * 0.71;
      c.lerp(cream, clamp(facet));
      rgb[3 * i] = c.r;
      rgb[3 * i + 1] = c.g;
      rgb[3 * i + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    return g;
  }
  const outerBezel = ring(30.2, 1.74, false);
  const innerBezel = ring(27.5, 1.55, true);
  const innerLip = new THREE.TorusGeometry(23.8, 0.75, 8, 62);

  for (const sign of [-1, 1]) {
    const x = 748, y = 314;
    const a = v3(x, y, sign * (sideDepth(x, y) - 2.6));
    const n = new THREE.Vector3(0.131, 0.153, sign * 0.979).normalize();
    const u = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), n).normalize();
    const v = new THREE.Vector3().crossVectors(n, u).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, v, n));
    function gem(name, w, h, d, dx, dy, k, m, order) {
      const o = add(name, ball, m);
      o.scale.set(w, h, d);
      o.quaternion.copy(q);
      o.position.copy(new THREE.Vector3(dx, dy, k).applyQuaternion(q).add(a));
      o.renderOrder = order;
      return o;
    }
    function bezel(name, geo, k, m) {
      const o = add(name, geo, m);
      o.quaternion.copy(q);
      o.position.copy(a).addScaledVector(n, k);
      o.renderOrder = 7;
    }
    function reflection(name, outlines, material) {
      const g = new THREE.BufferGeometry();
      const p = [], index = [];
      const sx = outlines.reduce((s, z) => s + z[0], 0) / outlines.length;
      const sy = outlines.reduce((s, z) => s + z[1], 0) / outlines.length;
      function point(x, y) {
        const r = (x / 21.8) ** 2 + ((y - 2.3) / 21.0) ** 2;
        const z = 7.25 + 11.35 * Math.sqrt(Math.max(0, 1 - r)) + 0.28;
        p.push(x * sign, y, z);
      }
      point(sx, sy);
      for (const e of outlines) point(e[0], e[1]);
      let area = 0;
      for (let i = 0; i < outlines.length; i++) {
        const z = outlines[i], w = outlines[(i + 1) % outlines.length];
        area += z[0] * w[1] - w[0] * z[1];
      }
      for (let i = 0; i < outlines.length; i++) {
        const j = (i + 1) % outlines.length;
        if (area * sign > 0) index.push(0, i + 1, j + 1);
        else index.push(0, j + 1, i + 1);
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(index);
      g.computeVertexNormals();
      const o = add(name, g, material);
      o.quaternion.copy(q);
      o.position.copy(a);
      o.renderOrder = 9;
    }
    gem('Dark inset underneath eye bezels', 32.4, 31.4, 6.8, 0, 0, 0, eyeMount, 5);
    gem('Champagne glass iris inlay', 27.1, 26.4, 8.4, 0, 0, 4.2, iris, 6);
    bezel('Silvery outer eye bezel', outerBezel, 3.9, eyeSilver);
    bezel('Inset gold eye bezel', innerBezel, 5.35, eyeGold);
    bezel('Fine dark border around the pupil', innerLip, 7.45, eyeMount);
    gem('Black convex glass pupil', 21.8, 21.0, 11.35, 0, 2.3, 7.25, pupil, 8);
    reflection('Soft blue reflected horizon in black glass',
      [[-11, -5.5], [-8.7, -3.1], [4.6, -3.8], [11.1, -5.3], [6.8, -6.9], [-6.6, -6.9]], pupilSky);
    reflection('Angular white catchlight on the pupil',
      [[-12.1, 8.1], [-11.6, 12.5], [-7.0, 15.2], [-3.6, 13.5], [-4.6, 9.5], [-8.4, 7.0]], pupilShine);
    reflection('Small cool catchlight on the pupil',
      [[6.0, 9.7], [8.6, 10.3], [10.5, 8.6], [9.6, 6.9], [7.0, 7.0]], pupilIce);
  }

  function metalSweep(name, knots, rows, cols, toe) {
    const curve = new THREE.CatmullRomCurve3(knots.map(p => v3(p[0], p[1], p[2])));
    const radii = knots.map((p, i) => [i / (knots.length - 1), p[3], p[4]]);
    const frames = [];
    for (let i = 0; i <= rows; i++) {
      const t = i / rows, p = curve.getPoint(t), u = curve.getTangent(t).normalize();
      const depth = new THREE.Vector3(0, 0, 1).addScaledVector(u, -u.z).normalize();
      const h = new THREE.Vector3().crossVectors(depth, u).normalize();
      frames.push([p, h.multiplyScalar(interp(radii, t, 1)), depth.multiplyScalar(interp(radii, t, 2))]);
    }
    return surface(name, rows, cols, (t, b) => {
      const [p, h, d] = frames[Math.round(t * rows)];
      const a = Math.cos(b), s = Math.sin(b);
      const f = toe ? 1 + 0.24 * Math.sin(2 * b) ** 2 : 1;
      const groove = toe && toe !== 2 ?
        1 - 0.055 * band(a, 0.76, 0.16, 0.15) * band(t, 0.59, 0.24, 0.15) *
          smooth(0.45, 0.91, Math.cos(9 * TAU * t + 0.30 * s)) : 1;
      return [p.x + 511 + f * groove * (h.x * a + d.x * s),
        846 - p.y - f * groove * (h.y * a + d.y * s), p.z + f * groove * (h.z * a + d.z * s)];
    }, (p, t, b) => {
      const x = p[0], y = p[1], h = Math.cos(b), s = Math.abs(Math.sin(b));
      const w = 0.042 * Math.sin(x * 0.055 + t * 7.1);
      const c = goldPaint(h, w);
      c.lerp(lemon, band(h, -0.07, 0.26, 0.21) * 0.52);
      const flash = band(h, -0.055 + 1.13 * w, toe === 2 ? 0.24 : toe ? 0.131 : 0.074, 0.108) *
        smooth(0.44, 0.80, s);
      c.lerp(ice, flash * (0.76 + 0.23 * Math.sin(t * 5.3 + x * 0.033) ** 2));
      c.lerp(bronze, band(h, -0.371 + w, 0.027, 0.068) * band(t, 0.58, 0.31, 0.11) * 0.76);
      const cut = smooth(0.24, 0.92, Math.cos(9 * TAU * t + 0.36 * s));
      if (toe === 1) {
        const chase = band(h, 0.76 + 0.04 * Math.sin(t * 12), 0.075, 0.114) *
          band(t, 0.60, 0.245, 0.14);
        c.lerp(bronze, cut * chase * 0.79);
        c.lerp(cream, smooth(0.35, 0.94, Math.cos(9 * TAU * t - 0.85)) *
          band(h, 0.84, 0.085, 0.11) * band(t, 0.59, 0.27, 0.13) * 0.98);
      } else {
        c.lerp(cream, cut * band(h, 0.75, 0.10, 0.16) * band(t, 0.57, 0.25, 0.13) * 0.71);
      }
      c.lerp(rose, band(h, -0.137, 0.051, 0.060) * band(t, 0.42, 0.08, 0.16) * 0.54);
      c.lerp(sky, band(h, -0.13, 0.047, 0.062) * band(t, 0.59, 0.10, 0.12) * 0.76);
      if (!toe) {
        c.lerp(cream, band(t, 0.27, 0.041, 0.062) * band(h, 0.03, 0.29, 0.21) * 0.91);
        c.lerp(brass, band(t, 0.35, 0.033, 0.054) * band(h, 0.07, 0.27, 0.21) * 0.66);
      }
      return c;
    }, gilt);
  }

  for (const sign of [-1, 1]) {
    const x = sign === 1 ? 523 : 542, z = sign === 1 ? 56 : -51;
    const dy = sign === 1 ? 0 : -1.6;
    const k = (u, v, w, h, d) => [x + u, v + dy - 8.8 * smooth(750, 813, v), z + sign * w, h, d];
    metalSweep('Short broad gilt shank and sculpted ankle', [
      k(-23, 745, -22, 10, 12), k(-16, 756, -13, 20.7, 22.0),
      k(-3, 768, -5.5, 17.8, 20.8), k(15, 782, -1.5, 15.6, 18.0),
      k(30, 794, 1, 15.4, 18.7), k(46, 805, 2, 16.6, 20.2), k(56, 817, 3, 7.1, 12.0)
    ], 45, 34, 0);

    metalSweep('Rounded rear digit and low heel', [
      k(54, 809, 3, 9.4, 14.1), k(33, 815, 8, 12.9, 18.0),
      k(8, 819, 13, 14.1, 20.6), k(-14, 821, 16, 13.9, 21.0),
      k(-28, 823, 17.3, 13.3, 19.7), k(-35, 827, 17.6, 10.6, 17.3),
      k(-35.5, 831, 17.6, 7.0, 13), k(-32.8, 836, 17.5, 3.3, 7.8),
      k(-30.8, 837, 17.3, 0.2, 0.23)
    ], 45, 34, 2);

    const toes = [[134, -13.1, -4.4, 0.90], [147.5, 2.8, -1.5, 1.00], [126, 22.0, 2.1, 1.16]];
    for (let i = 0; i < toes.length; i++) {
      const [l, s, down, bulk] = toes[i], front = i === 2 ? 1 : 0;
      metalSweep('Flattened close-set gilt toe ' + (i + 1), [
        k(37 - front * 34, 805 + front * 16, 3 + s * 0.33, 10.8 * bulk, 12.5 * bulk),
        k(56 - front * 22, 810 + front * 12, 3.5 + s * 0.62, 13.2 * bulk, 18.1 * bulk),
        k(78 - front * 12, 816 + down * 0.64 + front * 6, 4 + s * 0.81, 11.7 * bulk, 17.5 * bulk),
        k(l - 28, 821.2 + down, 4 + s * 0.95, 10.7 * bulk, 16.5 * bulk),
        k(l - 12, 824.4 + down, 4 + s, 9.8 * bulk, 15.1 * bulk),
        k(l - 1, 827.5 + down, 4 + s * 1.01, 7.9 * bulk, 13.1 * bulk),
        k(l + 4.4, 831.2 + down, 4 + s, 5.9 * bulk, 9.2 * bulk),
        k(l + 7, 834.0 + down, 4 + s, 0.21, 0.23)
      ], 60, 34, front ? 2 : 1);
    }
  }

  root.rotation.y = -0.018;
  return root;
}