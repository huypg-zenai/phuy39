export default function generate(THREE) {
  const root = new THREE.Group();
  const umbrella = new THREE.Group();
  umbrella.name = 'Open scarlet umbrella';
  umbrella.rotation.order = 'ZXY';
  umbrella.rotation.x = 0.140;
  umbrella.rotation.z = 0.550;
  root.add(umbrella);

  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const up = v(0, 1, 0);
  const pi = Math.PI;
  const count = 8;
  const sector = 2 * pi / count;
  const phase = 0.125;
  const crownY = 1.540;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const smooth = x => x * x * (3 - 2 * x);
  const ease = x => smooth(clamp(x, 0, 1));
  const atlasSize = 256;
  const tileWidth = 64;
  const tileHeight = 128;
  const gutter = 3;

  function makeField(seed) {
    const values = new Float32Array(64 * 32);
    for (let i = 0; i < values.length; i++) {
      let h = Math.imul(i + 1, 0x45d9f3b) ^ seed;
      h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
      h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
      values[i] = ((h ^ (h >>> 16)) & 65535) / 32767.5 - 1;
    }
    return (x, y) => {
      const ix = Math.floor(x), iy = Math.floor(y);
      const u = smooth(x - ix), w = smooth(y - iy);
      const a = ix & 63, b = (ix + 1) & 63;
      const ra = (iy & 31) * 64, rb = ((iy + 1) & 31) * 64;
      const p = values[ra + a] + (values[ra + b] - values[ra + a]) * u;
      const q = values[rb + a] + (values[rb + b] - values[rb + a]) * u;
      return p + (q - p) * w;
    };
  }

  function sheet(data, colorSpace) {
    const tex = new THREE.DataTexture(
      data, atlasSize, atlasSize, THREE.RGBAFormat, THREE.UnsignedByteType
    );
    tex.colorSpace = colorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  function canopyTextures() {
    const dye = new Uint8Array(atlasSize * atlasSize * 4);
    const satin = new Uint8Array(dye.length);
    const reliefMap = new Uint8Array(dye.length);
    const film = new Uint8Array(dye.length);
    const filmRelief = new Uint8Array(dye.length);
    const cross = [];
    for (let i = 0; i < tileWidth; i++) {
      const s = clamp((i - gutter) / (tileWidth - 1 - 2 * gutter), 0, 1);
      const d = Math.min(s, 1 - s);
      cross.push({
        s,
        fullness: Math.sin(pi * s),
        trough: 1 - ease(d * 77),
        shoulder: 1 - ease(Math.abs(d - 0.024) * 37)
      });
    }
    for (let panel = 0; panel < count; panel++) {
      const field = makeField(73129 + panel * 53773);
      const x0 = (panel % 4) * tileWidth;
      const y0 = Math.floor(panel / 4) * tileHeight;
      const dyeBias = 3.1 * Math.sin(panel * 2.11 + 0.7);
      const angleBias = 1.16 * Math.sin(panel * 2.71 + 0.6);
      const diagonal = 0.91 * Math.sin(panel * 2.81 + 0.9);
      const foldSide = panel % 3 === 1;
      for (let j = 0; j < tileHeight; j++) {
        const t = clamp((j - gutter) / (tileHeight - 1 - 2 * gutter), 0, 1);
        const radial = Math.sin(pi * t);
        const bend = 0.037 * Math.sin(7.7 * t + panel * 1.27) +
          0.015 * Math.sin(21 * t - panel * 0.82);
        const hemShade = ease((t - 0.987) * 95);
        const weldHaze = 1 - ease(t * 43);
        const edgeHaze = ease((t - 0.955) * 22);
        const gather = ease(t * 12) * (1 - ease(t * 3.2));
        const creaseZone = ease(t * 5) * (1 - ease((t - 0.46) * 2.2));
        const pullAtHem = ease((t - 0.54) * 2.65) *
          (1 - 0.68 * ease((t - 0.943) * 18));
        const sweep = 0.044 + 0.19 * radial + 0.038 * Math.sin(7 * t + panel * 0.93);
        const slash = 0.062 + (1 - t) * (0.72 + 0.14 * diagonal) +
          0.028 * Math.sin(18 * t + panel);
        const kick = 0.53 + 0.24 * Math.sin(panel * 3.41);
        const kink = 0.19 + 0.54 * Math.abs(t - kick) + 0.08 * diagonal;
        const fang = 0.026 + t * (0.22 + 0.06 * diagonal) +
          0.027 * Math.sin(8.7 * t + panel);
        const fang2 = 0.068 + t * (0.41 - 0.092 * angleBias);
        for (let i = 0; i < tileWidth; i++) {
          const { s, fullness, trough, shoulder } = cross[i];
          const sideS = foldSide ? s : 1 - s;
          const broad = field(3 + 2.8 * s, 3 + 3.1 * t + 0.64 * s);
          const warp = s + bend * (0.48 + 0.52 * fullness) + 0.023 * broad;
          const fold = field(5 + 6.7 * warp + angleBias * t, 12 + 3.2 * t + 1.18 * s);
          const fine = field(7 + 34 * warp - 2.4 * t, 2 + 11 * t - 2.2 * s);
          const strain = field(27 + 16 * warp + (3.3 + diagonal) * t,
            17 + 7.6 * t - 5.4 * s);
          const fan = field(13 + 19 * s + 3.2 * t, 14 + 2.1 * t + 0.8 * s);
          const envelope = (0.08 + 0.23 * radial + 0.38 * gather + 0.14 * pullAtHem) *
            (0.53 + 0.47 * fullness);
          const bendFold = fold + 0.12 * fine + 0.48 * strain * creaseZone +
            (0.24 * gather + 0.33 * pullAtHem) * fan;
          const ridge = Math.max(0, bendFold - 0.16) * envelope;
          const valley = Math.max(0, -bendFold - 0.15) * envelope;
          const highlight = (1 - ease(Math.abs(sideS - sweep) * 13)) * radial *
            (0.40 + 0.38 * broad) * (0.50 + 0.50 * Math.sin(panel * 1.67 + 1.65));
          const creaseLip = (1 - ease(Math.abs(sideS - slash) * 40)) * pullAtHem *
            (0.73 + 0.27 * broad);
          const creaseShadow = (1 - ease(Math.abs(sideS - slash - 0.022) * 38)) * pullAtHem;
          const branch = (1 - ease(Math.abs(sideS - slash - 0.07 - 0.25 * (0.75 - t)) * 34)) *
            ease((t - 0.29) * 6) * (1 - ease((t - 0.62) * 8)) *
            (0.25 + 0.75 * ease(0.52 + broad));
          const kickZone = (1 - ease(Math.abs(t - kick) * 3.2)) *
            ease(0.59 + 0.46 * broad + 0.22 * fine) * (0.25 + 0.75 * fullness);
          const knee = (1 - ease(Math.abs(sideS - kink - 0.018 * fine) * 35)) * kickZone;
          const kneeShade = (1 - ease(Math.abs(sideS - kink - 0.022) * 30)) * kickZone;
          const glint = shoulder * (0.44 * radial + 0.31 * gather + 0.26 * pullAtHem) *
            Math.max(0, 0.37 + 0.83 * broad);
          const pullLine = Math.max(0, strain - 0.25) * creaseZone * (0.25 + 0.75 * fullness);
          const thread = (i % 2 === 0 ? 0.24 : -0.24) + (j % 3 === 0 ? 0.21 : -0.10);
          const k = ((y0 + j) * atlasSize + x0 + i) * 4;
          dye[k] = clamp(
            252 + dyeBias + 7 * broad + 23 * ridge - 44 * valley -
            15 * trough + 6 * glint + 9 * pullLine + 7 * highlight +
            10 * creaseLip - 15 * creaseShadow + 4 * branch + 6 * knee -
            12 * kneeShade - 3.4 * hemShade + thread, 0, 255
          );
          dye[k + 1] = clamp(
            1 + 46 * ridge - 2 * valley + 36 * glint + 24 * pullLine +
            32 * highlight + 38 * creaseLip + 16 * branch + 22 * knee + thread, 0, 255
          );
          dye[k + 2] = clamp(
            16 + 24 * ridge - 12 * valley - 4.5 * trough + 15 * glint +
            14 * pullLine + 17 * highlight + 18 * creaseLip - 4 * creaseShadow +
            7 * branch + 11 * knee - 3 * kneeShade + thread, 0, 255
          );
          dye[k] = clamp(252 + (dye[k] - 252) * 0.72 -
            9 * creaseShadow + 6 * creaseLip, 0, 255);
          dye[k + 1] = clamp(dye[k + 1] * 0.54 +
            11 * creaseLip + 7 * glint, 0, 255);
          dye[k + 2] = clamp(14 + (dye[k + 2] - 16) * 0.58 +
            4 * creaseLip, 0, 255);
          dye[k + 3] = 255;
          const finish = clamp(
            222 + 10 * broad - 61 * ridge + 17 * valley - 42 * glint -
            24 * pullLine - 41 * highlight - 41 * creaseLip - 16 * branch - 26 * knee, 0, 255
          );
          satin[k] = satin[k + 1] = satin[k + 2] = finish;
          satin[k + 3] = 255;
          const relief = clamp(
            127 + 33 * envelope * bendFold + 12 * pullLine - 10 * trough +
            7 * glint + 16 * creaseLip - 15 * creaseShadow + 10 * branch +
            13 * knee - 10 * kneeShade + thread, 0, 255
          );
          reliefMap[k] = reliefMap[k + 1] = reliefMap[k + 2] = relief;
          reliefMap[k + 3] = 255;

          const crease = field(9 + 21 * s + t * (2.9 + angleBias) + 0.69 * broad,
            23 + 2.35 * t + 1.5 * s);
          const crinkle = field(19 + 12 * s - (4.8 + diagonal) * t, 11 + 2.8 * t - 1.5 * s);
          const seamFan = (1 - ease(Math.abs(sideS - fang) * 31)) *
            (0.35 + 0.65 * radial) * (0.5 + 0.5 * ease(0.68 + broad));
          const shortFold = (1 - ease(Math.abs(sideS - fang2 - 0.014 * fine) * 36)) *
            ease((t - 0.05) * 4) * (1 - ease((t - 0.56) * 4)) * (0.37 + 0.63 * ease(0.5 + broad));
          const shadow = (1 - ease(Math.abs(sideS - fang - 0.036) * 25)) *
            radial * ease(0.58 + broad);
          const haze = Math.max(0, crease + 0.48 * crinkle - 0.18) *
            (0.55 + 0.45 * radial) + 0.67 * seamFan + 0.42 * shortFold;
          const dip = Math.max(0, -crease - 0.22) + 0.33 * shadow;
          film[k] = clamp(244 + 11 * haze - 9 * dip, 0, 255);
          film[k + 1] = clamp(240 + 15 * haze - 12 * dip - 2 * weldHaze, 0, 255);
          film[k + 2] = clamp(243 + 12 * haze - 10 * dip, 0, 255);
          film[k + 3] = clamp(
            137 + 43 * haze - 27 * dip + 12 * weldHaze + 25 * edgeHaze + 15 * trough,
            0, 255
          );
          const plasticHeight = clamp(
            128 + (14 * crease + 9 * crinkle) * (0.42 + 0.58 * radial) +
            22 * seamFan + 16 * shortFold - 11 * shadow + 10 * edgeHaze + 5 * weldHaze, 0, 255
          );
          filmRelief[k] = filmRelief[k + 1] = filmRelief[k + 2] = plasticHeight;
          filmRelief[k + 3] = 255;
        }
      }
    }
    return {
      dye: sheet(dye, THREE.SRGBColorSpace),
      satin: sheet(satin, THREE.NoColorSpace),
      relief: sheet(reliefMap, THREE.NoColorSpace),
      film: sheet(film, THREE.SRGBColorSpace),
      filmRelief: sheet(filmRelief, THREE.NoColorSpace)
    };
  }

  const maps = canopyTextures();
  const cloth = new THREE.MeshPhysicalMaterial({
    map: maps.dye, color: 0xffffff,
    roughnessMap: maps.satin,
    bumpMap: maps.relief, bumpScale: 0.0021,
    vertexColors: true, side: THREE.FrontSide,
    roughness: 0.385, metalness: 0,
    specularIntensity: 0.56, specularColor: 0xff6473,
    clearcoat: 0.16, clearcoatRoughness: 0.34,
    sheen: 0.045, sheenColor: 0xff493e, sheenRoughness: 0.62,
    emissiveMap: maps.dye, emissive: 0xff0310, emissiveIntensity: 0.16,
    toneMapped: false
  });
  const innerCloth = cloth.clone();
  innerCloth.side = THREE.BackSide;
  innerCloth.roughness = 0.49;
  innerCloth.clearcoat = 0.07;
  innerCloth.emissiveIntensity = 0.035;
  innerCloth.color.setHex(0xeaadaf);

  const vinyl = new THREE.MeshPhysicalMaterial({
    map: maps.film, color: 0xebd9e0,
    bumpMap: maps.filmRelief, bumpScale: 0.0031,
    vertexColors: true, side: THREE.FrontSide,
    transparent: true, opacity: 0.55, depthWrite: false,
    roughness: 0.245, metalness: 0,
    specularIntensity: 0.64, specularColor: 0xfff8fa,
    clearcoat: 0.27, clearcoatRoughness: 0.22,
    emissive: 0xded6da, emissiveIntensity: 0.018
  });
  const innerVinyl = vinyl.clone();
  innerVinyl.side = THREE.BackSide;
  innerVinyl.opacity = 0.31;
  innerVinyl.roughness = 0.29;
  innerVinyl.clearcoat = 0.17;

  const hemFilm = new THREE.MeshPhysicalMaterial({
    color: 0xd4cdd1, roughness: 0.29, specularIntensity: 0.62,
    clearcoat: 0.27, clearcoatRoughness: 0.23,
    transparent: true, opacity: 0.22, depthWrite: false,
    side: THREE.DoubleSide, forceSinglePass: true
  });
  const clearBinding = new THREE.MeshPhysicalMaterial({
    color: 0xded5d9, roughness: 0.33, specularIntensity: 0.57,
    clearcoat: 0.24, clearcoatRoughness: 0.24,
    transparent: true, opacity: 0.34, depthWrite: false
  });
  const weld = new THREE.MeshPhysicalMaterial({
    color: 0xf0e3e7, roughness: 0.29, specularIntensity: 0.58,
    clearcoat: 0.24, clearcoatRoughness: 0.22,
    transparent: true, opacity: 0.29, depthWrite: false,
    side: THREE.DoubleSide, forceSinglePass: true
  });
  const seam = new THREE.MeshPhysicalMaterial({
    color: 0xf3192a, roughness: 0.43, specularIntensity: 0.50,
    specularColor: 0xff8a82, emissive: 0xd90018, emissiveIntensity: 0.12,
    toneMapped: false
  });
  const seamGlint = new THREE.MeshPhysicalMaterial({
    color: 0xf6edef, roughness: 0.33, specularIntensity: 0.59,
    clearcoat: 0.23, clearcoatRoughness: 0.24
  });
  const blackSteel = new THREE.MeshPhysicalMaterial({
    color: 0x2a2b2c, metalness: 0.60, roughness: 0.183,
    specularIntensity: 0.88, clearcoat: 0.34, clearcoatRoughness: 0.15
  });
  const ferrule = new THREE.MeshPhysicalMaterial({
    color: 0x2a2a2b, metalness: 0.53, roughness: 0.21,
    specularIntensity: 0.86, clearcoat: 0.32, clearcoatRoughness: 0.17
  });
  const ribSteel = new THREE.MeshStandardMaterial({
    color: 0x392f32, metalness: 0.57, roughness: 0.30
  });
  const nickel = new THREE.MeshStandardMaterial({
    color: 0x817b7c, metalness: 0.59, roughness: 0.30
  });
  const molding = new THREE.MeshPhysicalMaterial({
    color: 0x2a2a2b, roughness: 0.35, specularIntensity: 0.71,
    metalness: 0.03, clearcoat: 0.18, clearcoatRoughness: 0.27
  });
  const gripMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x2a2a2b, roughness: 0.31, specularIntensity: 0.78,
    metalness: 0.02, clearcoat: 0.25, clearcoatRoughness: 0.24
  });
  const inset = new THREE.MeshStandardMaterial({ color: 0x282829, roughness: 0.49 });
  const sphere = new THREE.SphereGeometry(1, 14, 8);

  function mesh(geo, mat, name) {
    const part = new THREE.Mesh(geo, mat);
    if (name) part.name = name;
    umbrella.add(part);
    return part;
  }
  function rod(a, b, ra, rb, mat, detail = 12) {
    const delta = b.clone().sub(a);
    const part = mesh(new THREE.CylinderGeometry(rb, ra, delta.length(), detail), mat);
    part.position.copy(a).addScaledVector(delta, 0.5);
    part.quaternion.setFromUnitVectors(up, delta.normalize());
    return part;
  }
  function bead(point, x, y, z, mat) {
    const part = mesh(sphere, mat);
    part.position.copy(point);
    part.scale.set(x, y, z);
    return part;
  }
  function axial(profile, mat, name, centerX = 0, centerZ = 0) {
    const part = mesh(
      new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), 32),
      mat, name
    );
    part.position.set(centerX, 0, centerZ);
    return part;
  }
  function tube(points, radius, mat, steps = 30, sides = 6, taper) {
    const path = new THREE.CatmullRomCurve3(points);
    const geometry = new THREE.TubeGeometry(path, steps, radius, sides, false);
    if (taper) {
      const pos = geometry.getAttribute('position');
      for (let i = 0; i <= steps; i++) {
        const f = i / steps, q = path.getPointAt(f), k = taper(f);
        for (let j = 0; j <= sides; j++) {
          const a = i * (sides + 1) + j;
          pos.setXYZ(a, q.x + (pos.getX(a) - q.x) * k,
            q.y + (pos.getY(a) - q.y) * k, q.z + (pos.getZ(a) - q.z) * k);
        }
      }
      pos.needsUpdate = true;
    }
    return mesh(geometry, mat);
  }
  function ribbon(rows, sample, mat, name, order) {
    const positions = [], indices = [];
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j < 2; j++) {
        const p = sample(i / rows, j);
        positions.push(p.x, p.y, p.z);
      }
      if (i < rows) {
        const a = 2 * i;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    const part = mesh(geo, mat, name);
    part.renderOrder = order;
    return part;
  }

  function jointAt(panel, s) {
    const angle = phase + (panel + s) * sector;
    const middle = Math.sin(pi * s);
    const lateral = Math.sin(angle);
    const endRise = lateral * lateral;
    const rearEdge = ease((-Math.cos(angle) + 0.08) / 1.08);
    return 0.860 + 0.029 * endRise * endRise +
      0.0030 * middle * middle - 0.0025 * lateral - 0.045 * rearEdge;
  }

  function kFoldSide(panel, s) {
    return panel % 3 === 1 ? s : 1 - s;
  }

  function canopyPoint(panel, t, s, lift = 0) {
    const angle = phase + (panel + s) * sector;
    const middle = Math.sin(pi * s);
    const tt = Math.max(0, t);
    const radial = 0.48 * (tt + 0.209 * tt * (1 - tt)) +
      0.52 * Math.sin(pi * 0.54 * tt) / Math.sin(pi * 0.54);
    const chord = Math.cos(sector / 2) / Math.cos((s - 0.5) * sector);
    const join = 0.998 * ease((tt - 0.18) / 0.73);
    const at = jointAt(panel, s);
    const filmT = clamp((tt - at) / (1 - at), 0, 1);
    const rimFlare = 0.027 * filmT * filmT;
    const r = radial * (1 + join * (chord - 1)) + rimFlare;
    const rawX = 2.580 * r * Math.sin(angle);
    const x = rawX - 0.024 * filmT * filmT - 0.046 * tt * tt;
    const z = 2.385 * r * Math.cos(angle);
    const sideTipLift = 0.035 * Math.sin(angle) * Math.sin(angle) * filmT * filmT;
    const profile = crownY - 0.860 * Math.pow(tt, 1.65) -
      0.600 * Math.pow(tt, 3.35) + 0.057 * tt * tt + sideTipLift;
    const bay = 0.045 * middle * Math.sin(pi * tt * 0.91) *
      (1 - 0.85 * ease((tt - 0.59) / 0.33)) - 0.0068 * middle * Math.pow(tt, 7);
    const pull = Math.sin(pi * Math.min(tt, 1)) * middle;
    const c = panel * 2.417;
    const ripples = pull * (
      0.0033 * Math.sin(14 * s + 9.2 * tt + c + 1.03 * Math.sin(9.4 * tt)) +
      0.0012 * Math.sin(35 * s - 19 * tt + c * 1.6) +
      0.0004 * Math.sin(68 * s + 24 * tt - c)
    );
    const crownPull = 0.0052 * middle * ease(tt * 15) *
      (1 - ease(tt * 2.9)) * Math.sin(25 * s + 8 * tt + c);
    const finePleats = 0.0026 * Math.sin(pi * filmT * 0.87) * middle * (
      Math.sin(39 * s + 4.6 * filmT + c) + 0.41 * Math.sin(69 * s - 8 * filmT + c)
    );
    const foldS = kFoldSide(panel, s);
    const foldLine = 0.030 + 0.43 * (1 - tt) +
      0.025 * Math.sin(8 * tt + panel);
    const foldEnvelope = middle * ease((tt - 0.27) * 4) *
      (1 - ease((tt - 0.84) * 9));
    const tensionFold = 0.021 * foldEnvelope * (
      (1 - ease(Math.abs(foldS - foldLine) * 23)) -
      0.72 * (1 - ease(Math.abs(foldS - foldLine - 0.039) * 25))
    );
    const droop = -0.225 * rawX * (0.29 + 0.71 * tt) -
      0.036 * z * (0.18 + 0.82 * tt);
    return v(x, profile + bay + ripples + crownPull + finePleats +
      tensionFold + droop + lift, z);
  }

  function panelNormal(panel, t, s) {
    const step = 0.0027;
    const lengthwise = canopyPoint(panel, t + step, s).sub(canopyPoint(panel, t - step, s));
    const across = canopyPoint(panel, t, Math.min(1, s + step))
      .sub(canopyPoint(panel, t, Math.max(0, s - step)));
    return lengthwise.cross(across).normalize();
  }
  function canopyNormal(panel, t, s) {
    const normal = panelNormal(panel, t, s);
    const width = 0.024;
    const distance = Math.min(s, 1 - s);
    if (distance < width) {
      const left = s < 0.5;
      const neighbor = (panel + (left ? count - 1 : 1)) % count;
      const adjacent = panelNormal(neighbor, t, left ? 1 : 0);
      normal.lerp(adjacent, 0.5 * (1 - smooth(distance / width))).normalize();
    }
    return normal;
  }

  function makePanel(panel, rows, cols, clear) {
    const positions = [], normals = [], uv = [], rgb = [], indices = [];
    const u0 = (panel % 4) * tileWidth + gutter + 0.5;
    const v0 = Math.floor(panel / 4) * tileHeight + gutter + 0.5;
    for (let i = 0; i <= rows; i++) {
      const f = i / rows;
      const texV = (v0 + (tileHeight - 1 - 2 * gutter) * f) / atlasSize;
      for (let j = 0; j <= cols; j++) {
        const s = j / cols;
        const joint = jointAt(panel, s);
        const t = clear ? joint + (1 - joint) * f : 0.008 + (joint - 0.008) * f;
        const q = canopyPoint(panel, t, s);
        const n = canopyNormal(panel, t, s);
        positions.push(q.x, q.y, q.z);
        normals.push(n.x, n.y, n.z);
        uv.push((u0 + (tileWidth - 1 - 2 * gutter) * s) / atlasSize, texV);
        const w = Math.sin(pi * s);
        const tint = clear ? 0.981 + 0.019 * w : 0.976 + 0.024 * w;
        rgb.push(tint, tint, tint);
        if (i < rows && j < cols) {
          const a = i * (cols + 1) + j, b = a + cols + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
    if (clear) {
      mesh(geo, innerVinyl, 'Inside of the clear vinyl gore').renderOrder = 1;
      mesh(geo, vinyl, 'Outside of the clear vinyl gore').renderOrder = 3;
    } else {
      mesh(geo, cloth, 'Scarlet satin fabric gore');
      mesh(geo, innerCloth, 'Scarlet underside of the gore');
    }
  }

  for (let k = 0; k < count; k++) {
    makePanel(k, 44, 44, false);
    makePanel(k, 16, 44, true);
    const outerHem = [], lap = [];
    for (let i = 0; i <= 28; i++) {
      const s = i / 28;
      outerHem.push(canopyPoint(k, 0.9994, s)
        .addScaledVector(canopyNormal(k, 0.9994, s), 0.0010));
      const f = i / 28;
      const t = 0.031 + (jointAt(k, 0.007) - 0.032) * f;
      const a = 0.0055 + 0.0015 * Math.sin(13 * t + k);
      lap.push(canopyPoint(k, t, a)
        .addScaledVector(canopyNormal(k, t, a), 0.00165));
    }
    const stitch = tube(lap, 0.0039, seam, 37, 7,
      f => 0.40 + 0.61 * Math.sin(f * pi * 0.75));
    stitch.name = 'Fine scarlet lap seam over the rib';

    ribbon(34, (s, side) => {
      const width = 0.0016 + 0.00055 * Math.sin(pi * s);
      const t = jointAt(k, s) + (side ? width : 0.00025);
      return canopyPoint(k, t, s).addScaledVector(canopyNormal(k, t, s), 0.0015);
    }, weld, 'Hairline heat seal at the scarlet edge', 4);

    ribbon(34, (s, side) => {
      const width = 0.0065 + 0.00075 * Math.sin(2 * pi * s + k);
      const t = side ? 1.0003 : 1 - width;
      return canopyPoint(k, t, s).addScaledVector(canopyNormal(k, t, s), 0.0016);
    }, hemFilm, 'Flat folded vinyl hem', 4);

    const binding = tube(outerHem, 0.0045, clearBinding, 37, 6,
      f => 0.87 + 0.21 * Math.sin(pi * f));
    binding.name = 'Fine rolled edge on the transparent hem';
    binding.renderOrder = 5;
  }

  const runnerY = 0.697;
  const runnerX = 0.0055;
  const runnerZ = -0.0050;
  const sleeveY = -1.135;
  const sleeveX = 0.0184;
  const sleeveZ = -0.0169;
  const gripX = 0.024;
  const gripShiftY = -0.370;
  const gripZ = -0.022;
  tube([
    v(gripX, -1.675 + gripShiftY, gripZ),
    v(0.0208, -1.594, -0.0191),
    v(sleeveX, sleeveY, sleeveZ),
    v(0.0137, -0.459, -0.0126),
    v(0.0095, 0.138, -0.0087),
    v(runnerX, runnerY, runnerZ),
    v(0.0037, 0.949, -0.0034),
    v(0.0020, 1.187, -0.0018),
    v(0, crownY - 0.041, 0),
    v(0, crownY + 0.148, 0)
  ], 0.0310, blackSteel, 76, 16, f => 0.94 + 0.06 * ease((f - 0.225) * 140))
    .name = 'Continuous lacquered metal shaft';

  function crownProfile(profile) {
    return profile.map(p => [p[0], p[1] + crownY]);
  }
  axial(crownProfile([
    [0, -0.026], [0.063, -0.026], [0.064, -0.019], [0.052, -0.004],
    [0.038, 0.009], [0.027, 0.015], [0, 0.015]
  ]), seam, 'Scarlet fabric tucked around the crown');
  axial(crownProfile([
    [0, -0.009], [0.038, -0.009], [0.040, 0.004], [0.034, 0.023],
    [0.034, 0.032], [0.037, 0.039], [0.037, 0.046], [0.034, 0.051],
    [0.034, 0.214], [0.033, 0.232], [0.029, 0.244],
    [0.023, 0.249], [0.010, 0.251], [0, 0.251]
  ]), ferrule, 'Rounded black crown ferrule');
  axial(crownProfile([
    [0, -0.153], [0.045, -0.153], [0.051, -0.138], [0.056, -0.062],
    [0.065, -0.044], [0.055, -0.015], [0, -0.015]
  ]), molding, 'Upper rib hub', -0.013, -0.002);
  axial([
    [0, runnerY - 0.084], [0.027, runnerY - 0.084], [0.032, runnerY - 0.074],
    [0.033, runnerY - 0.034], [0.041, runnerY - 0.019], [0.045, runnerY - 0.009],
    [0.045, runnerY + 0.018], [0.039, runnerY + 0.031], [0.029, runnerY + 0.039],
    [0.026, runnerY + 0.052], [0, runnerY + 0.052]
  ], molding, 'Sliding rib runner', runnerX, runnerZ);
  axial([
    [0, sleeveY - 0.052], [0.027, sleeveY - 0.052], [0.032, sleeveY - 0.045],
    [0.032, sleeveY - 0.025], [0.041, sleeveY - 0.024], [0.045, sleeveY - 0.016],
    [0.045, sleeveY + 0.024], [0.041, sleeveY + 0.031], [0.034, sleeveY + 0.032],
    [0.034, sleeveY + 0.041], [0.026, sleeveY + 0.045], [0, sleeveY + 0.045]
  ], molding, 'Stepped locking collar on the exposed shaft', sleeveX, sleeveZ);
  const latch = new THREE.Shape();
  latch.moveTo(-0.049, -0.039);
  latch.lineTo(-0.055, -0.033);
  latch.lineTo(-0.055, 0.011);
  latch.quadraticCurveTo(-0.054, 0.022, -0.044, 0.028);
  latch.lineTo(-0.020, 0.024);
  latch.lineTo(-0.020, -0.034);
  latch.closePath();
  const pawl = mesh(new THREE.ExtrudeGeometry(latch, {
    depth: 0.019, steps: 1, bevelEnabled: true, bevelSize: 0.0026,
    bevelThickness: 0.003, bevelSegments: 3, curveSegments: 5
  }), inset, 'Squared spring catch on the lower collar');
  pawl.position.set(sleeveX, sleeveY, sleeveZ + 0.005);

  for (let k = 0; k < count; k++) {
    const angle = phase + k * sector;
    const radial = v(Math.sin(angle), 0, Math.cos(angle));
    const across = v(Math.cos(angle), 0, -Math.sin(angle));
    const arch = [];
    const braceT = 0.536 + 0.006 * Math.cos(k * sector);
    const jointT = jointAt(k, 0);
    for (let i = 0; i <= 32; i++) {
      const t = 0.028 + 0.973 * i / 32;
      const p = canopyPoint(k, t, 0);
      const n = canopyNormal(k, t, 0);
      const tuck = 0.0172 - 0.0090 * ease((t - 0.77) / 0.225);
      p.addScaledVector(n, -tuck);
      arch.push(p);
    }
    tube(arch, 0.0080, ribSteel, 54, 8,
      f => 1.035 - 0.26 * ease((f - 0.83) / 0.17)).name = 'Dark spring-steel canopy rib';

    const a = v(runnerX, runnerY, runnerZ).addScaledVector(radial, 0.039);
    const b = canopyPoint(k, braceT, 0, -0.024);
    const mid = a.clone().lerp(b, 0.58).add(v(0, 0.004, 0));
    tube([a, mid, b], 0.008, blackSteel, 14, 8).name = 'Hinged stretcher';
    rod(b.clone().addScaledVector(across, -0.013), b.clone().addScaledVector(across, 0.013),
      0.0109, 0.0109, ribSteel, 10).name = 'Stretcher hinge pin';
    bead(b.clone().addScaledVector(across, 0.013), 0.0064, 0.0064, 0.0064, nickel);

    const normal = canopyNormal(k, jointT, 0);
    const joint = canopyPoint(k, jointT + 0.0015, 0).addScaledVector(normal, 0.0053);
    const tangent = canopyPoint(k, jointT + 0.011, 0)
      .sub(canopyPoint(k, jointT - 0.010, 0)).normalize();
    const tab = bead(joint, 0.0190, 0.0074, 0.0330, seamGlint);
    const binormal = normal.clone().cross(tangent).normalize();
    const tabNormal = tangent.clone().cross(binormal);
    tab.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(binormal, tabNormal, tangent));
    tab.name = 'Small ivory reinforcement at the welded seam';

    ribbon(19, (f, side) => {
      const t = jointT + (1 - jointT) * f;
      const w = 0.007 + 0.008 * ease(f * 3) * (1 - 0.65 * ease((f - 0.79) * 5));
      const p = canopyPoint(k, t, side ? w : 0);
      return p.addScaledVector(canopyNormal(k, t, side ? w : 0), 0.0015);
    }, weld, 'Narrow clear folded seam alongside the rib', 4);

    const tipLength = 1.026 + 0.0035 * Math.sin(k * 2.23 + 0.53);
    const endA = canopyPoint(k, 0.986, 0, -0.0072);
    const endB = canopyPoint(k, tipLength, 0, -0.0094)
      .addScaledVector(across, 0.004 * Math.sin(k * 2.24));
    const endC = endA.clone().lerp(endB, 0.72);
    rod(endA, endC, 0.0067, 0.0041, ribSteel, 9).name = 'End of the rib inside the cap';
    const cap = rod(endA, endB, 0.0140, 0.0065, clearBinding, 10);
    cap.name = 'Pale translucent rib-tip sleeve';
    cap.renderOrder = 5;
    const tip = bead(endB, 0.0050, 0.0064, 0.0050, clearBinding);
    tip.name = 'Rounded sleeve end';
    tip.renderOrder = 5;

    ribbon(10, (f, side) => {
      const t = 0.988 + (tipLength - 0.993) * f;
      const split = (side ? 0.016 : 0.002) * (1 - 0.84 * ease(f));
      const p = canopyPoint(k, t, split);
      return p.addScaledVector(canopyNormal(k, t, split), 0.0019 + 0.0058 * f * f);
    }, hemFilm, 'Folded transparent corner of the hem', 5);
  }

  axial([
    [0, -1.741], [0.044, -1.741], [0.052, -1.710], [0.055, -1.629],
    [0.052, -1.604], [0.052, -1.589], [0.058, -1.587], [0.059, -1.579],
    [0.056, -1.567], [0.046, -1.559], [0.022, -1.559], [0, -1.559]
  ].map(p => [p[0], p[1] + gripShiftY]), molding,
  'Flared molded socket at the top of the handle', gripX, gripZ);
  rod(v(gripX + 0.038, -1.614 + gripShiftY, gripZ + 0.002),
    v(gripX + 0.086, -1.592 + gripShiftY, gripZ + 0.008), 0.019, 0.0137, inset);
  bead(v(gripX + 0.086, -1.592 + gripShiftY, gripZ + 0.008),
    0.0134, 0.015, 0.015, molding).name = 'Rounded black release nub';

  function gripPoint(px, py, hole) {
    const cx = hole ? 719 : 723;
    const cy = hole ? 775 : 764;
    const dx = cx + (px - cx) * (hole ? 1.045 : 0.990) - 678;
    const dy = (cy - 720) * 1.036 + (py - cy) * (hole ? 1.090 : 1.005);
    return [
      gripX + (0.871 * dx - 0.492 * dy) / 143,
      -1.60 + gripShiftY - (0.492 * dx + 0.871 * dy) / 143
    ];
  }
  function move(path, x, y, hole) {
    const p = gripPoint(x, y, hole);
    path.moveTo(p[0], p[1]);
  }
  function arc(path, a, b, c, d, x, y, hole) {
    const p = gripPoint(a, b, hole);
    const q = gripPoint(c, d, hole);
    const r = gripPoint(x, y, hole);
    path.bezierCurveTo(p[0], p[1], q[0], q[1], r[0], r[1]);
  }

  const grip = new THREE.Shape();
  move(grip, 667, 729, false);
  arc(grip, 669, 725, 678, 719, 684, 719, false);
  arc(grip, 692, 728, 694, 739, 708, 746, false);
  arc(grip, 721, 754, 740, 759, 750, 777, false);
  arc(grip, 758, 769, 767, 754, 766, 742, false);
  arc(grip, 767, 732, 759, 723, 758, 717, false);
  arc(grip, 757, 711, 762, 708, 767, 712, false);
  arc(grip, 778, 720, 782, 738, 778, 752, false);
  arc(grip, 775, 771, 756, 789, 743, 801, false);
  arc(grip, 730, 812, 716, 809, 706, 799, false);
  arc(grip, 695, 787, 692, 773, 687, 760, false);
  arc(grip, 680, 746, 674, 737, 667, 729, false);
  grip.closePath();
  const hole = new THREE.Path();
  move(hole, 701, 757, true);
  arc(hole, 708, 758, 721, 764, 730, 773, true);
  arc(hole, 738, 780, 738, 787, 731, 790, true);
  arc(hole, 722, 794, 712, 786, 707, 777, true);
  arc(hole, 702, 769, 701, 763, 701, 757, true);
  hole.closePath();
  grip.holes.push(hole);
  const gripDepth = 0.022;
  const gripGeo = new THREE.ExtrudeGeometry(grip, {
    depth: gripDepth,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.026,
    bevelSegments: 10,
    steps: 1,
    curveSegments: 14
  });
  roundNormals(THREE, gripGeo);
  const gripPos = gripGeo.getAttribute('position');
  const gripNormals = gripGeo.getAttribute('normal');
  const swivel = 0.015;
  const cs = Math.cos(swivel), sn = Math.sin(swivel);
  for (let i = 0; i < gripPos.count; i++) {
    const x = gripPos.getX(i) - gripX, z = gripPos.getZ(i) - gripDepth * 0.5;
    const nx = gripNormals.getX(i), nz = gripNormals.getZ(i);
    gripPos.setXYZ(i, gripX + cs * x + sn * z, gripPos.getY(i), gripZ - sn * x + cs * z);
    gripNormals.setXYZ(i, cs * nx + sn * nz, gripNormals.getY(i), -sn * nx + cs * nz);
  }
  gripPos.needsUpdate = true;
  gripNormals.needsUpdate = true;
  mesh(gripGeo, gripMaterial, 'Rounded open-loop black crook handle');

  return root;
}

function roundNormals(THREE, geometry) {
  const pos = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const shared = new Map(), keys = new Array(pos.count);
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const x = Math.round(pos.getX(i) * 100000);
    const y = Math.round(pos.getY(i) * 100000);
    const z = Math.round(pos.getZ(i) * 100000);
    const key = x + ':' + y + ':' + z;
    keys[i] = key;
    if (!shared.has(key)) shared.set(key, new THREE.Vector3());
  }
  for (let i = 0; i < pos.count; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = i + j;
      va.fromBufferAttribute(pos, a);
      vb.fromBufferAttribute(pos, i + (j + 1) % 3).sub(va).normalize();
      vc.fromBufferAttribute(pos, i + (j + 2) % 3).sub(va).normalize();
      n.fromBufferAttribute(normals, a);
      const angle = Math.acos(Math.max(-1, Math.min(1, vb.dot(vc))));
      shared.get(keys[a]).addScaledVector(n, angle);
    }
  }
  shared.forEach(normal => normal.normalize());
  for (let i = 0; i < pos.count; i++) {
    const normal = shared.get(keys[i]);
    normals.setXYZ(i, normal.x, normal.y, normal.z);
  }
  normals.needsUpdate = true;
}