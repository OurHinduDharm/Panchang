// Optional local NAIF DE440s. Fixed layout is safe only for this hash.
// NAIF SPK required reading, Type 2, Chebyshev position-only records.
// All addresses below are inclusive, 1-based DAF double-word addresses.
const SHA="c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2";
const segment={
  Mercury:[8065,610868],Venus:[610869,830072],EMB:[830073,1110926],
  Mars:[1110927,1230805],Jupiter:[1230806,1319859],Saturn:[1319860,1398638],
  Sun:[1604151,1843904],Moon:[1843905,2967308],Earth:[2967309,4090712]
};
const C=299792.458,AU=149597870.7,DAY=86400;
const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const length=a=>Math.sqrt(dot(a,a));
const scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const unit=a=>scale(a,1/length(a));

function tdbSeconds(time){
  // Dominant periodic TT to TDB terms, seconds past J2000.
  const g=(357.53+0.9856003*time.tt)*Math.PI/180;
  return time.tt*DAY+0.001658*Math.sin(g)+0.000014*Math.sin(2*g);
}

export async function loadDE440s(bytes) {
  if(!(bytes instanceof ArrayBuffer||bytes instanceof Uint8Array)||bytes.byteLength!==32726016)
    throw new RangeError("Expected original NAIF de440s.bsp bytes");
  const owned=new Uint8Array(bytes instanceof ArrayBuffer?new Uint8Array(bytes):bytes);
  const hash=await globalThis.crypto.subtle.digest("SHA-256",owned);
  if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("")!==SHA)
    throw new RangeError("DE440s checksum mismatch");
  const view=new DataView(owned.buffer);
  const word=i=>view.getFloat64((i-1)*8,true);
  function read(name,seconds,withVelocity=false){
    const [start,end]=segment[name];
    const initial=word(end-3),span=word(end-2),size=word(end-1),count=word(end);
    const i=Math.floor((seconds-initial)/span);
    if(!Number.isInteger(i)||i<0||i>=count)throw new RangeError("Outside DE440s interval");
    const base=start+i*size,n=(size-2)/3,radius=word(base+1);
    const x=(seconds-word(base))/radius;
    const pos=[],vel=[];
    for(let axis=0;axis<3;axis++){
      const offset=base+2+axis*n;
      // Clenshaw recurrence plus its derivative in the same pass.
      let b1=0,b2=0,d1=0,d2=0;
      for(let j=n-1;j>0;j--){
        const b=word(offset+j)+2*x*b1-b2;
        if(withVelocity){
          const d=2*b1+2*x*d1-d2;
          d2=d1;d1=d;
        }
        b2=b1;b1=b;
      }
      pos.push(word(offset)+x*b1-b2);
      if(withVelocity)vel.push((b1+x*d1-d2)/radius);
    }
    return {pos,vel};
  }
  function barycentric(name,t){
    const {pos}=read(name,t);
    return name==="Moon"?add(read("EMB",t).pos,pos):pos;
  }
  function apparent(name,t){
    const emb=read("EMB",t,true),earth=read("Earth",t,true);
    const obs=add(emb.pos,earth.pos),beta=scale(add(emb.vel,earth.vel),1/C);
    let tau=0,ray;
    for(let i=0;i<6;i++){
      ray=add(barycentric(name,t-tau),obs,-1);
      const next=length(ray)/C;
      if(Math.abs(next-tau)<1e-8)break;
      tau=next;
    }
    const distance=length(ray);
    let p=unit(ray);
    if(name!=="Sun"){
      // First-order solar deflection for a finite-distance source. Evaluate
      // Sun near closest approach, limited to the light path.
      const travel=Math.max(0,Math.min(tau,dot(p,add(read("Sun",t).pos,obs,-1))/C));
      const v=add(obs,read("Sun",t-travel).pos,-1);
      const e=unit(v),q=unit(add(v,ray));
      const k=2.95325008/length(v)/Math.max(1e-6,1+dot(q,e));
      p=unit(add(p,add(scale(e,dot(p,q)),q,-dot(p,e)),k));
    }
    // Special-relativistic observer aberration. Direction only.
    const invGamma=Math.sqrt(1-dot(beta,beta));
    const direction=unit(add(scale(p,invGamma),beta,1+dot(p,beta)/(1+invGamma)));
    return scale(direction,distance/AU);
  }
  return Object.freeze({
    id:"NAIF-DE440s",sha256:SHA,
    provider(astronomy){
      // This adapter is scoped to the shared core. The annual visibility
      // and solar horizon models continue to receive their original engine.
      return {...astronomy,
        GeoVector(name,time,aberration){
          if(!Object.hasOwn(segment,name)||["Earth","EMB"].includes(name)||aberration!==true)
            throw new RangeError("Expected apparent physical graha");
          return new astronomy.Vector(...apparent(name,tdbSeconds(time)),time);
        },
        GeoMoonState(time){
          const t=tdbSeconds(time);
          const m=read("Moon",t,true),e=read("Earth",t,true);
          return new astronomy.StateVector(...scale(add(m.pos,e.pos,-1),1/AU),
            ...scale(add(m.vel,e.vel,-1),DAY/AU),time);
        }
      };
    }
  });
}
