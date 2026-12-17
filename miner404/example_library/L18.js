export default function generate(THREE) {
  const root = new THREE.Group();
  root.name = "Ivory fluted stoneware bowl with a mound of golden grains";

  const tau = 2 * Math.PI;
  const unit = .1825;
  const centerY = 1.338;
  let state = 81629547;
  function rand() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }

  // One continuous section: recessed underside, ring foot, molded wall,
  // rounded lip, and the smooth interior of the bowl.
  const profile = [
    [.0001,.090,0], [.51,.090,0], [1.04,.086,0], [1.36,.081,0],
    [1.528,.067,0], [1.574,.039,0], [1.599,.013,0], [1.627,.000,0],
    [1.711,.000,0], [1.750,.012,0], [1.780,.038,0], [1.791,.076,0],
    [1.790,.151,0], [1.779,.225,0], [1.759,.278,0], [1.735,.311,0],
    [1.752,.340,.010], [1.799,.373,.034], [1.860,.430,.059],
    [1.921,.504,.082], [2.002,.602,.099], [2.078,.718,.106],
    [2.151,.849,.107], [2.216,.984,.102], [2.279,1.126,.094],
    [2.333,1.264,.085], [2.384,1.390,.074], [2.430,1.505,.059],
    [2.466,1.605,.039], [2.492,1.678,.020], [2.514,1.727,.005],
    [2.539,1.769,0], [2.565,1.809,0], [2.585,1.855,0],
    [2.593,1.905,0], [2.587,1.958,0], [2.564,2.000,0],
    [2.537,2.028,0], [2.488,2.037,0], [2.437,2.025,0],
    [2.393,1.996,0], [2.353,1.949,0], [2.320,1.880,0],
    [2.266,1.771,0], [2.205,1.626,0], [2.134,1.479,0],
    [2.035,1.313,0], [1.905,1.141,0], [1.733,.968,0],
    [1.519,.812,0], [1.266,.690,0], [.993,.614,0],
    [.695,.573,0], [.368,.556,0], [.0001,.552,0]
  ];

  const arc = [0];
  for (let i=1; i<profile.length; ++i) {
    arc.push(arc[i-1]+Math.hypot(profile[i][0]-profile[i-1][0],profile[i][1]-profile[i-1][1]));
  }
  const span = arc[arc.length-1];
  function shape(i,t,k) {
    const a=profile[i][k], b=profile[i+1][k], d=arc[i+1]-arc[i];
    const m=i ? (b-profile[i-1][k])*d/(arc[i+1]-arc[i-1]) : b-a;
    const n=i+2<profile.length ? (profile[i+2][k]-a)*d/(arc[i+2]-arc[i]) : b-a;
    return a+(m+(3*(b-a)-2*m-n+(2*(a-b)+m+n)*t)*t)*t;
  }

  const breaks=[0,arc[6],arc[17],arc[30],arc[44],span];
  const texBreaks=[0,.077,.294,.614,.911,1];
  function arcToV(s) {
    let i=0;
    while(i<4 && s>breaks[i+1]) ++i;
    return texBreaks[i]+(texBreaks[i+1]-texBreaks[i])*(s-breaks[i])/(breaks[i+1]-breaks[i]);
  }
  function vToArc(v) {
    let i=0;
    while(i<4 && v>texBreaks[i+1]) ++i;
    return breaks[i]+(breaks[i+1]-breaks[i])*(v-texBreaks[i])/(texBreaks[i+1]-texBreaks[i]);
  }

  const ceramicPos=[], ceramicUV=[], ceramicIndex=[];
  const sides=288;
  const sinA=[], cosA=[], angles=[], petalStrength=[], petalReach=[];
  for(let j=0;j<=sides;++j) {
    const a=tau*(j%sides)/sides;
    angles.push(a);
    sinA.push(Math.sin(a));
    cosA.push(Math.cos(a));
    petalStrength.push(1+.100*Math.sin(5*a+.28)+.045*Math.cos(8*a-.34));
    petalReach.push(.031*Math.cos(5*a-.8)+.020*Math.sin(8*a+.17));
  }

  function bowlRing(r,y,amp,s) {
    const v=arcToV(s);
    const lip=smooth(1.76,2.016,y);
    const turn=smooth(.25,.55,r);
    for(let j=0;j<=sides;++j) {
      const a=angles[j];
      const q=.5-.5*Math.cos(flutePhase(a,y));
      const q2=q*q, q4=q2*q2;
      const valley=q4*q2;
      const heel=smooth(.321,.559,y-.051*q2);
      const head=1-smooth(1.478,1.742,y+.192*q2+.043*q+petalReach[j]*2.1);
      const petal=1-.218*q2-.437*q4-.345*valley;
      const shoulder=smooth(.39,.66,q)*(1-smooth(.70,.927,q));
      const relief=1.00*Math.max(0,amp)*petalStrength[j]*
        (petal*(.415+.585*heel*head)+heel*head*(.090*shoulder-.120*valley));
      const irregular=turn*(.00210*Math.sin(5*a+2.7*y)+.00145*Math.cos(9*a-2*y));
      const rr=r+relief+irregular;
      const dy=lip*(.0034*Math.sin(a*4+.9)+.0017*Math.sin(a*7-.4))
        +.019*relief*(1-2*q);
      ceramicPos.push(unit*rr*sinA[j],unit*(y+dy-centerY),unit*rr*cosA[j]);
      ceramicUV.push(j/sides,v);
    }
  }

  for(let i=0;i<profile.length-1;++i) {
    const seg=arc[i+1]-arc[i];
    const divisions=Math.max(2,Math.ceil(seg/.051));
    for(let j=0;j<divisions;++j) {
      const t=j/divisions;
      bowlRing(shape(i,t,0),shape(i,t,1),shape(i,t,2),arc[i]+seg*t);
    }
  }
  bowlRing(.0001,.552,0,span);
  const rows=ceramicPos.length/(3*(sides+1));
  stripIndices(ceramicIndex,rows,sides);
  const bowlGeo=meshGeometry(THREE,ceramicPos,ceramicUV,ceramicIndex);
  smoothSeam(bowlGeo,rows,sides);

  const glaze=makeGlaze(THREE,arc,vToArc,shape);
  const pottery=new THREE.MeshPhysicalMaterial({
    map:glaze[0],
    bumpMap:glaze[1],
    bumpScale:.0030,
    roughnessMap:glaze[1],
    roughness:.88,
    metalness:0,
    ior:1.47,
    specularIntensity:.77,
    clearcoat:.25,
    clearcoatRoughness:.65,
    clearcoatRoughnessMap:glaze[1]
  });
  const bowl=new THREE.Mesh(bowlGeo,pottery);
  bowl.name="Satin glaze, eighteen pressed petals, rolled lip and fired ring foot";
  bowl.castShadow=true;
  bowl.receiveShadow=true;
  root.add(bowl);

  function heap(x,z) {
    const r=Math.hypot(x+.091,z+.124);
    const f=r/2.206;
    const uneven=.042*Math.sin(2.62*x-1.42*z+.52)
      +.032*Math.cos(4.10*z+1.6*x)+.021*Math.sin(5.2*x+3.1*z-.3)
      +.017*Math.cos(7.5*x-4.1*z)+.011*Math.sin(11.9*x+8.8*z+1);
    return 2.715-1.105*f*f*(1.140-.140*f*f)
      +uneven*(.38+.25*smooth(0,.92,r));
  }

  const corePos=[],coreUV=[],coreIndex=[];
  const coreN=104, coreRows=37;
  for(let i=0;i<coreRows;++i) {
    const f=i===0||i===coreRows-1?.0003:(coreRows-1-i)/(coreRows-2);
    for(let j=0;j<=coreN;++j) {
      const a=tau*(j%coreN)/coreN;
      const r=f*(2.052+.024*Math.sin(7*a)+.016*Math.cos(16*a));
      const x=r*Math.sin(a),z=r*Math.cos(a);
      const y=i===0?1.26:Math.max(1.26,heap(x,z)-.233-.099*smooth(.76,1,f)
        +.020*Math.sin(31*x+7*z)*Math.cos(24*z-5*x));
      corePos.push(unit*x,unit*(y-centerY),unit*z);
      coreUV.push(j/coreN,i/(coreRows-1));
    }
  }
  stripIndices(coreIndex,coreRows,coreN);
  const coreGeo=meshGeometry(THREE,corePos,coreUV,coreIndex);
  smoothSeam(coreGeo,coreRows,coreN);
  const core=new THREE.Mesh(coreGeo,new THREE.MeshStandardMaterial({
    color:0xa87838,
    roughness:.94,
    map:makeMoundTexture(THREE)
  }));
  core.name="Recessed heart of the grain mound";
  core.receiveShadow=true;
  root.add(core);

  // Taper, bend, roundness, furrow depth and twist for the individual kernels.
  const recipes=[
    [.148,.067,.94,.122, .02],[-.133,.038,.99,.077,-.14],
    [.196,-.054,1.02,.141,.09],[-.164,.068,.92,.062,.18],
    [.075,.088,.91,.112,-.09],[-.108,-.081,1.00,.082,.15],
    [.168,.069,.98,.105,.06],[-.113,.040,.94,.101,-.12]
  ];
  const bins=recipes.map(()=>[]);
  const dim=16, cell=.38;
  const grid=Array.from({length:dim*dim},()=>[]);
  const layerStep=.080;
  function wall(y) {
    if(y>=profile[39][1]) return profile[39][0];
    for(let j=39;j<profile.length-1;++j) {
      const a=profile[j], b=profile[j+1];
      if(y>=b[1]) return a[0]+(b[0]-a[0])*(a[1]-y)/(a[1]-b[1]);
    }
    return 0;
  }
  for(let layer=0;layer<4;++layer) {
    let count=0;
    const limit=[570,570,515,435][layer];
    const attempts=[16000,13200,11500,9200][layer];
    for(let i=0;i<attempts&&count<limit;++i) {
      const a=tau*rand(), f=Math.sqrt(rand());
      const r=f*(2.115-.013*layer+.032*Math.sin(6*a+.8)+.026*Math.cos(11*a));
      const x=r*Math.sin(a), z=r*Math.cos(a);
      const lift=(rand()-.46)*(.143-.018*layer);
      const y=heap(x,z)-layerStep*layer+lift;
      const lr=rand(), shard=rand()<.035;
      const length=(.291+.128*lr)*(shard?.79:1);
      const width=(.130+.044*rand())*(.980+.060*(length-.290)/.11)*(shard?1.09:1);
      const depth=width*(.67+.13*rand());
      const spin=tau*rand();
      const cx=Math.cos(spin), cz=Math.sin(spin);
      let pitch=Math.atan2(heap(x+.06*cx,z+.06*cz)-heap(x-.06*cx,z-.06*cz),.12);
      pitch+=(rand()-.5)*.81;
      if(rand()<.141) pitch+=(rand()<.5?1:-1)*(.25+rand()*.60);
      pitch=Math.max(-1.20,Math.min(1.20,pitch));
      const dx=cx*Math.cos(pitch),dy=Math.sin(pitch),dz=cz*Math.cos(pitch);
      let outside=false;
      for(let j=-1;j<=1;++j) {
        const d=j*length*.434;
        if(Math.hypot(x+d*dx,z+d*dz)+width*(j===0?.45:.31)>wall(y+d*dy-.023)-.013) {
          outside=true;
          break;
        }
      }
      if(outside) continue;

      const h=length*(.310+rand()*.029);
      const bit={x,y,z,dx,dy,dz,h,rad:width*(layer===0?.373:.349),length,width,depth,layer,lift};
      const gx=Math.floor(x/cell+dim/2),gz=Math.floor(z/cell+dim/2);
      let hit=false;
      for(let j=gz-1;j<=gz+1&&!hit;++j) {
        for(let k=gx-1;k<=gx+1&&!hit;++k) {
          const bucket=grid[j*dim+k];
          for(let n=0;n<bucket.length;++n) {
            const b=bucket[n];
            const rr=(b.rad+bit.rad)*(b.layer===layer?1:.875);
            const reach=h+b.h+rr;
            const ux=x-b.x,uy=y-b.y,uz=z-b.z;
            if(ux*ux+uy*uy+uz*uz<reach*reach && segmentDistance(bit,b)<rr*rr) {
              hit=true;
              break;
            }
          }
        }
      }
      if(hit) continue;
      bit.roll=(rand()-.5)*3.58;
      bit.tint=rand();
      bit.brightness=rand();
      const variant=rand();
      const k=shard?7:variant>.965?6:Math.floor(variant/.965*6);
      bins[k].push(bit);
      grid[gz*dim+gx].push(bit);
      ++count;
    }
  }

  const skin=makeKernelSkin(THREE);
  const grainMaterial=new THREE.MeshPhysicalMaterial({
    color:0xffffff,
    vertexColors:true,
    map:skin[0],
    bumpMap:skin[1],
    bumpScale:.00056,
    roughnessMap:skin[1],
    roughness:1,
    metalness:0,
    ior:1.44,
    specularIntensity:.86,
    clearcoat:.35,
    clearcoatRoughness:.25,
    sheen:.087,
    sheenColor:0xffd18a,
    sheenRoughness:.68
  });
  const pale=new THREE.Color(0xffe6a5);
  const middle=new THREE.Color(0xffd77e);
  const honey=new THREE.Color(0xf6c15d);
  const wheat=new THREE.Color(0xd19b49);
  const tint=new THREE.Color();
  const pose=new THREE.Object3D();
  const axis=new THREE.Vector3(), up=new THREE.Vector3(), side=new THREE.Vector3();
  const matrix=new THREE.Matrix4();

  for(let k=0;k<recipes.length;++k) {
    const parts=bins[k];
    if(!parts.length) continue;
    const kernels=new THREE.InstancedMesh(grainGeometry(THREE,recipes[k],k),grainMaterial,parts.length);
    kernels.name="Golden kernels, shape "+(k+1);
    for(let i=0;i<parts.length;++i) {
      const p=parts[i];
      axis.set(p.dx,p.dy,p.dz);
      up.set(0,1,0).addScaledVector(axis,-p.dy).normalize().applyAxisAngle(axis,p.roll);
      side.crossVectors(axis,up).normalize();
      matrix.makeBasis(axis,up,side);
      pose.quaternion.setFromRotationMatrix(matrix);
      pose.position.set(unit*p.x,unit*(p.y-centerY),unit*p.z);
      pose.scale.set(unit*p.length*.5,unit*p.depth*.5,unit*p.width*.5);
      pose.updateMatrix();
      kernels.setMatrixAt(i,pose.matrix);

      if(p.tint<.48) tint.copy(honey).lerp(middle,smooth(0,.48,p.tint));
      else tint.copy(middle).lerp(pale,smooth(.48,1,p.tint));
      const recessed=1-smooth(-.050,.060,p.lift);
      const covered=grainCover(p,grid,dim,cell);
      tint.lerp(wheat,p.layer*.115+.050*recessed+.260*covered);
      tint.multiplyScalar(.990+.080*p.brightness-.170*covered-.025*recessed);
      kernels.setColorAt(i,tint);
    }
    kernels.instanceMatrix.needsUpdate=true;
    kernels.instanceColor.needsUpdate=true;
    kernels.castShadow=true;
    kernels.receiveShadow=true;
    root.add(kernels);
  }
  return root;
}

function smooth(a,b,x) {
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
}

function flutePhase(a,y) {
  return 18*a+.036+.171*Math.sin(2.92*y-.39)
    +.88*smooth(.37,1.69,y)
    +.390*Math.sin(3*a+.9*y)+.105*Math.sin(7*a-1.4*y);
}

function hash(x,y,key) {
  let n=Math.imul(x+473,1597334677)^Math.imul(y+271,3812015801)^Math.imul(key,2798796415);
  n=Math.imul(n^(n>>>16),2246822519);
  n=Math.imul(n^(n>>>13),3266489917);
  return ((n^(n>>>16))>>>0)/4294967296;
}

function noise(x,y,w,key) {
  const i=Math.floor(x), j=Math.floor(y);
  const u=x-i,v=y-j, a=u*u*(3-2*u), b=v*v*(3-2*v);
  const l=hash((i%w+w)%w,j,key), r=hash(((i+1)%w+w)%w,j,key);
  const m=hash((i%w+w)%w,j+1,key), n=hash(((i+1)%w+w)%w,j+1,key);
  return (l+(r-l)*a)*(1-b)+(m+(n-m)*a)*b;
}

function texture(THREE,data,width,height,srgb) {
  const tex=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.UnsignedByteType);
  if(srgb) tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=THREE.RepeatWrapping;
  tex.wrapT=THREE.ClampToEdgeWrapping;
  tex.magFilter=THREE.LinearFilter;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;
  tex.anisotropy=4;
  tex.needsUpdate=true;
  return tex;
}

function makeGlaze(THREE,arc,vToArc,shape) {
  const width=512, height=256;
  const data=new Uint8ClampedArray(width*height*4);
  const surface=new Uint8ClampedArray(width*height*4);
  const angle=new Float32Array(width);
  const edge=new Float32Array(width);
  const edgeFine=new Float32Array(width);
  const edgeTooth=new Float32Array(width);
  for(let i=0;i<width;++i) {
    const u=(i+.5)/width;
    angle[i]=2*Math.PI*u;
    edge[i]=noise(u*47,1.32,47,37)-.5;
    edgeFine[i]=noise(u*119,3.8,119,39)-.5;
    edgeTooth[i]=noise(u*224,2.31,224,40)-.5;
  }

  let seg=0;
  for(let j=0;j<height;++j) {
    const s=vToArc((j+.5)/height);
    while(seg<arc.length-2&&s>arc[seg+1]) ++seg;
    const t=(s-arc[seg])/(arc[seg+1]-arc[seg]);
    const y=shape(seg,t,1);
    const amplitude=Math.max(0,shape(seg,t,2))/.105;
    const crown=smooth(arc[34],arc[38],s)*(1-smooth(arc[41],arc[44],s));
    const brightBevel=(1-smooth(.009,.058,Math.abs(s-arc[37]+.010)))*3.1;
    const inside=smooth(arc[39],arc[44],s);
    const pooled=smooth(arc[42],arc[49],s);
    const underside=1-smooth(arc[7],arc[11],s);
    const foot=smooth(arc[10],arc[12],s)*(1-smooth(arc[14],arc[16],s));
    const collar=smooth(arc[28],arc[33],s)*(1-smooth(arc[34],arc[36],s));
    const junction=smooth(arc[13],arc[15],s)*(1-smooth(arc[16],arc[19],s));
    const lipRoll=s-arc[30]-.016;
    const rollShade=(1-smooth(.014,.073,Math.abs(lipRoll)))*4.1;
    const baseR=226+15*crown+8*inside-8*pooled-18*underside+3*foot-5.8*junction-rollShade+brightBevel;
    const baseG=220+16*crown+5*inside-11*pooled-20*underside+3*foot-6.5*junction-rollShade+brightBevel;
    const baseB=206+20*crown+2*inside-15*pooled-23*underside+3*foot-7.5*junction-rollShade+brightBevel;
    const speckY=s*24;
    const iy=Math.floor(speckY);

    for(let i=0;i<width;++i) {
      const u=(i+.5)/width;
      const cloud=noise(u*29,s*4.8,29,4)-.5;
      const fine=hash(i,j,7)-.5;
      const sand=noise(u*160,s*46,160,19)-.5;
      const wobble=.015*edge[i]+.014*edgeFine[i]+.009*edgeTooth[i]+.005*sand;

      const lipDist=s-arc[35]+.004+wobble*.42;
      const lipWidth=.081+.014*edge[i]+.011*edgeFine[i];
      const lip=(1-smooth(.013,lipWidth,Math.abs(lipDist)))*(.946+.20*sand+.125*fine);
      const feather=(1-smooth(.014,.114,Math.abs(lipDist+.025)))*(.49+.20*sand+.15*fine);
      const toeDist=s-arc[10]-.003-wobble*.89;
      const toe=(1-smooth(.016,.065,Math.abs(toeDist)))*(.874+.19*sand+.11*fine);
      const jointDist=s-arc[16]+.021+wobble*.73;
      const joint=(1-smooth(.015,.082,Math.abs(jointDist)))*(.961+.14*sand+.085*fine);
      const fired=Math.min(1,Math.max(lip,feather,toe,joint));
      const contact=Math.max(toe*(.47+.20*underside),joint*.90);

      const q=.5-.5*Math.cos(flutePhase(angle[i],y));
      const q2=q*q, q4=q2*q2;
      const taper=smooth(.361,.56,y)*(1-smooth(1.466,1.765,y+.147*q2));
      const rollOff=1-smooth(1.61,1.80,y);
      const crease=amplitude*(2.6*q4+10.2*q4*q4)*taper*(.96+.15*cloud+.11*sand);
      const shoulder=amplitude*2.0*smooth(.39,.63,q)*(1-smooth(.665,.91,q))*taper;
      const clay=amplitude*2.7*q4*q2*taper*rollOff;
      const slip=8.5*cloud+2.9*fine+5.5*sand+shoulder;

      const speckX=u*186;
      const ix=Math.floor(speckX);
      const speckSeed=hash(ix,iy,61);
      let inclusion=0;
      if(speckSeed>.951-.060*fired) {
        const dx=speckX-ix-(.25+.50*hash(ix,iy,62));
        const dy=speckY-iy-(.24+.52*hash(ix,iy,63));
        const r2=.012+.045*hash(ix,iy,64);
        const strength=hash(ix,iy,65);
        const ds=dx*dx+dy*dy*.69;
        inclusion=(1-smooth(.001,r2,ds))*(12+50*strength*strength);
      }

      const grit=fired*(23*sand+24*fine+6*edgeFine[i]+7*edgeTooth[i]);
      const oxideR=160-16*contact+8*edge[i];
      const oxideG=140-17*contact+8*edge[i];
      const oxideB=110-16*contact+7*edge[i];
      const shade=crease*(1-fired);
      const k=(j*width+i)*4;
      data[k]=baseR+(oxideR-baseR)*fired+slip+grit-shade*.79-inclusion*.80;
      data[k+1]=baseG+(oxideG-baseG)*fired+slip+grit-shade*.99-clay*.36-inclusion;
      data[k+2]=baseB+(oxideB-baseB)*fired+slip+grit-shade*1.11-clay-inclusion*1.17;
      data[k+3]=255;

      const ringTexture=Math.sin(s*204+.45*edge[i])*(.28+.47*foot+.32*collar);
      const tooth=126+4.6*cloud+(6.0+16*fired)*sand+
        (3.5+9*fired)*fine+ringTexture-.18*inclusion;
      const satin=.474-.153*crown-.037*inside+.028*collar+.209*fired+
        .116*underside+.022*cloud+.028*sand+.0017*inclusion;
      surface[k]=tooth;
      surface[k+1]=255*satin;
      surface[k+2]=0;
      surface[k+3]=255;
    }
  }
  return [
    texture(THREE,new Uint8Array(data.buffer),width,height,true),
    texture(THREE,new Uint8Array(surface.buffer),width,height,false)
  ];
}

function makeKernelSkin(THREE) {
  const size=128;
  const data=new Uint8ClampedArray(size*size*4);
  const surface=new Uint8ClampedArray(size*size*4);
  const tau=2*Math.PI;
  for(let j=0;j<size;++j) {
    const v=(j+.5)/size;
    const belly=Math.sin(Math.PI*v);
    const tip=1-smooth(.07,.43,belly);
    for(let i=0;i<size;++i) {
      const u=(i+.5)/size;
      const warp=u+.011*Math.sin(tau*v+tau*u)+.004*Math.sin(13*v+tau*u);
      const fibers=noise(warp*24,4.5*v,24,71)-.5;
      const meal=noise(u*14,v*15,14,72)-.5;
      const shortFiber=noise(warp*41,v*9,41,73)-.5;
      const pin=hash(i,j,74)-.5;
      const flour=smooth(.15,.43,meal)*(1-tip);
      const strand=smooth(.10,.43,fibers)*belly;
      const tone=246.5+9.0*fibers*belly+3.8*shortFiber+1.85*pin;
      const k=(j*size+i)*4;
      data[k]=tone+1.8*flour+1.8*strand+2.9*tip;
      data[k+1]=tone+3.8*flour+2.7*strand+3.6*tip-.7;
      data[k+2]=tone+7.5*flour+5.0*strand+5.2*tip-2.8;
      data[k+3]=255;
      surface[k]=128+18*fibers*belly+8*shortFiber+3.5*pin+2*flour;
      surface[k+1]=255*(.295+.101*flour+.064*tip+.044*meal+.041*fibers);
      surface[k+2]=0;
      surface[k+3]=255;
    }
  }
  return [
    texture(THREE,new Uint8Array(data.buffer),size,size,true),
    texture(THREE,new Uint8Array(surface.buffer),size,size,false)
  ];
}

function makeMoundTexture(THREE) {
  const size=128;
  const data=new Uint8Array(size*size*4);
  for(let j=0;j<size;++j) {
    for(let i=0;i<size;++i) {
      const u=(i+.5)/size;
      const m=noise(u*53,j/3.3,53,93)-.5;
      const n=hash(i,j,94)-.5;
      const k=(j*size+i)*4;
      data[k]=231+36*m+11*n;
      data[k+1]=222+39*m+12*n;
      data[k+2]=207+44*m+13*n;
      data[k+3]=255;
    }
  }
  return texture(THREE,data,size,size,true);
}

function stripIndices(idx,rows,sides) {
  for(let i=0;i<rows-1;++i) {
    for(let j=0;j<sides;++j) {
      const a=i*(sides+1)+j, b=a+sides+1;
      idx.push(a,a+1,b,b,a+1,b+1);
    }
  }
}

function meshGeometry(THREE,p,uv,idx) {
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(p,3));
  geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function smoothSeam(geo,rows,sides) {
  const n=geo.attributes.normal;
  for(let row=0;row<rows;++row) {
    const a=row*(sides+1), b=a+sides;
    const x=n.getX(a)+n.getX(b), y=n.getY(a)+n.getY(b), z=n.getZ(a)+n.getZ(b);
    const len=Math.hypot(x,y,z)||1;
    n.setXYZ(a,x/len,y/len,z/len);
    n.setXYZ(b,x/len,y/len,z/len);
  }
  n.needsUpdate=true;
}

function grainGeometry(THREE,recipe,k) {
  const pos=[],uv=[],idx=[],col=[];
  const rings=29, sides=24;
  const tau=2*Math.PI;
  const broken=k===7;
  for(let i=0;i<=rings;++i) {
    const t=Math.PI*i/rings;
    const x=-Math.cos(t);
    const sine=Math.sin(t);
    const r=Math.max(.001,sine)**(recipe[2]*.80)*(1+recipe[0]*x);
    const end=smooth(.52,1,Math.abs(x));
    const lineLength=smooth(-.90,-.41,x)*(1-smooth(.33+.035*k,.86,x));
    for(let j=0;j<=sides;++j) {
      const a=tau*(j%sides)/sides;
      const cz=Math.sin(a),cy=Math.cos(a);
      const creaseA=a+.73+.19*x+.12*Math.sin(2.39*x+.52*k)+.77*k;
      const crease=.5+.5*Math.cos(creaseA);
      const line=crease**25*lineLength;
      const lip=.5+.5*Math.cos(creaseA+.37);
      const paleLip=lip**23*lineLength*(1-.65*crease**20);
      const chalk=(.5+.5*Math.cos(a-1.04+.36*x+.39*k))**8*sine;
      const scarX=x-.51;
      const nick=k===6
        ? (1-smooth(.0008,.029,scarX*scarX))*
          (.5+.5*Math.cos(a-.10-.54*scarX))**39
        : 0;
      const baseCrimp=(1-smooth(.0008,.037,(x+.73)*(x+.73)))*
        (.5+.5*Math.cos(creaseA-.09))**13;
      const shoulder=.035*Math.cos(2*a+.94*x+k*.73)*sine;
      const ripple=1+shoulder+.019*Math.sin(3*a+2.1*x+k)-.43*recipe[3]*line
        +.014*Math.cos(5*a-3*x+k*.8)-.09*nick-.045*baseCrimp;
      const bend=recipe[1]*(1-x*x);
      const yy=cy*r*ripple+bend;
      const zz=cz*r*ripple+.055*Math.sin(2.9*x+k*.85)*(1-x*x)+recipe[4]*x*.19;
      const split=broken?smooth(.66,1,x):0;
      const xx=x-.14*split+.012*end*r*Math.cos(a+1.2)
        +split*(.089*yy-.05*zz+.013*Math.sin(a*3+2*x)*r);
      pos.push(xx,yy,zz);
      uv.push(j/sides+k*.137,i/rings);

      const longGrain=.015*Math.sin(5*a+1.1*x+k)+.013*Math.cos(13*a+2.4*x+k*.35);
      const body=1.008+.038*Math.cos(a-.25+.30*x)+
        .022*Math.sin(2*a+2.7*x+k*.5)+longGrain*sine;
      const cap=smooth(.67,1,Math.abs(x));
      const filament=line*(.026+.13*recipe[3])+.29*nick+.048*baseCrimp;
      const bottom=smooth(.03,.98,-Math.cos(a+.12*Math.sin(k)))*sine;
      const mark=hash(i,j%sides,59+k);
      const fleck=mark>.9985?.069:0;
      col.push(body+.024*cap+.032*chalk+.061*paleLip+.052*split-filament*.78-fleck-.123*bottom,
        body+.036*cap+.055*chalk+.088*paleLip+.088*split-filament-fleck*1.23-.179*bottom,
        body+.065*cap+.087*chalk+.139*paleLip+.163*split-filament*1.23-fleck*1.38-.234*bottom);
    }
  }
  stripIndices(idx,rings+1,sides);
  const geo=meshGeometry(THREE,pos,uv,idx);
  geo.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
  smoothSeam(geo,rings+1,sides);
  return geo;
}

function grainCover(p,grid,dim,cell) {
  const ix=Math.floor(p.x/cell+dim/2), iz=Math.floor(p.z/cell+dim/2);
  let shade=0;
  for(let j=iz-1;j<=iz+1;++j) {
    for(let i=ix-1;i<=ix+1;++i) {
      const bucket=grid[j*dim+i];
      for(let n=0;n<bucket.length;++n) {
        const q=bucket[n];
        if(p===q||q.y-p.y>.22||q.y-p.y<-.073) continue;
        const x=p.x-q.x, z=p.z-q.z;
        if(x*x+z*z>.086) continue;
        const projection=x*q.dx+z*q.dz;
        const horizontal=q.dx*q.dx+q.dz*q.dz;
        const along=Math.max(-q.h,Math.min(q.h,projection/Math.max(.09,horizontal)));
        const rx=x-q.dx*along, rz=z-q.dz*along;
        const distanceSq=rx*rx+rz*rz;
        const radius=(p.width+q.width)*.54;
        if(distanceSq>=radius*radius) continue;
        const rise=q.y+q.dy*along-p.y;
        shade+=(1-smooth(.14,1,distanceSq/(radius*radius)))*
          smooth(.010,.060,rise)*(1-smooth(.099,.207,rise))*.82;
      }
    }
  }
  return shade/(.65+shade);
}

function segmentDistance(a,b) {
  const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z;
  const aa=a.dx*x+a.dy*y+a.dz*z;
  const bb=b.dx*x+b.dy*y+b.dz*z;
  const c=a.dx*b.dx+a.dy*b.dy+a.dz*b.dz;
  const den=1-c*c;
  let s=den>1e-6 ? (c*bb-aa)/den : 0;
  s=Math.max(-a.h,Math.min(a.h,s));
  const unconstrained=bb+c*s;
  const t=Math.max(-b.h,Math.min(b.h,unconstrained));
  if(t!==unconstrained) s=Math.max(-a.h,Math.min(a.h,c*t-aa));
  const ux=x+s*a.dx-t*b.dx,uy=y+s*a.dy-t*b.dy,uz=z+s*a.dz-t*b.dz;
  return ux*ux+uy*uy+uz*uz;
}