const PI = Math.PI;
const TAU = 2 * PI;
const UNIT = 0.00116;

const STEM_A = 0.303;
const STEM_P = PI * 0.503;
const SOCKET_A = STEM_A + 0.012;
const SOCKET_P = STEM_P - 0.018;
const SOCKET_U = 0.148;
const SOCKET_V = 0.147;
const BLOSSOM_A = 2.998;
const BLOSSOM_P = 1.978;

function clamp(x, a, b) {
  return Math.max(a, Math.min(b, x));
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function sequence(seed) {
  let s = seed >>> 0;
  return function next() {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function lattice(x, y, z) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  w = w * w * (3 - 2 * w);
  return mix(
    mix(mix(lattice(i,j,k),lattice(i+1,j,k),u),
        mix(lattice(i,j+1,k),lattice(i+1,j+1,k),u),v),
    mix(mix(lattice(i,j,k+1),lattice(i+1,j,k+1),u),
        mix(lattice(i,j+1,k+1),lattice(i+1,j+1,k+1),u),v),w
  );
}

function angleDelta(a, b) {
  let d = a - b;
  if (d > PI) d -= TAU;
  if (d < -PI) d += TAU;
  return d;
}

function texture(THREE, data, w, h, color, repeat) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

function makeProfile() {
  const outline = [
    [198,556,556], [201,515,600], [208,476,633], [222,434,673],
    [242,396,714], [274,346,762], [320,286,811], [367,232,851],
    [420,189,873], [473,165,883], [524,149,882], [566,143,877],
    [591,141,872], [616,143,863], [648,150,847], [676,161,827],
    [710,182,793], [740,209,751], [760,234,712], [773,254,677],
    [782,281,652], [789,322,625], [794,370,597], [797.5,430,572],
    [799.1,469,545], [800,510,510]
  ];
  const p = outline.map(q => Math.acos(clamp((499 - q[0]) / 301, -1, 1)));
  function slope(i, c) {
    if (i === 0) return (outline[1][c]-outline[0][c])/(p[1]-p[0]);
    if (i === p.length-1) return (outline[i][c]-outline[i-1][c])/(p[i]-p[i-1]);
    const l = (outline[i][c]-outline[i-1][c])/(p[i]-p[i-1]);
    const r = (outline[i+1][c]-outline[i][c])/(p[i+1]-p[i]);
    return l*r > 0 ? 2*l*r/(l+r) : 0;
  }
  const left = outline.map((q,i) => slope(i,1));
  const right = outline.map((q,i) => slope(i,2));
  return function profile(polar) {
    let k = 0;
    while (k < p.length-2 && polar > p[k+1]) k++;
    const step = p[k+1]-p[k], t = (polar-p[k])/step;
    const s = t*t, q = s*t;
    const a = 2*q-3*s+1, b = q-2*s+t, c = 3*s-2*q, d = q-s;
    return [
      a*outline[k][1]+b*step*left[k]+c*outline[k+1][1]+d*step*left[k+1],
      a*outline[k][2]+b*step*right[k]+c*outline[k+1][2]+d*step*right[k+1]
    ];
  };
}

function socketU(theta, p) {
  return (angleDelta(theta,SOCKET_A)+0.082*(p-SOCKET_P))/SOCKET_U;
}

function cupRadius(u, v, a) {
  const r = Math.sqrt(u*u+v*v);
  const irregularity = 0.054*Math.cos(a-0.45)+0.069*Math.sin(3*a+0.36)+
    0.045*Math.sin(5*a+0.64)+0.019*Math.cos(8*a);
  return r/(1+irregularity*smooth(0.11,0.58,r));
}

function rubPath(t) {
  return 0.251-0.040*t+0.013*t*(1-t);
}

function skinPoint(theta, p, edges, withSocket = true) {
  const c = Math.cos(theta), s = Math.sin(theta);
  const h = Math.cos(p), r = Math.sin(p);
  const u = r*c, v = r*s;
  const mid = (edges[0]+edges[1])*0.5;
  const diagonal = Math.sin(2*theta);
  const under = smooth(0.01,0.37,-h)*(1-smooth(0.47,0.83,-h));
  const slope = smooth(0.15,0.63,h)*(1-smooth(0.70,0.99,h));
  const leftSide = smooth(0.22,0.81,-c);
  const fullness = 1+(0.053+0.070*under*leftSide-0.056*slope*leftSide)*
    diagonal*diagonal*r;
  const foot = smooth(0.69,0.986,-h);
  let x = mid+(edges[1]-mid)*c*fullness-536;
  let y = h*301;
  y -= 3.5*smooth(0.915,1,-h)*(1+h)/0.085;
  let z = -10*h-8*h*h+279*r*s*fullness*
    (1+0.084*c-0.058*h+0.031*Math.sin(2*theta+0.7)*r+0.23*foot);
  x += s*r*(5.6*h+2.6*c-3.1*h*h);
  z += 5.1*r*r*c*(0.6+h);

  const loose = noise(6*u+9,6.4*h+4,6.1*v+13)-0.5;
  const undulation = noise(15*u+4,15.2*h+17,14.4*v+3)-0.5;
  const fine = noise(37*u+16,40*h+4,36*v+23)-0.5;
  const bulge = r*r*(3.25*Math.sin(3*theta+3*p)+2.35*Math.sin(5*theta-2*p)+
    1.6*Math.sin(8*theta+5*p)+1.2*Math.sin(3*theta-8*p)+
    7.7*loose+3.5*undulation+1.6*fine);
  x += bulge*c;
  z += bulge*s;
  y += (1.15*Math.sin(3*theta+7*p)+3*loose+1.5*undulation)*r*r*(1-0.90*foot);

  const rub = clamp((p/PI-0.518)/0.078,0,1);
  const du = angleDelta(theta,TAU*rubPath(rub));
  const dent = 1+(du/0.125)**2+((p-1.758)/0.102)**2;
  const crease = 1+(du/0.042)**2;
  z -= 4.0/(dent*dent)+2.6*4*rub*(1-rub)/(crease*crease);
  const eu = angleDelta(theta,2.77)/0.197, ev = (p-2.718)/0.091;
  const heel = 1+eu*eu+ev*ev;
  x -= 5.1/(heel*heel);
  y -= 3.1/(heel*heel);

  if (withSocket) {
    const su = socketU(theta,p), sv = (p-SOCKET_P)/SOCKET_V;
    if (su*su+sv*sv < 3.3) {
      const a = Math.atan2(sv,su), q = cupRadius(su,sv,a);
      // A recessed bed and steep inner wall lead into a low, rounded skin lip.
      const basin = -30.8*(1-smooth(0.42,1.01,q)) - 2.2*(1-smooth(0.10,0.59,q));
      const shoulder = smooth(0.80,1.015,q)*(1-smooth(1.055,1.39,q));
      const roll = 5.0+1.7*Math.cos(a-0.20)+0.84*Math.sin(3*a-0.72)+
        0.46*Math.sin(7*a-3*q);
      const d = basin+roll*shoulder;
      x += 0.958*d;
      y += 0.018*d;
      z += 0.286*d;
    }
  }

  const lu = angleDelta(theta,BLOSSOM_A)/0.144;
  const lv = (p-BLOSSOM_P)/0.105;
  const ld = lu*lu+lv*lv, cm = 1+ld;
  const lobes = 4.15*Math.sin(5*Math.atan2(lv,lu)+0.77)*
    smooth(0.14,0.59,ld)*(1-smooth(0.78,4.0,ld));
  const pu = angleDelta(theta,3.027)/0.175, pv = (p-1.857)/0.061;
  const upperTip = 1+pu*pu+pv*pv;
  const qu = angleDelta(theta,2.873)/0.180, qv = (p-1.924)/0.099;
  const shoulder = 1+qu*qu+qv*qv;
  x -= 6.2/(cm*cm)+lobes+10.2/(upperTip*upperTip)+5.7/(shoulder*shoulder);
  z += (lobes+3.3/(cm*cm)+2.5/(shoulder*shoulder))*0.37;
  const pit = 1+((p-1.991)/0.041)**2+(angleDelta(theta,BLOSSOM_A-0.015)/0.070)**2;
  x += 4.8/(pit*pit);

  return [x*UNIT,y*UNIT,z*UNIT];
}

function indexedGeometry(THREE, xyz, uv, faces) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

function smoothSeam(THREE, geo, sides, first, last) {
  const n = geo.getAttribute("normal");
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i=first;i<=last;i++) {
    const k = i*(sides+1);
    a.fromBufferAttribute(n,k);
    b.fromBufferAttribute(n,k+sides);
    a.add(b).normalize();
    n.setXYZ(k,a.x,a.y,a.z);
    n.setXYZ(k+sides,a.x,a.y,a.z);
  }
  n.needsUpdate = true;
}

function refinedAngles(count, end, center, range) {
  const values = [];
  for (let i=0;i<count;i++) {
    values.push(end*i/count);
    const mid = end*(i+0.5)/count;
    if (Math.abs(mid-center)<range) values.push(mid);
  }
  values.push(end);
  return values;
}

function fruitGeometry(THREE, profile) {
  const longitude=refinedAngles(256,TAU,SOCKET_A,0.207);
  const latitude=refinedAngles(192,PI,SOCKET_P,0.206);
  const sides=longitude.length-1, rows=latitude.length-1, xyz=[], uv=[], faces=[];
  for (let i=0;i<=rows;i++) {
    const p=latitude[i], e=profile(p);
    for (let j=0;j<=sides;j++) {
      const t=j===sides ? 0 : longitude[j];
      const a=skinPoint(t,p,e);
      xyz.push(a[0],a[1],a[2]);
      uv.push(longitude[j]/TAU,p/PI);
      if (j===sides || i===rows) continue;
      const k=i*(sides+1)+j, b=k+sides+1;
      if (i>0) faces.push(k,k+1,b);
      if (i<rows-1) faces.push(k+1,b+1,b);
    }
  }
  const bottom=rows*(sides+1);
  for (let j=1;j<=sides;j++) {
    for (let c=0;c<3;c++) {
      xyz[j*3+c]=xyz[c];
      xyz[(bottom+j)*3+c]=xyz[bottom*3+c];
    }
  }
  const g=indexedGeometry(THREE,xyz,uv,faces);
  smoothSeam(THREE,g,sides,1,rows-1);
  const n=g.getAttribute("normal");
  for (let j=0;j<=sides;j++) {
    n.setXYZ(j,0,1,0);
    n.setXYZ(bottom+j,0,-1,0);
  }
  return g;
}

function skinMaps(THREE) {
  const small=256, size=512;
  const layer=new Uint8ClampedArray(small*small*4);
  const finish=new Uint8ClampedArray(small*small);
  const rgb=new Uint8ClampedArray(size*size*4);
  const surface=new Uint8ClampedArray(size*size*4);
  const cos=new Float32Array(small), sin=new Float32Array(small);
  for (let i=0;i<small;i++) {
    const t=TAU*(i+0.5)/small;
    cos[i]=Math.cos(t);
    sin[i]=Math.sin(t);
  }

  for (let j=0;j<small;j++) {
    const p=PI*(j+0.5)/small, r=Math.sin(p), y=Math.cos(p);
    const upper=smooth(-0.15,0.92,y);
    const under=smooth(0.25,0.98,-y);
    const contrast=0.91-0.09*upper;
    for (let i=0;i<small;i++) {
      const x=r*cos[i], z=r*sin[i];
      const field=noise(3.35*x+8.1,3.8*y+11.7,3.46*z+9.3);
      const clouds=noise(7.7*x+29+0.94*field,8.4*y-3,8.25*z+14);
      const flow=noise(13*x-6,13*y+8,13*z+clouds);
      const mottle=noise(x*22+1.79*flow,y*23+6+1.13*clouds,z*21+3+1.25*flow);
      const dapple=noise(x*42+1.97*mottle,y*40+4+1.24*flow,z*42+21);
      const rind=noise(x*67+14,y*63+3+1.7*dapple,z*64+8+flow);
      const grain=noise(x*102+18,y*105+5,z*99+1);
      const tissue=noise(36*x+0.97*flow+3,28*y+4+9*x*z,36*z+12+0.92*mottle);

      const region=smooth(0.28,0.76,0.71*field+0.29*clouds);
      const wash=smooth(0.28,0.74,clouds*0.64+field*0.36);
      const pools=smooth(0.47,0.78,mottle*0.55+flow*0.24+clouds*0.21)*(0.44+0.70*region);
      const cells=smooth(0.50,0.79,mottle*0.19+dapple*0.63+rind*0.18)*
        (0.44+0.77*smooth(0.26,0.73,clouds));
      const golden=smooth(0.582,0.85,dapple*0.46+rind*0.46+mottle*0.08)*(0.49+0.67*region);
      const wax=smooth(0.47,0.76,(1-mottle)*0.19+rind*0.43+flow*0.38);
      const pale=smooth(0.45,0.75,(1-clouds)*0.24+flow*0.22+(1-dapple)*0.33+rind*0.21);
      const ivory=smooth(0.29,0.75,(1-field)*0.60+0.4*(1-flow));
      const bloom=smooth(0.48,0.82,tissue*0.78+(1-mottle)*0.22)*
        (0.38+0.61*smooth(0.29,0.70,flow));

      const k=j*small+i, l=k*4;
      layer[l]=254.0+0.9*upper-2.2*under+(field-0.5)-wash-
        contrast*(3.0*pools+2.2*cells+5.0*golden)+2.2*wax+1.8*pale+1.4*bloom+(grain-0.5)*2.1;
      layer[l+1]=239.2+4.4*upper-3.4*under-3.4*wash-
        contrast*(13.2*pools+12.5*cells+16.5*golden)+8.7*wax+6.9*pale+2.6*ivory+6.4*bloom+(grain-0.5)*2.5;
      layer[l+2]=170.1+17.5*upper-9.0*under-8.6*wash-
        contrast*(41*pools+37*cells+49*golden)+30*wax+25*pale+9.4*ivory+25*bloom+(grain-0.5)*4.0;
      layer[l+3]=130+8*(clouds-0.5)+15*(mottle-0.5)+18*(dapple-0.5)+
        19*(rind-0.5)+8*(grain-0.5)+10*wax+7*bloom-13*cells-9*golden;
      finish[k]=132+12*(flow-0.5)+13*(rind-0.5)+20*pools+15*cells+16*golden-21*wax-7*bloom;
    }
  }

  for (let j=0;j<size;j++) {
    const fy=j*0.5-0.25, jy=Math.floor(fy), wy=fy-jy;
    const row0=clamp(jy,0,small-1)*small, row1=clamp(jy+1,0,small-1)*small;
    const fade=Math.min(1,Math.sin(PI*(j+0.5)/size)*12);
    for (let i=0;i<size;i++) {
      const fx=i*0.5-0.25, ix=Math.floor(fx), wx=fx-ix;
      const l=(ix+small)%small, r=(ix+1)%small;
      const aa=row0+l, bb=row0+r, cc=row1+l, dd=row1+r;
      const a=aa*4, b=bb*4, c=cc*4, d=dd*4;
      const k=(j*size+i)*4, grit=(lattice(i,j,77)-0.5)*fade;
      for (let ch=0;ch<4;ch++) {
        const val=mix(mix(layer[a+ch],layer[b+ch],wx),mix(layer[c+ch],layer[d+ch],wx),wy);
        if (ch<3) rgb[k+ch]=val+grit*(ch===2 ? 3.5 : 1.75);
        else surface[k]=val+4.1*grit;
      }
      surface[k+1]=mix(mix(finish[aa],finish[bb],wx),mix(finish[cc],finish[dd],wx),wy)+2*grit;
      rgb[k+3]=surface[k+3]=255;
    }
  }

  function deposit(k,tone,strength,depth,matte) {
    rgb[k]=mix(rgb[k],tone[0],strength);
    rgb[k+1]=mix(rgb[k+1],tone[1],strength);
    rgb[k+2]=mix(rgb[k+2],tone[2],strength);
    surface[k]+=depth;
    surface[k+1]+=matte;
  }

  function mark(u,v,rx,ry,angle,tone,opacity,depth,seed,hardness,matte) {
    const cx=u*size-0.5, cy=v*size-0.5, cs=Math.cos(angle), sn=Math.sin(angle);
    const adj=Math.max(0.25,Math.sin(v*PI));
    const mx=Math.sqrt(rx*rx*cs*cs+ry*ry*sn*sn)/adj*1.45;
    const my=Math.sqrt(rx*rx*sn*sn+ry*ry*cs*cs)*1.45;
    for (let j=Math.max(0,Math.floor(cy-my));j<=Math.min(size-1,Math.ceil(cy+my));j++) {
      for (let i=Math.floor(cx-mx);i<=Math.ceil(cx+mx);i++) {
        const x=(i-cx)*adj, y=j-cy;
        const a=(x*cs+y*sn)/rx, b=(-x*sn+y*cs)/ry;
        if (a*a+b*b>1.82) continue;
        const curl=noise(a*2.15+seed,b*1.9+2,seed*0.27)-0.5;
        const edge=noise(a*4.3-7,b*4.05+seed,9.1)-0.5;
        const warp=a+0.33*curl+0.13*b*b;
        const q=warp*warp+b*b+0.38*curl+0.20*edge;
        if (q>=1) continue;
        const fall=1-smooth(hardness,1,q);
        const k=(j*size+(i+size)%size)*4;
        deposit(k,tone,opacity*fall*clamp(0.94+0.22*edge,0,1),depth*fall,matte*fall);
      }
    }
  }

  function distribution(u,v) {
    const a=u*TAU, b=v*PI, r=Math.sin(b);
    return noise(5.2*r*Math.cos(a)+14,5.6*Math.cos(b)+3,5.1*r*Math.sin(a)+8);
  }

  const next=sequence(578109);
  for (let i=0;i<1640;i++) {
    const u=next(), v=Math.acos(1-2*next())/PI;
    const q=next(), m=next(), tilt=PI*(next()-0.5);
    const l=next(), strength=next(), seed=next()*19;
    const area=distribution(u,v);
    if (next()>0.33+0.58*smooth(0.23,0.75,area)) continue;
    const color=l<0.44 ? [255,251,226] : (l<0.86 ? [250,231,141] : [243,220,112]);
    const width=0.56+2.45*q*q, length=0.73+3.9*m*m;
    const opacity=(0.16+0.49*strength)*(0.65+0.56*area)*(l<0.44 ? 0.96 : 0.83);
    mark(u,v,width,length,tilt,color,opacity,l<0.44 ? 8.6 : -8.5,seed,0.14,l<0.44 ? -11 : 12);
  }
  for (let i=0;i<70;i++) {
    const u=next(), v=Math.acos(1-2*next())/PI, q=next(), angle=TAU*next();
    const w=0.37+0.73*q, h=0.55+1.23*q;
    mark(u,v,w*2.65,h*2.15,angle,[222,189,98],0.13+0.17*q,-4,i,0,9);
    mark(u,v,w,h,angle,q>0.88?[110,74,32]:[168,135,65],
      0.18+0.56*q,-9,i+5,0.29,17);
  }

  const pores=sequence(180391);
  for (let i=0;i<1510;i++) {
    const u=pores(), v=Math.acos(1-2*pores())/PI, q=pores();
    const x=0.32+q*0.86, y=0.47+pores()*1.08, a=pores()*TAU;
    const gold=pores()>0.40, seed=31+pores()*20;
    const area=distribution(u+0.085,v);
    if (pores()>0.53+0.46*area) continue;
    mark(u,v,x,y,a,gold?[234,205,105]:[255,251,223],
      (gold ? 0.12 : 0.20)+0.30*q,gold ? -5.0 : 4.8,seed,0.21,gold ? 7 : -6);
  }

  // The dark rim lies on the inside wall, below the unbroken pale skin lip.
  const ci=SOCKET_A/TAU*size-0.5, cj=SOCKET_P/PI*size-0.5;
  for (let j=Math.floor(cj-37);j<=Math.ceil(cj+37);j++) {
    const p=(j+0.5)/size*PI, v=(p-SOCKET_P)/SOCKET_V;
    for (let i=Math.floor(ci-22);i<=Math.ceil(ci+22);i++) {
      const u=socketU((i+0.5)/size*TAU,p);
      if (u*u+v*v>3.1) continue;
      const a=Math.atan2(v,u), q=cupRadius(u,v,a);
      const chaff=noise(8.4*u+16,9.6*v+1,12.4);
      const cork=noise(4.05*u+4,5.5*v+8,7.3);
      const strands=noise(11*Math.cos(a)+3,11*Math.sin(a)-4,2.1*q+7);
      const edge=q+(0.102*(chaff-0.5)+0.071*(cork-0.5))*smooth(0.23,0.63,q);
      const roll=smooth(0.87,1.01,q)*(1-smooth(1.08,1.34,q));
      const scuff=roll*(0.12+0.19*smooth(0.29,0.72,chaff))*(0.81+0.19*Math.cos(a-0.13));
      const wall=(1-smooth(0.71,1.02,edge))*(0.42+0.30*cork);
      const bed=(1-smooth(0.45,0.74,edge))*(0.74+0.19*chaff);
      const rim=smooth(0.49,0.63,edge)*(1-smooth(0.79,0.955,edge))*
        (0.79+0.18*smooth(0.28,0.71,strands));
      const ribs=smooth(0.57,0.85,strands)*smooth(0.49,0.63,q)*(1-smooth(0.78,0.91,q));
      const k=(j*size+(i+size)%size)*4;
      deposit(k,[255,246,209],scuff,5*roll,-4*roll);
      deposit(k,[188+21*cork,159+22*cork,91+20*cork],wall,-6*wall,15*wall);
      deposit(k,[91+39*cork,63+31*cork,31+22*cork],bed,-12*bed,31*bed);
      deposit(k,[53+30*cork,36+24*cork,21+17*cork],rim,-10*rim,21*rim);
      deposit(k,[208,174,108],ribs*(0.07+0.17*chaff),7*ribs,3*ribs);
    }
  }

  const bi=BLOSSOM_A/TAU*size-0.5, bj=BLOSSOM_P/PI*size-0.5;
  for (let j=Math.floor(bj-24);j<=Math.ceil(bj+24);j++) {
    const v=((j+0.5)/size*PI-BLOSSOM_P)/0.103;
    for (let i=Math.floor(bi-17);i<=Math.ceil(bi+17);i++) {
      const u=angleDelta((i+0.5)/size*TAU,BLOSSOM_A)/0.146;
      const r=Math.sqrt(u*u+v*v);
      if (r>1.40) continue;
      const a=Math.atan2(v,u), n=noise(5.4*u+61,6.1*v+7,2.7);
      const d=noise(10.3*u-3,12.2*v+1,4.1);
      const edge=r+smooth(0.06,0.31,r)*(0.25*(n-0.5)+0.117*Math.sin(5*a+0.77));
      const stain=(1-smooth(0.26,1.18,edge))*(0.28+0.36*n);
      const cork=(1-smooth(0.17,0.69,edge+0.16*Math.sin(4*a)))*smooth(0.33,0.67,d);
      const fissure=(1-smooth(0.14,0.45,edge))*(0.64+0.16*d);
      const folds=smooth(0.39,0.94,Math.sin(5*a+0.77))*
        smooth(0.25,0.44,r)*(1-smooth(0.49,0.79,r))*smooth(0.29,0.63,n);
      const k=(j*size+(i+size)%size)*4;
      deposit(k,[223,185,75],stain,-3*stain,19*stain);
      deposit(k,[111,78,35],0.78*cork,-10*cork,18*cork);
      deposit(k,[72,48,25],fissure,-14*fissure,21*fissure);
      deposit(k,[133,97,46],0.42*folds,-6*folds,9*folds);
    }
  }

  const lenticels=[
    [0.1898,0.6228,1.35,1.73,-0.52], [0.383,0.324,0.86,1.51,0.2],
    [0.327,0.525,0.61,0.98,0.1], [0.185,0.414,0.48,0.80,0.5],
    [0.092,0.406,0.83,1.29,-0.6], [0.095,0.419,0.62,0.99,-0.4],
    [0.096,0.434,0.70,1.00,0.6], [0.096,0.451,0.54,0.89,0.3],
    [0.476,0.553,0.66,1.73,0.6], [0.480,0.700,0.73,2.00,-0.4],
    [0.374,0.848,0.91,1.52,-0.4], [0.111,0.681,0.70,0.93,-0.2],
    [0.142,0.776,0.53,0.85,-0.2], [0.219,0.432,0.43,0.75,0.8],
    [0.161,0.708,0.47,0.76,0.9]
  ];
  for (let i=0;i<lenticels.length;i++) {
    const d=lenticels[i];
    mark(d[0],d[1],d[2]*2.7,d[3]*2.23,d[4],[223,185,89],i===0?0.48:0.35,-4,i+70,0.05,10);
    mark(d[0],d[1],d[2],d[3],d[4],i===0?[113,69,29]:[110,78,37],0.92,-13,i+20,0.30,23);
  }
  mark(0.1909,0.6217,0.65,0.56,-0.4,[250,224,145],0.38,4,43.2,0.12,-4);
  mark(0.480,0.627,1.85,4.55,-0.21,[204,176,81],0.59,-12,82.4,0.30,16);
  mark(0.479,0.636,1.13,2.55,-0.40,[102,73,33],0.89,-13,88.4,0.24,21);
  mark(0.482,0.591,2.32,4.2,0.47,[237,213,81],0.43,5,8.4,0.04,11);
  mark(0.481,0.707,0.83,2.64,-0.29,[115,81,39],0.77,-10,5.1,0.17,15);
  mark(0.456,0.862,2.1,3.0,0.46,[229,192,87],0.33,-4,18,0.03,9);
  mark(0.458,0.863,0.84,1.78,0.36,[112,77,39],0.83,-8,14,0.25,13);

  mark(0.234,0.559,5.8,12.2,0.74,[243,223,133],0.32,-8,24.4,0.04,8);
  mark(0.215,0.580,2.0,4.1,0.64,[237,215,114],0.29,-5,27.1,0.02,6);
  mark(0.253,0.524,6.0,10.6,0.70,[255,249,215],0.22,4,36.4,0.03,-6);
  mark(0.331,0.640,3.5,6.8,-0.14,[255,252,226],0.25,6,36.2,0.04,-7);
  for (let j=265;j<306;j++) {
    const v=(j+0.5)/size, t=clamp((v-0.518)/0.078,0,1);
    const arc=rubPath(t), taper=4*t*(1-t);
    for (let i=100;i<139;i++) {
      const u=(i+0.5)/size;
      const fiber=noise(i*0.50,j*0.43,83)-0.5, d=(u-arc)*size+0.9*fiber;
      const width=0.53+3.55*taper+0.50*fiber;
      const stain=(1-smooth(0.20,1.21,Math.abs(d)/width))*taper;
      const edge=(1-smooth(0.12,1.07,Math.abs(d-width*0.98)))*taper;
      const k=(j*size+i)*4;
      if (stain>0) deposit(k,[240,220,112],0.66*stain*(0.91+0.28*fiber),-12*stain,10*stain);
      if (edge>0) deposit(k,[255,249,215],0.43*edge,6*edge,-5*edge);
    }
  }

  function hairline(v0,v1,u0,u1,bend,seed,opacity) {
    for (let j=Math.floor(v0*size);j<=Math.floor(v1*size);j++) {
      const t=clamp(((j+0.5)/size-v0)/(v1-v0),0,1);
      const soft=smooth(0.0,0.105,t)*(1-smooth(0.85,1.0,t));
      const jitter=noise(23*t+seed,8.2,3.6);
      const center=(mix(u0,u1,t)+bend*t*(1-t))*size-0.5+0.80*(jitter-0.5);
      const breaks=smooth(0.29,0.65,noise(12.8*t+seed,13.4,9.7));
      const slits=0.28+0.56*breaks+0.16*smooth(0.48,0.75,jitter);
      const width=0.65+0.29*breaks;
      for (let i=Math.floor(center-3);i<=Math.ceil(center+3);i++) {
        const d=i-center;
        const halo=(1-smooth(0.05,2.7,Math.abs(d)))*soft;
        const core=(1-smooth(0.09,width,Math.abs(d)))*soft*slits;
        const rim=(1-smooth(0.12,0.98,Math.abs(d-1.03)))*soft;
        const k=(j*size+i)*4;
        deposit(k,[211,183,103],opacity*0.29*halo,-4*halo,7*halo);
        deposit(k,[103,81,40],opacity*core,-16*core,13*core);
        deposit(k,[255,247,205],0.18*opacity*rim,4*rim,-2*rim);
      }
    }
  }
  hairline(0.605,0.660,0.0866,0.1093,0.0084,6.9,0.87);
  hairline(0.676,0.699,0.1105,0.1240,0.0028,15.2,0.46);
  mark(0.089,0.612,0.54,1.45,0.57,[118,91,46],0.64,-9,5.8,0.20,11);
  mark(0.1015,0.6441,0.61,1.76,0.78,[113,89,45],0.70,-10,4.8,0.17,13);

  return [texture(THREE,rgb,size,size,true,true),texture(THREE,surface,size,size,false,true)];
}

function barkMaps(THREE) {
  const w=256, h=128;
  const rgb=new Uint8ClampedArray(w*h*4), bump=new Uint8ClampedArray(w*h*4);
  const pits=[
    [0.263,0.573,0.020,0.044,0.82], [0.303,0.693,0.015,0.035,0.74],
    [0.208,0.408,0.016,0.046,0.60], [0.173,0.796,0.011,0.027,0.55],
    [0.371,0.521,0.016,0.050,0.53], [0.809,0.635,0.018,0.046,0.60],
    [0.579,0.748,0.020,0.043,0.65]
  ];
  for (let j=0;j<h;j++) {
    const v=(j+0.5)/h;
    for (let i=0;i<w;i++) {
      const tu=(i+0.5)/w, a=TAU*tu, x=Math.cos(a), y=Math.sin(a);
      const swirl=0.066*Math.sin(7*v+3*a)+0.036*Math.sin(15*v-5*a);
      const gx=Math.cos(a+swirl), gy=Math.sin(a+swirl);
      const plates=noise(x*5.8+8,y*5.8+4,v*6.8+3);
      const fiber=noise(gx*20+1,gy*20+5,v*5.3+7);
      const fineFiber=noise(gx*46+9,gy*46+2,v*10.8+3);
      const grain=noise(x*16+2,y*16+5,v*30+6);
      const fleck=noise(gx*38-2,gy*38+25,v*58+14);
      const knots=noise(x*12+4,y*12+11,v*11+19);
      const cracks=(1-smooth(0.16,0.36,fiber))*smooth(0.24,0.60,grain);
      const fine=(1-smooth(0.14,0.33,fineFiber))*smooth(0.25,0.65,plates);
      const pocks=(1-smooth(0.18,0.42,fleck))*smooth(0.31,0.68,knots+0.2*(grain-0.5));
      const fibers=smooth(0.54,0.87,fineFiber)*smooth(0.25,0.69,fiber);
      const russet=smooth(0.29,0.73,plates*0.76+knots*0.24);
      const chipped=smooth(0.53,0.81,knots*0.55+grain*0.45);
      const band=smooth(0.04,0.30,v);
      const rim=smooth(0.907,0.999,v+(grain-0.5)*0.044);
      const rootStain=1-smooth(0.11,0.37,v+(plates-0.5)*0.12);
      const knotPore=(1-smooth(0.16,0.34,knots))*smooth(0.38,0.60,grain);
      let occlusion=0, scales=0;
      for (let m=0;m<pits.length;m++) {
        const d=pits[m], py=(v-d[1])/d[3];
        if (Math.abs(py)>1.43) continue;
        const px=(tu-d[0]-0.004*py+0.002*(grain-0.5))/d[2];
        const q=px*px+py*py+0.24*(fleck-0.5);
        occlusion+=d[4]*(1-smooth(0.09,0.89,q));
        scales+=d[4]*smooth(0.46,0.83,q)*(1-smooth(0.92,1.50,q))*smooth(-0.23,0.62,px);
      }
      const value=33*(plates-0.5)+13*(fiber-0.5)+26*(grain-0.5)+
        10*(lattice(i,j,87)-0.5)-39*cracks-23*fine-82*pocks+16*fibers-
        46*knotPore-63*occlusion+26*scales;
      const k=(j*w+i)*4;
      rgb[k]=92+17*band+21*russet+16*chipped+11*rim+value-26*rootStain;
      rgb[k+1]=65+12*band+17*russet+13*chipped+11*rim+value*0.84-20*rootStain;
      rgb[k+2]=37+7*band+9*russet+9*chipped+16*rim+value*0.68-12*rootStain;
      rgb[k+3]=255;
      bump[k]=127+35*(fiber-0.5)+23*(fineFiber-0.5)+27*(grain-0.5)-
        32*cracks-42*pocks+16*fibers+9*chipped-23*knotPore-45*occlusion+18*scales;
      bump[k+1]=211+23*pocks+20*cracks-14*fibers+16*(plates-0.5)+14*chipped+15*occlusion;
      bump[k+3]=255;
    }
  }
  return [texture(THREE,rgb,w,h,true,true),texture(THREE,bump,w,h,false,true)];
}

function cutMaps(THREE) {
  const w=128, rgb=new Uint8ClampedArray(w*w*4), relief=new Uint8ClampedArray(w*w*4);
  for (let j=0;j<w;j++) {
    for (let i=0;i<w;i++) {
      const x=2*(i+0.5)/w-1, y=2*(j+0.5)/w-1;
      const xx=x+0.12, yy=y-0.076;
      const r=Math.sqrt(x*x+y*y), dr=Math.sqrt(xx*xx+yy*yy);
      const a=Math.atan2(yy,xx), angle=Math.atan2(y,x);
      const fiber=noise(x*38+4,y*38+9,8.2);
      const fine=noise(x*8+23,y*8+18,5.1);
      const wide=noise(x*3.6+8,y*3.6+2,0.9);
      const radial=noise(20*Math.cos(a)+4,20*Math.sin(a)-5,dr*4+10);
      const phase=4.83*dr+0.23*Math.sin(3*a)*dr+0.19*(fine-0.5)+
        0.084*Math.sin(a)+0.12*(wide-0.5);
      const ring=0.5+0.5*Math.sin(TAU*phase);
      const crest=0.5+0.5*Math.sin(TAU*(phase+0.29));
      const fineRing=0.5+0.5*Math.sin(TAU*(phase*1.98+wide*0.21));
      const arcs=smooth(0.59,0.946,ring)*mix(0.53,1.10,fine);
      const threads=smooth(0.7,0.98,fineRing)*smooth(0.15,0.66,wide);
      const fibers=smooth(0.61,0.96,crest)*smooth(0.26,0.67,radial);
      const rr=r+(fine-0.5)*0.069+0.017*Math.sin(7*angle);
      const outer=smooth(0.78,0.91,rr);
      const rim=smooth(0.885,0.935,rr)*(1-0.79*smooth(0.950,1.013,rr));
      const edgeGroove=smooth(0.910,0.943,rr)*(1-smooth(0.956,0.981,rr));
      const split=1-smooth(0.007,0.053,Math.abs(angleDelta(angle,-1.03+0.13*fine)));
      const split2=1-smooth(0.009,0.057,Math.abs(angleDelta(angle,1.85+0.12*fine)));
      const crack=split*smooth(0.25,0.49,r)*(1-smooth(0.92,1.011,r))+
        split2*smooth(0.56,0.82,r)*0.84;
      const pith=(1-smooth(0.048,0.171,dr))*(0.47+0.34*fine);
      const dark=61*arcs+12*threads+63*crack+47*pith+34*edgeGroove;
      const mult=(fiber-0.5)*30+(wide-0.5)*25+(fine-0.5)*14+(radial-0.5)*16;
      const k=(j*w+i)*4;
      rgb[k]=144+mult-dark-36*outer+41*rim+27*fibers;
      rgb[k+1]=109+mult*0.87-dark*0.84-28*outer+34*rim+22*fibers;
      rgb[k+2]=81+mult*0.74-dark*0.66-18*outer+25*rim+16*fibers;
      rgb[k+3]=255;
      relief[k]=132+24*(fiber-0.5)-41*arcs-13*threads-49*crack-20*pith+24*rim+11*fibers;
      relief[k+1]=221+17*arcs-17*rim+11*(fiber-0.5)-10*fibers;
      relief[k+3]=255;
    }
  }
  return [texture(THREE,rgb,w,w,true,false),texture(THREE,relief,w,w,false,false)];
}

function addStem(THREE, root, profile) {
  const p=skinPoint(STEM_A,STEM_P,profile(STEM_P),false);
  const axis=new THREE.Vector3(0.818,0.406,0.407).normalize();
  const origin=new THREE.Vector3(p[0],p[1],p[2])
    .addScaledVector(new THREE.Vector3(0.958,0.018,0.286),-28.5*UNIT)
    .addScaledVector(axis,-4.7*UNIT);
  const a=new THREE.Vector3(0,1,0);
  a.addScaledVector(axis,-a.dot(axis)).normalize();
  const b=new THREE.Vector3().crossVectors(axis,a).normalize();
  const n=96, tipRadius=24.8, buried=-0.105;
  const stations=[
    [buried,27.0], [0,27.8], [0.060,29.4], [0.126,29.3], [0.203,27.6], [0.279,25.8],
    [0.370,24.0], [0.462,23.2], [0.556,23.1], [0.649,23.3], [0.746,23.9],
    [0.830,24.6], [0.900,25.5], [0.946,25.9], [0.975,25.8], [0.991,25.3], [1,tipRadius]
  ];
  function woodPoint(t,rad,phi,cut) {
    const end=smooth(0.69,1,t);
    const nick0=1-smooth(0.019,0.123,Math.abs(angleDelta(phi,1.94)));
    const nick1=1-smooth(0.028,0.143,Math.abs(angleDelta(phi,-0.96)));
    const radNoise=1+0.029*Math.sin(7*phi+0.8*t)+0.023*Math.sin(13*phi-1.8*t)+
      0.012*Math.sin(29*phi+t)+0.039*Math.sin(3*phi+2.1*t)-
      end*(0.038*nick0+0.027*nick1);
    const x=Math.cos(phi), y=Math.sin(phi), f=rad/tipRadius;
    const length=103.0*t+end*f*(1.16*x-4.98*y+0.88*Math.sin(9*phi)+
      0.56*Math.sin(17*phi)-1.20*nick0-0.69*nick1);
    const da=-3.6*Math.sin(t*PI)+3.3*t*t+rad*radNoise*x;
    const db=-2.8*Math.sin(t*PI*0.80)+2.0*t*t+0.922*rad*radNoise*y;
    return origin.clone().addScaledVector(axis,(length+cut)*UNIT)
      .addScaledVector(a,da*UNIT).addScaledVector(b,db*UNIT);
  }

  const xyz=[], uv=[], faces=[];
  for (let j=0;j<stations.length;j++) {
    const t=stations[j][0], r=stations[j][1];
    for (let i=0;i<=n;i++) {
      const phi=i===n ? 0 : TAU*i/n, pt=woodPoint(t,r,phi,0);
      xyz.push(pt.x,pt.y,pt.z);
      uv.push(i/n,Math.max(0,t));
      if (j<stations.length-1 && i<n) {
        const k=j*(n+1)+i, s=k+n+1;
        faces.push(k,k+1,s,k+1,s+1,s);
      }
    }
  }
  const base=woodPoint(buried,0,0,-0.55);
  const baseIndex=xyz.length/3;
  xyz.push(base.x,base.y,base.z);
  uv.push(0.5,0);
  for (let i=0;i<n;i++) faces.push(baseIndex,i+1,i);
  const side=indexedGeometry(THREE,xyz,uv,faces);
  smoothSeam(THREE,side,n,0,stations.length-1);
  const bark=barkMaps(THREE);
  root.add(new THREE.Mesh(side,new THREE.MeshStandardMaterial({
    map:bark[0],bumpMap:bark[1],roughnessMap:bark[1],
    bumpScale:0.00265,roughness:1,metalness:0
  })));

  const center=woodPoint(1,0,0,-1.08);
  const tip=[center.x,center.y,center.z], tipUV=[0.5,0.5], tipFaces=[];
  const radial=[0.12,0.25,0.39,0.55,0.70,0.83,0.925,1];
  for (let j=0;j<radial.length;j++) {
    const r=radial[j];
    for (let i=0;i<n;i++) {
      const phi=TAU*i/n;
      const offset=(1-r)*(-1.08+0.78*Math.cos(3*phi+4*r)*r)+
        0.57*Math.sin(10*phi+25*r)*r*(1-r);
      const pt=woodPoint(1,r*tipRadius,phi,offset);
      tip.push(pt.x,pt.y,pt.z);
      tipUV.push(0.5+0.488*r*Math.cos(phi),0.5+0.488*r*Math.sin(phi));
      const k=1+j*n+i, l=1+j*n+(i+1)%n;
      if (j===0) tipFaces.push(0,k,l);
      else tipFaces.push(k-n,k,l,k-n,l,l-n);
    }
  }
  const end=cutMaps(THREE);
  root.add(new THREE.Mesh(indexedGeometry(THREE,tip,tipUV,tipFaces),new THREE.MeshStandardMaterial({
    map:end[0],bumpMap:end[1],roughnessMap:end[1],
    bumpScale:0.00215,roughness:1,metalness:0
  })));
}

export default function generate(THREE) {
  const root=new THREE.Group();
  const profile=makeProfile(), maps=skinMaps(THREE);
  const rind=new THREE.MeshPhysicalMaterial({
    map:maps[0],
    emissive:0xffffff,
    emissiveMap:maps[0],
    emissiveIntensity:0.058,
    bumpMap:maps[1],
    bumpScale:0.0061,
    roughnessMap:maps[1],
    roughness:1,
    metalness:0,
    ior:1.43,
    specularIntensity:0.72,
    clearcoat:0.18,
    clearcoatRoughness:0.43
  });
  root.add(new THREE.Mesh(fruitGeometry(THREE,profile),rind));
  addStem(THREE,root,profile);
  root.rotation.y=0.014;
  return root;
}