export default function generate(THREE) {
  const root = new THREE.Group();
  const key = new THREE.Group();
  root.add(key);
  const ang = Math.atan2(.702, .712), cs = Math.cos(ang), sn = Math.sin(ang);
  key.rotation.z = -ang;
  root.rotation.x = -.168;
  root.rotation.y = -.112;

  const tau = Math.PI * 2;
  const span = 3.98;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, x) {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function hash(x, y, s) {
    let n = Math.imul(x + 739, 374761393) + Math.imul(y + 197, 668265263) + Math.imul(s + 17, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function xy(x, y, z = 0) {
    return new THREE.Vector3((cs * (x - 707) + sn * (y - 305)) * .01,
      (sn * (x - 707) - cs * (y - 305)) * .01, z);
  }

  const glyph = {
    A: [[[0,0],[.47,1],[1,.025]],[[.17,.37],[.79,.40]]],
    X: [[[.065,.97],[.94,.035]],[[.94,.98],[.035,.10]]],
    L: [[[.20,.99],[.15,.095],[.28,.04],[.94,.075]]],
    I: [[[.46,.035],[.51,.97]]],
    '9': [[[.81,.045],[.80,.95],[.14,.93],[.14,.53],[.78,.53]]],
    '1': [[[.17,.80],[.57,.96],[.58,.03]]],
    '0': [[[.12,.07],[.13,.97],[.86,.94],[.85,.055],[.12,.07]]],
    H: [[[.15,.025],[.13,.97]],[[.84,.045],[.85,.96]],[[.145,.53],[.84,.51]]],
    T: [[[.025,.94],[.98,.97]],[[.48,.93],[.54,.035]]],
    C: [[[.88,.96],[.26,.94],[.13,.84],[.16,.12],[.29,.06],[.88,.075]]]
  };
  const lettering = [
    ['A',583,229,19,26,-.04,.99], ['X',580,256,17,29,.02,1],
    ['L',583,300,18,31,.31,.95], ['I',598,317,10,30,.55,.84],
    ['9',615,335,19,29,.61,.79], ['1',631,350,16,30,.68,.73],
    ['I',651,369,10,31,.75,.66], ['0',670,389,20,29,.80,.60],
    ['1',690,403,15,28,.88,.48], ['I',710,414,10,28,.97,.25],
    ['H',731,420,21,28,.99,.08], ['T',754,421,21,27,.99,-.10],
    ['0',777,415,19,26,.94,-.33], ['C',800,400,17,26,.82,-.52]
  ];
  function stampMap(w) {
    const cut = new Float32Array(w * w), edge = new Float32Array(w * w);
    const k = w / span;
    function segment(a, b, rad, j) {
      const ax = a.x * k + w / 2, ay = a.y * k + w / 2;
      const bx = b.x * k + w / 2, by = b.y * k + w / 2;
      const vx = bx - ax, vy = by - ay, q = vx * vx + vy * vy;
      const r = rad * k;
      for (let v = Math.max(0, Math.floor(Math.min(ay, by) - r - 3)); v <= Math.min(w - 1, Math.ceil(Math.max(ay, by) + r + 3)); v++) {
        for (let u = Math.max(0, Math.floor(Math.min(ax, bx) - r - 3)); u <= Math.min(w - 1, Math.ceil(Math.max(ax, bx) + r + 3)); u++) {
          const X = u + .5 - ax, Y = v + .5 - ay;
          const t = clamp((X * vx + Y * vy) / q, 0, 1);
          const d = Math.hypot(X - t * vx, Y - t * vy);
          const depth = clamp((r * (.76 + .24 * Math.sin(Math.PI * t)) + .85 - d) / 1.36, 0, 1);
          const lip = clamp(1 - Math.abs(d - r - .76), 0, 1) * (X * vy > Y * vx ? .82 : .37);
          const i = v * w + u;
          cut[i] = Math.max(cut[i], depth * (.92 + .08 * hash(u,v,j)));
          edge[i] = Math.max(edge[i], lip);
        }
      }
    }
    for (let j = 0; j < lettering.length; j++) {
      const [ch,x,y,w0,h,tx,ty] = lettering[j];
      function point(p) {
        const a = (p[0] - .5) * w0 + (p[1] - .5) * (hash(j,3,7) - .5) * 2.6;
        const b = (p[1] - .5) * h;
        return xy(x + tx * a + ty * b, y + ty * a - tx * b);
      }
      for (const stroke of glyph[ch]) {
        for (let i = 1; i < stroke.length; i++) {
          segment(point(stroke[i-1]), point(stroke[i]), .011 + .0036 * hash(j,i,42),j);
        }
      }
    }
    return {cut, edge};
  }

  function interpolation(w, n) {
    const a = new Uint16Array(w), b = new Uint16Array(w), f = new Float32Array(w);
    for (let i = 0; i < w; i++) {
      const q = i * n / w, m = Math.floor(q), t = q - m;
      a[i] = m; b[i] = (m + 1) % n; f[i] = t*t*(3-2*t);
    }
    return {a,b,f};
  }
  function noise(w, nx, ny, seed) {
    const grid = new Float32Array(nx * ny);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) grid[y*nx+x] = hash(x,y,seed);
    return {grid, nx, x: interpolation(w,nx), y: interpolation(w,ny)};
  }
  function sample(n,x,y) {
    const X = n.x, Y = n.y, i = Y.a[y]*n.nx, j = Y.b[y]*n.nx;
    return mix(mix(n.grid[i+X.a[x]],n.grid[i+X.b[x]],X.f[x]),
      mix(n.grid[j+X.a[x]],n.grid[j+X.b[x]],X.f[x]),Y.f[y]);
  }
  function texture(bytes,w,col,repeat) {
    const t = new THREE.DataTexture(bytes,w,w,THREE.RGBAFormat,THREE.UnsignedByteType);
    if (col) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }
  function stain(x,y,cx,cy,dx,dy,breakup) {
    const a=(x-cx)/dx,b=(y-cy)/dy;
    return 1 - smooth(.10, 1.27, a*a + b*b + breakup);
  }
  function surface(kind,w,seed) {
    const plate = kind === 'face' || kind === 'back', front = kind === 'face';
    const rod = kind === 'rod', roll = kind === 'roll', bit = kind === 'bit', relief = kind === 'cast';
    const ins = front ? stampMap(w) : null;
    const fq = plate ? [6,14,30,58,98,169,231] : roll ?
      [10,23,49,89,136,188,228] : bit ? [4,9,16,32,55,98,154] : [5,13,28,54,93,155,219];
    const fy = roll ? [4,8,13,25,48,69,101] : rod ? [8,18,39,73,125,183,226] : fq;
    const band = fq.map((n,i)=>noise(w,n,fy[i],seed + [3,19,95,23,8,67,13][i]));
    const machining = rod ? noise(w,9,181,seed+65) : null;
    const col = new Uint8Array(w*w*4), fin = new Uint8Array(w*w*4);
    for (let y = 0; y < w; y++) {
      const v = (y + .5) / w, Y = (v-.5)*span;
      const rollWear = roll ? smooth(.08,.38,v) * (1-smooth(.53,.69,v)) : 0;
      for (let x = 0; x < w; x++) {
        const u=(x+.5)/w, X=(u-.5)*span, j=y*w+x, i=j*4;
        const n0=sample(band[0],x,y), n1=sample(band[1],x,y), n2=sample(band[2],x,y);
        const n3=sample(band[3],x,y), n4=sample(band[4],x,y), n5=sample(band[5],x,y), n6=sample(band[6],x,y);
        const grit=hash(x,y,seed+77);
        const split=(n2-.5)*.81+(n3-.5)*.62+(n4-.5)*.32;
        let amber=0, verd=0, edge=0, shade=0, run=0, rub=0;
        if (plate) {
          amber=.98*stain(X,Y,-.97,.005,.35,.42,split)+
            .63*stain(X,Y,-.77,.52,.56,.45,split)+
            .46*stain(X,Y,.26,-.93,.40,.34,split)+
            .45*stain(X,Y,1.10,-.44,.45,.37,split)+
            .34*stain(X,Y,-.04,-.59,.48,.57,split);
          verd=.73*stain(X,Y,.84,-.23,.59,.56,split)+
            .71*stain(X,Y,.031,-1.235,.49,.25,split)+
            .31*stain(X,Y,-.31,.91,.44,.36,split);
          const a=X/1.704,b=(Y+.023-.022*a)/1.382;
          edge=smooth(.74,1.01,a*a+b*b+(n2-.5)*.06);
          if(front) {
            shade=.54*stain(X,Y,-.26,-.64,.27,.15,split*.4)+
              .64*stain(X,Y,.702,-.239,.30,.15,split*.4)+
              .49*stain(X,Y,.21,.23,.49,.23,split*.4)+
              .29*stain(X,Y,-.41,.63,.36,.19,split*.4);
          }
          rub=.16;
        } else if (rod) {
          const track=.5+.5*Math.cos(tau*(u-.063)+.24*Math.sin(v*9)+.20*(n1-.5));
          run=smooth(.17,.79,1-track) * (.44+.56*n0);
          amber=.16+.72*run;
          verd=.19*smooth(.56,.89,.54*n0+.46*n2);
          rub=.27+.49*track;
        } else if (roll) {
          amber=.27+.46*(1-rollWear);
          verd=(.68*stain(u,.5,.88,.5,.046,1,split)+.37*stain(u,.5,.71,.5,.034,1,split))*(.36+.64*n3);
          rub=.23+.47*rollWear;
          edge=.21*(1-rollWear);
        } else if (bit) {
          amber=.33+.43*stain(X,Y,-.38,-.29,1.38,.66,split);
          verd=.69*stain(X,Y,.46,.32,.68,.59,split)+.38*stain(X,Y,-.65,.78,.70,.70,split);
          rub=.17;
        } else {
          amber=.15;
          rub=.44;
        }

        const ore=.155*n0+.228*n1+.216*n2+.168*n3+.117*n4+.071*n5+.045*n6;
        const oxid=smooth(.457,.706,ore+.069*amber);
        const scab=smooth(.46,.79,.33*n1+.25*n2+.19*n3+.12*n4+.11*n5+.065*run) *
          (rod ? .69+.31*run : .83);
        const rust=smooth(relief ? .555 : .513,relief ? .748 : .714,ore+.092*amber-.024*verd+.027*(n4-.5));
        const burnt=smooth(.41,.70,ore+.09*amber)*smooth(.49,.81,.56*n2+.44*n4);
        const ochre=smooth(.572,.747,ore+.116*amber+.018*(grit-.5)) *
          (.48+.52*n4)*(relief?.51:1);
        const grain=.25*n3+.35*n4+.24*n5+.16*n6-.5;
        const pocks=smooth(.585,.865,1-(.47*n4+.33*n5+.20*n6));
        const sand=smooth(.55,.88,.49*n5+.34*n6+.17*grit);
        const inc=rod ? (sample(machining,x,y)-.5)*(.24+.76*n3)*(1-rust) : 0;
        const polish=rub*(1-.59*oxid)*(1-.68*rust)*(1-.46*verd);
        const moss=clamp(verd*(1-.69*rust)*(.67+.33*n4),0,.8);
        const form=38*grain+8*(grit-.5)+sand*17-pocks*23-12*edge-19*shade+13*inc;
        let r = plate ? 110 : roll ? 111 : relief ? 115 : bit ? 111 : 112;
        let g = plate ? 99 : roll ? 91 : relief ? 96 : bit ? 91 : 91;
        let b = plate ? 86 : roll ? 82 : relief ? 85 : bit ? 77 : 84;
        r=mix(r,132,polish); g=mix(g,118,polish); b=mix(b,112,polish);
        r=mix(r,69,scab*.73); g=mix(g,48,scab*.74); b=mix(b,41,scab*.76);
        r=mix(r,127,rust*.83); g=mix(g,73,rust*.84); b=mix(b,49,rust*.84);
        r=mix(r,99,burnt*.57); g=mix(g,51,burnt*.73); b=mix(b,32,burnt*.72);
        r=mix(r,180,ochre*.89); g=mix(g,108,ochre*.91); b=mix(b,53,ochre*.93);
        r=mix(r,96,moss)+form; g=mix(g,105,moss)+form; b=mix(b,77,moss)+form;
        let bump=130+(n2-.5)*16+(n3-.5)*24+(n4-.5)*48+(n5-.5)*30+(n6-.5)*20+
          (grit-.5)*12+26*inc-40*pocks+12*sand+18*oxid*rust;
        let rough=(plate?158:relief?140:bit?153:133)-polish*(rod?44:49)+oxid*38+rust*32+moss*18+pocks*21;
        let metal=(plate?153:bit?151:169)+polish*31-oxid*31-rust*51-moss*29-pocks*15;
        if(ins) {
          const cut=ins.cut[j], lip=ins.edge[j]*(1-cut)*(.62+.38*n4);
          r=mix(r,29+21*n4,cut*.97)+16*lip;
          g=mix(g,27+19*n4,cut*.97)+15*lip;
          b=mix(b,21+15*n4,cut*.97)+10*lip;
          bump+=-57*cut+13*lip; rough=mix(rough,202,cut)-15*lip;
          metal=mix(metal,105,cut);
        }
        col[i]=clamp(r,0,255); col[i+1]=clamp(g,0,255); col[i+2]=clamp(b,0,255); col[i+3]=255;
        fin[i]=clamp(bump,0,255); fin[i+1]=clamp(rough,0,255); fin[i+2]=clamp(metal,59,201); fin[i+3]=255;
      }
    }
    return {color:texture(col,w,true,!plate&&!bit), finish:texture(fin,w,false,!plate&&!bit)};
  }

  const ts=surface('rod',256,4), rf=surface('roll',256,73), fs=surface('face',384,22);
  const bs=surface('back',256,22), ws=surface('bit',192,124), ds=surface('cast',256,47);
  function metal(s, bumpScale, roughness, tint=0xffffff, vertexColors=false) {
    return new THREE.MeshStandardMaterial({
      map:s.color,bumpMap:s.finish,roughnessMap:s.finish,metalnessMap:s.finish,
      bumpScale,roughness,metalness:1,color:tint,vertexColors
    });
  }
  const shaftMat=metal(ts,.023,1.02);
  const collarMat=metal(ts,.021,1.03,0xffffff,true);
  const rollMat=metal(rf,.015,1.01,0xffffff,true);
  const frontMat=metal(fs,.024,1.02);
  const backMat=metal(bs,.022,1.06,0xf9f6f0);
  const wardMat=metal(ws,.020,1.03,0xffffff,true);
  const cast=metal(ds,.013,.98);
  const burnish=metal(ds,.010,.91);
  burnish.color.setRGB(1.13,1.08,1.06);
  const dark=metal(ds,.009,1.11,0x948477);
  function mesh(g,m,p=key) {
    const o=new THREE.Mesh(g,m);
    p.add(o);
    return o;
  }
  function gridGeo(p,u,idx,c) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));
    if(c) g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  function planar(g,w,u0=.5,v0=.5) {
    const p=g.attributes.position;
    const u=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){
      u[i*2]=u0+(p.getX(i)+.18*p.getZ(i))/w;
      u[i*2+1]=v0+(p.getY(i)+.27*p.getZ(i))/w;
    }
    g.setAttribute('uv',new THREE.BufferAttribute(u,2));
  }

  function outline(a) {
    const f=1+.011*Math.cos(3*a+.48)+.0065*Math.sin(5*a+.8)+.0035*Math.cos(9*a-.3);
    return [.006+1.704*f*Math.cos(a),-.023+1.382*f*Math.sin(a)+.031*Math.cos(a)];
  }
  const bow=new THREE.Shape();
  for(let i=0;i<148;i++) {
    const [x,y]=outline(tau*i/148);
    if(i===0) bow.moveTo(x,y); else bow.lineTo(x,y);
  }
  bow.closePath();

  const windowShape=new THREE.Path();
  windowShape.moveTo(-.914,.795);
  windowShape.bezierCurveTo(-.868,.892,-.584,1.047,-.330,1.138);
  windowShape.bezierCurveTo(-.072,1.228,.216,1.186,.438,1.092);
  windowShape.bezierCurveTo(.667,1.004,.848,.925,1.009,.773);
  windowShape.bezierCurveTo(1.111,.675,1.187,.540,1.139,.466);
  windowShape.bezierCurveTo(1.096,.399,.822,.366,.670,.391);
  windowShape.bezierCurveTo(.501,.412,.397,.484,.237,.510);
  windowShape.bezierCurveTo(.066,.540,-.118,.586,-.347,.567);
  windowShape.bezierCurveTo(-.583,.546,-.848,.626,-.914,.795);
  windowShape.closePath();
  bow.holes.push(windowShape);
  const baseZ=-.138, depth=.205, bevel=.036, frontZ=baseZ+depth+bevel;
  const plate=new THREE.ExtrudeGeometry(bow,{
    depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:.038,bevelSegments:4,curveSegments:16
  });
  plate.translate(0,0,baseZ);
  const bp=plate.attributes.position, bu=new Float32Array(bp.count*2);
  for(let i=0;i<bp.count;i++){
    const z=bp.getZ(i);
    const shift=Math.abs(z-frontZ)<.0001||Math.abs(z-baseZ+bevel)<.0001 ? 0 : z;
    bu[i*2]=.5+(bp.getX(i)+shift*.22)/span;
    bu[i*2+1]=.5+(bp.getY(i)+shift*.29)/span;
  }
  plate.setAttribute('uv',new THREE.BufferAttribute(bu,2));
  plate.clearGroups();
  let start=0, prev=-1;
  for(let i=0;i<bp.count;i+=3) {
    const top=Math.max(Math.abs(bp.getZ(i)-frontZ),Math.abs(bp.getZ(i+1)-frontZ),Math.abs(bp.getZ(i+2)-frontZ))<.0001 ? 1:0;
    if(top!==prev) {
      if(i>start) plate.addGroup(start,i-start,prev);
      prev=top; start=i;
    }
  }
  plate.addGroup(start,bp.count-start,prev);
  mesh(plate,[backMat,frontMat]);

  {
    const section=[
      [-.133,.075,.65],[-.127,.106,.71],[-.112,.143,.89],[-.091,.179,.98],
      [-.056,.204,1.04],[-.013,.219,1.065],[.035,.217,1.056],[.075,.202,1.02],
      [.108,.175,1.00],[.131,.138,.965],[.147,.091,.934],[.153,.038,.915],
      [.151,-.016,.87],[.139,-.055,.79],[.131,-.073,.73],[.137,-.090,.80],
      [.135,-.114,.89],[.119,-.148,.93],[.087,-.177,.94],[.047,-.196,.96],
      [-.001,-.203,.94],[-.043,-.195,.91],[-.082,-.174,.84],[-.115,-.147,.77]
    ];
    const p=[],u=[],c=[],idx=[], n=180,m=section.length;
    for(let i=0;i<=n;i++) {
      const a=i/n*tau, pt=outline(a), l=outline(a-.001), r=outline(a+.001);
      const d=Math.hypot(r[1]-l[1],r[0]-l[0]), nx=(r[1]-l[1])/d, ny=(l[0]-r[0])/d;
      const wd=1+.032*Math.sin(13*a+.4)+.019*Math.cos(23*a)+.013*Math.sin(37*a);
      for(let j=0;j<m;j++) {
        const [dist,z,v]=section[j];
        const e=dist*wd+.0045*Math.sin(32*a+.14*j)+.0035*Math.cos(51*a-.2*j);
        p.push(pt[0]+nx*e,pt[1]+ny*e,z*wd+.0045*Math.sin(17*a+.30*j));
        u.push(i/n+.008*Math.sin(4*a)+.019*j/m, j/(m-1)+.012*Math.sin(5*a));
        const wear=v*(1+.042*Math.sin(5*a+2)+.026*Math.cos(11*a+.46*j));
        c.push(wear,wear*.982,wear*.974);
        if(i<n && j+1<m) {
          const k=i*m+j, b=k+m;
          idx.push(k,k+1,b,k+1,b+1,b);
        }
      }
    }
    mesh(gridGeo(p,u,idx,c),rollMat);
  }

  function turned(profile,x,z,mat,seed,collar=false) {
    const g=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),72);
    const p=g.attributes.position, t=g.attributes.uv;
    const c=collar?new Float32Array(p.count*3):null;
    for(let i=0;i<p.count;i++) {
      const a=t.getX(i)*tau, X=p.getX(i), y=p.getY(i), Z=p.getZ(i);
      const r=Math.hypot(X,Z);
      const d=1+.008*Math.sin(5*a+y*4)+.006*Math.cos(11*a-y*9)+.006*Math.sin(27*a+y*16);
      p.setXYZ(i,X*d,y+.004*Math.sin(11*a+y*7)*Math.min(1,r*7),Z*d);
      t.setXY(i,t.getX(i)+seed,y/3.31+seed*.51+.42);
      if(c) {
        const oxide=smooth(-1.662,-1.468,y+.026*Math.sin(4*a+.8))*(.61+.28*Math.cos(3*a+1));
        const rub=.146*(1-smooth(.010,.102,Math.abs(y+2.286)));
        const groove=.29*(1-smooth(.011,.071,Math.abs(y+2.142)));
        c[3*i]=1+rub-groove-.30*oxide;
        c[3*i+1]=1+rub-groove+.062*oxide;
        c[3*i+2]=1+rub-groove-.38*oxide;
      }
    }
    if(c)g.setAttribute('color',new THREE.BufferAttribute(c,3));
    g.computeVertexNormals();
    const o=mesh(g,mat);
    o.position.set(x,0,z);
  }
  turned([
    [0,-7.254],[.189,-7.254],[.303,-7.253],[.347,-7.247],[.381,-7.227],[.407,-7.197],
    [.416,-7.145],[.419,-7.065],[.413,-6.90],[.411,-6.65],[.407,-6.36],[.404,-6.07],
    [.403,-5.80],[.407,-5.52],[.410,-5.26],[.411,-4.95],[.408,-4.64],[.411,-4.34],
    [.411,-4.03],[.414,-3.69],[.417,-3.34],[.421,-3.01],[.425,-2.693],[.430,-2.43],
    [.438,-2.26],[.445,-2.156],[.379,-2.102],[0,-2.102]
  ],.049,-.014,shaftMat,.148);
  turned([
    [0,-2.433],[.413,-2.433],[.452,-2.423],[.486,-2.405],[.511,-2.375],
    [.529,-2.336],[.531,-2.292],[.522,-2.248],[.503,-2.212],[.478,-2.185],
    [.463,-2.160],[.462,-2.138],[.473,-2.113],[.495,-2.083],[.520,-2.024],
    [.538,-1.953],[.547,-1.852],[.555,-1.738],[.553,-1.650],[.544,-1.581],
    [.526,-1.531],[.509,-1.489],[.474,-1.448],[.409,-1.407],[.32,-1.393],[0,-1.391]
  ],.053,-.017,collarMat,.513,true);

  function polygon(g, pts) {
    for(let i=0;i<pts.length;i++) {
      const p=xy(pts[i][0],pts[i][1]);
      if(i===0)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y);
    }
    g.closePath();
    return g;
  }
  const bit=polygon(new THREE.Shape(),[
    [368,685],[436,759],[442,768],[443,774],[422,794],[417,794],
    [404,782],[393,772],[384,765],[379,765],[383,775],[397,789],
    [407,802],[408,813],[404,821],[354,872],[348,876],[341,874],
    [328,863],[329,858],[339,848],[285,787]
  ]);
  bit.holes.push(polygon(new THREE.Path(),[
    [337,825],[340,831],[347,826],[366,806],[365,800],[359,802],[340,821]
  ]));
  const bg=new THREE.ExtrudeGeometry(bit,{
    depth:.179,bevelEnabled:true,bevelSize:.033,bevelThickness:.043,bevelSegments:3,curveSegments:2
  });
  bg.translate(0,0,-.139);
  {
    const p=bg.attributes.position, t=new Float32Array(p.count*2), c=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      t[2*i]=(x-.2+.24*z)/1.54; t[2*i+1]=(y+6.78+.38*z)/1.85;
      const side=1-smooth(.025,.132,Math.abs(z+.049));
      const slot=y>-6.34 && y<-5.87 && x>1.0 && x<1.38 ? 1:0;
      const inner=side*(.21+.40*slot);
      const lip=.064*(1-smooth(.022,.100,Math.abs(Math.abs(z+.049)-.11)));
      c[3*i]=1+lip-inner; c[3*i+1]=.995+lip*.85-inner*.94; c[3*i+2]=.985+lip*.62-inner*1.10;
    }
    bg.setAttribute('uv',new THREE.BufferAttribute(t,2));
    bg.setAttribute('color',new THREE.BufferAttribute(c,3));
  }
  mesh(bg,wardMat);

  function oval(parent,p,sx,sy,sz,a,m,seed=.17) {
    const g=new THREE.SphereGeometry(1,24,16);
    const t=g.attributes.uv, pos=g.attributes.position;
    for(let i=0;i<t.count;i++)t.setXY(i,.14+seed+t.getX(i)*Math.PI*(sx+sz)/2.19,.28+seed+pos.getY(i)*sy/2.39);
    g.scale(sx,sy,sz);
    const o=mesh(g,m,parent);
    o.position.copy(p);o.rotation.z=a;
    return o;
  }
  function ob(x,y,z,sx,sy,sz,a,m,seed) {
    return oval(key,xy(x,y,z),sx,sy,sz,a,m,seed);
  }
  function reliefShape(commands,z,depth0,bv,m) {
    const s=new THREE.Shape();
    for(let i=0;i<commands.length;i++) {
      const a=commands[i];
      if(a.length===2){
        const p=xy(a[0],a[1]);
        if(i===0)s.moveTo(p.x,p.y);else s.lineTo(p.x,p.y);
      } else {
        const p=xy(a[0],a[1]),q=xy(a[2],a[3]),r=xy(a[4],a[5]);
        s.bezierCurveTo(p.x,p.y,q.x,q.y,r.x,r.y);
      }
    }
    s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:depth0,bevelEnabled:true,bevelSize:bv*.86,bevelThickness:bv,bevelSegments:3,curveSegments:10});
    g.translate(0,0,z);
    planar(g,2.38,.31,.32);
    mesh(g,m);
  }
  function wire(parent,pts,r,m,seed=.23) {
    const path=new THREE.CatmullRomCurve3(pts);
    const g=new THREE.TubeGeometry(path,Math.max(9,pts.length*5),r,8,false);
    const t=g.attributes.uv,l=path.getLength();
    for(let i=0;i<t.count;i++)t.setXY(i,seed+t.getX(i)*l/2.31,.48+t.getY(i)*r*1.9);
    return mesh(g,m,parent);
  }
  function trace(pts,r,m,seed) {
    return wire(key,pts.map(p=>xy(p[0],p[1],p[2])),r,m,seed);
  }
  function limb(a,b,rows,m,seed=.25) {
    const A=xy(...a),B=xy(...b), V=B.clone().sub(A), H=V.clone().normalize();
    const X=new THREE.Vector3(H.y,-H.x,0).normalize(), Z=new THREE.Vector3().crossVectors(X,H).normalize();
    const p=[],u=[],idx=[],n=28, len=V.length();
    for(let i=0;i<rows.length;i++){
      const [f,rx,rz]=rows[i], seg=A.clone().addScaledVector(V,f);
      for(let j=0;j<=n;j++) {
        const t=tau*j/n,w=1+.027*Math.sin(5*t+seed*14+i*.68)+.021*Math.cos(7*t-i);
        const q=seg.clone().addScaledVector(X,rx*Math.cos(t)*w).addScaledVector(Z,rz*Math.sin(t)*w);
        p.push(q.x,q.y,q.z);
        u.push(seed+j/n*(rx+rz)*1.32,.19+seed+f*len/2.25);
        if(i+1<rows.length&&j<n) {
          const k=i*(n+1)+j,d=k+n+1;
          idx.push(k,d,k+1,k+1,d,d+1);
        }
      }
    }
    return mesh(gridGeo(p,u,idx),m);
  }
  function ribbon(points,width,thick,m,seed) {
    const path=new THREE.CatmullRomCurve3(points.map(p=>xy(...p)));
    const p=[],t=[],idx=[], n=30,count=10;
    for(let i=0;i<=n;i++) {
      const u=i/n, a=path.getPoint(u), dir=path.getTangent(u);
      const x=new THREE.Vector3(dir.y,-dir.x,0).normalize(), z=new THREE.Vector3().crossVectors(x,dir).normalize();
      const f=.53+.47*smooth(0,.15,u)*(1-smooth(.85,1,u));
      for(let j=0;j<=count;j++) {
        const v=j/count*tau, q=a.clone().addScaledVector(x,Math.cos(v)*width*f).addScaledVector(z,Math.sin(v)*thick*f);
        p.push(q.x,q.y,q.z);t.push(seed+i/n*.34,.57+j/count*.18);
        if(i<n&&j<count) {
          const k=i*(count+1)+j,d=k+count+1;
          idx.push(k,d,k+1,k+1,d,d+1);
        }
      }
    }
    mesh(gridGeo(p,t,idx),m);
  }

  // Axe head and haft, cast as part of the figure on the bow.
  reliefShape([
    [698,213],[700,203,707,180,716,170],[722,162,730,158,738,162],
    [747,166,757,179,766,190],[762,198],[751,198],[743,188,737,188,730,191],
    [719,198,708,212,698,213]
  ],.111,.127,.025,cast);
  ribbon([[700,209,.246],[707,192,.257],[716,173,.265],[725,164,.257]],.024,.012,burnish,.61);
  trace([[750,187,.211],[756,194,.218],[742,212,.237],[727,231,.224],[705,255,.210]],.038,dark,.31);

  const legA=[687,282,.214],legB=[650,324,.225];
  limb(legA,legB,[
    [0,.070,.053],[.10,.129,.100],[.24,.137,.107],[.38,.133,.107],
    [.43,.153,.116],[.50,.155,.118],[.54,.137,.113],[.64,.128,.112],
    [.78,.127,.107],[.91,.123,.110],[1,.082,.070]
  ],cast,.65);
  limb(legA,legB,[[.28,.13,.106],[.31,.144,.123],[.37,.146,.125],[.41,.130,.110]],burnish,.18);
  ob(645,325,.24,.207,.110,.124,.64,cast,.25);
  ob(645,331,.199,.196,.064,.115,.63,dark,.17);
  trace([[667,296,.273],[677,300,.344],[684,306,.292]],.014,dark,.65);
  trace([[659,307,.283],[668,312,.342],[674,315,.281]],.013,burnish,.33);
  trace([[656,315,.281],[662,319,.336],[669,321,.283]],.010,dark,.83);

  const legC=[752,301,.226],legD=[738,366,.236];
  limb(legC,legD,[
    [0,.092,.057],[.11,.145,.116],[.22,.154,.124],[.28,.155,.128],[.33,.142,.118],
    [.44,.134,.119],[.54,.131,.112],[.65,.127,.113],[.75,.115,.110],[.91,.108,.103],
    [1,.086,.080]
  ],cast,.36);
  limb(legC,legD,[[.125,.144,.119],[.165,.162,.135],[.232,.164,.136],[.27,.150,.123]],burnish,.12);
  ob(739,367,.248,.186,.101,.130,.71,cast,.43);
  ob(740,374,.196,.187,.047,.115,.73,dark,.28);
  trace([[728,329,.277],[739,331,.360],[751,330,.290]],.012,dark,.45);
  trace([[726,338,.278],[738,339,.354],[749,340,.292]],.013,burnish,.63);
  trace([[726,347,.279],[736,349,.348],[747,349,.283]],.012,dark,.13);

  {
    const p=[],u=[],idx=[],n=120,rows=22;
    const A=xy(734,251,.224),B=xy(720,293,.224);
    const lateral=xy(801,329).sub(xy(707,291)).normalize();
    const skirts=11;
    for(let i=0;i<=rows;i++){
      const s=i/rows;
      for(let j=0;j<=n;j++) {
        const t=j/n*tau, co=Math.cos(t), si=Math.sin(t);
        const repeat=skirts*t+.82+.77*s+.20*Math.sin(t*3);
        const notch=smooth(.20,1,-Math.cos(repeat));
        const ridge=.50*Math.cos(repeat)+.21*Math.sin(repeat*2+.90)-.56*notch;
        const fold=(.012+.052*s)*ridge;
        const q=A.clone().lerp(B,s);
        q.addScaledVector(lateral,co*(mix(.248,.507,s)+fold+.023*Math.sin(Math.PI*s)));
        q.z+=si*(mix(.164,.210,s)+fold);
        q.y+=s*s*(.016*Math.sin(3*t-.18)+.024*notch+.012*Math.sin(repeat));
        p.push(q.x,q.y,q.z);u.push(.345+j/n*.69,.28+s*.23);
        if(i<rows&&j<n){
          const k=i*(n+1)+j, d=k+n+1;
          idx.push(k,k+1,d,k+1,d+1,d);
        }
      }
    }
    mesh(gridGeo(p,u,idx),cast);
    ob(720,291,.211,.482,.069,.168,.371,dark,.53);
  }
  limb([732,257,.236],[763,215,.251],[
    [0,.112,.100],[.10,.223,.149],[.23,.264,.174],[.42,.268,.185],
    [.61,.306,.203],[.76,.326,.200],[.88,.290,.188],[.95,.236,.153],[1,.106,.099],[1.04,.002,.002]
  ],cast,.27);
  ob(771,218,.302,.128,.157,.128,-.36,cast,.53);

  ribbon([[705,242,.259],[715,248,.361],[726,254,.426],[736,258,.430],[746,264,.401],[754,270,.332]],.037,.018,burnish,.48);
  trace([[707,246,.265],[717,253,.355],[728,259,.414],[739,264,.416],[751,273,.338]],.012,dark,.26);
  ribbon([[778,222,.333],[767,232,.418],[755,239,.461],[743,246,.450],[730,251,.408]],.041,.019,cast,.13);
  trace([[775,222,.347],[765,229,.432],[753,236,.475],[742,243,.467],[732,248,.426]],.010,burnish,.52);
  ob(735,254,.445,.059,.053,.027,.17,burnish,.41);
  ob(735,254,.468,.030,.025,.009,.17,dark,.76);

  limb([733,222,.244],[704,233,.272],[
    [0,.082,.067],[.13,.141,.122],[.30,.141,.123],[.48,.119,.110],
    [.71,.110,.101],[.90,.096,.088],[1,.084,.074]
  ],cast,.44);
  const armA=[705,232,.271],armB=[678,253,.241];
  limb(armA,armB,[
    [0,.084,.073],[.16,.102,.090],[.35,.105,.093],[.47,.091,.083],
    [.62,.095,.086],[.72,.085,.081],[.84,.092,.087],[.95,.081,.076],[1,.064,.059]
  ],cast,.78);
  limb(armA,armB,[[.56,.091,.084],[.62,.105,.094],[.71,.105,.094],[.76,.088,.084]],burnish,.57);
  ob(673,258,.241,.083,.101,.088,.10,cast,.22);
  ob(678,256,.301,.038,.053,.033,-.12,burnish,.73);
  trace([[667,256,.297],[670,258,.324],[673,260,.312]],.009,dark,.33);
  trace([[666,260,.285],[668,262,.311],[671,264,.298]],.008,dark,.82);

  limb([775,231,.257],[786,278,.251],[
    [0,.076,.065],[.12,.127,.117],[.25,.148,.135],[.37,.131,.122],
    [.57,.110,.109],[.73,.130,.115],[.87,.128,.118],[1,.068,.071]
  ],cast,.81);
  ob(785,280,.270,.130,.136,.115,-.67,cast,.66);
  limb([786,280,.272],[774,264,.394],[
    [0,.083,.071],[.17,.114,.088],[.37,.120,.102],[.58,.105,.095],
    [.75,.114,.103],[.92,.109,.087],[1,.067,.062]
  ],cast,.37);
  ob(774,265,.413,.111,.123,.090,.22,cast,.55);
  ob(768.5,263,.474,.045,.080,.041,-.14,burnish,.27);
  for(let i=0;i<3;i++){
    trace([[772+i*2.7,257+i*.95,.484],[774.8+i*2.66,262+i*1.0,.507-i*.007],
      [775+i*2.3,268+i*.85,.485-i*.013]],.0094,dark,.38+i*.12);
  }
  trace([[778,281,.342],[783,284,.375],[791,277,.343]],.013,dark,.73);

  const head=new THREE.Group();
  head.position.copy(xy(784.4,204.8,.304));
  head.rotation.z=.294;
  key.add(head);
  function face(x,y,z,sx,sy,sz,a,m,s) {
    return oval(head,new THREE.Vector3(x,y,z),sx,sy,sz,a,m,s);
  }
  function detail(points,r,m,seed) {
    return wire(head,points.map(p=>new THREE.Vector3(...p)),r,m,seed);
  }
  face(.002,-.155,-.032,.121,.133,.114,.015,dark,.37);
  face(0,-.037,.007,.194,.218,.153,.015,cast,.50);
  face(-.170,-.040,.001,.044,.086,.062,-.13,cast,.57);
  face(.164,-.040,.013,.050,.082,.066,.09,cast,.72);
  face(-.003,-.170,.064,.129,.082,.092,-.025,cast,.24);
  face(-.109,-.075,.108,.068,.057,.046,-.22,burnish,.78);
  face(.105,-.077,.111,.066,.060,.047,.22,burnish,.44);
  face(-.079,.024,.131,.058,.037,.026,-.14,dark,.22);
  face(.077,.023,.132,.055,.037,.027,.16,dark,.85);
  detail([[-.135,.045,.131],[-.087,.067,.156],[-.043,.051,.164]],.019,cast,.86);
  detail([[.033,.049,.158],[.076,.065,.164],[.128,.045,.134]],.018,cast,.66);
  face(-.078,.023,.151,.025,.018,.014,.025,burnish,.26);
  face(.076,.021,.153,.026,.016,.014,.02,burnish,.37);
  face(-.074,.020,.163,.010,.011,.007,.03,dark,.45);
  face(.079,.019,.165,.010,.011,.007,.02,dark,.61);
  face(-.001,-.023,.151,.033,.077,.047,-.05,cast,.62);
  face(.008,-.064,.176,.045,.036,.038,.08,burnish,.83);
  face(-.009,-.123,.150,.071,.047,.025,.033,dark,.29);
  face(-.052,-.095,.155,.054,.023,.027,.33,cast,.32);
  face(.055,-.095,.151,.054,.023,.027,-.33,cast,.57);
  detail([[-.067,-.124,.142],[-.046,-.151,.157],[-.008,-.166,.177],[.033,-.151,.166],[.065,-.123,.138]],.016,burnish,.13);
  face(-.001,-.187,.123,.072,.034,.033,-.055,cast,.78);

  const hat=new THREE.LatheGeometry([
    [0,.087],[.153,.087],[.224,.090],[.257,.103],[.268,.124],[.267,.154],
    [.258,.178],[.250,.228],[.240,.293],[.215,.355],[.176,.409],[.124,.439],
    [.071,.457],[.026,.459],[0,.458]
  ].map(p=>new THREE.Vector2(...p)),64);
  {
    const p=hat.attributes.position,t=hat.attributes.uv;
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=t.getX(i)*tau;
      p.setXYZ(i,x*(1+.019*Math.sin(a*7))-.032*(y-.1),
        y-.023*Math.cos(a)+.0045*Math.sin(9*a),z*.89-.021);
      t.setXY(i,.57+t.getX(i)*.78,.31+y*.63);
    }
    hat.computeVertexNormals();
    mesh(hat,cast,head);
  }
  detail([[-.250,.104,-.010],[-.208,.085,.118],[-.132,.074,.192],[-.014,.069,.224],
    [.117,.072,.196],[.203,.084,.125],[.253,.108,-.009]],.024,burnish,.66);
  detail([[.032,.085,.222],[.040,.145,.220],[.049,.229,.200],[.041,.311,.173],[.027,.387,.105],
    [.004,.437,.025],[-.013,.448,-.052]],.017,burnish,.36);
  detail([[.059,.118,.218],[.065,.202,.205],[.062,.280,.179],[.052,.355,.141],[.039,.411,.077]],.007,dark,.52);
  face(-.226,.064,.019,.031,.087,.067,-.18,cast,.33);
  face(.226,.055,.032,.030,.096,.068,.23,cast,.77);

  return root;
}