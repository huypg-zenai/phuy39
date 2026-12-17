export default function generate(THREE) {
  const root = new THREE.Group();
  const house = new THREE.Group();
  house.rotation.y = Math.PI * .242;
  root.add(house);

  const pi = Math.PI, L = 3.14, W = 2.60;
  const ridge = 6.90, pitch = 1.40, span = 2.99, rake = 3.52;
  const sl = Math.sqrt(1 + pitch * pitch);
  const baseX = -.215, baseZ = -.105;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);

  function noise(x, y, s) {
    let a = Math.imul(x + 191, 374761393) + Math.imul(y + 439, 668265263) + Math.imul(s + 17, 1274126177);
    a = Math.imul(a ^ (a >>> 13), 1274126177);
    return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
  }

  function cloud(x, y, size, salt, period) {
    const i = Math.floor(x / size), j = Math.floor(y / size);
    const a = smooth(x / size - i), b = smooth(y / size - j);
    const k = (i + 1) % period, l = (j + 1) % period;
    return mix(mix(noise(i, j, salt), noise(k, j, salt), a),
      mix(noise(i, l, salt), noise(k, l, salt), a), b);
  }

  function texture(w, h, sample, color = true, repeat = true) {
    const data = new Uint8ClampedArray(w * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = sample(i, j), n = (j * w + i) * 4;
      data[n] = px[0]; data[n + 1] = px[1]; data[n + 2] = px[2];
      data[n + 3] = px.length > 3 ? px[3] : 255;
    }
    const tex = new THREE.DataTexture(new Uint8Array(data.buffer), w, h);
    tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }

  function grit(x, y, seed) {
    const a = noise(x, y, seed), b = noise(x >> 1, (y + ((x >> 1) & 1)) >> 1, seed + 3);
    const c = noise((x + 2) >> 2, (y + 1) >> 2, seed + 8);
    return (a - .5) * 37 + (b - .5) * 33 + (c - .5) * 21 +
      (b > .943 ? 23 + 26 * a : b < .078 ? -16 : 0) +
      (a > .983 ? 34 + 26 * b : a < .038 ? -16 : 0);
  }

  const tar = texture(256, 256, (x, y) => {
    const g = 83 + grit(x, y, 81) + 10 * (cloud(x, y, 8, 118, 32) - .5) +
      11 * (cloud(x, y, 32, 113, 8) - .5);
    const m = noise(x, y, 85) - .5;
    return [g - .65 + 4 * m, g, g + 1.8 - 3 * m];
  });
  const tarHeight = texture(256, 256, (x, y) => {
    const g = 123 + 2.25 * grit(x, y, 81);
    return [g, g, g];
  }, false);
  const shakeMap = texture(256, 256, (x, y) => {
    const u = (x + .5) / 256, v = (y + .5) / 256;
    const wave = .003 * (noise(x >> 4, y >> 4, 91) - .5);
    const side = Math.max(0, 1 - (Math.min(u, 1 - u) + wave) / .018);
    const butt = Math.max(0, 1 - (v + wave) / .037);
    const lap = Math.max(side * .77, butt * .81);
    const g = (92 + .83 * grit(x, y, 91) + 5 * (cloud(x, y, 32, 93, 8) - .5)) * (1 - lap) + 36 * lap;
    return [g - .5, g, g + 1.8];
  }, true, false);
  const groundMap = texture(256, 256, (x, y) => {
    const n = noise(x, y, 4), c = noise(x >> 1, y >> 1, 5);
    const patch = cloud(x, y, 16, 7, 16), bed = cloud(x, y, 32, 8, 8);
    const g = 161 + 28 * (n - .5) + 24 * (c - .5) + 37 * (patch - .5) + 18 * (bed - .5) +
      (n > .964 ? 29 : n < .052 ? -25 : 0);
    return [g + 4 * bed, g - 1 + 6 * patch, g - 18 - 9 * bed];
  });
  const boardMap = texture(256, 128, (x, y) => {
    const v = (y + .5) / 128;
    const heel = Math.max(0, 1 - v / .048);
    const lap = Math.max(0, (v - .808) / .192);
    const roll = Math.max(0, 1 - Math.abs(v - .080) / .068);
    const grain = cloud(x * .5, y, 4, 17, 32);
    const g = 251 - 22 * heel * heel - 60 * lap * lap +
      4 * roll + 3 * (grain - .5) + 3 * (noise(x >> 5, y >> 1, 22) - .5);
    return [g, g - 1.5 * lap, g - 3 * lap];
  }, true, false);
  const enamel = texture(128, 128, (x, y) => {
    const n = noise(x >> 1, y >> 4, 108), p = noise(x, y, 109);
    const g = 253 + 3 * (n - .5) + 2 * (p - .5) - (p < .02 ? 4 : 0);
    return [g, g, g];
  });
  const mineral = texture(128, 128, (x, y) => {
    const f = noise(x, y, 20), m = cloud(x, y, 4, 21, 32);
    const g = 238 + 23 * (f - .5) + 28 * (m - .5) - (f < .051 ? 30 : 0);
    return [g + (m - .5) * 8, g, g];
  });
  const firedClay = texture(128, 64, (x, y) => {
    const a = noise(x, y, 35), pores = noise(x >> 1, y >> 1, 37);
    const m = cloud(x, y, 8, 38, 8), rub = cloud(x, y, 4, 41, 16);
    const edge = Math.min(x / 2.1, (127 - x) / 2.1, y / 1.5, (63 - y) / 1.9, 1);
    const d = 18 * (a - .5) + 16 * (pores - .5) + 28 * (m - .5) +
      13 * (rub - .5) - (a < .055 ? 25 : 0) + (a > .965 ? 15 : 0) - 10 * (1 - edge);
    const salt = rub > .76 && pores > .61 ? 11 : 0;
    return [146 + d + salt, 101 + d + salt * 1.2 + 5 * (m - .5),
      91 + d + salt * 1.55 + 7 * (m - .5)];
  }, true, false);
  const coping = texture(128, 128, (x, y) => {
    const m = cloud(x, y, 8, 44, 16), n = noise(x, y, 45);
    const g = 18 * (m - .5) + 19 * (n - .5) - (n < .039 ? 25 : 0);
    return [144 + g, 113 + g, 102 + g];
  });
  const weave = texture(128, 128, (x, y) => {
    const g = 245 + ((x + y) % 4 === 1 ? 2 : 0) + 4 * (noise(x, y, 23) - .5);
    return [g, g, g - 1.5];
  });
  const paneMap = texture(128, 128, (x, y) => {
    const u = (x + .5) / 128, v = (y + .5) / 128;
    const sky = v * v, broad = Math.max(0, 1 - Math.abs(u - .64 + .14 * v) / .60);
    const low = smooth(clamp((.14 + .26 * u - v) / .18, 0, 1));
    const cloudiness = cloud(x, y, 32, 80, 4);
    const g = 48 + 38 * sky + 13 * broad * sky + 12 * low + 9 * (cloudiness - .5);
    return [g + 5 * low - .8, g + .5, g - 4 * low + 1.2];
  }, true, false);
  const reflections = texture(128, 128, (x, y) => {
    const u = (x + .5) / 128, v = (y + .5) / 128;
    const sky = v * v;
    const wash = Math.max(0, 1 - Math.abs(u - .26 - .17 * v) / .59);
    const angled = smooth(clamp((v - .26 + .26 * u) / .46, 0, 1));
    const g = 117 + 41 * sky + 14 * wash * wash + 8 * angled;
    return [g - 3, g + .7, g + 2, 61 + 75 * sky + 26 * wash + 17 * angled];
  }, true, false);

  const paint = (color, roughness, extra = {}) => new THREE.MeshStandardMaterial({color, roughness, ...extra});
  const ivory = paint(0xf4f3ef, .72, {map: enamel});
  const wood = paint(0xebeae4, .79, {map: enamel});
  const white = paint(0xfbfaf7, .66, {map: enamel});
  const pale = paint(0xe4e3db, .79, {map: enamel});
  const barge = paint(0xf8f7f2, .78, {map: enamel, vertexColors: true, side: THREE.DoubleSide});
  const slate = paint(0xffffff, .94, {map: tar, bumpMap: tarHeight, bumpScale:.0026, vertexColors:true, side:THREE.DoubleSide});
  const felt = paint(0xececed, .98, {map:tar, vertexColors:true, side:THREE.DoubleSide});
  const shakes = paint(0xffffff, .96, {map:shakeMap, vertexColors:true, side:THREE.DoubleSide});
  const siding = paint(0xf6f5ee, .85, {map:boardMap, vertexColors:true, side:THREE.DoubleSide});
  const dirt = paint(0xffffff, .99, {map:groundMap, vertexColors:true, side:THREE.DoubleSide});
  const fence = paint(0xf9f8f5, .76, {map:enamel, vertexColors:true, side:THREE.DoubleSide});
  const sand = paint(0xa6a38b, .97, {map:mineral});
  const mortar = paint(0x858073, .96);
  const stone = paint(0x959387, .94, {map:mineral});
  const step = paint(0xa9a69a, .92, {map:mineral});
  const reveal = paint(0xaaa99f, .84, {map:enamel});
  const stop = paint(0xcdcdc5, .77, {map:enamel});
  const deep = paint(0x333632, .86);
  const pane = paint(0xffffff, .74, {map:paneMap});
  const doorPane = paint(0xd4d7d4, .66, {map:paneMap});
  const cloth = paint(0xe4e1d6, .98, {map:weave, vertexColors:true, side:THREE.DoubleSide});
  const glass = paint(0xe5edeb, .25, {map:reflections, transparent:true, opacity:.53, depthWrite:false});
  const iron = paint(0x3c3936, .39, {metalness:.56});
  const tin = paint(0xa6a49c, .35, {metalness:.55});
  const brick = paint(0xffffff, .96, {map:firedClay, bumpMap:firedClay, bumpScale:.0011});
  const grout = paint(0xa09283, .98, {map:mineral});
  const capBrick = paint(0xffffff, .91, {map:coping, bumpMap:coping, bumpScale:.0012, vertexColors:true, side:THREE.DoubleSide});
  const flashing = paint(0x55585a, .71, {metalness:.27});
  const flue = paint(0x423935, .96);
  const unit = new THREE.BoxGeometry(1,1,1);
  const sets = new Map(), surfaces = new Map();

  function box(mat,x,y,z,a,b,c,ry=0,rx=0,rz=0,t=1) {
    if (Math.min(a,b,c) <= 0) return;
    if (!sets.has(mat)) sets.set(mat,[]);
    sets.get(mat).push([x,y,z,a,b,c,ry,rx,rz,t]);
  }
  function poly(mat, pts, tone=1, texScale=.85, projected=null) {
    if (pts.length < 3) return;
    if (!surfaces.has(mat)) surfaces.set(mat,{p:[],uv:[],c:[]});
    const set = surfaces.get(mat);
    const a=pts[0], b=pts[1], c=pts[2];
    const nx=Math.abs((b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]));
    const ny=Math.abs((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]));
    const nz=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
    const u = nx > ny && nx > nz ? 2 : 0, v = ny > nx && ny > nz ? 2 : 1;
    function put(i) {
      const p=pts[i], t=typeof tone === 'number' ? tone : tone[i];
      set.p.push(p[0],p[1],p[2]);
      if (projected) {
        const q=projected(p);
        set.uv.push(q[0],q[1]);
      } else set.uv.push(p[u]*texScale,p[v]*texScale);
      set.c.push(t,t,t);
    }
    for (let i=1;i<pts.length-1;i++) { put(0); put(i); put(i+1); }
  }
  function point(f,u,y,d) {
    if (f===0) return [u,y,W+d];
    if (f===1) return [-L-d,y,u];
    if (f===2) return [-u,y,-W-d];
    return [L+d,y,-u];
  }
  function fb(mat,f,u,y,d,a,b,c,t=1) {
    const p=point(f,u,y,d);
    box(mat,p[0],p[1],p[2],a,b,c,-f*pi/2,0,0,t);
  }
  function beam(mat,a,b,width,depth=width) {
    const aa=new THREE.Vector3(a[0],a[1],a[2]), bb=new THREE.Vector3(b[0],b[1],b[2]);
    const dir=bb.clone().sub(aa);
    const mesh=new THREE.Mesh(unit,mat);
    mesh.position.copy(aa.add(bb).multiplyScalar(.5));
    mesh.scale.set(width,dir.length(),depth);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
    house.add(mesh);
  }
  function tube(mat,points,r,n) {
    const curve=new THREE.CatmullRomCurve3(points.map(q=>new THREE.Vector3(q[0],q[1],q[2])));
    house.add(new THREE.Mesh(new THREE.TubeGeometry(curve,n,r,8,false),mat));
  }
  function clip(shape,a,b,c) {
    const out=[];
    for (let i=0;i<shape.length;i++) {
      const p=shape[i], q=shape[(i+1)%shape.length];
      const dp=a*p[0]+b*p[1]-c, dq=a*q[0]+b*q[1]-c;
      if (dp<=0) out.push(p);
      if ((dp<0 && dq>0)||(dp>0 && dq<0)) {
        const t=dp/(dp-dq);
        out.push([mix(p[0],q[0],t),mix(p[1],q[1],t)]);
      }
    }
    return out;
  }

  const bx=3.945, bz=3.24;
  box(sand,baseX,.059,baseZ,2*bx,.118,2*bz);
  poly(dirt,[[baseX-bx,.119,baseZ+bz],[baseX+bx,.119,baseZ+bz],
    [baseX+bx,.119,baseZ-bz],[baseX-bx,.119,baseZ-bz]],1,.68);
  box(mortar,0,.280,0,6.31,.323,5.222);
  box(pale,0,.434,0,6.33,.092,5.247);
  for (let f=0;f<4;f++) {
    const half=f%2?W:L;
    for (let r=0;r<3;r++) {
      let x=-half;
      for (let i=0;x<half-.01;i++) {
        const e=Math.min(half,x+(i===0 && r===1 ? .23 : .28+.24*noise(i,r,f+6)));
        fb(stone,f,(x+e)/2,.172+.097*r,.016,e-x-.017,.079,.062,.73+.42*noise(i,r,f+7));
        x=e;
      }
    }
  }

  const eaveWall=3.137;
  box(wood,0,(eaveWall+.46)/2,0,2*L-.214,eaveWall-.46,2*W-.214);
  const specs=[
    [{u:-1.44,y:2.144,w:1.160,h:1.489,style:0}],
    [{u:-.60,y:2.122,w:1.105,h:1.47,style:1},{u:1.55,y:2.067,w:.770,h:1.49,style:2}],
    [{u:-1.62,y:2.112,w:.88,h:1.37,style:2},{u:1.33,y:2.122,w:1.10,h:1.44,style:1}],
    [{u:-1.18,y:2.111,w:.85,h:1.42,style:2},{u:1.10,y:2.120,w:1.02,h:1.45,style:0}]
  ];
  const attic={u:0,y:5.229,w:.595,h:1.198,style:3};
  const door={u:1.79,y:1.624,w:.895,h:2.281};

  function profile(f,x0,x1,y0,y1,base,height,tint) {
    if (x1<=x0 || y1<=y0) return;
    const uv=p=>[.5+p[f%2?2:0]*.105+.05*(noise(f,Math.round(base*80),28)-.5),
      .004+.985*(p[1]-base)/height];
    const d=y=>.012+.069*(1-(y-base)/height)-.013*Math.max(0,1-(y-base)/.016);
    const pt=(x,y)=>point(f,x,y,d(y));
    const cut=base+.016;
    const bands=cut>y0 && cut<y1 ? [y0,cut,y1] : [y0,y1];
    for (let k=1;k<bands.length;k++) {
      const a=bands[k-1], b=bands[k];
      poly(siding,[pt(x0,a),pt(x1,a),pt(x1,b),pt(x0,b)],tint,.85,uv);
    }
    if (y0<=base+.001)
      poly(siding,[point(f,x0,y0,-.017),point(f,x1,y0,-.017),pt(x1,y0),pt(x0,y0)],tint*.70,.85,uv);
  }
  for (let f=0;f<4;f++) {
    const half=f%2?W:L, openings=f===0?specs[f].concat([door]):specs[f];
    const boardHeight=.153;
    for (let j=0;j<18;j++) {
      const y0=.465+j*boardHeight, y1=Math.min(eaveWall,y0+boardHeight-.008);
      if (y0>=eaveWall) break;
      const cuts=[y0,y1];
      for (const q of openings) {
        for (const y of [q.y-q.h/2,q.y+q.h/2]) if (y>y0 && y<y1) cuts.push(y);
      }
      cuts.sort((a,b)=>a-b);
      for (let k=1;k<cuts.length;k++) {
        const ym=(cuts[k]+cuts[k-1])/2;
        const gaps=openings.filter(q=>Math.abs(ym-q.y)<q.h/2).sort((a,b)=>a.u-b.u);
        const t=.954+.039*noise(j,f,14);
        let x=-half;
        for (const q of gaps) {
          profile(f,x,q.u-q.w/2,cuts[k-1],cuts[k],y0,boardHeight,t);
          x=q.u+q.w/2;
        }
        profile(f,x,half,cuts[k-1],cuts[k],y0,boardHeight,t);
      }
    }
    for (const s of [-1,1]) {
      fb(ivory,f,s*(half-.060),(eaveWall+.45)/2,.079,.143,eaveWall-.45,.097);
      fb(white,f,s*(half-.064),(eaveWall+.45)/2,.123,.114,eaveWall-.45,.018);
    }
    fb(ivory,f,0,.466,.034,2*half,.082,.101);
    if (f%2) {
      fb(ivory,f,0,eaveWall-.019,.045,2*W+.146,.069,.126);
      fb(white,f,0,eaveWall+.022,.074,2*W+.092,.032,.105);
    } else fb(ivory,f,0,eaveWall-.091,.028,2*L+.077,.148,.118);
  }

  const gableBase=eaveWall+.015, gablePeak=ridge-.132;
  for (const f of [1,3]) {
    const bound=(gablePeak-gableBase)/pitch;
    poly(felt,[point(f,-bound,gableBase-.022,-.060),point(f,bound,gableBase-.022,-.060),
      point(f,0,gablePeak,-.060)],.71);
    const course=.266;
    for (let r=0;r<15;r++) {
      const row=gableBase-.016+r*course;
      const edge=i=>(i+(r%2)*.49)*.489+(noise(i,r,f)-.5)*.043;
      for (let i=-7;i<=7;i++) {
        const a=edge(i)+.0045, b=edge(i+1)-.0045;
        const bot=row+.023*(noise(i,r,f+68)-.5), top=row+course+.033;
        const skew=(noise(i,r,63+f)-.5)*.039;
        let p=[[a,bot],[b,bot],[b+skew,top],[a+skew,top]];
        p=clip(clip(p,pitch,1,gablePeak),-pitch,1,gablePeak);
        if (p.length<3) continue;
        const al=attic.u-attic.w*.5, ar=attic.u+attic.w*.5;
        const ab=attic.y-attic.h*.5, at=attic.y+attic.h*.5;
        let sections=[p];
        if (b+.024>al && a-.024<ar && bot<at && top>ab) {
          const center=clip(clip(p,-1,0,-al),1,0,ar);
          sections=[clip(p,1,0,al),clip(p,-1,0,-ar),clip(center,0,1,ab),clip(center,0,-1,-at)];
        }
        const t=.920+.145*noise(i,r,f+53)+.048*(noise(i>>1,r>>1,f+54)-.5);
        const mapped=q=>point(f,q[0],q[1],.049-(q[1]-bot)*.116);
        const uv=q=>{
          const v=(q[1]-bot)/(top-bot);
          const u=((f===1?q[2]:-q[2])-a-skew*v)/(b-a);
          return [(i+r)%2 ? 1-u : u,v];
        };
        for (const sec of sections) {
          if (sec.length<3) continue;
          poly(shakes,sec.map(mapped),sec.map(q=>{
            const gap=(gablePeak-q[1]-pitch*Math.abs(q[0]))/sl;
            const falloff=clamp(gap/(q[0]<0?.38:.23),0,1);
            return t*(.69+.31*falloff)*(1.024-.048*(q[1]-bot)/(top-bot));
          }),.85,uv);
          for (let k=0;k<sec.length;k++) {
            const a0=sec[k], b0=sec[(k+1)%sec.length];
            if (a0[1]<bot+.001 && b0[1]<bot+.001)
              poly(felt,[mapped(a0),point(f,a0[0],a0[1],.014),point(f,b0[0],b0[1],.014),mapped(b0)],t*.43);
          }
        }
      }
    }
  }

  function rp(x,d,s,h) {
    return [x,ridge-d*pitch/sl+h/sl,s*(d/sl+h*pitch/sl)];
  }
  function tile(x0,x1,y0,y1,s,t,h0,h1,under,lean,lift,shear,shadow,chips) {
    const x2=Math.min(rake+.048,x1+shear), x3=Math.max(-rake-.048,x0+shear);
    const bounds=f=>[
      [mix(x0,x3,f),mix(y0,y1-lean,f),mix(h0,h1-lift,f)],
      [mix(x1,x2,f),mix(y0,y1+lean,f),mix(h0,h1+lift,f)]
    ];
    const along=[0];
    if (chips[0]) along.push(.055);
    along.push(.31,.67);
    if (chips[1]) along.push(.947);
    along.push(1);
    const locate=(f,u,down=0)=>{
      const [a,b]=bounds(f);
      const n=f>.91 ? (f-.91)/.09 : 0;
      const chip=n*((u===0 ? chips[0] : u===1 ? chips[1] : 0));
      const ripple=(u===.31 ? chips[2] : u===.67 ? -chips[2]*.74 : 0)*f*f;
      return rp(mix(a[0],b[0],u),mix(a[1],b[1],u)-chip+ripple,s,mix(a[2],b[2],u)-down+ripple*.22);
    };
    const shift=noise(Math.round(x0*130),Math.round(y0*110),s+154);
    const uv=q=>[q[0]*1.04+shift,(s*q[2]+pitch*(ridge-q[1]))/sl*1.04+shift*.72];
    const stops=[[0,.94]];
    const z=clamp((shadow-y0)/(y1-y0),.043,.70);
    stops.push([z-.034,.90],[z+.009,.55],[z+.052,.79],[z+.118,1.016]);
    stops.push([.897,1.010],[.976,1.037],[1,.873]);
    for (let k=1;k<stops.length;k++) {
      const p=stops[k-1], q=stops[k];
      for (let j=1;j<along.length;j++) {
        const u=along[j-1], v=along[j];
        const shade=a=>1+.035*(noise(j,Math.round(x0*37),s+170)-.5)*(1-a);
        poly(slate,[locate(p[0],u),locate(p[0],v),locate(q[0],v),locate(q[0],u)],
          [t*p[1]*shade(u),t*p[1]*shade(v),t*q[1]*shade(v),t*q[1]*shade(u)],.85,uv);
      }
    }
    const lip=Math.min(.034,(h1-under)*.48);
    for (let j=1;j<along.length;j++) {
      const a=along[j-1], b=along[j];
      poly(felt,[locate(1,a),locate(1,b),locate(1,b,lip),locate(1,a,lip)],
        [t*.61,t*.61,t*.34,t*.34],.85,uv);
      poly(felt,[locate(1,a,lip),locate(1,b,lip),locate(1,b,h1-under),locate(1,a,h1-under)],t*.30,.85,uv);
    }
    for (const a of [0,1]) {
      poly(felt,[locate(0,a),locate(1,a),locate(1,a,h1-under),locate(0,a,h0-under)],t*.55,.85,uv);
    }
  }

  function rakeBoard(side,end,full) {
    const e=end*(rake-.026), i=end*(rake-.231);
    const section=[[e,-.045],[e,-.159],[e-end*.017,-.181],[e-end*.015,-.211],
      [e-end*.042,-.246],[i,-.246],[i,-.069],[e-end*.031,-.032]];
    const crest=section.map(q=>rp(q[0],-q[1]*pitch,side,q[1]));
    const tail=section.map(q=>rp(q[0],full+.018,side,q[1]));
    const tones=[1.030,.978,.907,.961,.887,.889,1.014,1.039];
    for (let j=0;j<section.length;j++) {
      const k=(j+1)%section.length;
      poly(barge,[crest[j],tail[j],tail[k],crest[k]],tones[j],.67);
    }
    poly(barge,tail,.957);
    beam(pale,rp(end*(rake-.257),.27,side,-.232),
      rp(end*(rake-.257),full-.047,side,-.232),.046,.050);
    const lip=end*(rake-.005), bed=end*(rake-.095);
    const seam=[rp(bed,.019,side,-.006),rp(lip,.019,side,-.006),
      rp(lip,full+.018,side,-.006),rp(bed,full+.018,side,-.006)];
    poly(felt,seam,.67);
    poly(felt,[seam[1],rp(lip,.046,side,-.061),rp(lip,full+.018,side,-.061),seam[2]],.56);

    // Keep the painted rake facing exposed beyond the shingle ends.
    const facing=end*(rake+.026);
    const innerFace=end*(rake-.012);
    const start=.046, finish=full+.016;
    const outer=[
      rp(facing,start,side,-.034),
      rp(facing,finish,side,-.034),
      rp(facing,finish,side,-.145),
      rp(facing,start,side,-.145)
    ];
    poly(barge,outer,1.025,.67);
    poly(barge,[
      outer[2],outer[3],
      rp(innerFace,start,side,-.145),
      rp(innerFace,finish,side,-.145)
    ],.91,.67);
    poly(barge,[
      outer[1],outer[2],
      rp(innerFace,finish,side,-.145),
      rp(innerFace,finish,side,-.034)
    ],.97,.67);
  }

  for (const side of [-1,1]) {
    const full=span*sl, core=(x,d,h)=>rp(x,d,side,h);
    poly(felt,[core(-rake,0,-.021),core(rake,0,-.021),core(rake,full,-.021),core(-rake,full,-.021)],.53);
    const endY=ridge-span*pitch, u=rake-.115;
    poly(barge,[[-u,endY-.028,side*(span-.021)],[u,endY-.028,side*(span-.021)],
      [u,endY-.148,side*(span-.021)],[-u,endY-.148,side*(span-.021)]],.96);
    poly(barge,[[-u,endY-.148,side*(span-.021)],[u,endY-.148,side*(span-.021)],
      [u,eaveWall-.091,side*(W+.038)],[-u,eaveWall-.091,side*(W+.038)]],.86);
    poly(felt,[core(-rake-.013,full-.127,-.017),core(rake+.013,full-.127,-.017),
      core(rake+.013,full+.029,-.017),core(-rake-.013,full+.029,-.017)],.70);
    poly(felt,[core(-rake-.013,full+.029,-.017),core(rake+.013,full+.029,-.017),
      core(rake+.013,full+.018,-.054),core(-rake-.013,full+.018,-.054)],.55);
    for (const e of [-1,1]) rakeBoard(side,e,full);

    const course=full/14;
    const shifts=[.03,.295,.141,.403,.217,.022,.334,.170,.432,.224,.017,.308,.112,.376];
    const fullW=.527;
    const edge=(i,r)=>i*fullW+shifts[r]+.099*(noise(i,r,43+side)-.5);
    for (let r=0;r<14;r++) {
      const run=full-r*course;
      const wav=(noise(r,7,side+20)-.5)*.006;
      const marginL=rake+.011+.012*(noise(r,0,141+side)-.5);
      const cut=side===1 && r<13 ? .025+.040*smooth(clamp((run-.56)/2.36,0,1)) : 0;
      const marginR=rake-cut+.014+.012*(noise(r,1,141+side)-.5);

      if (side===1 && r<13 && cut>.050) {
        const zz=run+(noise(r,3,155)-.5)*.023;
        const sx=rake-.025-(r%3===0?.025:0);
        const ex=rake+.035+(noise(r,3,151)-.5)*.020;
        const a=zz-course-.084, b=zz+.008;
        poly(slate,[core(sx,a,.032),core(ex,a,.028),core(ex,b,.050),core(sx,b,.044)],
          [.77,.92,.99,.81],1.22);
        poly(felt,[core(sx,b,.044),core(ex,b,.050),core(ex,b,-.027),core(sx,b,-.006)],
          [.58,.74,.50,.40]);
        poly(felt,[core(ex,a,.028),core(ex,b,.050),core(ex,b,-.027),core(ex,a,-.048)],.61);
      }

      for (let i=-9;i<=8;i++) {
        const l=edge(i,r), rr=edge(i+1,r);
        const seam=.0037+.0026*noise(i,r,91+side);
        const a=Math.max(-marginL,l+seam), b=Math.min(marginR,rr-seam);
        if (b-a<.014) continue;
        const outer=b>=marginR-.001 || a<=-marginL+.001;
        const n=noise(i,r,71+side), v=noise(i,r,117+side), cx=(a+b)/2;
        const patch=side===1 && ((r===11 && cx>1.10 && cx<2.10) ||
          (r===10 && cx>.51 && cx<1.78) ||
          (r===9 && cx>.91 && cx<2.17) || (r===8 && cx>.65 && cx<1.30));
        const hiEnd=side===1 && r>=11 && r<=12 && b>=marginR-.001;
        let retreat=patch ? .020+.040*n : hiEnd ? .025+.030*n : 0;
        if (patch && r===8) retreat=-.033-.014*n;
        if (patch && r===11) retreat*=.62;
        const weather=noise(i>>1,r>>1,195+side);
        const t=.875+.177*v+.076*(weather-.5)+(patch?.045*(n-.5):0);
        const bend=.003*Math.sin(cx*2.7+r*.83)+wav;
        const flap=(noise(i,r,69+side)-.5)*.008;
        const d0=Math.max(0,run-course-.126+bend*.66);
        const d1=run+bend+flap+(r===0?.007:0)-retreat;
        const missL=!outer && patch ? .008+.015*n : 0;
        const missR=!outer && patch && n>.56 ? .008+.018*v : 0;
        tile(a,b,d0,d1,side,t,.007,.062+n*.010+(patch?.014:0),-.018,
          outer?0:(v-.5)*(patch?.040:.009),(n-.5)*(patch?.014:.004),
          outer?0:(n-.5)*.012,run-course+bend*.52+(patch?.025*(v-.5):0),
          [missL,missR,(n-.5)*(patch?.022:.005)]);
      }
    }
  }

  const capLength=(2*rake+.080)/17;
  for (let i=0;i<17;i++) {
    const a=-rake-.038+i*capLength, b=a+capLength-.0035;
    const w=.207+.019*noise(i,5,12), h=.046+.006*noise(i,6,12);
    for (const s of [-1,1]) {
      const t=.89+.197*noise(i,0,8);
      const section=[[-pitch*h,h],[-pitch*h+.037,h+.0035],[.061,.050],
        [w-.022,.061],[w,.0615],[w+.002,.037],[w-.009,.024]];
      const uv=q=>[q[0]*1.18+i*.215,(s*q[2]+pitch*(ridge-q[1]))/sl*1.18+i*.39];
      for (let j=1;j<section.length;j++) {
        const p=section[j-1], q=section[j];
        const shade=[1.03,1.008,.985,1.022,.64,.48][j-1]*t;
        poly(j<5?slate:felt,[rp(a,p[0],s,p[1]),rp(b,p[0],s,p[1]),
          rp(b,q[0],s,q[1]),rp(a,q[0],s,q[1])],shade,.85,uv);
      }
      for (const x of [a,b]) poly(felt,section.slice(0,5).map(q=>rp(x,q[0],s,q[1])).concat([
        rp(x,w-.008,s,.022),rp(x,-pitch*h,s,.025)]),t*.62,.85,uv);
    }
  }

  function curtains(f,u,y,w,h,style) {
    const widths=style===0 ? (f===0 ? [.225,.555] : [.425,.465]) :
      style===1 ? [.474,1] : style===2 ? [.487,.52] : [.467,.561];
    for (let a=0;a<2;a++) {
      if (style===1 && a===1) continue;
      const lo=a===0?0:widths[1], hi=a===0?widths[0]:1;
      const count=21;
      const shade=style===3 ? .63 : style===2 ? .72 : style===1 ? .71 : a===0 ? .50 : .57;
      const sample=(k,up)=>{
        const v=k/count;
        const phase=2*pi*(v*(style===2?1.32:1.12)+a*.13+
          .14*Math.sin(v*pi)+.085*up+.05*Math.sin(pi*up));
        const round=Math.cos(phase);
        const edge=a===0 ? v : 1-v;
        const funnel=(a===0?1:-1)*.025*edge*edge*Math.sin(pi*(up*.83+.10));
        const x=u+w*(mix(lo,hi,v)-.5+funnel);
        const yy=y+h*(up-.5);
        const lift=.022*Math.sin(v*4.4+a*1.8+up*.64+f*.23);
        return [point(f,x,yy,-.050+.0054*round),
          shade+.071*round+.015*Math.cos(phase*2)+lift+.041*up-.048*edge*edge];
      };
      for (let j=0;j<5;j++) {
        const y0=.009+.981*j/5, y1=.009+.981*(j+1)/5;
        for (let k=0;k<count;k++) {
          const p=[sample(k,y0),sample(k+1,y0),sample(k+1,y1),sample(k,y1)];
          poly(cloth,p.map(q=>q[0]),p.map(q=>q[1]),1.8);
        }
      }
    }
  }

  function sash(f,q) {
    const {u,y,w,h,style:st}=q;
    const y0=y-h/2, y1=y+h/2;
    const border=st===3?.079:.082, inner=st===3?.040:.049;
    fb(deep,f,u,y,-.089,w+.016,h+.02,.029);
    fb(pane,f,u,y,-.074,w-.064,h-.069,.019);
    curtains(f,u,y,w-.117,h-.115,st);
    fb(glass,f,u,y,.016,w-2*border+.041,h-2*border+.039,.010);
    for (const k of [-1,1]) {
      fb(reveal,f,u+k*(w/2-.022),y,-.017,.053,h,.162);
      fb(ivory,f,u+k*w/2,y,.088,border,h+.084,.072);
      fb(stop,f,u+k*(w/2-.053),y,.048,.045,h-.061,.036);
      fb(white,f,u+k*(w/2-.062),y,.071,inner*.75,h-.083,.045);
      fb(white,f,u+k*(w/2+.011),y,.122,.025,h+.050,.017);
      fb(ivory,f,u,y+k*h/2,.087,w+border,border,.075);
      fb(stop,f,u,y+k*(h/2-.048),.046,w-.061,.041,.045);
      fb(white,f,u,y+k*(h/2-.059),.072,w-.079,inner*.77,.048);
    }
    fb(white,f,u,y1+.017,.119,w+border-.009,.027,.026);
    const join=y+(st===2?.092:st===3?.016:st===0?.065:.030)*h;
    fb(stop,f,u,join-.015,.047,w-.096,st===3?.058:.066,.034);
    fb(white,f,u,join,.073,w-.094,st===3?.048:.060,.047);
    fb(white,f,u,y,.070,st===0?.055:st===1?.050:.035,h-.109,.046);
    fb(pale,f,u,y0-.064,.092,w+.143,.038,.147);
    const d0=.059, d1=st===3?.207:.229, wide=(w+.166)/2;
    const sill=(x,r,dy)=>point(f,u+x,y0-.038+dy-.019*r,mix(d0,d1,r));
    poly(barge,[sill(-wide,0,.035),sill(wide,0,.035),sill(wide,1,.035),sill(-wide,1,.035)],1.021);
    poly(barge,[sill(-wide,1,.035),sill(wide,1,.035),sill(wide,1,.005),sill(-wide,1,.005)],.983);
    poly(barge,[sill(-wide,1,.005),sill(wide,1,.005),
      point(f,u+wide-.010,y0-.059,d1-.018),point(f,u-wide+.010,y0-.059,d1-.018)],.89);
    for (const s of [-1,1])
      poly(barge,[sill(s*wide,0,.035),sill(s*wide,1,.035),sill(s*wide,1,-.005),sill(s*wide,0,-.005)],.93);
    if (st===3) {
      for (const cy of [(join+y0+.045)/2,(join+y1-.035)/2]) {
        fb(stop,f,u,cy-.008,.054,w-.110,.043,.027);
        fb(white,f,u,cy,.080,w-.110,.034,.039);
      }
    } else {
      const cy=(join+y1-.047)/2;
      if (st===1) {
        fb(stop,f,u,cy-.008,.053,w-.102,.040,.027);
        fb(white,f,u,cy,.079,w-.102,.032,.039);
      }
      else if (st===0 && f!==0) fb(white,f,u+w*.226,cy,.075,w*.414,.026,.033);
      else fb(white,f,u,cy,.075,w-.102,.030,.037);
    }
  }

  for (let f=0;f<4;f++) for (const q of specs[f]) sash(f,q);
  sash(1,attic); sash(3,attic);

  const du=door.u, dy=door.y, dw=door.w, dh=door.h;
  fb(reveal,0,du,dy,-.044,dw+.044,dh+.034,.084);
  const wy=2.320, ww=.564, wh=.601;
  const panelMat=paint(0xdfded6,.82,{map:enamel});
  const leafW=dw-.086, leafLo=dy-dh/2+.026, leafHi=dy+dh/2-.019;
  const panelSpecs=[
    [.921,.591,.405,false],[1.473,.591,.405,false],[wy,ww,wh,true]
  ];
  function doorBand(x0,x1,y0,y1) {
    fb(ivory,0,du+(x0+x1)/2,(y0+y1)/2,.014,x1-x0,y1-y0,.084);
  }
  let bottom=leafLo;
  for (const [py,pw,ph,isGlazed] of panelSpecs) {
    const lo=py-ph/2, hi=py+ph/2, x=pw/2;
    doorBand(-leafW/2,leafW/2,bottom,lo);
    doorBand(-leafW/2,-x,lo,hi);
    doorBand(x,leafW/2,lo,hi);
    bottom=hi;
    const inset=isGlazed?.030:.026;
    const ring=(w,h,d)=>[point(0,du-w/2,py-h/2,d),point(0,du+w/2,py-h/2,d),
      point(0,du+w/2,py+h/2,d),point(0,du-w/2,py+h/2,d)];
    const a=ring(pw,ph,.057), b=ring(pw-2*inset,ph-2*inset,.019);
    for (let j=0;j<4;j++) {
      const k=(j+1)%4;
      poly(barge,[a[j],a[k],b[k],b[j]],j===2?.80:.963);
    }
    if (isGlazed) {
      fb(doorPane,0,du,wy,-.004,ww-.045,wh-.045,.029);
      fb(glass,0,du,wy,.019,ww-.060,wh-.060,.010);
      for (const k of [-1,1]) {
        fb(white,0,du+k*(ww*.5-.004),wy,.060,.029,wh+.018,.035);
        fb(white,0,du,wy+k*(wh*.5-.003),.061,ww+.021,.033,.040);
      }
      fb(ivory,0,du,wy+.136,.044,ww-.047,.027,.035);
    } else {
      fb(panelMat,0,du,py,.008,pw-.042,ph-.044,.019);
      fb(ivory,0,du,py,.019,pw-.089,ph-.091,.019);
    }
  }
  doorBand(-leafW/2,leafW/2,bottom,leafHi);
  for (const s of [-1,1]) {
    fb(stop,0,du+s*(dw/2-.030),dy,.006,.062,dh,.147);
    fb(white,0,du+s*dw/2,dy,.084,.085,dh+.087,.105);
    fb(ivory,0,du+s*(dw/2-.037),dy,.085,.025,dh-.025,.041);
  }
  fb(white,0,du,dy+dh/2,.095,dw+.120,.084,.129);
  fb(stop,0,du,dy+dh/2-.037,.012,dw-.080,.036,.149);
  fb(pale,0,du,.485,.097,dw+.148,.053,.231);

  fb(iron,0,du-.325,1.442,.063,.050,.116,.017);
  const handle=new THREE.Mesh(new THREE.SphereGeometry(.038,12,8),iron);
  handle.position.set(du-.325,1.466,W+.107);
  handle.scale.set(1,.87,.85);
  house.add(handle);
  fb(tin,0,du-.325,1.412,.074,.014,.017,.007);
  for (const yy of [1.035,2.155]) fb(iron,0,du+.389,yy,.080,.027,.066,.023);

  const hood=.580, hTop=2.895, hLow=2.629, zBack=W+.051, zLip=W+.520;
  const at=(s,d,z,h=0)=>[du+s*d*hood,mix(hTop,hLow,d)-.131*(z-zBack)/(zLip-zBack)+h,z];
  for (const s of [-1,1]) {
    const deckBack=zBack-.006, deckEnd=zLip-.012;
    poly(barge,[at(s,0,deckBack,-.048),at(s,.995,deckBack,-.048),
      at(s,.995,deckEnd,-.048),at(s,0,deckEnd,-.048)],.83);
    poly(barge,[at(s,.968,deckBack,-.014),at(s,.968,deckEnd,-.014),
      at(s,.968,deckEnd,-.073),at(s,.968,deckBack,-.073)],.95);
    const trimZ=zLip-.024;
    const rib=[[.018,-.007],[.995,-.007],[.995,-.062],[.978,-.100],[.018,-.100]];
    const edge=rib.map(q=>at(s,q[0],trimZ,q[1]));
    const inset=rib.map(q=>at(s,q[0],trimZ-.064,q[1]));
    poly(barge,edge,1.021);
    for (let i=0;i<rib.length;i++) {
      const j=(i+1)%rib.length;
      poly(barge,[edge[i],edge[j],inset[j],inset[i]],i<2?.98:.84);
    }
    poly(barge,[at(s,.033,trimZ+.003,-.017),at(s,.987,trimZ+.003,-.017),
      at(s,.987,trimZ+.003,-.032),at(s,.033,trimZ+.003,-.032)],1.045);
    fb(ivory,0,du+s*.488,2.431,.093,.094,.267,.079);
    fb(white,0,du+s*.488,2.431,.139,.058,.239,.023);
    beam(ivory,[du+s*.488,2.311,W+.128],[du+s*.488,2.516,W+.405],.080,.078);
    beam(white,[du+s*.488,2.593,W+.102],[du+s*.488,2.500,W+.455],.073,.062);
    fb(white,0,du+s*.488,2.310,.113,.112,.040,.105);
    for (let r=0;r<3;r++) {
      const b=1-r/3, a=Math.max(0,b-.411);
      const start=zBack-.016, finish=zLip+.025;
      const uv=q=>[(q[2]-zBack)*1.25,(q[0]-du)*1.25+r*.31];
      for (let k=0;k<2;k++) {
        const split=mix(start,finish,.39+r*.144);
        const qa=k===0?start:split+.004, qb=k===0?split-.004:finish;
        const h=r===0?.041:.036;
        poly(slate,[at(s,a,qa,.005),at(s,b,qa,h),at(s,b,qb,h),at(s,a,qb,.005)],
          .875+.144*noise(r,s,k+51),.85,uv);
        poly(felt,[at(s,b,qa,h),at(s,b,qb,h),at(s,b,qb,.002),at(s,b,qa,.002)],.49,.85,uv);
        if (k===1) poly(felt,[at(s,a,qb,.005),at(s,b,qb,h),
          at(s,b,qb,.008),at(s,a,qb,-.018)],.62,.85,uv);
      }
    }
    poly(slate,[at(s,0,zBack-.014,.044),at(s,.158,zBack-.014,.028),
      at(s,.158,zLip+.026,.028),at(s,0,zLip+.026,.044)],.974);
    poly(felt,[at(s,0,zBack-.015,.041),at(s,.999,zBack-.015,.031),
      at(s,.999,zBack-.015,.060),at(s,0,zBack-.015,.072)],.71);
  }
  box(step,du,.186,W+.292,1.14,.134,.563);
  box(stone,du,.299,W+.191,1.069,.106,.384);
  box(step,du,.384,W+.128,1.095,.071,.302);

  const lampX=du-.705, lampZ=W+.275;
  fb(iron,0,lampX,2.504,.086,.109,.212,.053);
  fb(tin,0,lampX,2.508,.112,.073,.155,.019);
  for (const y of [2.445,2.579]) fb(iron,0,lampX,y,.126,.024,.020,.010);
  tube(iron,[[lampX,2.488,W+.118],[lampX,2.561,W+.148],
    [lampX,2.590,W+.209],[lampX,2.559,lampZ],[lampX,2.516,lampZ]],.020,18);

  function cyl(mat,a,b,h,x,y,z,n) {
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(a,b,h,n),mat);
    mesh.position.set(x,y,z);
    mesh.rotation.y=pi/6;
    house.add(mesh);
  }
  const lampGlass=paint(0xd0cec2,.24,{transparent:true,opacity:.48,depthWrite:false,side:THREE.DoubleSide});
  const lampBulb=paint(0xe6e1d0,.32);
  cyl(iron,.040,.123,.070,lampX,2.494,lampZ,12);
  cyl(tin,.123,.116,.022,lampX,2.450,lampZ,12);
  const lampProfile=[[0,2.439],[.087,2.439],[.100,2.422],[.109,2.398],[.111,2.367],
    [.103,2.336],[.087,2.310],[.061,2.288],[0,2.288]];
  const lens=new THREE.Mesh(new THREE.LatheGeometry(lampProfile.map(q=>new THREE.Vector2(q[0],q[1]-2.36)),24),lampGlass);
  lens.position.set(lampX,2.36,lampZ);
  house.add(lens);
  cyl(iron,.072,.054,.024,lampX,2.285,lampZ,12);
  cyl(tin,.042,.022,.018,lampX,2.267,lampZ,12);
  cyl(iron,.022,.009,.018,lampX,2.252,lampZ,10);
  cyl(lampBulb,.027,.020,.069,lampX,2.370,lampZ,12);
  for (let k=0;k<4;k++) {
    const angle=pi*.23+k*pi*.5, c=Math.cos(angle), s=Math.sin(angle);
    const p=(r,y)=>[lampX+c*r,y,lampZ+s*r];
    tube(iron,[p(.102,2.443),p(.116,2.408),p(.115,2.368),p(.101,2.326),p(.062,2.287)],.0095,12);
  }

  const cx=.405, cz=-.49, cw=.845, cd=.568;
  const brickStart=6.294, brickStep=.102;
  box(flashing,cx,6.234,cz,cw+.117,.025,cd+.167,0,-Math.atan(pitch));
  box(grout,cx,6.668,cz,cw-.022,.797,cd-.024);
  const flueW=.454, flueD=.246;
  for (const s of [-1,1]) {
    const a=(cw-.022-flueW)/2, b=(cd-.024-flueD)/2;
    box(grout,cx+s*(flueW+a)/2,7.154,cz,a,.187,cd-.024);
    box(grout,cx,7.154,cz+s*(flueD+b)/2,flueW,.187,b);
    box(flue,cx+s*(flueW+.014)/2,7.143,cz,.018,.165,flueD+.030);
    box(flue,cx,7.143,cz+s*(flueD+.014)/2,flueW,.165,.018);
  }
  box(flue,cx,7.071,cz,flueW+.026,.017,flueD+.025);
  for (let r=0;r<10;r++) {
    const y=brickStart+r*brickStep;
    for (let f=0;f<4;f++) {
      const a=f%2?cd:cw, b=f%2?cw:cd;
      let p=-a/2;
      for (let k=0;p<a/2-.006;k++) {
        const q=Math.min(a/2,p+(k===0 && (r+f)%2?.135:.278+.012*(noise(k,r,f+18)-.5)));
        const u=(p+q)/2, t=.84+.261*noise(k,r,f+29);
        const v=b/2-.014+.004*(noise(k,r,77+f)-.5);
        if (f===0) box(brick,cx+u,y,cz+v,q-p-.009,.093,.037,0,0,0,t);
        if (f===1) box(brick,cx-v,y,cz+u,.037,.093,q-p-.009,0,0,0,t);
        if (f===2) box(brick,cx-u,y,cz-v,q-p-.009,.093,.037,0,0,0,t);
        if (f===3) box(brick,cx+v,y,cz-u,.037,.093,q-p-.009,0,0,0,t);
        p=q;
      }
    }
  }

  const capW=cw+.096, capD=cd+.093;
  function capLoop(w,d,y,c) {
    return [[-w/2+c,d/2],[w/2-c,d/2],[w/2,d/2-c],[w/2,-d/2+c],
      [w/2-c,-d/2],[-w/2+c,-d/2],[-w/2,-d/2+c],[-w/2,d/2-c]]
      .map(q=>[cx+q[0],y,cz+q[1]]);
  }
  const capRings=[
    capLoop(capW-.044,capD-.044,7.244,.022),
    capLoop(capW,capD,7.269,.032),
    capLoop(capW,capD,7.322,.030),
    capLoop(capW-.040,capD-.040,7.350,.022),
    capLoop(flueW+.028,flueD+.028,7.350,.016),
    capLoop(flueW,flueD,7.332,.011),
    capLoop(flueW,flueD,7.242,.011)
  ];
  const capTones=[.77,.985,1.070,1.01,.92,.72];
  for (let j=0;j<capRings.length-1;j++) {
    for (let k=0;k<8;k++) {
      const a=capRings[j], b=capRings[j+1], n=(k+1)%8;
      poly(capBrick,[a[k],a[n],b[n],b[k]],capTones[j],1.25);
    }
  }
  for (let k=0;k<8;k++) {
    const a=capRings[0], b=capRings[6], n=(k+1)%8;
    poly(capBrick,[a[k],a[n],b[n],b[k]],.81,1.25);
  }

  const fenceX=3.814, fenceZ=3.109;
  function fp(f,u,y,d) {
    if (f===0) return [baseX+u,y,baseZ+fenceZ+d];
    if (f===1) return [baseX-fenceX-d,y,baseZ+u];
    if (f===2) return [baseX-u,y,baseZ-fenceZ-d];
    return [baseX+fenceX+d,y,baseZ-u];
  }
  function fenceBox(mat,f,u,y,d,a,b,c) {
    const p=fp(f,u,y,d);
    box(mat,p[0],p[1],p[2],a,b,c,-f*pi/2);
  }
  function picket(f,u,h,w,t) {
    const low=.124;
    const outline=[[-.50,low],[.50,low],[.50,h-.242],[.452,h-.185],[.334,h-.122],
      [.176,h-.061],[.066,h-.018],[.021,h],[-.021,h],[-.070,h-.019],
      [-.185,h-.065],[-.336,h-.127],[-.457,h-.188],[-.50,h-.242]];
    const ring=(d,s,dy)=>outline.map(a=>fp(f,u+a[0]*w*s,a[1]+(a[1]>h-.250?-dy:dy),d));
    const a=ring(-.041,1,0), b=ring(.044,1,0), c=ring(.064,.875,.009);
    poly(fence,c,t);
    poly(fence,a.slice().reverse(),t*.96);
    for (let j=0;j<a.length;j++) {
      const k=(j+1)%a.length;
      poly(fence,[a[j],a[k],b[k],b[j]],t*.89);
      poly(fence,[b[j],b[k],c[k],c[j]],t*(j>1 && j<a.length-1?1.034:.974));
    }
  }
  function post(f,u,h,wide) {
    const p=fp(f,u,.12,0), x=p[0], z=p[2];
    const r=wide?.123:.114;
    const ring=(s,y,c)=>[[x-s+c,y,z+s],[x+s-c,y,z+s],[x+s,y,z+s-c],[x+s,y,z-s+c],
      [x+s-c,y,z-s],[x-s+c,y,z-s],[x-s,y,z-s+c],[x-s,y,z+s-c]];
    const foot=ring(r,.121,.011), top=ring(r,h-.040,.011);
    for (let k=0;k<8;k++) {
      const j=(k+1)%8;
      poly(fence,[foot[k],foot[j],top[j],top[k]],k%2 ? 1.018 : .974);
    }
    const loops=[ring(r-.001,h-.042,.012),ring(r+.015,h-.017,.015),ring(r+.014,h+.011,.017),
      ring(r-.001,h+.038,.021),ring(r*.69,h+.083,.021),
      ring(r*.35,h+.120,.017),ring(.015,h+.138,.006)];
    for (let j=0;j<loops.length-1;j++) {
      const lo=loops[j], hi=loops[j+1];
      for (let k=0;k<8;k++)
        poly(fence,[lo[k],lo[(k+1)%8],hi[(k+1)%8],hi[k]],j===0?.90:j===1?.986:1.015);
    }
    poly(fence,loops[6],1.016);
  }
  const runs=[[-fenceX,-.84,.687,2.19,fenceX],[-fenceZ,-.028,fenceZ],
    [-fenceX,-.058,fenceX],[-fenceZ,.148,fenceZ]];
  const picketCounts=[[9,5,5,5],[9,9],[11,11],[9,9]];
  for (let f=0;f<4;f++) {
    const postU=runs[f];
    for (let j=0;j<postU.length-1;j++) {
      const l=postU[j], r=postU[j+1], gate=f===0 && j===2;
      post(f,l,1.446+(j===0?.030:0),j===0 || (f===0 && (j===2 || j===3)));
      for (const yy of [.418,1.025])
        fenceBox(wood,f,(l+r)/2,yy,-.081,r-l-(gate?.248:.144),.096,.105);
      const free=r-l-.244, count=picketCounts[f][j];
      for (let k=0;k<count;k++) {
        const u=l+.122+free*(k+.5)/count;
        const n=noise(k,j,f+67);
        const w=Math.min(.204,free/count*.712)+.007*(noise(k,j,f+72)-.5);
        picket(f,u,1.423+(n-.5)*.030,w,.974+n*.048);
      }
      if (gate) {
        beam(ivory,fp(f,l+.156,1.025,-.130),fp(f,r-.163,.418,-.13),.073,.063);
        for (const yy of [.428,1.028]) {
          fenceBox(tin,f,l+.142,yy,-.133,.163,.043,.022);
          fenceBox(iron,f,l+.076,yy,-.147,.024,.065,.021);
        }
        fenceBox(iron,f,r-.115,1.063,-.129,.085,.049,.027);
        fenceBox(tin,f,r-.086,1.063,-.148,.044,.020,.013);
      }
    }
  }

  const weed=paint(0x82826a,.98,{vertexColors:true,side:THREE.DoubleSide});
  for (let i=0;i<91;i++) {
    const f=i%4, u=(noise(i,8,34)-.5)*(f%2===0?6.89:5.74);
    const d=.12+noise(i,3,12)*.17;
    if ((f===0 && Math.abs(du-u)<.69)||noise(i,f,9)<.49) continue;
    const p=point(f,u,.119,d);
    for (let k=0;k<4;k++) {
      const x=p[0]+(noise(i,k,14)-.5)*.094, z=p[2]+(noise(i,k,41)-.5)*.083;
      const ht=.025+.059*noise(i,k,3);
      poly(weed,[[x-.009,.120,z],[x+.010,.120,z+.005],
        [x+(noise(i,k,11)-.5)*.058,.121+ht,z+(noise(i,k,59)-.5)*.042]],.74+.30*noise(i,k,8));
    }
  }

  const dummy=new THREE.Object3D();
  const tint=new THREE.Color();
  for (const [mat,data] of sets) {
    const mesh=new THREE.InstancedMesh(unit,mat,data.length);
    const shaded=data.some(q=>q[9]!==1);
    for (let i=0;i<data.length;i++) {
      const b=data[i];
      dummy.position.set(b[0],b[1],b[2]);
      dummy.scale.set(b[3],b[4],b[5]);
      dummy.rotation.set(b[7],b[6],b[8],'YXZ');
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
      if (shaded) mesh.setColorAt(i,tint.setRGB(b[9],b[9],b[9]));
    }
    mesh.instanceMatrix.needsUpdate=true;
    if (shaded) mesh.instanceColor.needsUpdate=true;
    house.add(mesh);
  }
  for (const [mat,data] of surfaces) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.p,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(data.uv,2));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(data.c,3));
    geometry.computeVertexNormals();
    house.add(new THREE.Mesh(geometry,mat));
  }
  return root;
}