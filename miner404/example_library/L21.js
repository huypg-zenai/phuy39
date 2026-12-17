export default function generate(THREE) {
  const root = new THREE.Group();
  const appliance = new THREE.Group();
  appliance.name = "Stainless steel blender with blue motor housing";
  appliance.scale.setScalar(0.196);
  appliance.position.set(-0.038, -0.480, 0);
  root.add(appliance);

  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function noise(x, y) {
    let v = Math.imul(x + 9181, 0x1f123bb5) ^ Math.imul(y + 6761, 0x3e421f53);
    v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
    v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
    return ((v ^ (v >>> 16)) >>> 0) / 4294967295;
  }
  function texture(data, w, h, color, wrap = false) {
    const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (wrap) t.wrapS = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }
  function pixels(w, h, color, value) {
    const data = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = value(x, y);
        const j = (y * w + x) * 4;
        data[j] = clamp(Math.round(c[0]), 0, 255);
        data[j + 1] = clamp(Math.round(c[1]), 0, 255);
        data[j + 2] = clamp(Math.round(c[2]), 0, 255);
        data[j + 3] = 255;
      }
    }
    return texture(data, w, h, color, true);
  }

  const azimuth = Array.from({length: 256}, (_, i) => {
    const a = i * TAU / 256;
    return 3.8 * Math.cos(a + 0.42) - 5.4 * Math.cos(4 * a) + 2.1 * Math.sin(2 * a);
  });
  const azRows = Array.from({length: 128}, (_, y) => {
    const v = y / 127;
    return [smooth(0.55, 0.79, v) * (1 - smooth(0.88, 0.994, v)), smooth(0.91, 1, v)];
  });
  const azure = pixels(256, 128, true, (x, y) => {
    const [shoulder, seat] = azRows[y];
    const d = azimuth[x] * (1 - 0.39 * shoulder) + 0.62 * (noise(x, y) - 0.5);
    return [0, 105 + d + 8 * shoulder - 11 * seat, 242 + d * 0.34 + 4 * shoulder - 7 * seat];
  });
  const casingSheen = pixels(128, 64, false, (x, y) => {
    const v = y / 63;
    const s = smooth(0.51, 0.72, v) * (1 - 0.44 * smooth(0.91, 1, v));
    const n = (noise(x, y + 227) - 0.5) * 6;
    return [182 + n, 250 - 91 * s + n, 182 + n];
  });
  const fineSatin = pixels(128, 64, false, (x, y) => {
    const m = 233 + 21 * (0.69 * (noise(x + 191, y) - 0.5) +
      0.31 * (noise((x >> 1) + 366, y >> 1) - 0.5));
    return [m, m, m];
  });
  const navy = pixels(128, 64, true, (x, y) => {
    const t = x * TAU / 128, v = y / 63;
    const a = 2.3 * Math.cos(t + 0.30) + 1.8 * Math.cos(3 * t + 0.84);
    const rise = smooth(0.22, 0.94, v);
    const bounce = smooth(0.04, 0.31, v) * (1 - smooth(0.46, 0.84, v));
    const foot = 1 - smooth(0.05, 0.23, v);
    return [5 + 37 * rise + a, 23 + 43 * rise + 23 * bounce + a - 7 * foot,
      62 + 29 * rise + 43 * bounce + 2.3 * a - 9 * foot];
  });

  const blue = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, map: azure, emissive: 0xffffff, emissiveMap: azure,
    emissiveIntensity: 0.12, roughness: 0.205, roughnessMap: casingSheen,
    clearcoat: 0.46, clearcoatRoughness: 0.135, clearcoatRoughnessMap: casingSheen,
    specularColor: 0x079fff, specularIntensity: 0.40
  });
  const blueRim = new THREE.MeshPhysicalMaterial({
    color: 0x0078ef, emissive: 0x0079f4, emissiveIntensity: 0.12,
    roughness: 0.273, clearcoat: 0.26, clearcoatRoughness: 0.187,
    specularColor: 0x48bbff, specularIntensity: 0.60
  });
  const bead = new THREE.MeshPhysicalMaterial({
    color: 0x007cec, emissive: 0x0078ef, emissiveIntensity: 0.11,
    roughness: 0.237, clearcoat: 0.32, clearcoatRoughness: 0.17,
    specularColor: 0x69c6ff
  });
  const seam = new THREE.MeshStandardMaterial({
    color: 0x0874cf, emissive: 0x006ade, emissiveIntensity: 0.12, roughness: 0.41
  });
  const rubber = new THREE.MeshStandardMaterial({
    color: 0x262727, roughness: 0.87, roughnessMap: fineSatin
  });
  const underside = new THREE.MeshStandardMaterial({color: 0x282b30, roughness: 0.73});
  const collar = new THREE.MeshPhysicalMaterial({
    map: navy, metalness: 0.125, roughness: 0.252, clearcoat: 0.43,
    clearcoatRoughness: 0.211, specularIntensity: 0.88, specularColor: 0xc8e5ff
  });
  const lidMat = new THREE.MeshPhysicalMaterial({
    color: 0x303134, roughness: 0.393, roughnessMap: fineSatin, metalness: 0.045,
    clearcoat: 0.13, clearcoatRoughness: 0.30, specularIntensity: 0.80
  });
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: 0x28292b, roughness: 0.354, roughnessMap: fineSatin, metalness: 0.09,
    clearcoat: 0.16, clearcoatRoughness: 0.246, specularIntensity: 0.82
  });
  const lidEdge = new THREE.MeshPhysicalMaterial({
    color: 0x2d2e31, roughness: 0.36, roughnessMap: fineSatin, metalness: 0.06,
    clearcoat: 0.17, clearcoatRoughness: 0.246
  });
  const lipGlint = new THREE.MeshPhysicalMaterial({
    color: 0x343539, roughness: 0.31, metalness: 0.065,
    clearcoat: 0.18, clearcoatRoughness: 0.227
  });
  const lidKnob = new THREE.MeshPhysicalMaterial({
    color: 0x26272a, roughness: 0.252, metalness: 0.085,
    clearcoat: 0.31, clearcoatRoughness: 0.214
  });
  const gasketDark = new THREE.MeshStandardMaterial({
    color: 0x252629, roughness: 0.58, metalness: 0.07
  });
  const gripMat = new THREE.MeshPhysicalMaterial({
    color: 0x2b2c2f, roughness: 0.356, roughnessMap: fineSatin, metalness: 0.06,
    clearcoat: 0.22, clearcoatRoughness: 0.252, specularIntensity: 0.92
  });
  const gripEdge = new THREE.MeshPhysicalMaterial({
    color: 0x303134, roughness: 0.293, roughnessMap: fineSatin, metalness: 0.075,
    clearcoat: 0.28, clearcoatRoughness: 0.224
  });
  const gripDetail = new THREE.MeshStandardMaterial({
    color: 0x232427, roughness: 0.46, metalness: 0.055, side: THREE.DoubleSide
  });
  const gripFineEdge = new THREE.MeshPhysicalMaterial({
    color: 0x36373a, roughness: 0.304, metalness: 0.075,
    clearcoat: 0.21, side: THREE.DoubleSide
  });
  const dialSeat = new THREE.MeshStandardMaterial({color: 0x23272e, roughness: 0.51});
  const dialMat = new THREE.MeshPhysicalMaterial({
    color: 0x2e3136, roughness: 0.232, metalness: 0.23,
    clearcoat: 0.36, clearcoatRoughness: 0.182
  });
  const dialSatin = pixels(128, 128, true, (x, y) => {
    const dx = x - 63.5, dy = y - 63.5;
    const r = Math.sqrt(dx * dx + dy * dy);
    const a = Math.atan2(dy, dx);
    const grain = 2.4 * Math.sin(r * 4.8) + 1.5 * (noise(x, y + 410) - 0.5);
    const sheen = 5 * Math.cos(a - 0.65) * Math.min(1, r / 46);
    return [235 + grain + sheen, 236 + grain + sheen, 238 + grain + sheen];
  });
  const dialFace = new THREE.MeshStandardMaterial({
    color: 0x303134, map: dialSatin, roughness: 0.42,
    roughnessMap: fineSatin, metalness: 0.12
  });

  function add(parent, name, geometry, material) {
    const m = new THREE.Mesh(geometry, material);
    m.name = name;
    parent.add(m);
    return m;
  }
  function meshData(p, uv, index) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }
  function lattice(nx, ny, position, seamNormals = false) {
    const p = [], uv = [], idx = [];
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const u = i / nx, v = j / ny;
        const q = position(u, v, i, j);
        p.push(q[0], q[1], q[2]);
        uv.push(u, q[3] === undefined ? v : q[3]);
        if (j < ny && i < nx) {
          const k = j * (nx + 1) + i;
          idx.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1);
        }
      }
    }
    const g = meshData(p, uv, idx);
    if (seamNormals) {
      const n = g.getAttribute("normal");
      for (let j = 0; j <= ny; j++) {
        const i = j * (nx + 1), e = i + nx;
        const x = n.getX(i) + n.getX(e), y = n.getY(i) + n.getY(e), z = n.getZ(i) + n.getZ(e);
        const s = Math.sqrt(x*x+y*y+z*z) || 1;
        n.setXYZ(i, x/s, y/s, z/s);
        n.setXYZ(e, x/s, y/s, z/s);
      }
    }
    return g;
  }
  function surface(profile, n, fn) {
    return lattice(n, profile.length - 1, (u, v, i, j) => fn(profile[j], u * TAU), true);
  }
  const circular = (p, a) => [p[0] * Math.sin(a), p[1], p[0] * Math.cos(a)];
  function round(parent, name, profile, mat, steps = 128) {
    return add(parent, name, surface(profile, steps, circular), mat);
  }
  function squareShell(parent, name, profile, mat) {
    return add(parent, name, surface(profile, 144, (p, a) => {
      const s = Math.sin(a), c = Math.cos(a);
      const q = Math.pow(Math.pow(Math.abs(s), p[3]) + Math.pow(Math.abs(c), p[3]), -1 / p[3]);
      return [p[0] * 1.045 * q * s, p[2] * 1.055, p[1] * 1.025 * q * c];
    }), mat);
  }
  function sample(profile, y, axis) {
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i-1], b = profile[i];
      if (b[axis] >= y) {
        const f = clamp((y-a[axis])/(b[axis]-a[axis] || 1), 0, 1);
        return a.map((v,k) => v+((b[k] === undefined ? v : b[k])-v)*f);
      }
    }
    return profile[profile.length - 1];
  }

  const base = new THREE.Group();
  base.name = "Rounded blue motor housing";
  base.rotation.y = -0.344;
  appliance.add(base);
  squareShell(base, "Recessed bottom plate", [
    [0.001,0.001,0.071,4.42],[0.84,0.75,0.071,4.42],
    [0.987,0.879,0.073,4.42],[1.021,0.914,0.091,4.42],
    [1.029,0.921,0.149,4.42],[0.001,0.001,0.149,4.42]
  ], underside);
  squareShell(base, "Rolled blue lower skirt", [
    [0.960,0.869,0.082,4.43],[1.028,0.927,0.082,4.43],
    [1.062,0.956,0.088,4.43],[1.084,0.972,0.101,4.43],
    [1.094,0.981,0.120,4.43],[1.095,0.982,0.149,4.43],
    [1.093,0.981,0.179,4.43],[1.090,0.979,0.199,4.43],
    [1.089,0.978,0.210,4.43],[1.087,0.977,0.218,4.43],
    [1.082,0.974,0.224,4.42],[1.074,0.969,0.228,4.42]
  ], blueRim);
  squareShell(base, "Fine perimeter molding seam", [
    [1.073,0.967,0.224,4.42],[1.078,0.971,0.227,4.42],
    [1.078,0.971,0.231,4.42],[1.075,0.970,0.235,4.42]
  ], seam);
  squareShell(base, "Polished upper lip of the lower skirt", [
    [1.088,0.977,0.212,4.43],[1.090,0.979,0.214,4.43],
    [1.088,0.979,0.218,4.43],[1.085,0.976,0.222,4.42],
    [1.079,0.973,0.225,4.42]
  ], bead);
  const baseProfile = [
    [1.075,0.970,0.232,4.42],[1.083,0.975,0.238,4.42],
    [1.088,0.979,0.251,4.42],[1.089,0.980,0.279,4.42],
    [1.081,0.974,0.373,4.41],[1.068,0.965,0.507,4.40],
    [1.053,0.955,0.627,4.38],[1.037,0.943,0.752,4.37],
    [1.020,0.932,0.885,4.34],[1.003,0.919,1.017,4.29],
    [0.984,0.905,1.145,4.24],[0.964,0.891,1.262,4.15],
    [0.947,0.875,1.368,4.02],[0.929,0.860,1.454,3.83],
    [0.907,0.842,1.522,3.61],[0.878,0.818,1.582,3.33],
    [0.845,0.791,1.627,3.06],[0.809,0.761,1.663,2.77],
    [0.772,0.733,1.691,2.49],[0.734,0.706,1.711,2.26],
    [0.692,0.680,1.723,2.11],[0.653,0.650,1.728,2.03],
    [0.623,0.623,1.728,2.00],[0.568,0.568,1.725,2.00],
    [0.001,0.001,1.725,2.00]
  ];
  squareShell(base, "Tapered glazed casing and soft square shoulders", baseProfile, blue);
  const footGeo = surface([
    [0.001,0.001],[0.077,0.001],[0.096,0.004],[0.106,0.013],
    [0.111,0.027],[0.112,0.061],[0.108,0.082],[0.095,0.096],[0.001,0.096]
  ], 64, circular);
  for (const x of [-0.796, 0.796]) {
    for (const z of [-0.707, 0.707]) {
      const f = add(base, "Rubber isolation foot", footGeo, rubber);
      f.position.set(x * 1.045, 0, z * 1.025);
    }
  }

  const R = 1.04;
  const widen = profile => profile.map(p => [p[0] * R, ...p.slice(1)]);
  round(appliance, "Black jar seat gasket", widen([
    [0.001,1.722],[0.594,1.722],[0.627,1.724],[0.647,1.733],
    [0.652,1.744],[0.646,1.758],[0.615,1.768],[0.001,1.768]
  ]), gasketDark);
  round(appliance, "Deep navy drive collar", widen([
    [0.596,1.743],[0.625,1.743],[0.645,1.750],[0.661,1.764],
    [0.677,1.789],[0.691,1.822],[0.704,1.864],[0.715,1.912],
    [0.723,1.965],[0.728,2.015],[0.730,2.051],[0.727,2.067],
    [0.716,2.077],[0.631,2.078],[0.001,2.078]
  ]), collar);
  round(appliance, "Narrow steel-to-collar joint", widen([
    [0.709,2.052],[0.728,2.054],[0.733,2.059],[0.733,2.066],[0.722,2.074]
  ]), gasketDark);

  function brush() {
    const w = 512, h = 512;
    const color = new Uint8Array(w * h * 4);
    const fields = new Float32Array(w), heights = new Float32Array(w);
    const lobe = (t, a, focus) => {
      const f = (1 - Math.cos(t - a)) * focus;
      return 1 / (1 + f * f);
    };
    for (let x = 0; x < w; x++) {
      const a = x/w*TAU;
      const left = lobe(a,-0.595,32), right = lobe(a,0.565,37);
      fields[x] = 151 + 89*left + 88*right + 12*lobe(a,-0.88,9) + 5*lobe(a,0.66,8)
        + 57*lobe(a,2.51,20) + 45*lobe(a,-2.36,26) + 13*lobe(a,3.06,9);
      heights[x] = 2.1 * left + 0.7 * right + 1.9 * Math.cos(2*a + 0.8);
    }
    const long = new Float32Array(33), fine = new Float32Array(65);
    const blend = Array.from({length: 16}, (_, i) => smooth(0, 16, i));
    for (let y = 0; y < h; y++) {
      for (let i = 0; i < 32; i++) long[i] = noise(i + 128, y);
      for (let i = 0; i < 64; i++) fine[i] = noise(i + 213, y);
      long[32] = long[0];
      fine[64] = fine[0];
      const v = y / (h - 1), n = noise(7,y);
      const endShade = 12*smooth(0.962,1,v) + 4*(1-smooth(0,0.031,v));
      const row = (n-0.5)*5.4 + (noise(19,y>>1)-0.5)*3.7 +
        (noise(9,y>>4)-0.5)*2.1 - Math.max(0,n-0.91)*23;
      for (let x = 0; x < w; x++) {
        const i = x >> 4, k = x >> 3;
        const a = long[i] + blend[x & 15]*(long[i+1]-long[i]);
        const b = fine[k] + blend[(x & 7)*2]*(fine[k+1]-fine[k]);
        const scratch = Math.max(0, a-0.73)*(b-0.52)*(y > 428 ? 190 : 141);
        const d = fields[x] + heights[x]*(2*v-1) - endShade + row +
          16.8*(a-0.5) + 5.6*(b-0.5) + scratch + 2.1*(noise(x,y+1000)-0.5);
        const p = (y*w+x)*4;
        color[p] = clamp(Math.round(d+1.09),0,255);
        color[p+1] = clamp(Math.round(d+0.9),0,255);
        color[p+2] = clamp(Math.round(d+0.4),0,255);
        color[p+3] = 255;
      }
    }
    return texture(color,w,h,true,true);
  }
  const brushing = pixels(256, 256, false, (x, y) => {
    const k = x >> 4, f = (x & 15)/16;
    const a = noise(k+482,y), b = noise(((k+1)%16)+482,y);
    const mark = 0.83*(a+(b-a)*f-0.5) + 0.31*(noise(63,y)-0.5) +
      0.13*(noise(x+300,y)-0.5);
    return [127+mark*100, 226-mark*61, 127];
  });
  const steel = new THREE.MeshPhysicalMaterial({
    map: brush(), metalness: 0.59, roughness: 0.331,
    roughnessMap: brushing, bumpMap: brushing, bumpScale: 0.0021,
    anisotropy: 0.47, anisotropyRotation: Math.PI / 2
  });
  const innerSteel = new THREE.MeshStandardMaterial({
    color: 0x596066, metalness: 0.61, roughness: 0.42,
    roughnessMap: brushing, bumpMap: brushing, bumpScale: 0.0012
  });

  function spout(a) {
    const q = a + Math.PI/2 - 0.144;
    const d = Math.acos(clamp(Math.cos(q), -1, 1));
    if (d >= 0.455) return 0;
    const c = Math.cos(d / 0.455 * Math.PI/2);
    return 1.10*c*c*(0.71 + 0.29*c);
  }
  function jarSurface(p, a) {
    const f = spout(a);
    const r = p[0] * R + (p[2] || 0) * f;
    return [r*Math.sin(a), p[1] + (p[3] || 0)*f, r*Math.cos(a),
      clamp((p[1]-2.066)/2.266,0,1)];
  }
  const steelProfile = [
    [0.689,2.055],[0.717,2.061],[0.730,2.073],[0.736,2.101],
    [0.742,2.158],[0.750,2.251],[0.763,2.415],[0.777,2.596],
    [0.791,2.777],[0.805,2.958],[0.818,3.143],[0.831,3.330],
    [0.845,3.516],[0.858,3.703],[0.872,3.886],
    [0.881,4.008,0.006],[0.886,4.073,0.024],[0.890,4.126,0.057],
    [0.893,4.174,0.104,-0.004],[0.895,4.214,0.157,-0.004],
    [0.897,4.251,0.222,-0.002],[0.898,4.280,0.283,0.002],
    [0.897,4.304,0.339,0.009],[0.895,4.319,0.368,0.014],
    [0.888,4.328,0.376,0.015],[0.872,4.328,0.373,0.015],[0.862,4.319,0.363,0.014]
  ];
  add(appliance,"Brushed stainless steel jug and flared pouring shoulder",
    surface(steelProfile,192,jarSurface),steel);
  add(appliance,"Inner stainless bowl and open pouring channel",surface([
    [0.862,4.319,0.363,0.014],[0.861,4.301,0.332,0.008],
    [0.860,4.271,0.265,0.001],[0.858,4.232,0.185,-0.004],
    [0.854,4.178,0.101,-0.006],[0.850,4.120,0.051,-0.004],
    [0.842,4.000,0.001],[0.816,3.628],[0.777,3.068],
    [0.732,2.520],[0.705,2.225],[0.691,2.183],[0.662,2.161],[0.001,2.160]
  ],176,jarSurface),innerSteel);
  const lipProfile = [
    [0.881,4.288,0.284,0.016],[0.901,4.289,0.330,0.013],
    [0.911,4.295,0.354,0.012],[0.914,4.305,0.372,0.012],
    [0.914,4.333,0.377,0.011],[0.913,4.349,0.380,0.009],
    [0.907,4.360,0.377,0.006],[0.894,4.364,0.369,0.004],
    [0.877,4.363,0.358,0.002],[0.867,4.355,0.350,0.002],
    [0.865,4.340,0.351,0.006],[0.869,4.321,0.358,0.014],[0.881,4.288,0.284,0.016]
  ];
  const rim = surface(lipProfile,192,jarSurface);
  rim.addGroup(0, 192*6*5, 0);
  rim.addGroup(192*6*5, 192*6*3, 1);
  rim.addGroup(192*6*8, 192*6*4, 0);
  add(appliance,"Charcoal mouth band with a rounded pouring lip",rim,[lipMat,lipGlint]);
  add(appliance,"Inset return beneath the pouring rim",lattice(64,5,(u,v)=>{
    const a = -Math.PI/2 + 0.144 + (u-0.5)*0.938;
    const f = spout(a);
    const r = (0.860+0.004*v)*R + (0.310+0.042*v)*f;
    return [r*Math.sin(a),4.289+0.044*v+0.009*f,r*Math.cos(a)];
  }),new THREE.MeshStandardMaterial({
    color:0x303236,roughness:0.43,metalness:0.18,side:THREE.BackSide
  }));

  round(appliance,"Lid seating line above the mouth band",widen([
    [0.836,4.350],[0.866,4.350],[0.874,4.355],[0.879,4.363],
    [0.879,4.369],[0.873,4.374],[0.859,4.377]
  ]),gasketDark);
  round(appliance,"Sloped beveled skirt of the cap",widen([
    [0.001,4.326],[0.792,4.326],[0.843,4.337],[0.869,4.350],
    [0.879,4.361],[0.880,4.373],[0.876,4.390],[0.870,4.408],
    [0.863,4.430],[0.856,4.449],[0.849,4.459],[0.841,4.466]
  ]),lidEdge);
  round(appliance,"Shallow crowned charcoal lid",widen([
    [0.838,4.458],[0.849,4.461],[0.852,4.467],[0.849,4.472],
    [0.839,4.480],[0.816,4.494],[0.779,4.512],[0.730,4.533],
    [0.665,4.556],[0.586,4.579],[0.501,4.598],[0.400,4.615],
    [0.296,4.629],[0.195,4.637],[0.098,4.641],[0.001,4.642]
  ]),lidMat);
  const lidSweepPoints = [];
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const x = 0.245 + 0.515 * t;
    const z = -0.035 - 0.175 * t + 0.075 * Math.sin(Math.PI * t);
    const r2 = x * x + z * z;
    lidSweepPoints.push(new THREE.Vector3(x, 4.643 - 0.230 * r2, z));
  }
  add(appliance, "Subtle molded sweep on the crowned lid",
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lidSweepPoints), 40, 0.0062, 8, false),
    lidEdge);
  round(appliance,"Rounded fillet around the lid knob socket",[
    [0.001,4.633],[0.169,4.633],[0.189,4.635],[0.203,4.640],
    [0.206,4.646],[0.201,4.651],[0.193,4.653],[0.179,4.654],[0.001,4.654]
  ],lipMat,96);
  round(appliance,"Short black cap knob",[
    [0.165,4.643],[0.181,4.646],[0.191,4.655],[0.191,4.673],
    [0.190,4.710],[0.189,4.749],[0.188,4.770],[0.183,4.781],
    [0.173,4.790],[0.155,4.795],[0.119,4.798],[0.069,4.800],[0.001,4.801]
  ].map(p => [p[0]*1.09,p[1]]),lidKnob,96);

  const handle = new THREE.Group();
  handle.name = "Right-side molded pitcher handle";
  handle.rotation.y = -0.067;
  appliance.add(handle);
  const outline = new THREE.Shape();
  outline.moveTo(0.840,4.174);
  outline.bezierCurveTo(1.034,4.139,1.382,4.079,1.544,3.974);
  outline.bezierCurveTo(1.690,3.879,1.734,3.759,1.735,3.607);
  outline.bezierCurveTo(1.736,3.444,1.734,3.263,1.731,3.103);
  outline.bezierCurveTo(1.728,2.967,1.668,2.873,1.539,2.780);
  outline.bezierCurveTo(1.353,2.633,1.004,2.450,0.789,2.386);
  outline.bezierCurveTo(0.753,2.386,0.730,2.594,0.737,2.865);
  outline.bezierCurveTo(0.746,3.151,0.764,3.484,0.786,3.807);
  outline.bezierCurveTo(0.797,3.971,0.804,4.159,0.840,4.174);
  const opening = new THREE.Path();
  opening.moveTo(0.886,3.956);
  opening.bezierCurveTo(0.862,3.733,0.839,3.409,0.816,3.110);
  opening.bezierCurveTo(0.802,2.899,0.797,2.699,0.807,2.526);
  opening.bezierCurveTo(1.009,2.637,1.305,2.808,1.450,2.925);
  opening.bezierCurveTo(1.538,2.997,1.567,3.055,1.571,3.161);
  opening.bezierCurveTo(1.574,3.325,1.570,3.481,1.576,3.623);
  opening.bezierCurveTo(1.583,3.744,1.548,3.837,1.452,3.902);
  opening.bezierCurveTo(1.309,3.997,1.081,3.998,0.886,3.956);
  outline.holes.push(opening);
  const depth = 0.115, bevel = 0.035;
  const hg = new THREE.ExtrudeGeometry(outline,{
    depth, bevelEnabled:true, bevelThickness:bevel, bevelSize:0.025,
    bevelSegments:7, curveSegments:24, steps:1
  });
  function warp(x, y, z) {
    const f = smooth(1.18, 0.766, x);
    const shoulder = smooth(3.47,4.03,y)*smooth(0.92,1.35,x);
    const grip = smooth(1.03,1.55,x) * smooth(2.74,3.37,y);
    return (z-depth/2)*(0.98+0.27*f+0.10*shoulder+0.035*grip) +
      0.004*f + 0.012*smooth(2.94,3.88,y)*smooth(1.03,1.55,x);
  }
  const hp = hg.getAttribute("position"), hn = hg.getAttribute("normal");
  const e = 0.0008;
  for (let i = 0; i < hp.count; i++) {
    const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
    const q = warp(x,y,z);
    const nz = hn.getZ(i)*e / (warp(x,y,z+e)-q);
    const n = new THREE.Vector3(hn.getX(i)-nz*(warp(x+e,y,z)-q)/e,
      hn.getY(i)-nz*(warp(x,y+e,z)-q)/e,nz).normalize();
    hp.setZ(i,q);
    hn.setXYZ(i,n.x,n.y,n.z);
  }
  add(handle,"Rounded open D-frame grip",hg,[gripMat,gripEdge]);

  const edgePts = opening.getSpacedPoints(170).slice(0,170);
  for (const side of [-1,1]) {
    for (let detail = 0; detail < 2; detail++) {
      const g = lattice(170, 3, (u,v,i) => {
        const a = edgePts[(i+169)%170], b = edgePts[(i+1)%170], c = edgePts[i%170];
        const dx = b.x-a.x, dy = b.y-a.y, len = Math.sqrt(dx*dx+dy*dy) || 1;
        const fade = smooth(0.895,1.095,c.x);
        const offset = (detail === 0 ? 0.014 : 0.025) +
          fade * (v-0.5)*(detail === 0 ? 0.0105 : 0.009);
        const x = c.x + dy/len*offset, y = c.y - dx/len*offset;
        const relief = detail === 0 ? 0 : 0.0016*fade*Math.sin(Math.PI*v);
        return [x,y,warp(x,y,side < 0 ? -bevel : depth+bevel)+side*(0.0014+relief)];
      });
      add(handle,detail === 0 ? "Inset molding line around the grip window" :
        "Soft shoulder at the edge of the inset",g,detail === 0 ? gripDetail : gripFineEdge);
    }
  }
  const bodyRadius = y => sample(steelProfile,y,1)[0]*R;
  add(handle,"Slim tapered anchor saddle",lattice(40,66,(u,v)=>{
    const y = 2.385 + 1.805*v;
    const f = Math.pow(Math.sin(Math.PI*v),0.73);
    const a = Math.PI/2 - 0.014*f + (u-0.5)*(0.184+0.382*f);
    const r = bodyRadius(y)-0.006+0.051*Math.pow(Math.sin(Math.PI*u),1.25)*f;
    return [r*Math.sin(a),y,r*Math.cos(a)];
  }),gripEdge);

  // Preserve the rounded frame and inset details while tightening its reach.
  for (const part of handle.children) {
    part.geometry.scale(0.93, 1, 1);
    part.geometry.translate(0.0581, 0, 0);
  }

  function fasciaZ(x, y) {
    const p = sample(baseProfile,y / 1.055,2);
    return p[1] * 1.025 *
      Math.pow(1-Math.pow(Math.abs(x)/(p[0] * 1.045),p[3]),1/p[3]);
  }
  const dial = new THREE.Group();
  dial.name = "Single black variable-speed control";
  const dialX = 0.115, dialY = 0.510;
  dial.position.set(dialX,dialY,fasciaZ(dialX,dialY)-0.006);
  dial.rotation.set(Math.PI/2-0.105,0,-0.024,"ZXY");
  base.add(dial);
  round(dial,"Knob bearing and narrow dark surround",[
    [0.001,-0.015],[0.148,-0.015],[0.163,-0.004],[0.172,0.006],
    [0.172,0.015],[0.168,0.020],[0.162,0.026],[0.001,0.028]
  ],dialSeat,96);
  const rotary = [
    [0.001,0.014],[0.146,0.014],[0.159,0.020],[0.165,0.030],
    [0.166,0.040],[0.165,0.053],[0.162,0.068],[0.159,0.081],
    [0.154,0.092],[0.148,0.099],[0.141,0.104],[0.136,0.106],[0.001,0.106]
  ];
  round(dial,"Glossy rounded edge of the control",rotary,dialMat,112);
  round(dial,"Satin black knob face",[
    [0.140,0.103],[0.138,0.106],[0.133,0.108],[0.122,0.1105],
    [0.099,0.112],[0.061,0.113],[0.001,0.1135]
  ],dialFace,112);
  const witness = new THREE.MeshStandardMaterial({
    color:0x969da4, roughness:0.39, metalness:0.22, side:THREE.DoubleSide
  });
  const rotaryGroove = new THREE.MeshStandardMaterial({
    color:0x23262b, roughness:0.46, metalness:0.17, side:THREE.DoubleSide
  });
  const grooveEdge = new THREE.MeshStandardMaterial({
    color:0x3a3f46, roughness:0.30, metalness:0.21, side:THREE.DoubleSide
  });
  for (let i=0; i<22; i++) {
    const a0 = 0.83 + i*TAU/22;
    if (Math.abs(a0-2.47) < 0.14) continue;
    const high = 0.076 + 0.012*smooth(0.65,0.96,Math.sin(a0-0.28));
    for (let edge=0;edge<2;edge++) {
      add(dial,edge ? "Rounded edge of the dial flute" : "Fine rotary grip impression",
        lattice(4,5,(u,v)=>{
          const w = Math.sin(Math.PI*(0.07+0.86*v));
          const a = a0+((u-0.5)*(edge ? 0.018 : 0.058)+(edge ? 0.039 : 0))*w;
          const y = 0.045+(high-0.045)*v;
          const r = sample(rotary,y,1)[0]+0.00085;
          return [r*Math.sin(a),y,r*Math.cos(a)];
        }),edge ? grooveEdge : rotaryGroove);
    }
  }
  add(dial,"Silver-gray index on the upper rotary bevel",lattice(8,9,(u,v)=>{
    const a = 2.47+(u-0.5)*0.105*(0.62+0.38*Math.sin(v*Math.PI));
    const y = 0.082+0.019*v;
    const r = sample(rotary,y,1)[0]+0.0011;
    return [r*Math.sin(a),y,r*Math.cos(a)];
  }),witness);

  const font = {
    A:"00 48 80/24 64", B:"00 08 58 76 74 53 03/53 72 71 50 00",
    C:"78 28 06 02 20 60 71", D:"00 08 48 76 82 50 00",
    E:"78 08 00 80/04 64", F:"00 08 78/04 64",
    H:"00 08/80 88/04 84", I:"18 78/48 40/10 70",
    J:"28 78 72 50 20 01", K:"00 08/78 03/35 80",
    L:"08 00 80", M:"00 08 44 88 80", N:"00 08 80 88",
    O:"28 68 87 81 60 20 01 07 28", R:"00 08 58 77 75 54 04/44 80",
    S:"78 28 07 05 24 64 83 81 60 10", U:"08 02 20 60 82 88",
    a:"15 46 76 83 80/82 61 10 01 03 24 74",
    c:"76 26 04 02 20 70", d:"88 80/84 66 26 04 01 20 61 82",
    e:"04 84 85 66 26 04 02 20 71", i:"40 45/47 48",
    l:"37 47 40 51", m:"00 06 13 36 45 40/45 66 85 80",
    n:"00 06 04 36 66 85 80", o:"26 66 85 81 60 20 01 05 26",
    r:"00 06 04 36 76", t:"48 42 60 81/16 76",
    x:"06 80/86 00",
    "0":"28 68 87 81 60 20 01 07 28",
    "1":"16 48 40/20 70",
    "2":"07 28 68 87 85 63 21 00 80",
    "3":"08 78 46 44 74 83 81 60 20 01",
    "4":"68 03 83/68 60",
    "5":"78 18 15 55 74 82 61 40 10",
    "6":"68 38 16 01 20 60 81 83 64 24 04",
    "7":"08 88 63 40",
    "8":"44 16 17 38 68 87 86 64 44 13 01 20 60 81 83 64 44",
    "9":"14 54 84 87 68 28 07 05 24 64 84 82 60 30",
    ".":"30 40", ",":"41 30", "-":"13 73", ":":"33 43/36 46"
  };
  const skinny = {I:0.45,i:0.29,l:0.34,t:0.48,"1":0.51,".":0.24,",":0.25,m:1.04,M:0.91};
  const emblem = {
    K:"00 08/78 04 80/13 51",
    e:"04 83 85 76 57 27 16 04 02 11 30 60 81",
    l:"18 38 30",
    H:"00 08/80 88/03 83",
    E:"04 84/04 06 27 57 76 84 82 61 21 02 04"
  };

  function printTexture(width,height,x0,x1,y0,y1,color,draw) {
    const data = new Uint8Array(width*height*4);
    const rr=(color>>16)&255,gg=(color>>8)&255,bb=color&255;
    for (let i=0;i<data.length;i+=4) {
      data[i]=rr; data[i+1]=gg; data[i+2]=bb;
    }
    const px=(x1-x0)/width, py=(y1-y0)/height, aa=(px+py)*0.46;
    function segment(ax,ay,bx,by,thickness) {
      const r=thickness/2, pad=r+aa, vx=bx-ax, vy=by-ay, d=vx*vx+vy*vy || 1;
      const ix0=Math.max(0,Math.floor((Math.min(ax,bx)-pad-x0)/px));
      const ix1=Math.min(width-1,Math.ceil((Math.max(ax,bx)+pad-x0)/px));
      const iy0=Math.max(0,Math.floor((Math.min(ay,by)-pad-y0)/py));
      const iy1=Math.min(height-1,Math.ceil((Math.max(ay,by)+pad-y0)/py));
      for (let j=iy0;j<=iy1;j++) {
        const y=y0+(j+0.5)*py-ay;
        for (let i=ix0;i<=ix1;i++) {
          const x=x0+(i+0.5)*px-ax, q=clamp((x*vx+y*vy)/d,0,1);
          const ex=x-vx*q, ey=y-vy*q;
          const cover=clamp(0.5+(r-Math.sqrt(ex*ex+ey*ey))/aa,0,1);
          const index=(j*width+i)*4+3;
          data[index]=Math.max(data[index],Math.round(cover*255));
        }
      }
    }
    function text(str,x,y,h,stroke,angle=0,stretch=1,irregular=0.07,flared=false,brand=false) {
      let pen=0;
      const cs=Math.cos(angle),sn=Math.sin(angle);
      for (let j=0;j<str.length;j++) {
        const c=str[j];
        if (c===" ") {
          pen+=h*0.42*stretch;
          continue;
        }
        const paths=brand ? ((j===str.length-1 ? emblem.E : emblem[c]) || font[c]) : font[c];
        const advance=h*(skinny[c] || 0.69)*stretch;
        const seed=c.charCodeAt(0)+j*13;
        const shift=h*irregular*(noise(seed,8)-0.49);
        const lean=irregular*(noise(seed,31)-0.49)*h;
        if (paths) for (const line of paths.split("/")) {
          const list=line.split(" ");
          let last;
          for (let k=0;k<list.length;k++) {
            const pt=list[k], u=Number(pt[0])/8,v=Number(pt[1])/8;
            const du=pen+u*advance+v*lean;
            const dv=v*h+shift+irregular*h*(noise(seed,Number(pt))-0.46)*0.44;
            const p=[x+du*cs-dv*sn,y+du*sn+dv*cs];
            if (last) {
              const vertical=Math.abs(p[0]-last[0])*0.35 < Math.abs(p[1]-last[1]);
              const weight=stroke*(vertical ? 1.08 : 0.96);
              segment(last[0],last[1],p[0],p[1],weight);
              if (flared && vertical && k===1 && list.length===2) {
                segment(last[0]-h*0.064,last[1],last[0]+h*0.050,last[1],weight*0.74);
              }
            }
            last=p;
          }
        }
        pen+=advance+h*0.18*stretch;
      }
    }
    draw(segment,text);
    const inkMap = texture(data,width,height,true);
    inkMap.minFilter = THREE.LinearFilter;
    inkMap.magFilter = THREE.LinearFilter;
    inkMap.generateMipmaps = false;
    inkMap.needsUpdate = true;
    return new THREE.MeshBasicMaterial({
      map:inkMap,transparent:true,depthWrite:false,alphaTest:0.035
    });
  }

  const aL=-0.540,aR=0.328,yL=2.271,yH=4.000;
  const scaleInk=printTexture(512,512,aL,aR,yL,yH,0x121211,(line,text)=>{
    const y0=2.339,y1=3.867;
    const stem=y=>-0.179-0.034*(y-y0)/(y1-y0);
    line(stem(y0),y0,stem(2.737),2.737,0.0072);
    line(stem(2.737),2.737,stem(3.850),3.850,0.0071);
    line(stem(3.850),3.850,stem(y1)+0.005,3.864,0.0071);
    line(stem(y1)+0.005,3.864,stem(y1)+0.011,y1,0.0070);
    line(-0.202,2.351,-0.208,2.578,0.0059);
    line(-0.208,2.578,-0.234,3.850,0.0059);
    line(-0.234,3.850,-0.239,3.860,0.0059);
    line(-0.239,3.860,-0.250,3.867,0.0059);
    line(-0.250,3.867,-0.303,3.869,0.0067);
    const ticks=[[3.867,0.080],[3.680,0.111],[3.497,0.087],[3.319,0.109],
      [3.163,0.084],[3.052,0.045],[2.958,0.102],[2.786,0.078],
      [2.589,0.105],[2.339,0.099]];
    for (const [y,w] of ticks) {
      line(stem(y)+(y===y1 ? 0.010 : 0),y,stem(y)+w,y-0.001,0.0066);
    }
    line(-0.294,3.497,-0.241,3.494,0.0049);
    line(-0.275,3.321,-0.232,3.319,0.0030);
    line(-0.275,3.047,-0.230,3.043,0.0052);
    line(-0.270,2.601,-0.224,2.596,0.0051);
    text("FUL",-0.088,3.861,0.065,0.0087,0.012,1.02,0.025);
    line(0.072,3.927,0.075,3.949,0.0051);
    line(0.075,3.949,0.100,3.952,0.0050);
    line(0.084,3.933,0.086,3.945,0.0038);
    text("SC.OIED",-0.053,3.665,0.052,0.0073,0.017,0.96,0.10,true);
    text("Smerto",-0.483,3.482,0.051,0.0060,-0.025,0.68,0.13);
    text("00 LL",-0.061,3.306,0.063,0.0079,0.008,1.04,0.075,true);
    text("1-Ml",0.072,3.145,0.055,0.0064,0.027,0.84,0.12,true);
    text("70 ml",-0.447,3.032,0.055,0.0061,-0.041,0.79,0.12);
    text("80 J.x",-0.052,2.945,0.055,0.0071,-0.013,0.96,0.13,true);
    text("100M",-0.438,2.596,0.050,0.0060,-0.031,0.74,0.13);
    text("19 2ml",-0.049,2.572,0.062,0.0077,-0.004,0.96,0.12,true);
    text("100M",-0.045,2.308,0.054,0.0069,-0.011,0.88,0.13);
  });
  const scaleDecal=add(appliance,"Black printed graduations and legends",lattice(76,88,(u,v)=>{
    const y=yL+(yH-yL)*v-0.015-0.031*v;
    const a=(aL+(aR-aL)*u)/0.849-0.110;
    const r=bodyRadius(y)+0.0017;
    return [r*Math.sin(a),y,r*Math.cos(a)];
  }),scaleInk);
  scaleDecal.renderOrder=2;

  const labelL=-0.113,labelR=0.704,labelB=0.282,labelT=1.270;
  const whiteInk=printTexture(384,512,labelL,labelR,labelB,labelT,0xe6edf2,(line,text)=>{
    text("KelHee",-0.030,0.650,0.071,0.0110,Math.PI/2-0.013,1.33,0.12,false,true);
    line(-0.082,0.651,-0.081,0.689,0.0048);
    text("2C0",0.288,0.300,0.045,0.0072,0.036,0.94,0.16);
  });
  const labelDecal=add(base,"Vertical silver branding and white dial legend",lattice(48,54,(u,v)=>{
    const x=(labelL+(labelR-labelL)*u) * 1.045;
    const y=(labelB+(labelT-labelB)*v) * 1.055;
    return [x,y,fasciaZ(x,y)+0.0018];
  }),whiteInk);
  labelDecal.renderOrder=2;

  // Deepen the cap's beveled skirt without thickening the pouring band.
  const capTopParts = [
    "Shallow crowned charcoal lid",
    "Subtle molded sweep on the crowned lid",
    "Rounded fillet around the lid knob socket",
    "Short black cap knob"
  ];
  for (const part of appliance.children) {
    if (part.name === "Sloped beveled skirt of the cap") {
      const positions = part.geometry.getAttribute("position");
      for (let i = 0; i < positions.count; i++) {
        const y = positions.getY(i);
        positions.setY(i, y + 0.035 * smooth(4.350, 4.466, y));
      }
      positions.needsUpdate = true;
      part.geometry.computeVertexNormals();
    }
    if (capTopParts.includes(part.name)) part.position.y += 0.035;
    if (part.name === "Short black cap knob") {
      const positions = part.geometry.getAttribute("position");
      for (let i = 0; i < positions.count; i++) {
        positions.setY(i, 4.643 + (positions.getY(i) - 4.643) * 1.24);
      }
      positions.needsUpdate = true;
      part.geometry.computeVertexNormals();
    }
  }

  // Keep the complete jug seated on the slightly taller motor housing.
  const housingRise = 1.728 * 0.055;
  for (const part of appliance.children) {
    if (part !== base) part.position.y += housingRise;
  }
  return root;
}