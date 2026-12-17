export default function generate(THREE) {
  const root = new THREE.Group();
  const tau = 2 * Math.PI;
  const {sin, cos, pow, atan2} = Math;
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const mix = (a,b,t) => a+(b-a)*t;
  const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
  function hash(x,y){
    let h=Math.imul(x+971,374761393)+Math.imul(y+347,668265263);
    h=Math.imul(h^(h>>>13),1274126177);
    return ((h^(h>>>16))>>>0)/4294967296;
  }

  function texture(data,n,srgb){
    const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat,THREE.UnsignedByteType);
    if(srgb)t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.magFilter=THREE.LinearFilter;
    t.minFilter=THREE.LinearMipmapLinearFilter;
    t.generateMipmaps=true;
    t.anisotropy=8;
    t.needsUpdate=true;
    return t;
  }

  function weaveCoating(){
    // One sett measured in individual yarns. The narrow overchecks
    // are yarn substitutions, so they break at the twill crossings.
    const yarns=[[33,89,71],[27,50,68],[35,37,48],[189,37,52],
      [123,36,49],[222,210,187],[201,181,125],[78,40,55]];
    const runs=[[0,50],[1,8],[5,5],[1,20],[7,7],[3,12],[2,5],
      [3,44],[4,12],[2,7],[4,4],[3,15],[7,5],[1,18],[0,9],
      [6,4],[0,31]];
    const bobbin=[];
    for(const [d,n] of runs)for(let k=0;k<n;k++)bobbin.push(d);
    const n=512,col=new Uint8Array(n*n*4),relief=new Uint8Array(n*n*4);
    const yarn=(i,phase)=>bobbin[(i+phase+256)%256];
    const felt=new Float32Array(256),twist=new Float32Array(256);
    for(let i=0;i<256;i++){
      felt[i]=hash(i,29)*16-8;
      twist[i]=hash(i,530)*.42;
    }
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=x>>1,j=y>>1;
      const warp=yarn(i,0),fill=yarn(j,14);
      const onTop=((i-j+256)&3)<2;
      const d=onTop?warp:fill,e=onTop?fill:warp;
      const thread=yarns[d],under=yarns[e];
      const crossCheck=(warp===0&&fill>=3&&fill<=4)||(fill===0&&warp>=3&&warp<=4);
      const pale=d===5||d===6;
      const t=onTop?i:j,along=onTop?y:x,across=onTop?x:y;
      const rib=((across&1)===((along>>2)&1)?1:-1);
      const loft=hash(i,j)-.5,lint=hash(x,y)-.5;
      const fleck=lint>.40?19:0;
      const light=loft*29+lint*31+felt[t]+rib*(5+twist[t]*9)+fleck;
      const idx=(y*n+x)*4;
      for(let k=0;k<3;k++){
        let ink=mix(under[k],thread[k],pale?.98:.89);
        if(crossCheck)ink*=k===0?.81:k===1?.71:1.04;
        col[idx+k]=clamp(ink+light,0,255);
        relief[idx+k]=clamp(130+rib*32+loft*65+lint*42,0,255);
      }
      col[idx+3]=relief[idx+3]=255;
    }
    return [texture(col,n,true),texture(relief,n,false)];
  }

  function fiberMaps(isRibbon){
    const n=256, col=new Uint8Array(n*n*4), bump=new Uint8Array(n*n*4);
    const r=[-.85,.35,.72,.15,-.38,.04];
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const p=4*(y*n+x), dust=hash(x,y)-.5, nugget=hash(x>>1,y>>1)-.5;
      const stripe=isRibbon?(x&1?-.7:.45)+(y&3?0:.61):r[(y+((x>>5)&1))%6];
      const slub=hash(x>>4,y>>2)-.5;
      const d=stripe*(isRibbon?4.6:14)+dust*(isRibbon?15:6)+nugget*8+slub*8;
      col[p]=(isRibbon?165:235)+d;
      col[p+1]=(isRibbon?151:235)+d;
      col[p+2]=(isRibbon?110:235)+d;
      bump[p]=bump[p+1]=bump[p+2]=clamp(125+stripe*29+dust*40+nugget*22+slub*22,0,255);
      col[p+3]=bump[p+3]=255;
    }
    return [texture(col,n,true),texture(bump,n,false)];
  }

  const plaid=weaveCoating(), satin=fiberMaps(true), featherTex=fiberMaps(false);
  const wool=new THREE.MeshPhysicalMaterial({
    map:plaid[0],bumpMap:plaid[1],bumpScale:.0078,roughness:.94,
    side:THREE.DoubleSide,metalness:0,specularIntensity:.24,sheen:.22,
    sheenColor:0x958481,sheenRoughness:.83
  });
  const rimWool=wool.clone(); rimWool.color.setHex(0xf4eeea);
  const underneath=wool.clone();
  underneath.color.setHex(0xe4ddd6); underneath.sheen=.13;
  const ribbon=new THREE.MeshPhysicalMaterial({
    map:satin[0],bumpMap:satin[1],bumpScale:.0036,roughness:.52,
    side:THREE.DoubleSide,vertexColors:true,specularIntensity:.51,
    sheen:.53,sheenColor:0xbdb18c,sheenRoughness:.58
  });
  const bowMat=ribbon.clone(); bowMat.color.setHex(0xd2c6a9); bowMat.roughness=.60;
  const bowBack=bowMat.clone(); bowBack.color.setHex(0xb1a488);
  const liner=new THREE.MeshStandardMaterial({
    color:0x574640,bumpMap:satin[1],bumpScale:.004,roughness:.97,side:THREE.DoubleSide
  });
  const leather=new THREE.MeshPhysicalMaterial({
    color:0x4c3b30,bumpMap:satin[1],bumpScale:.003,roughness:.80,
    side:THREE.DoubleSide,specularIntensity:.32
  });
  const matte=(color,roughness=.94)=>new THREE.MeshStandardMaterial({color,roughness});
  const mouth=matte(0x47372f,.85), welt=matte(0x332c28), seamMat=matte(0x44332f);
  const woolThread=matte(0x6a5a50), binding=matte(0x837248,.82);
  const silkThread=matte(0xc9b58e,.84);

  function patch(mat,nu,nv,point,uv,reverse=false,normal,tint){
    const p=[],t=[],ind=[],n=[],c=[],stride=nu+1;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const u=i/nu,v=j/nv,q=point(u,v);
      p.push(q.x,q.y,q.z);
      if(uv){const s=uv(u,v,q);t.push(s[0],s[1]);}
      if(normal){const b=normal(u,v);n.push(b.x,b.y,b.z);}
      if(tint){const w=tint(u,v);c.push(w[0],w[1],w[2]);}
      if(i<nu&&j<nv){
        const k=j*stride+i;
        if(reverse)ind.push(k,k+stride,k+1,k+1,k+stride,k+stride+1);
        else ind.push(k,k+1,k+stride,k+1,k+stride+1,k+stride);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    if(uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));
    if(tint)g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    g.setIndex(ind);
    if(normal)g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
    else g.computeVertexNormals();
    root.add(new THREE.Mesh(g,mat));
  }

  function tubes(mat,paths,sides){
    const p=[],ind=[];
    for(const [pts,rad] of paths){
      const start=p.length/3, last=pts.length-1;
      for(let i=0;i<=last;i++){
        const d=pts[Math.min(i+1,last)].clone().sub(pts[Math.max(0,i-1)]).normalize();
        const b=d.clone().cross(Math.abs(d.y)<.94?V(0,1,0):V(1,0,0)).normalize();
        const n=d.clone().cross(b);
        const r=typeof rad==='number'?rad:rad(i/last);
        for(let j=0;j<sides;j++){
          const a=tau*j/sides, q=pts[i].clone().addScaledVector(b,r*cos(a)).addScaledVector(n,r*sin(a));
          p.push(q.x,q.y,q.z);
          if(i<last){
            const k=start+i*sides+j,l=start+i*sides+(j+1)%sides;
            ind.push(k,l,k+sides,l,l+sides,k+sides);
          }
        }
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setIndex(ind);g.computeVertexNormals();
    root.add(new THREE.Mesh(g,mat));
  }
  function seam(mat,path,r,count,sides=5){
    const pts=[];
    for(let i=0;i<=count;i++)pts.push(path(i/count));
    tubes(mat,[[pts,r]],sides);
  }
  function stitches(mat,path,count,duty,r){
    const paths=[];
    for(let i=0;i<count;i++){
      const a=(i+.13)/count,b=(i+.13+duty)/count;
      paths.push([[path(a),path((a+b)*.5),path(b)],t=>r*(.70+.30*sin(Math.PI*t))]);
    }
    tubes(mat,paths,4);
  }

  const rows=[
    [1.052,1.022,.117,0,0],
    [1.047,1.018,.219,0,0],
    [1.024,.997,.454,.022,.09],
    [.991,.963,.723,.076,.44],
    [.942,.919,.961,.19,.85],
    [.871,.852,1.141,.46,.91],
    [.784,.774,1.259,.74,.62],
    [.674,.672,1.317,.91,.24],
    [.553,.564,1.338,1,.04],
    [.414,.446,1.340,1,0],
    [.277,.307,1.338,1,0],
    [.143,.159,1.335,1,0],
    [.0001,.00011,1.334,1,0]
  ];
  function profile(q,k){
    const i=clamp(Math.floor(q),0,11),t=q-i;
    const a=rows[Math.max(0,i-1)][k],b=rows[i][k],c=rows[i+1][k],d=rows[Math.min(12,i+2)][k];
    const m=(c-a)*.5,n=(d-b)*.5;
    return b+t*(m+t*(3*(c-b)-2*m-n+t*(2*(b-c)+m+n)));
  }
  const cx=-.043,cz=-.100;
  function baseWave(a){
    return -.161*sin(a)-.030*cos(a)+.012*sin(2*a-.37);
  }
  function crown(a,q,offset=0){
    const s=sin(a),c=cos(a),rx=profile(q,0),rz=profile(q,1),top=profile(q,3);
    const g=clamp(q/6.7,0,1), grow=g*g*(3-2*g);
    const pinch=profile(q,4)*.091*clamp(c,0,1)*clamp(1-Math.abs(Math.abs(s)-.53)*2.65,0,1);
    const x=(rx+offset)*s*(1+.064*c*c-.053*c*grow)*(1-pinch);
    const z=(rz+offset)*c*(1+.059*s*s)*(1-.83*pinch);
    const trench=clamp(1-pow((x+.145*z-.037)/.417,2),0,1);
    const run=clamp(1-pow((z+.08)/.98,2),0,1);
    const crease=top*.066*trench*trench*run;
    const y=profile(q,2)+baseWave(a)*(1-.72*grow)-
      (.159*x+.043*z)*grow-crease+
      top*.014*sin(2*a-.7)*clamp(rx*2,0,1);
    return V(cx+x+.100*grow,y,cz+z-.055*grow);
  }
  function crownNormal(a,q){
    const e=crown(a+.001,q).sub(crown(a-.001,q));
    const f=crown(a,Math.min(12,q+.002)).sub(crown(a,Math.max(0,q-.002)));
    return e.cross(f).normalize();
  }
  const shoulderQ=6.72;
  patch(wool,148,38,(u,v)=>crown(tau*u,shoulderQ*v),(u,v,p)=>{
    const a=tau*u;
    return [5*u+.038+.213*(1.11-p.y)+.014*sin(2*a-.5),
      .397+.805*p.y+.187*sin(a+.16)+.021*sin(2*a+.45)];
  },false,(u,v)=>crownNormal(tau*u,shoulderQ*v));
  patch(wool,148,29,(u,v)=>crown(tau*u,mix(shoulderQ,12,v)),
    (u,v,p)=>[.120+.752*(p.x*.845-p.z*.535)+.026*p.y,
      .636+.742*(p.z*.845+p.x*.535)],
    false,(u,v)=>crownNormal(tau*u,mix(shoulderQ,12,v)));
  const cseam=(u,q)=>crown(tau*u,q).addScaledVector(crownNormal(tau*u,q),.0025);
  seam(seamMat,u=>cseam(u,shoulderQ),.0032,152);
  stitches(woolThread,u=>cseam(u,shoulderQ-.105),268,.60,.00145);

  function brim(a,s,lift=0){
    const si=sin(a),co=cos(a);
    const xi=cx+1.044*si*(1+.064*co*co);
    const zi=cz+1.012*co*(1+.059*si*si);
    const xo=2.068*si*(1+.021*co*co)-.040*co;
    const zo=.078+1.822*co*(1+.028*si*si);
    const sweep=-.145*si-.048*co-.022*sin(2*a+.06)+.017*cos(3*a+.40);
    const y=.117+baseWave(a)-.436*s+.152*s*s+sweep*s*s+lift+
      .016*sin(a*3-.6)*s*(1-s);
    return V(mix(xi,xo,s),y,mix(zi,zo,s));
  }
  function brimDye(x,z){
    const along=.973*z+.231*x, across=.973*x-.231*z;
    const spread=1+.192*along+.080*across*across;
    return [.176+.803*across/spread+.091*along,
            .551+.775*along+.116*across*across+.041*across];
  }
  function brimLift(s){
    const t=clamp((s-.884)/.095,0,1);
    return .031*t*t;
  }
  const lip=.979;
  patch(wool,152,29,(u,v)=>brim(tau*u,lip*v,brimLift(lip*v)),
    (u,v,p)=>brimDye(p.x,p.z),true);
  patch(rimWool,152,14,(u,v)=>brim(tau*u,lip+.034*sin(Math.PI*v),-.011+.042*cos(Math.PI*v)),
    (u,v,p)=>{
      const d=.089*v-.029*sin(Math.PI*v);
      return brimDye(p.x+d*sin(tau*u),p.z+d*cos(tau*u));
    },true);
  patch(underneath,152,23,(u,v)=>brim(tau*u,lip*(1-v),-.053+.013*v),
    (u,v,p)=>{
      const d=.089*(1-v);
      return brimDye(p.x+d*sin(tau*u),p.z+d*cos(tau*u));
    },true);
  seam(welt,u=>brim(tau*u,.920,brimLift(.920)+.0027),.0053,156,6);
  stitches(woolThread,u=>brim(tau*u,.909,brimLift(.909)+.0022),330,.59,.0016);
  seam(seamMat,u=>brim(tau*u,.956,-.055),.0037,152);
  patch(liner,96,23,(u,v)=>{
    const q=v*12;
    const p=crown(tau*u,q,-.041*clamp(profile(q,0)/.29,0,1));
    p.y-=.046+.023*clamp(q/9,0,1);
    return p;
  },(u,v)=>[15*u,4*v],true);
  patch(leather,112,8,(u,v)=>{
    const p=crown(tau*u,1.44*v,-.056);
    p.y-=.041;
    return p;
  },(u,v)=>[15*u,.54*v],true);
  patch(leather,112,4,(u,v)=>{
    const q=crown(u*tau,.005,mix(-.056,-.009,v));
    q.y-=.042+.003*sin(Math.PI*v);
    return q;
  },(u,v)=>[15*u,.18*v]);
  seam(mouth,u=>{
    const p=crown(u*tau,.01,-.036);
    p.y-=.040;
    return p;
  },.016,124,7);

  function band(a,v,ex=0){
    const q=mix(.054,1.91,v)+.048*sin(a+.54)+.049*v*cos(2*a-.51);
    return crown(a,q,.009+.020*sin(Math.PI*v)+.004*sin(a*7+.7)*sin(Math.PI*v)+ex);
  }
  function bandTint(u,v){
    const a=tau*u, belly=sin(Math.PI*v);
    const shadow=pow(.5+.5*cos(a-.98),10)*belly;
    const fold=belly*(.026*sin(5*a+4*v)+.017*sin(11*a-3*v));
    const l=.93-.080*sin(a+.28)-.12*cos(Math.PI*v)-.20*shadow+fold;
    return [l+.021*shadow,l*.986,l*.931+.019];
  }
  patch(ribbon,152,19,(u,v)=>band(tau*u,v),(u,v)=>[15*u,.11+.85*v],false,null,bandTint);
  for(const z of [.013,.985])seam(binding,u=>band(tau*u,z,.0014),.0042,152,6);
  for(const z of [.049,.954])stitches(silkThread,u=>band(tau*u,z,.0025),332,.57,.0017);

  function lap(u,v,lift=0){
    const a=mix(-.038+.165*v,1.134,u);
    const lo=-.055+.065*u*u;
    const hi=1.098-.041*sin(u*Math.PI)-.210*u*u*u;
    const fold=sin(u*Math.PI*.92);
    return band(a,mix(lo,hi,v),.012+.036*fold*sin(Math.PI*v)+
      .019*pow(fold,4)*cos(2.40*Math.PI*v+.2)+lift);
  }
  patch(ribbon,46,19,(u,v)=>lap(u,v),(u,v)=>[2.62*u+.23,.07+.86*v],false,null,(u,v)=>{
    const m=sin(Math.PI*u);
    const pleat=.5+.5*cos((v-.67)*Math.PI*2.04+.83*u);
    const light=.72-.39*u+m*(.35*pleat-.24*(1-pleat))-.095*(1-v);
    return [light*1.015,light*.932,light*.805];
  });
  seam(binding,t=>lap(.002,t),.0062,20,6);
  seam(binding,t=>lap(t,.013),.0044,46);
  seam(binding,t=>lap(t,.986),.0045,46);
  stitches(silkThread,t=>lap(.022,t,.003),21,.57,.00185);
  stitches(silkThread,t=>lap(t,.950,.003),55,.57,.00178);
  stitches(silkThread,t=>lap(t,.049,.003),55,.57,.00178);

  const anchor=band(.987,.52,.091);
  const P=(x,y,z)=>V(anchor.x+x,anchor.y+y,anchor.z+z);
  function cubic(a,b,c,d,t){
    const s=1-t;
    return a.clone().multiplyScalar(s*s*s).addScaledVector(b,3*s*s*t)
      .addScaledVector(c,3*s*t*t).addScaledVector(d,t*t*t);
  }
  function wing(t,v,type,back){
    const w=2*v-1, arch=sin(Math.PI*t);
    if(type===0){
      const ctr=cubic(P(-.018,.012,-.014),P(.077,.025,-.054),
        P(.176,.095,-.123),P(.301,.134,-.204),t);
      const wide=.042+.141*pow(t,.90);
      const furrow=.033*sin(6.6*w+1.4*t)*arch+.009*cos(13*w-.8)*pow(1-t,1.8);
      const depth=(back?-1:1)*(.004+.028*arch*(1-.48*w*w));
      return ctr.add(V(w*wide*(-.12)+.024*w*t-.040*w*w*t+furrow*.59,
        w*wide*.96+.017*cos(w*3)*t,w*wide*(-.35)+furrow+depth));
    }
    const ctr=cubic(P(-.011,-.014,-.023),P(.087,-.049,-.051),
      P(.198,-.077,-.090),P(.315,-.053,-.150),t);
    const wide=.032+.068*t;
    const furrow=.025*sin(7.8*w+1.7*t)*arch+.013*sin(v*Math.PI)*t;
    return ctr.add(V(w*wide*.26,w*wide*.47+furrow*.4,
      w*wide*.73+furrow+(back?-1:1)*(.005+.022*arch*(1-w*w*.48))));
  }
  for(let k=0;k<2;k++){
    const face=(u,v)=>wing(u,v,k,false), back=(u,v)=>wing(u,v,k,true);
    const tint=(u,v)=>{
      const wave=sin(6.7*(2*v-1)+1.4*u);
      const l=.55+.23*u+.235*wave*sin(Math.PI*u)+.088*sin(v*Math.PI)-(k===1?.06:0);
      return [l,l*.985,l*.865+.027];
    };
    patch(bowMat,32,19,face,(u,v)=>[1.65*u,.87*v],false,null,tint);
    patch(bowBack,28,17,back,(u,v)=>[1.65*u,.87*v],true,null,tint);
    patch(bowMat,20,4,(u,v)=>face(1,u).lerp(back(1,u),v),
      (u,v)=>[1.65+.045*v,.87*u],false,null,(u,v)=>tint(1,u));
    for(const edge of [0,1]){
      seam(binding,u=>face(u,edge),.0036,28);
      seam(binding,u=>back(u,edge),.0028,28);
    }
    seam(binding,u=>face(1,u).lerp(back(1,u),.27),.0035,20);
  }

  function keeper(u,v){
    const a=tau*u,w=2*v-1;
    const r=(.060+.013*sin(Math.PI*v)+.0055*cos(3*a+v*1.4))*(1-.16*w*w);
    return P(.018,.014,.028).addScaledVector(V(.788,.104,-.608),w*.079-.009*cos(a))
      .addScaledVector(V(.611,0,.792),sin(a)*r+.010*sin(Math.PI*v))
      .add(V(0,cos(a)*r*.90,0));
  }
  patch(ribbon,40,14,keeper,(u,v)=>[1.8*u+.17,.86*v],true,null,(u,v)=>{
    const l=.66+.24*sin(Math.PI*v)+.092*cos(tau*u)-.062*sin(tau*u);
    return [l,l*.974,l*.895];
  });
  for(const w of [.033,.971]){
    seam(binding,u=>keeper(u,w),.0041,38);
    patch(bowBack,32,4,(u,v)=>{
      const p=keeper(u,w);
      return p.lerp(keeper((u+.5)%1,w),.5*(1-v));
    },(u,v)=>[1.80*u,.12*v],false,null,()=>[.56,.54,.48]);
  }

  const featherMat=new THREE.MeshPhysicalMaterial({
    vertexColors:true,map:featherTex[0],bumpMap:featherTex[1],bumpScale:.0026,
    roughness:.62,side:THREE.DoubleSide,specularIntensity:.43,sheen:.20,
    sheenColor:0x8e837b,sheenRoughness:.66
  });

  function lineMesh(p,c,opacity){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    root.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({
      vertexColors:true,transparent:true,opacity,depthWrite:false
    })));
  }
  function line(points,color,pbuf,cbuf,start=1,end=1){
    const n=points.length-1;
    for(let i=0;i<n;i++){
      const a=points[i],b=points[i+1],f=mix(start,end,i/n),g=mix(start,end,(i+1)/n);
      pbuf.push(a.x,a.y,a.z,b.x,b.y,b.z);
      cbuf.push(color[0]*f,color[1]*f,color[2]*f,color[0]*g,color[1]*g,color[2]*g);
    }
  }

  function brimSurface(x,z) {
    let a=atan2((x+.03)/2.07,(z-.02)/1.85),s=.64;
    for(let i=0;i<3;i++){
      const p=brim(a,s),A=brim(a+.002,s),S=brim(a,s+.002);
      const dx=x-p.x,dz=z-p.z;
      const ax=(A.x-p.x)*500,az=(A.z-p.z)*500;
      const sx=(S.x-p.x)*500,sz=(S.z-p.z)*500;
      const det=ax*sz-az*sx;
      a+=(dx*sz-dz*sx)/det;
      s=clamp(s+(ax*dz-az*dx)/det,-.08,1.08);
    }
    return brim(a,Math.min(s,1),brimLift(s)).y;
  }

  const barbP=[],barbC=[],softP=[],softC=[];
  function feather(spec){
    const path=spec.path.map(p=>P(p[0],p[1],p[2]));
    const center=t=>cubic(path[0],path[1],path[2],path[3],t);
    const word=new THREE.Color(spec.color),core=[word.r,word.g,word.b];
    function width(t,sign){
      if(spec.flag){
        return spec.w*(.080*sin(Math.PI*t)+.99*pow(sin(Math.PI*pow(t,4.7)),1.28))*(sign<0?.56:1);
      }
      const u=clamp((t-spec.bare)/(1-spec.bare),0,1);
      return spec.w*pow(sin(Math.PI*pow(u,spec.bias)),spec.power)*
        (.70+.30*u)*(sign<0?spec.asym:1);
    }
    function frame(t){
      const d=center(clamp(t+.003,0,1)).sub(center(clamp(t-.003,0,1))).normalize();
      const roll=spec.roll+spec.twist*(t-.46);
      const widthDir=V(-d.z,0,d.x).normalize().multiplyScalar(cos(roll)).add(V(0,sin(roll),0));
      widthDir.addScaledVector(d,-widthDir.dot(d)).normalize();
      const n=widthDir.clone().cross(d).normalize();
      if(n.y<0)n.negate();
      return [widthDir,n];
    }
    function surface(t,v,bias=0){
      const c=center(t),[side,n]=frame(t),e=Math.abs(v),sign=v<0?-1:1;
      const w=width(t,sign),i=Math.round(t*144);
      let rag=1-(.012+.042*hash(i+spec.seed,405))*pow(e,5);
      if(hash(Math.floor(t*67)+spec.seed,sign+19)>.90){
        rag-=.141*Math.max(0,1-Math.abs(t*67%1-.5)*2)*pow(e,4);
      }
      if(spec.seed===37&&sign===1){
        rag-=.32*Math.max(0,1-Math.abs(t-.82)/.031)*pow(e,3);
        rag-=.24*Math.max(0,1-Math.abs(t-.922)/.026)*pow(e,3);
      }
      const tilt=(.22*sin(e*Math.PI*.96)-.17*e*e+.10*v+
        (hash(i,spec.seed)-.5)*.064*v*v)*w;
      c.addScaledVector(side,v*w*rag).addScaledVector(n,tilt);
      if(spec.rest&&t>.20){
        const y=brimSurface(c.x,c.z)+spec.rest;
        const d=c.y-y;
        if(d<.028)c.y=y+(d<=0?0:d*d*(2*.028-d)/(.028*.028));
      }
      return c.addScaledVector(n,bias);
    }
    patch(featherMat,16,112,(u,v)=>surface(v,2*u-1),(u,v)=>{
      const e=Math.abs(2*u-1);
      return [.04+.92*u,1.39*(v-.15*pow(e,1.32)*sin(Math.PI*v))];
    },true,null,(u,t)=>{
      const v=2*u-1,e=Math.abs(v);
      const h=hash(Math.floor((t-.155*e)*157)+spec.seed,18);
      const l=.80+.23*sin(e*Math.PI*.91)+.15*h+.077*sin(13*t+3.1*v)
        +.10*v-.18*(1-t)*(1-t);
      const warm=spec.seed===37?.12*t*e:0;
      return [core[0]*(l+warm),core[1]*(l+.045*t),core[2]*l];
    });
    seam(matte(spec.shaft,.73),t=>surface(t,0,.003),
      t=>spec.q*(.16+.84*pow(1-t,.80)),46,6);
    const shine=new THREE.Color(spec.barb);
    const rgb=[shine.r,shine.g,shine.b];
    for(let k=0;k<spec.count;k++){
      const t=mix(spec.bare+.021,.982,k/(spec.count-1));
      for(const s of [-1,1]){
        const end=mix(.82,1.008,hash(k+spec.seed,s+10));
        const trail=mix(.074,.141,hash(k+spec.seed,88))*sin(t*Math.PI);
        const pts=[];
        for(let j=0;j<=5;j++){
          const f=j/5;
          pts.push(surface(clamp(t+trail*f*(.54+.46*f),0,1),s*f*end,.0018));
        }
        const b=.48+.61*hash(k+spec.seed,71);
        line(pts,rgb.map(c=>c*b),barbP,barbC,.79,1.07);
      }
    }
    for(let i=0;i<spec.fringe;i++){
      const h=hash(i+spec.seed,310),t=mix(.17,.95,h);
      const s=i%2?1:-1,e=mix(.81,.96,hash(i+spec.seed,311));
      const b=surface(t,s*e,.0016), m=surface(t+.013,s,.0026);
      const d=m.clone().sub(b).normalize();
      const end=m.clone().addScaledVector(d,(.005+.016*hash(i+spec.seed,312)));
      end.y+=.004*sin(i*1.2);
      line([b,m,end],rgb,softP,softC,.78,1.17);
    }
  }

  feather({
    path:[[.015,-.027,.023],[.330,-.115,.071],[.709,-.409,.118],[1.030,-.556,.155]],
    w:.189,bare:.065,bias:1.55,power:.91,asym:.82,roll:-.135,twist:-.17,seed:21,count:95,fringe:33,
    color:0x2d3034,shaft:0x676056,barb:0x46474a,q:.0064,rest:.018
  });
  feather({
    path:[[-.019,-.039,.050],[.232,-.146,.217],[.472,-.419,.387],[.705,-.560,.487]],
    w:.158,bare:.046,bias:1.21,power:.80,asym:.80,roll:-.25,twist:-.16,seed:37,count:85,fringe:43,
    color:0xb62d32,shaft:0xa96a5b,barb:0xbb4a43,q:.0056,rest:.042
  });
  feather({
    path:[[.029,.007,-.021],[.325,-.062,-.037],[.636,.164,-.170],[.935,.139,-.223]],
    w:.043,bare:.07,bias:1,power:1,asym:.68,roll:-.39,twist:.54,seed:53,count:42,fringe:11,flag:true,
    color:0x473a30,shaft:0x695646,barb:0x625448,q:.0057
  });
  feather({
    path:[[.039,-.012,-.056],[.221,-.026,-.109],[.366,.011,-.150],[.537,.006,-.203]],
    w:.064,bare:.10,bias:.95,power:.89,asym:.75,roll:-.43,twist:.29,seed:87,count:36,fringe:12,
    color:0x575541,shaft:0x756b51,barb:0x726952,q:.0038
  });
  feather({
    path:[[-.034,-.023,.043],[-.151,-.015,.170],[-.370,-.014,.344],[-.525,-.079,.462]],
    w:.155,bare:.012,bias:1.37,power:.47,asym:.92,roll:1.04,twist:.23,seed:112,count:76,fringe:38,
    color:0x615e56,shaft:0x716c62,barb:0x736f65,q:.0044
  });
  feather({
    path:[[.019,-.012,.059],[.086,.008,.130],[.219,-.063,.207],[.364,-.151,.270]],
    w:.067,bare:.088,bias:1.03,power:.72,asym:.78,roll:-.47,twist:.12,seed:62,count:39,fringe:25,
    color:0x877970,shaft:0x998778,barb:0x92867b,q:.0036
  });

  lineMesh(barbP,barbC,.49);
  lineMesh(softP,softC,.70);
  const fuzzP=[],fuzzC=[],wisps=[[],[],[]];
  function down(off,count,seed,length,hex,direction){
    const color=new THREE.Color(hex);
    for(let i=0;i<count;i++){
      const f=hash(i+seed,9),j=hash(i+seed,12),k=hash(i+seed,37);
      const a=tau*f, r=(.014+.052*k)*length;
      const start=off.clone().add(V(cos(a)*r,(j-.5)*.102*length,sin(a)*r));
      const dir=V(.77*cos(a)+direction.x,(j-.46)*2.25+direction.y,
        .73*sin(a)+direction.z).normalize();
      const ln=length*mix(.042,.180,hash(i+seed,111))*(i%13===0?1.46:1);
      const bend=V((k-.45)*.078,-.059-.045*k,(f-.33)*.085).multiplyScalar(length);
      const curl=V((f-.52)*.062,(k-.32)*.037,(j-.52)*.060).multiplyScalar(length);
      const pts=[];
      for(let b=0;b<=5;b++){
        const t=b/5;
        pts.push(start.clone().addScaledVector(dir,ln*t).addScaledVector(bend,t*t)
          .addScaledVector(curl,sin(t*Math.PI)));
      }
      const tone=.48+.85*hash(i+seed,94);
      const shade=[color.r*tone,color.g*tone,color.b*tone];
      line(pts,shade,fuzzP,fuzzC,.45,1.12);
      if(i%11===0)wisps[(i%33/11)|0].push([pts,t=>.0021*length*(1-.95*t)]);
      if(i%3!==0){
        for(let b=1;b<=3;b++){
          const q=pts[b+1],side=V(-dir.z,.43*(j-.3),dir.x).normalize();
          const sc=(.010+.015*hash(b,i+seed))*length;
          for(const s of [-1,1]){
            line([q,q.clone().addScaledVector(side,sc*s).addScaledVector(dir,sc*.89)],
              shade,fuzzP,fuzzC,.62+.099*b,1.02);
          }
        }
      }
    }
  }
  down(P(-.162,-.021,.218),166,400,.87,0xaaa79b,V(-.09,.31,.52));
  down(P(-.134,-.080,.246),132,565,.91,0x95968b,V(-.09,-.46,.57));
  down(P(.080,-.033,.096),91,736,.83,0x8b8178,V(.80,.03,.44));
  down(P(.041,.085,-.037),65,812,.96,0x776f64,V(-.08,.96,-.08));
  lineMesh(fuzzP,fuzzC,.68);
  for(let i=0;i<3;i++)tubes(matte([0x77736a,0x999588,0x666358][i]),wisps[i],4);

  root.rotation.y=-.027;
  return root;
}