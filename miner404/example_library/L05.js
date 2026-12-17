export default function generate(THREE) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const pi = Math.PI, tau = 2 * pi, rad = pi / 180;
  const sin = Math.sin, cos = Math.cos, hypot = Math.hypot;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const unit = x => clamp(x, 0, 1);
  function smooth(a, b, x) {
    const t = unit((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  let seed = 7249183;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function hash(x, y) {
    let h = Math.imul(x + 181, 374761393) + Math.imul(y + 29, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let u = x - ix, v = y - iy;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const a = hash(ix, iy), b = hash(ix, iy + 1);
    const c = a + (hash(ix + 1, iy) - a) * u;
    return c + (b + (hash(ix + 1, iy + 1) - b) * u - c) * v;
  }
  const image = (w, h) => ({ w, h, data: new Uint8Array(w * h * 4) });
  function pixel(im, x, y, r, g, b, a = 255) {
    const i = (y * im.w + x) * 4, d = im.data;
    d[i] = clamp(r, 0, 255);
    d[i + 1] = clamp(g, 0, 255);
    d[i + 2] = clamp(b, 0, 255);
    d[i + 3] = clamp(a, 0, 255);
  }
  function ink(im, x, y, c, k) {
    if (k <= 0 || x < 0 || y < 0 || x >= im.w || y >= im.h) return;
    const i = (y * im.w + x) * 4, d = im.data;
    k = Math.min(1, k);
    for (let j = 0; j < c.length; j++) d[i + j] += (c[j] - d[i + j]) * k;
  }
  function stroke(im, ax, ay, bx, by, hw, col, opacity = 1) {
    const dx = bx - ax, dy = by - ay, den = dx * dx + dy * dy || 1;
    const m = hw + .68;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - m));
    const x1 = Math.min(im.w - 1, Math.ceil(Math.max(ax, bx) + m));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by) - m));
    const y1 = Math.min(im.h - 1, Math.ceil(Math.max(ay, by) + m));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = unit(((x - ax) * dx + (y - ay) * dy) / den);
      const u = x - ax - t * dx, v = y - ay - t * dy;
      ink(im, x, y, col, unit(m - Math.sqrt(u * u + v * v)) * opacity);
    }
  }
  function ringInk(im, cx, cy, r, w, col, opacity = 1) {
    const m = w + .64, hi = (r + m) * (r + m), lo = Math.max(0, r - m) ** 2;
    for (let y = Math.floor(cy - r - m); y <= Math.ceil(cy + r + m); y++) {
      for (let x = Math.floor(cx - r - m); x <= Math.ceil(cx + r + m); x++) {
        const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (d2 >= lo && d2 <= hi) {
          ink(im, x, y, col, unit(m - Math.abs(Math.sqrt(d2) - r)) * opacity);
        }
      }
    }
  }
  function texture(im, srgb = true) {
    const t = new THREE.DataTexture(im.data, im.w, im.h, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  }

  const glyphs = {
    A:[[.04,0,.47,1,.54,1,.96,0],[.20,.38,.80,.38],[0,0,.23,0],[.77,0,1,0]],
    B:[[.08,0,.08,1,.60,1,.83,.94,.92,.82,.86,.66,.63,.54,.08,.54],
      [.59,.54,.86,.47,.97,.32,.94,.16,.76,.04,.57,0,.02,0],[0,1,.24,1]],
    C:[[.96,.82,.82,.97,.59,1,.33,.96,.15,.85,.05,.67,.04,.35,.15,.16,.31,.05,.57,0,.81,.05,.98,.20],
      [.96,.74,.98,1]],
    E:[[.98,.83,.98,1,.06,1,.06,0,.99,0,.99,.19],[.07,.52,.76,.52,.76,.65],[.76,.52,.76,.40]],
    I:[[.49,.02,.49,.98],[.08,1,.91,1],[.08,0,.91,0]],
    K:[[.10,0,.10,1],[.96,1,.11,.44],[.36,.62,.97,0],[0,1,.31,1],[0,0,.30,0],[.75,0,1,0],[.76,1,1,1]],
    L:[[.08,1,.08,0,.97,0,.99,.21],[0,1,.33,1]],
    M:[[.06,0,.06,1,.14,1,.48,.28,.88,1,.94,1,.94,0],[0,0,.24,0],[.78,0,1,0]],
    N:[[.08,0,.08,1,.14,1,.92,0,.92,1],[0,0,.29,0],[.73,1,1,1]],
    O:[[.30,.02,.67,0,.86,.09,.96,.28,.97,.68,.88,.88,.70,.99,.36,1,
      .16,.91,.05,.74,.04,.32,.12,.15,.30,.02]],
    P:[[.08,0,.08,1,.72,1,.91,.91,.97,.77,.91,.65,.73,.55,.09,.55],[0,0,.31,0]],
    R:[[.08,0,.08,1,.64,1,.86,.93,.95,.81,.92,.67,.73,.55,.08,.54],
      [.48,.54,.83,.15,.97,0],[.78,0,1,0],[0,0,.30,0]],
    U:[[.08,1,.08,.26,.16,.10,.34,0,.68,0,.87,.10,.94,.28,.94,1],[0,1,.29,1],[.72,1,1,1]],
    V:[[.03,1,.48,0,.53,0,.96,1],[0,1,.24,1],[.77,1,1,1]],
    X:[[.04,0,.95,1],[.05,1,.96,0],[0,1,.25,1],[.75,0,1,0]],
    '1':[[.19,.79,.55,1,.55,0],[.18,0,.89,0]],
    '2':[[0,.82,.22,1,.76,1,1,.82,.93,.62,.08,.13,0,0,1,0,1,.15]],
    '3':[[.04,.86,.25,.98,.69,1,.91,.92,.98,.79,.86,.64,.50,.53,.80,.45,.97,.30,.95,.17,.77,.03,.35,0,.13,.06,.03,.18]],
    '6':[[.90,.84,.77,.97,.48,1,.23,.90,.09,.68,.05,.40,.09,.17,.28,.03,.64,0,.86,.09,.96,.27,.92,.45,.73,.54,.37,.53,.07,.39]],
    '8':[[.24,.52,.04,.68,.08,.86,.31,1,.71,1,.94,.87,.95,.69,.75,.53,.24,.52,.02,.36,.04,.15,.29,0,.73,0,.98,.15,.98,.35,.75,.53]],
    '.':[[.45,0,.55,.045]],
    '/':[[.19,0,.81,1]]
  };
  function letter(im, ch, cx, cy, a, w, h, thick, color, opacity = 1, stamp = false) {
    const shapes = glyphs[ch];
    if (!shapes) return;
    const c = cos(a), s = sin(a);
    for (let i = 0; i < shapes.length; i++) {
      const p = shapes[i];
      for (let j = 0; j + 3 < p.length; j += 2) {
        const x = (p[j] - .5) * w, y = (p[j + 1] - .5) * h;
        const u = (p[j + 2] - .5) * w, v = (p[j + 3] - .5) * h;
        const vertical = Math.abs(v - y) / (Math.abs(u - x) + Math.abs(v - y) + .001);
        let pen = thick * (.67 + .49 * vertical);
        if (stamp) {
          if (ch === 'V' || ch === 'A') pen *= j < 2 && i === 0 ? 1.30 : .80;
          if ((ch === 'M' || ch === 'N') && vertical < .8 && i === 0) pen *= .89;
          if ((ch === 'O' || ch === 'C' || ch === 'U') && (u + x) > w * .48) pen *= .80;
          pen *= .93 + .14 * hash(i * 19 + j, ch.charCodeAt(0));
        }
        stroke(im, cx + c * x + s * y, cy - s * x + c * y,
          cx + c * u + s * v, cy - s * u + c * v, pen, color, opacity);
      }
    }
  }

  const inscriptions = [
    [-165,-159,'3'],[-157,-139,'BOB.'],[-138,-119,'IVI'],[-118,-106,'II'],
    [-104,-89,'IUE',1],[-88,-79,'II',1],[-52,-32,'LME'],[-28,-11,'AR6'],
    [0,27,'CIMLK'],[36,54,'IIVE'],[58,83,'UIIER',1],[85,104,'3IIIL'],
    [105,117.7,'RX'],[128,154,'VUIINIE']
  ];
  const bezel = image(512,512), bezelFinish = image(512,512), mid = 255.5;
  function wedge(a, c, full, fade) {
    return 1 - smooth(full, fade, Math.abs(a - c));
  }
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const px = (x-mid)/256, py = (y-mid)/256, r = hypot(px,py);
    if (r < .832 || r > .994) {
      pixel(bezel,x,y,191,163,108);
      pixel(bezelFinish,x,y,155,164,221);
      continue;
    }
    const a = Math.atan2(px,py)/rad;
    const c = noise(x*.037,y*.039), f = noise(x*.169,y*.177), g = hash(x,y)-.5;
    const brush = noise(a*.12,r*1820)-.5;
    let edge = -32;
    const arc = a + .68*(r-.915)*18 + .67*(c-.5);
    for (const [lo,hi,,cut] of inscriptions) {
      if (!cut && arc >= lo-.85 && arc <= hi+.85) {
        edge = Math.min(arc-lo,hi-arc) * 4.04;
        break;
      }
    }
    const wall = Math.min(edge,(r-.860)*256+1.9*(c-.5),(.972-r)*256+1.3*(f-.5));
    const panel = smooth(-.75,.65,wall+(f-.5)*1.30);
    const cutEdge = smooth(-1.75,-.42,wall) * (1-smooth(-.23,.85,wall));
    const foot = wedge(a+(c-.5)*4,-173,3.8,11)*smooth(.855,.890,r)*(1-smooth(.936,.974,r));
    const smear = wedge(Math.abs(a)+7*(c-.5),168,3,13)*smooth(.856,.897,r)*(1-smooth(.935,.978,r));
    const soot = wedge(a+(c-.5)*4,-72,8,28) * (.22+.78*smooth(.976,.859,r));
    const bx = (a-121.8+(r-.918)*20)/4.3, by = (r-.917)/.047;
    const burr = hypot(bx,by)+.22*(f-.49)+.11*sin(a*2.35+r*101);
    const chip = 1-smooth(.82,1.04,burr);
    const brokenEdge = smooth(.75,.93,burr)*(1-smooth(1.05,1.26,burr));
    const gouge = wedge(a+(f-.5),125.5,.20,1.02)*smooth(.860,.880,r)*(1-smooth(.946,.977,r));
    const oxid = smooth(151,178,Math.abs(a))*(14+21*c)+
      32*smear+foot*(30+27*f)+soot*24+gouge*31+22*smooth(.65,.94,(f+c)*.5);
    const sh = 15*brush+9*g+16*(f-.5)+26*(c-.5)-Math.max(0,.886-r)*352;
    const shine = 12*(1-smooth(.12,1.45,Math.abs(wall+1.6)));
    const br = 209+sh-oxid+shine, bg = 179+sh-oxid+shine, bb = 123+sh*.79-oxid*.76+shine;
    const slate = sh*.60-cutEdge*12-oxid*.13;
    const dint = brokenEdge*(80+20*f)*(1-chip);
    const flake = foot*smooth(.60,.83,f*.54+c*.46)*(.3+.70*noise(x*.11,y*.065+4));
    pixel(bezel,x,y,
      br+(52+slate-br)*panel+chip*(6+sh*.17)-dint+flake*94,
      bg+(53+slate-bg)*panel+chip*(7+sh*.17)-dint*.91+flake*91,
      bb+(57+slate-bb)*panel+chip*(9+sh*.17)-dint*.69+flake*85);
    pixel(bezelFinish,x,y,168-panel*50-cutEdge*24+g*8+brush*11-foot*23-brokenEdge*38+chip*15,
      145+70*panel+oxid*.48+(f-.45)*32+chip*25,222-panel*48-flake*42);
  }
  for (const [a,b,text,cut] of inscriptions) {
    const ht = text === 'CIMLK' ? 19.8 : text.length === 1 ? 15.9 : 18.7;
    const advances = [];
    let sum = 0;
    for (const ch of text) {
      const advance = ch === 'I' ? .64 : ch === '.' ? .42 : ch === 'M' ? 1.23 : ch === 'L' ? .93 : 1.06;
      advances.push(advance);
      sum += advance;
    }
    const space = (b-a-2.0)/sum;
    let cursor = a+1.0;
    for (let j=0; j<text.length; j++) {
      const ch=text[j], pitch=advances[j]*space;
      const ang = (cursor+.5*pitch+(rand()-.5)*.24)*rad;
      cursor+=pitch;
      const r=234.4+(rand()-.5)*1.24-(cut?.43:0), h=ht+(rand()-.5)*1.8;
      const x = mid+r*sin(ang), y = mid+r*cos(ang);
      const w = Math.min(ch === 'I' ? 5.85 : 12.9,pitch*(ch === 'I' ? 2.71 : 3.19)-.40);
      const n = (rand()-.5)*15-(Math.abs(a)>155?8:0), cant=ang+(rand()-.50)*.069;
      const dx=cos(ang), dy=sin(ang);
      if (cut) {
        letter(bezel,ch,x+.53*dx+.39*dy,y-.53*dy+.39*dx,cant,w,h,1.69,[237+n,207+n,151+n],.89,true);
        letter(bezel,ch,x-.13,y+.09,cant,w,h,1.37,[45+n,43+n,42+n],.98,true);
        letter(bezelFinish,ch,x,y,cant,w,h,1.47,[78,204,170],.92,true);
      } else {
        letter(bezel,ch,x+.60*dx-.16*dy,y-.60*dy-.16*dx,cant,w,h,1.55,[32,31,31],.88,true);
        letter(bezel,ch,x-.04,y+.06,cant,w,h,1.19,[219+n,187+n,124+n],.97,true);
        letter(bezel,ch,x-.30*dx+.33*dy,y+.30*dy+.33*dx,cant,w,h,.34,[239+n,207+n,145+n],.43,true);
        letter(bezelFinish,ch,x,y,cant,w,h,1.17,[170,166,210],.95,true);
      }
    }
  }
  function cutMark(angle,r,ht,w) {
    const a=angle*rad, s=sin(a), c=cos(a), x=mid+r*s, y=mid+r*c;
    stroke(bezel,x-c*.66-s*ht,y+s*.66-c*ht,x-c*.66+s*ht,y+s*.66+c*ht,w,[239,209,152],.82);
    stroke(bezel,x-s*ht,y-c*ht,x+s*ht,y+c*ht,w*.76,[52,48,42],.94);
    stroke(bezelFinish,x-s*ht,y-c*ht,x+s*ht,y+c*ht,w*.75,[79,199,179],.88);
  }
  cutMark(-5.65,233.5,4.7,1.52);
  cutMark(-64.5,232.3,2.95,1.27);
  for (let i=0;i<301;i++) {
    const a=rand()*tau, r=219+rand()*28, m=rand();
    const x=mid+r*sin(a), y=mid+r*cos(a), d=a+(rand()-.47)*1.45, len=1+m*m*14;
    const o=(r>225 && r<241 ? .51 : 1)*(.10+m*.28);
    stroke(bezel,x,y,x+cos(d)*len,y-sin(d)*len,.11+.14*m,i%3?[221,201,155]:[83,75,60],o);
  }
  for (let i=0;i<79;i++) {
    const a=(i<53?157+rand()*34:118+rand()*9)*rad, r=220+rand()*25;
    const x=mid+r*sin(a), y=mid+r*cos(a), len=1+rand()*8;
    stroke(bezel,x,y,x+len*.35,y+len,.16+rand()*.32,i%4?[211,198,168]:[64,56,46],.22+rand()*.38);
    stroke(bezelFinish,x,y,x+len*.35,y+len,.26,[82,194,179],.30);
  }
  for (const [angle, r, length, slant] of [[-172,.873,11,.42],[-178,.928,6,-.46],[124.9,.881,8,.27],[162,.940,9,-.15]]) {
    const a=angle*rad, x=mid+256*r*sin(a), y=mid+256*r*cos(a);
    const dx=length*sin(a+slant), dy=length*cos(a+slant);
    stroke(bezel,x+.76,y-.53,x+dx*.6+.56,y+dy*.6-.56,.41,[220,200,158],.61);
    stroke(bezel,x,y,x+dx*.6,y+dy*.6,.41,[73,62,47],.69);
    stroke(bezel,x+dx*.6,y+dy*.6,x+dx+.81,y+dy-.62,.32,[78,65,48],.62);
  }
  const bezelMap=texture(bezel), bezelFinishMap=texture(bezelFinish,false);

  const spikes = [
    [-1,.402,.024,0],[20,.783,.044,1],[49,.400,.028,0],
    [64,.647,.040,1],[90,.750,.034,0],[119,.531,.031,0],
    [144,.815,.055,2],[179,.602,.025,0],[209,.706,.046,1],
    [240,.458,.036,1],[273,.687,.036,0],[304,.650,.057,2],[329,.449,.029,0]
  ];
  const dialR=.840, dial=image(512,512), conv=256/dialR;
  function lane(x,y) {
    return unit(1-Math.abs(x-.12+.27*sin(y*5.2)+.18*y)*1.36);
  }
  for (let y=0;y<512;y++) for (let x=0;x<512;x++) {
    const px=(x-mid)/256, py=(y-mid)/256, r=hypot(px,py);
    const wx=x+24*sin(y*.017), wy=y-17*sin(x*.020);
    const n=noise(wx*.014,wy*.016), f=noise(wx*.040+19,wy*.045);
    const grain=(hash(x,y)-.5)*9, dust=noise(wx*.123,wy*.147+28);
    const cloud=smooth(.23,.82,n*.49+f*.34+dust*.17)*lane(px,py);
    const blue=cloud*(.56+.27*dust), m=(f-.5)*8+(dust-.5)*6;
    const lip=smooth(.85,1.03,r), warm=smooth(.29,.98,r)*(5+11*n)+8*(1-cloud);
    pixel(dial,x,y,28+warm+blue*7+grain+m*.52-lip*8,
      29+blue*33+warm*.39+grain+m*.72-lip*9,
      43+blue*55+warm*.49+grain+m-lip*12);
  }
  const dp = (x,y) => [mid+x*conv,mid+y*conv];
  function dLine(x,y,u,v,w,c,o=1) {
    stroke(dial,mid+x*conv,mid+y*conv,mid+u*conv,mid+v*conv,w*conv,c,o);
  }
  function polarLine(a,r1,r2,w,c,o=1) {
    const s=sin(a*rad), t=cos(a*rad);
    dLine(s*r1,t*r1,s*r2,t*r2,w,c,o);
  }
  seed=793043;
  for (let i=0;i<19900;i++) {
    const x=rand()*2-1,y=rand()*2-1,z=rand(),rc=rand(),chance=rand(),r2=x*x+y*y;
    if (r2>.966) continue;
    const en=lane(x,y)*noise(x*15+19,y*15+15);
    const density=.30+.73*en;
    if (chance>density*(1-.39*smooth(.68,.995,r2))) continue;
    const col=rc<.33?[70,156,217]:rc<.60?[106,187,228]:rc<.76?[159,214,242]:
      rc<.914?[221,237,247]:rc<.976?[216,181,125]:[244,216,163];
    const radius=z>.994?1.27:z>.926?.65:.09+z*.40;
    const op=.28+z*z*.71, sx=mid+x*252,sy=mid+y*252;
    if(z>.89) stroke(dial,sx,sy,sx,sy,radius+1.05,rc<.914?[76,149,209]:col,op*.25);
    stroke(dial,sx,sy,sx,sy,radius,col,op);
    if(z>.978 && rc<.914) stroke(dial,sx,sy,sx,sy,radius*.48,[234,247,254],.87);
  }
  const goldInk=[232,200,132], hairGold=[196,165,110], copper=[187,137,101];
  for (const [r,w,c,o] of [
    [.198,.0022,goldInk,.88],[.335,.0025,goldInk,.94],
    [.491,.0028,goldInk,.95],[.708,.0022,copper,.94],[.723,.0027,[211,158,111],.97],
    [.755,.0021,copper,.92],[.812,.0021,hairGold,.80],[.829,.0013,[144,119,81],.65]
  ]) ringInk(dial,mid,mid,r*conv,w*conv,c,o);
  for (let i=0;i<120;i++) {
    const major=i%10===0, med=i%5===0, wear=hash(i,311);
    polarLine(i*3+.07*(wear-.5),.810-(major?.048:med?.023:.010+.004*wear),.815,
      major?.0027:med?.0019:.0012,hairGold,major?.98:.62+.21*wear);
    if(i%3===0) polarLine(i*3,.723,.755,.00165,[196,151,108],.81);
  }
  for (const a of [-1,20,49,66,90,119,144,179,209,241,273,300,326]) {
    const strong=[-1,90,179,273,326].includes(a);
    polarLine(a,.094,a===49?.633:.805,strong?.00265:.00185,strong?goldInk:hairGold,strong?.99:.90);
  }
  function dialLabel(text,angle,r,h,w,color,opacity) {
    const pitch=(w*1.43)/(r*conv);
    for(let j=0;j<text.length;j++) {
      const a=angle*rad+(j-(text.length-1)/2)*pitch;
      const [x,y]=dp(r*sin(a),r*cos(a));
      letter(dial,text[j],x,y,a,w,h,h>10?.93:.67,color,opacity);
    }
  }
  for (const [s,a,r,h,w,o] of [
    ['O',179,.678,13.2,10.2,1],['III',281,.680,16,5.1,.98],
    ['R',298,.760,10,5,.86],['III',339,.775,10,4,.79],
    ['II',46,.770,9.5,4,.80],['N',61,.780,8,5,.74],
    ['P',87,.782,8,5,.77],['18',110,.780,7.8,4,.95],
    ['VI',124,.782,8,4,.80],['II',120,.731,8,4,.83],
    ['II',195,.796,7,3.7,.84],['P',206,.737,8.5,5,.88]
  ]) dialLabel(s,a,r,h,w,o>=.82?goldInk:hairGold,o);
  function symbol(a,r,type) {
    const s=sin(a*rad), c=cos(a*rad), [x,y]=dp(r*s,r*c);
    const paths=type===0?[[-6,-6,-6,6,6,6,6,-6,-6,-6],[-10,7,10,7],[0,-9,0,-13]]:
      type===1?[[-9,6,9,6],[0,6,0,-4],[-6,-4,6,-4],[0,-4,0,-10],[-5,12,0,6,6,12]]:
      [[-4,-6,0,1,-7,7],[0,1,6,7],[0,1,7,-2],[6,7,7,-2]];
    for (const p of paths) for(let j=0;j+3<p.length;j+=2) {
      stroke(dial,x+p[j]*c+p[j+1]*s,y-p[j]*s+p[j+1]*c,
        x+p[j+2]*c+p[j+3]*s,y-p[j+2]*s+p[j+3]*c,.89,goldInk,.97);
    }
  }
  symbol(67,.684,1);
  symbol(220,.637,0);
  symbol(235,.647,0);
  symbol(247,.719,2);
  function star(cx,cy,r,n,a,c) {
    const verts=[];
    for(let i=0;i<2*n;i++) {
      const t=a+pi*i/n+(hash(i,n)-.5)*.106;
      const d=r*(i%2?.34+.07*hash(n,i):.80+.19*hash(n,i));
      verts.push([cx+d*sin(t),cy+d*cos(t)]);
    }
    for(let y=Math.floor(cy-r-1);y<=cy+r+1;y++) for(let x=Math.floor(cx-r-1);x<=cx+r+1;x++) {
      let inside=false, dist=2;
      for(let j=0;j<verts.length;j++) {
        const [u,v]=verts[j], [w,z]=verts[(j+1)%verts.length];
        if((v>y)!==(z>y) && x<(w-u)*(y-v)/(z-v)+u) inside=!inside;
        const dx=w-u,dy=z-v, t=unit(((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy));
        dist=Math.min(dist,hypot(x-u-t*dx,y-v-t*dy));
      }
      ink(dial,x,y,c,.96*unit(.57+(inside?dist:-dist)));
    }
  }
  const prominent=[
    [-1,.633,18.3,6],[42,.659,4.4,5],[109,.589,5.1,6],[142,.625,4.9,5],
    [146,.494,4.6,5],[260,.313,4.4,5],[294,.589,4.4,5],[313,.688,4.8,5],
    [344,.677,3.8,5],[16,.675,3.4,5],[11,.441,3.3,5],[188,.622,3.5,5],
    [320,.575,3.7,4],[283,.580,3.3,5],[59,.580,4.3,5],[259,.630,2.8,4]
  ];
  for (const [a,r,k,n] of prominent) {
    const [x,y]=dp(r*sin(a*rad),r*cos(a*rad));
    star(x,y,k,n,a*rad+.26,[231,200,131]);
  }
  for(let i=0;i<72;i++) {
    const a=rand()*tau,r=.704*Math.sqrt(rand()),k=rand();
    const [x,y]=dp(r*sin(a),r*cos(a));
    stroke(dial,x,y,x,y,.47+1.54*k,k>.43?[231,198,134]:[203,228,242],.59+k*.37);
  }

  const shadowTone=[9,10,15];
  for(const [a,len,w,kind] of spikes) {
    const major=kind===2, s=sin(a*rad), c=cos(a*rad);
    const ax=major?-.020:.004, ay=major?-.070:-.031;
    const p=dp(s*.063+ax,c*.063+ay), q=dp(s*len+ax*.69,c*len+ay*.40);
    const dx=q[0]-p[0],dy=q[1]-p[1],ll=dx*dx+dy*dy, m=31;
    for(let y=Math.max(0,Math.floor(Math.min(p[1],q[1])-m));
      y<=Math.min(511,Math.ceil(Math.max(p[1],q[1])+m));y++) {
      for(let x=Math.max(0,Math.floor(Math.min(p[0],q[0])-m));
        x<=Math.min(511,Math.ceil(Math.max(p[0],q[0])+m));x++) {
        const u=x-p[0],v=y-p[1],t=unit((u*dx+v*dy)/ll);
        const gap=hypot(u-dx*t,v-dy*t), taper=t<.16?.69+1.94*t:1-.93*(t-.16)/.84;
        const core=w*conv*taper*.78, blur=(major?7.4:5.2)-3.4*t;
        if(gap<core+blur) ink(dial,x,y,shadowTone,
          (1-smooth(core*.57,core+blur,gap))*(major?.95:.53)*(1-t*.37));
      }
    }
  }
  for(let y=0;y<512;y++) for(let x=0;x<512;x++) {
    const u=(x-mid)/256,v=(y-mid)/256,r=hypot(u,v);
    const rim=smooth(.856,1.009,r)*(.18+.41*smooth(-.21,.86,v-.14*u));
    const cap=(1-smooth(.104,.198,hypot(u+.012,v+.052)))*.71;
    ink(dial,x,y,shadowTone,Math.max(rim,cap));
  }
  const dialMap=texture(dial);

  const wrap=image(512,96), wrapR=image(256,48);
  for(let y=0;y<wrap.h;y++) for(let x=0;x<wrap.w;x++) {
    const n=noise(x*.042,y*.106), m=noise(x*.022+14,y*.057);
    const striae=noise(x*.061,y*1.12+.84*sin(x*tau/512)), edge=1-smooth(0,17,Math.min(y,95-y));
    const pits=smooth(.71,.91,n*.46+.54*noise(x*.46,y*.39));
    const tarnish=Math.max(0,.49-m)*89+edge*(5+n*10)+43*pits;
    const v=(hash(x,y)-.5)*10+(striae-.5)*18+23*(n-.44)-tarnish;
    const roll=11*sin((y+15)*.042);
    pixel(wrap,x,y,201+v+roll,169+v+roll,113+v*.80+roll*.73);
    if((x&1)===0 && (y&1)===0) {
      const k=146+tarnish*2+striae*32;
      pixel(wrapR,x>>1,y>>1,k,k,k);
    }
  }
  seed=312088;
  for(let i=0;i<416;i++) {
    const x=rand()*512,y=rand()*95,len=1+rand()*(i%5===0?37:11);
    stroke(wrap,x,y,x+len,y+1.3*rand()-.5,.10+.23*rand(),
      i%3===0?[99,85,65]:[225,203,156],.12+rand()*.30);
  }
  for(let i=0;i<30;i++) {
    const x=512*rand(),y=8+75*rand(),len=4+rand()*14;
    stroke(wrap,x+.2,y-.6,x+len,y+len*.22-.6,.25,[225,202,151],.47);
    stroke(wrap,x,y,x+len,y+len*.22,.21,[95,81,56],.55);
  }
  for (const [x,y] of [[43,34],[356,33],[482,43]]) {
    const path=[[0,0],[4,2.4],[9,3.2],[15,3.4],[22,4.7]];
    for(let j=1;j<path.length;j++) {
      const p=path[j-1],q=path[j];
      stroke(wrap,x+p[0],y+p[1]-.65,x+q[0],y+q[1]-.65,.30,[224,198,143],.65);
      stroke(wrap,x+p[0],y+p[1],x+q[0],y+q[1],.32,[86,72,48],.64);
    }
  }
  const wrapMap=texture(wrap), wrapRoughMap=texture(wrapR,false);

  const rear=image(256,256);
  for(let y=0;y<256;y++) for(let x=0;x<256;x++) {
    const r=hypot(x-127.5,y-127.5), n=noise(x*.034,y*.034+11);
    const tarnish=smooth(.23,.79,1-n)*(12+30*smooth(102,126,r));
    const v=(hash(x,y)-.5)*10+(noise(x*.087,y*.081)-.5)*15+
      3*sin(r*4.6+n)+4*sin(r*8.3+.8*n)-tarnish;
    pixel(rear,x,y,194+v,164+v,110+v*.83);
  }
  for(let i=0;i<191;i++) {
    const x=13+rand()*230,y=13+rand()*230,dx=rand()*24-7,dy=rand()*6-3;
    stroke(rear,x,y,x+dx,y+dy,.17,i%3?[115,97,68]:[222,198,148],.13+rand()*.22);
  }
  for(const r of [92,94,103,105,33,35]) {
    ringInk(rear,127.5,127.5,r+.72,.29,[221,196,145],.60);
    ringInk(rear,127.5,127.5,r,.42,[112,91,61],.85);
  }
  for(let j=0;j<2;j++) {
    let ax=0,ay=0;
    for(let i=0;i<=576;i++) {
      const t=i/576*tau,r=99+3.1*cos(t*36+j*pi);
      const x=127.5+r*cos(t),y=127.5+r*sin(t);
      if(i) stroke(rear,ax,ay,x,y,.24,[109,89,58],.59);
      ax=x;ay=y;
    }
  }
  for(let i=0;i<16;i++) {
    const a=i*tau/16,b=tau/32,len=i%4===0?29:i%2===0?22:14;
    const x=127.5+sin(a)*len,y=127.5+cos(a)*len;
    stroke(rear,x,y,127.5+sin(a+b)*6,127.5+cos(a+b)*6,.38,[105,83,52],.73);
    stroke(rear,x,y,127.5+sin(a-b)*6,127.5+cos(a-b)*6,.35,[225,202,149],.69);
  }
  const backMap=texture(rear);
  const burnish=image(256,96), scratches=image(128,128);
  for(let y=0;y<burnish.h;y++) for(let x=0;x<burnish.w;x++) {
    const n=noise(x*.078,y*.062),b=noise(x*.026,y*1.24);
    const v=252-34*smooth(.43,.88,n)+(b-.5)*16+(hash(x,y)-.5)*8;
    pixel(burnish,x,y,v,v-(252-v)*.12,v-(252-v)*.27);
  }
  for(let y=0;y<128;y++) for(let x=0;x<128;x++) {
    const n=noise(x*.087,y*.067+27),m=noise(x*.91,y*.056);
    const v=246+(m-.55)*17-smooth(.37,.88,n)*29+(hash(x,y)-.5)*9;
    pixel(scratches,x,y,v,v,v);
  }
  for(let i=0;i<121;i++) {
    const x=rand()*128,y=rand()*128,len=4+rand()*31;
    stroke(scratches,x,y,x+(rand()-.5)*1.5,y+len,.10,
      i%3?[253,252,250]:[177,175,169],.18+rand()*.27);
  }
  for(let i=0;i<53;i++) {
    const x=8+rand()*112,y=6+rand()*116;
    const dx=(rand()-.5)*3.2,dy=1.3+rand()*5.4;
    stroke(scratches,x+.32,y-.25,x+dx+.32,y+dy-.25,.18,
      [253,248,232],.28);
    stroke(scratches,x,y,x+dx,y+dy,.19,
      [137,128,107],.24+rand()*.19);
  }
  const burnishMap=texture(burnish), bladeMap=texture(scratches);
  function metal(color,roughness=.41,metalness=.57,map=burnishMap) {
    const m=new THREE.MeshStandardMaterial({color,roughness,metalness});
    if(map) m.map=map;
    return m;
  }
  const rimGold=metal(0xdcba7a,.32,.60);
  const gleam=metal(0xeed297,.255,.61);
  const satin=metal(0xc3a36a,.42,.60);
  const bronze=metal(0x816442,.40,.61);
  const patina=metal(0x41382e,.52,.55);
  const innerWall=metal(0x55514b,.39,.58);
  const glassSeat=metal(0x6e6456,.42,.56);
  const sideMaterial=new THREE.MeshStandardMaterial({
    map:wrapMap,roughnessMap:wrapRoughMap,roughness:.65,metalness:.61,bumpMap:wrapMap,bumpScale:.0018
  });
  const bandMat=new THREE.MeshStandardMaterial({
    map:bezelMap,roughnessMap:bezelFinishMap,roughness:.71,metalnessMap:bezelFinishMap,
    metalness:.72,bumpMap:bezelFinishMap,bumpScale:.0026
  });
  const backMat=new THREE.MeshStandardMaterial({
    map:backMap,roughness:.43,metalness:.60,bumpMap:backMap,bumpScale:.0016
  });
  function mesh(geo,mat,parent=body) {
    const m=new THREE.Mesh(geo,mat);
    parent.add(m);
    return m;
  }
  function lathe(profile,mat,parent=body,n=128) {
    const g=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(p[0],p[1])),n);
    g.rotateX(pi/2);
    return mesh(g,mat,parent);
  }
  function torus(r,w,z,mat,parent=body,n=128) {
    const m=mesh(new THREE.TorusGeometry(r,w,9,n),mat,parent);
    m.position.z=z;
    return m;
  }
  function surface(profile,mat,uvR,reverse=false) {
    const p=[],uv=[],faces=[],n=168;
    for(let j=0;j<profile.length;j++) {
      const [r,z]=profile[j];
      for(let i=0;i<=n;i++) {
        const a=i*tau/n,x=r*cos(a),y=r*sin(a);
        p.push(x,y,z);
        uv.push(.5+x/(2*uvR),.5+y/(2*uvR));
        if(i<n && j<profile.length-1) {
          const k=j*(n+1)+i,l=k+n+1;
          if(reverse) faces.push(k,l+1,l,k,k+1,l+1);
          else faces.push(k,l,l+1,k,l+1,k+1);
        }
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(faces);
    g.computeVertexNormals();
    return mesh(g,mat);
  }

  lathe([[0,-.139],[.88,-.139],[.925,-.138],[.947,-.134],[.969,-.125],
    [.984,-.107],[.992,-.082],[.998,-.046],[1,-.005],[.999,.030],
    [.996,.056],[.989,.072],[.979,.083],[.950,.091],[.91,.079],[0,.079]],sideMaterial);
  lathe([[.930,-.138],[.949,-.137],[.967,-.129],[.979,-.118],[.986,-.105]],satin);
  surface([[.0001,-.149],[.27,-.149],[.55,-.148],[.77,-.146],[.888,-.142],
    [.928,-.139],[.948,-.133]],backMat,.946,true);
  torus(.939,.0036,-.137,bronze);
  torus(.918,.0033,-.140,satin);
  torus(.966,.0041,-.127,rimGold);
  lathe([[.970,.064],[.984,.066],[.991,.073],[.993,.083],[.993,.095],
    [.989,.111],[.982,.129],[.975,.143],[.966,.150],[.949,.151],
    [.907,.149],[.875,.146],[.854,.138],[.841,.125],
    [.839,.087],[.846,.081],[.887,.081]],rimGold);
  torus(.992,.0028,.068,patina);
  torus(.992,.0036,.079,rimGold);
  surface([[.845,.133],[.859,.142],[.877,.148],[.917,.151],[.956,.152],[.978,.143]],bandMat,1);
  torus(.979,.0108,.145,rimGold);
  torus(.980,.0048,.152,gleam);
  torus(.970,.0018,.151,bronze);
  torus(.859,.0068,.143,gleam);
  torus(.851,.0046,.135,satin);
  lathe([[.832,.092],[.844,.094],[.851,.105],[.851,.122],
    [.848,.136],[.843,.140],[.838,.138],[.834,.131],[.829,.111],[.825,.103],[.822,.101]],innerWall);
  torus(.837,.0025,.137,glassSeat);
  torus(.830,.0031,.111,bronze);
  const dialMat=new THREE.MeshStandardMaterial({
    map:dialMap,emissiveMap:dialMap,emissive:0x62697b,metalness:.058,roughness:.61
  });
  mesh(new THREE.CircleGeometry(dialR,144),dialMat).position.z=.102;

  const bladeMats=[
    metal(0xead099,.31,.60,bladeMap),metal(0xccae76,.37,.60,bladeMap),
    metal(0x79674a,.43,.60,bladeMap),metal(0x85817a,.37,.60,bladeMap),
    metal(0xe4c78c,.32,.60,bladeMap),metal(0x644d34,.44,.60,bladeMap),
    metal(0x3e392e,.39,.60,bladeMap),metal(0xf1d59a,.28,.58,bladeMap)
  ];
  const buffers=bladeMats.map(()=>({p:[],uv:[],rgb:[]}));
  for(const m of bladeMats) {
    m.vertexColors=true;
    m.bumpMap=bladeMap;
    m.bumpScale=.00062;
  }
  function blade(angle,len,width,kind,i) {
    const s=sin(angle*rad),c=cos(angle*rad),major=kind===2;
    const z=major?.161:kind===1?.139:.132;
    const pt=(r,u,h)=>[r*s+u*c,r*c-u*s,h];
    function put(id,p) {
      const g=buffers[id], u=p[0]*c-p[1]*s,v=p[0]*s+p[1]*c;
      g.p.push(...p);
      g.uv.push(.5+.44*u/width,.028+(i%7)*.018+.84*v/len);
      const t=smooth(.032,.19,v), middle=1-unit(Math.abs(u)/width);
      const shade=id===5?.63+.23*t:id===4?.82+.17*t:id===7?.88+.12*t:id===3?
        (.80+.18*t)*(.94+.06*middle):(.61+.38*t)*(.86+.14*middle);
      const heat=(1-t)*(id===3?.036:.08);
      g.rgb.push(shade,shade*(1-heat*.40),shade*(1-heat));
    }
    function tri(id,a,b,c,upper=true) {
      if(upper && (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0) {
        put(id,a);put(id,c);put(id,b);
      } else {
        put(id,a);put(id,b);put(id,c);
      }
    }
    const r0=.031,r1=major?.151:.128;
    const tip=major?.115:.108;
    const outline=[
      pt(r0,-width*.50,z+.001),pt(r1,-width,z),pt(len,0,tip),
      pt(r1,width,z),pt(r0,width*.50,z+.001)
    ];
    const bevel=[
      pt(r0+.009,-width*.46,z+.0034),pt(r1+.002,-width*(major?.77:.94),z+.0039),
      pt(len-(major?.016:.009),0,tip+.0032),
      pt(r1+.002,width*(major?.79:.94),z+.0035),pt(r0+.009,width*.46,z+.0032)
    ];
    const ridgeA=pt(r0+.004,0,z+.006);
    const ridgeB=pt(r1+.026,width*(major?(angle>180?-.16:.14):.065),z+(major?.011:.009));
    let aMat=major?(angle>180?3:1):(kind===1?0:(i%2===0?1:2));
    let bMat=major?(angle>180?2:3):(kind===1?2:(i%2===0?2:1));
    if(angle===90) {aMat=2;bMat=6;}
    if(angle===273) {aMat=6;bMat=2;}
    if(angle===179) {aMat=1;bMat=6;}
    tri(aMat,ridgeA,bevel[0],bevel[1]);
    tri(aMat,ridgeA,bevel[1],ridgeB);
    tri(aMat,ridgeB,bevel[1],bevel[2]);
    tri(bMat,ridgeA,bevel[4],bevel[3]);
    tri(bMat,ridgeA,bevel[3],ridgeB);
    tri(bMat,ridgeB,bevel[3],bevel[2]);
    for(let j=0;j<5;j++) {
      const k=(j+1)%5,a=outline[j],b=outline[k],h=bevel[j],q=bevel[k];
      const edge=(major && j===(angle>180?2:1)) || (kind===1 && j===1)?7:4;
      tri(edge,a,b,q);
      tri(edge,a,q,h);
      const d=[a[0],a[1],Math.max(.103,a[2]-(major?.013:.007))];
      const e=[b[0],b[1],Math.max(.103,b[2]-(major?.013:.007))];
      tri(5,a,b,d,false);
      tri(5,b,e,d,false);
    }
  }
  for(let i=0;i<spikes.length;i++) blade(...spikes[i],i);
  for(let i=0;i<buffers.length;i++) {
    const b=buffers[i],g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));
    g.setAttribute('color',new THREE.Float32BufferAttribute(b.rgb,3));
    g.computeVertexNormals();
    mesh(g,bladeMats[i]);
  }

  const spindleFinish=image(128,64), domeFinish=image(96,96);
  for(let y=0;y<64;y++) for(let x=0;x<128;x++) {
    const a=x*tau/128,v=y/63;
    const m=248-33*smooth(.46,.79,noise(21+cos(a)*7,19+sin(a)*7+v*2))+
      5*sin(y*1.78)+2.8*sin(y*3.90)+(hash(x,y)-.5)*12;
    pixel(spindleFinish,x,y,m,m-.9,m-2);
  }
  for(let y=0;y<96;y++) for(let x=0;x<96;x++) {
    const r=hypot(x-47.5,y-47.5);
    const n=noise(x*.101,y*.167), f=noise(x*.230,y*.283+10);
    const v=242-43*smooth(.40,.81,n*.62+f*.38)+
      4*sin(r*2.08+(n-.5)*3)+(hash(x,y)-.5)*11;
    pixel(domeFinish,x,y,v,v-2,v-5);
  }
  for (let i=0;i<41;i++) {
    const x=rand()*96,y=rand()*96;
    stroke(domeFinish,x,y,x+2+rand()*9,y-.5+rand()*2,.23,
      i%3?[252,248,237]:[151,140,119],.20+rand()*.29);
  }
  const spindleMap=texture(spindleFinish), domeMap=texture(domeFinish);
  const washer=metal(0x55514a,.39,.65,spindleMap);
  const washerLip=metal(0x887e6b,.36,.64,spindleMap);
  const capBrass=metal(0xc9a45a,.34,.61,spindleMap);
  const capTop=metal(0xdcc080,.36,.59,domeMap);
  washer.bumpMap=spindleMap;
  washer.bumpScale=.001;
  capBrass.bumpMap=spindleMap;
  capBrass.bumpScale=.001;
  capTop.bumpMap=domeMap;
  capTop.bumpScale=.00085;
  lathe([[0,.103],[.063,.103],[.085,.106],[.094,.112],[.098,.124],
    [.095,.136],[.086,.145],[.072,.148],[0,.148]],bronze,body,72);
  torus(.092,.0038,.125,satin,body,72);
  torus(.095,.0024,.145,patina,body,80);
  lathe([[0,.148],[.083,.148],[.098,.153],[.102,.160],[.101,.169],
    [.095,.177],[.090,.181],[.077,.182],[.063,.179],[0,.179]],washer,body,96);
  torus(.100,.0028,.161,washerLip,body,80);
  torus(.097,.0024,.173,patina,body,80);
  torus(.093,.0021,.178,washerLip,body,80);
  torus(.080,.0017,.182,patina,body,64);
  lathe([[0,.177],[.057,.177],[.070,.180],[.075,.184],[.075,.189],
    [.071,.193],[.059,.194],[0,.194]],bronze,body,80);
  torus(.070,.0033,.187,capBrass,body,80);
  lathe([[0,.191],[.058,.191],[.065,.194],[.068,.200],[.068,.205],
    [.065,.212],[.060,.216],[.055,.217]],capBrass,body,80);
  torus(.065,.0024,.210,gleam,body,80);
  surface([[.0001,.2363],[.008,.2362],[.019,.2359],[.031,.2348],[.042,.2314],
    [.049,.2268],[.055,.220],[.057,.215]],capTop,.057);
  torus(.056,.0016,.218,satin,body,80);

  const glazing=image(192,192);
  for(let y=0;y<192;y++) for(let x=0;x<192;x++) {
    const u=(x-95.5)/96,v=(y-95.5)/96,r=hypot(u,v),light=v*.96-u*.23;
    const rim=smooth(.935,.999,r),upper=smooth(.06,.97,light);
    const fog=smooth(-.29,.88,light)*(.65+.35*noise(x*.038,y*.042));
    const arc=smooth(.62,.95,r)*upper;
    const glint=smooth(.843,.973,r)*(1-smooth(.956,1.004,r))*upper;
    const shoulder=smooth(.928,.980,r)*(1-smooth(.974,1.0,r))*upper;
    const val=106+26*fog+67*glint+20*shoulder-67*rim;
    pixel(glazing,x,y,val,val+5,val+11,4+20*fog+46*arc+57*rim+62*glint+16*shoulder);
  }
  const lens=new THREE.MeshPhysicalMaterial({
    map:texture(glazing),color:0xffffff,metalness:0,roughness:.17,ior:1.47,
    specularIntensity:.90,clearcoat:.87,clearcoatRoughness:.12,
    transparent:true,opacity:.58,depthWrite:false
  });
  surface([[.0001,.249],[.13,.248],[.26,.243],[.39,.233],[.52,.217],
    [.65,.196],[.742,.177],[.802,.164],[.837,.150]],lens,.837).renderOrder=5;
  const edgeGlass=new THREE.MeshPhysicalMaterial({
    color:0x788087,roughness:.21,metalness:.08,clearcoat:.76,
    transparent:true,opacity:.47,depthWrite:false
  });
  torus(.836,.0043,.149,edgeGlass).renderOrder=5;

  function radialGroup(angle,r,z) {
    const a=angle*rad,g=new THREE.Group();
    g.position.set(sin(a)*r,cos(a)*r,z);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(sin(a),cos(a),0));
    body.add(g);
    return g;
  }
  const crown=radialGroup(-44,.991,.016);
  crown.scale.setScalar(1.16);
  lathe([[0,-.044],[.089,-.044],[.105,-.027],[.115,-.009],
    [.115,.012],[.107,.032],[.090,.046],[.076,.054],[.064,.065],[0,.065]],satin,crown,96);
  torus(.108,.0056,.024,rimGold,crown,88);
  lathe([[0,.042],[.060,.042],[.069,.048],[.076,.058],
    [.079,.070],[.078,.084],[.072,.097],[.061,.111],[0,.111]],satin,crown,80);
  torus(.072,.0070,.052,patina,crown,80);
  torus(.078,.0026,.085,bronze,crown,80);
  torus(.070,.0032,.099,gleam,crown,80);
  lathe([[0,.093],[.078,.093],[.102,.097],[.120,.105],[.131,.115],[.135,.121]],rimGold,crown,96);
  torus(.119,.0049,.107,gleam,crown,96);
  torus(.130,.0030,.117,bronze,crown,96);
  const knurl=metal(0xcaa569,.37,.62);
  knurl.vertexColors=true;
  function crownGrip() {
    const zz=[.116,.122,.133,.153,.175,.184,.192];
    const rr=[.126,.133,.138,.139,.138,.132,.122];
    const hh=[.001,.0035,.0067,.0071,.0065,.0039,.001];
    const tooth=[0,.73,1,.72,0];
    const n=56*5,p=[],uv=[],rgb=[],idx=[];
    for(let j=0;j<zz.length;j++) for(let i=0;i<=n;i++) {
      const a=i/n*tau+(j-3)*.0022,t=tooth[i%5],r=rr[j]+hh[j]*t;
      p.push(cos(a)*r,sin(a)*r,zz[j]);
      uv.push(i/n,j/(zz.length-1));
      const v=.53+.42*t+hash(i%n,j)*.09;
      rgb.push(v,v*(.94+.06*t),v*(.90+.10*t));
      if(i<n&&j<zz.length-1) {
        const k=j*(n+1)+i,l=k+n+1;
        idx.push(k,k+1,l+1,k,l+1,l);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    g.setIndex(idx);
    g.computeVertexNormals();
    mesh(g,knurl,crown);
  }
  crownGrip();
  lathe([[.132,.183],[.124,.195],[.116,.201],[.104,.203],[.095,.201],
    [.088,.199],[.066,.202],[.036,.205],[0,.206]],rimGold,crown,96);
  torus(.120,.0032,.198,gleam,crown,96);
  torus(.101,.0020,.201,bronze,crown,80);
  torus(.091,.0018,.200,gleam,crown,80);
  torus(.079,.0012,.201,satin,crown,80);

  function oval(parent,mat,sx,sy,sz,x,y,z,n=28) {
    const m=mesh(new THREE.SphereGeometry(1,n,14),mat,parent);
    m.scale.set(sx,sy,sz);
    m.position.set(x,y,z);
    return m;
  }
  function wire(points,r,mat,parent) {
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return mesh(new THREE.TubeGeometry(path,34,r,8,false),mat,parent);
  }
  const latchAngle=224;
  const latch=radialGroup(latchAngle,.989,-.005);
  const ls=sin(latchAngle*rad), lc=cos(latchAngle*rad);
  latch.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(-lc,ls,0), new THREE.Vector3(0,0,1), new THREE.Vector3(ls,lc,0)
  ));
  oval(latch,bronze,.066,.030,.018,0,0,-.003);
  oval(latch,satin,.060,.026,.014,0,.001,.005);
  oval(latch,patina,.044,.017,.005,0,.002,.017);
  wire([[-.049,.003,.018],[-.045,.019,.034],[-.027,.028,.052],
    [-.005,.027,.063],[.021,.020,.064],[.042,.009,.049],
    [.049,-.003,.033],[.046,-.007,.019]],.0095,rimGold,latch);
  wire([[-.045,.001,.019],[-.025,-.014,.028],[-.001,-.017,.032],
    [.026,-.013,.028],[.045,-.007,.020]],.0072,bronze,latch);
  for(const x of [-.048,.047]) {
    oval(latch,bronze,.016,.014,.007,x,-.002,.016,20);
    oval(latch,gleam,.013,.012,.008,x,-.001,.020,20);
    const groove=mesh(new THREE.BoxGeometry(.012,.0026,.0019),patina,latch);
    groove.position.set(x,-.001,.028);
    groove.rotation.z=-.49;
  }

  const hinge=radialGroup(96,.993,.012);
  oval(hinge,satin,.054,.032,.018,0,0,-.002);
  const axle=mesh(new THREE.CylinderGeometry(.023,.023,.086,32),rimGold,hinge);
  axle.rotation.z=pi/2;
  axle.position.z=.006;
  for(const x of [-.045,.045]) oval(hinge,bronze,.008,.023,.022,x,0,.006,24);
  for(const x of [-.050,.050]) oval(hinge,rimGold,.006,.020,.019,x,0,.006,24);

  body.rotation.x=-32*rad;
  body.rotation.z=.45*rad;
  return root;
}