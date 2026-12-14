import {forwardAngleIntervals} from "../muhurta-intervals.mjs";
import {lagnaIntervals} from "../hal-pravahan.mjs";
import {calculateLagna} from "../muhurta-lagna-geometry.mjs";
import {subdivisions} from "./sphuta-v1.mjs";
import {DAY,ABHIJIT_END} from "./astronomy.mjs";

const HOUR=3600000;
const sector=x=>{
  const {nakshatra,pada}=subdivisions(x);
  return 4*(nakshatra-1)+pada-1;
};

// The forward-only provider cannot discover retrograde returns. Sample in short
// brackets and subdivide even equal-sector endpoints near a possible turning
// point. The curvature guard is a numerical search heuristic, not an orbit law.
export function movingPadaIntervals({start,end,angleAt}) {
  return movingIntervals(start,end,angleAt,x=>{
    const index=sector(x);
    return {index,margin:Math.min(x-index*360/108,(index+1)*360/108-x)};
  });
}

function movingIntervals(start,end,angleAt,measure) {
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start||end-start>30*HOUR)
    throw new RangeError("One observing day required");
  const rows=[],cache=new Map();
  function read(t){
    if(cache.has(t))return cache.get(t);
    const x=angleAt(t);
    if(!Number.isFinite(x)||x<0||x>=360)throw new RangeError("Invalid planetary angle");
    const p=measure(x);
    cache.set(t,p);
    return p;
  }
  let from=start,index=read(start).index;
  function scan(lo,hi){
    const a=read(lo),b=read(hi);
    if(a.index===b.index){
      // The linear interpolation error is bounded by M * dt^2 / 8 for a
      // smooth trajectory with |acceleration| <= M (guard 12 deg/day^2).
      if(hi-lo<=1000||Math.min(a.margin,b.margin)>1.5*((hi-lo)/DAY)**2)return;
    }
    if(hi-lo>1){
      const mid=Math.floor((lo+hi)/2);
      scan(lo,mid);scan(mid,hi);
    }else{
      if(index!==a.index||![1,107].includes((b.index-a.index+108)%108))
        throw new RangeError("Unbracketed planet crossing");
      rows.push({start:from,end:hi,index});
      from=hi;index=b.index;
    }
  }
  for(let a=start;a<end-1;a+=HOUR)scan(a,Math.min(end-1,a+HOUR));
  rows.push({start:from,end,index});
  return rows;
}

// The beginning of Abhijit is already a pada boundary. Its end falls
// inside quarter 84. For six-varga detail, D9 covers D1 and D3, and D12
// covers D2 and all but one unequal D30 cut per sign (BPHS ch. 7).
export function extraAngularCuts(sky,parts,withVargas){
  const cuts=[];
  const bodies=["Moon","Sun","Mercury","Venus","Mars","Jupiter","Saturn",sky.nodeModel+"Rahu",sky.nodeModel+"Ketu"];
  if(withVargas)bodies.push("lagnaPada");
  for(const body of bodies){
    const angleAt=body==="lagnaPada"?t=>calculateLagna(sky.epoch(t).frame()).sidereal:
      t=>sky.epoch(t).instant.angle(body);
    for(const {index,start,end} of parts[body]){
      const targets=[];
      if(index===84&&body!=="lagnaPada")targets.push(ABHIJIT_END);
      if(withVargas){
        const sign=Math.floor(index/9);
        const left=index*360/108,right=(index+1)*360/108;
        const inside=x=>{if(x>left&&x<right)targets.push(x)};
        for(let i=1;i<12;i++)inside(30*sign+2.5*i);
        inside(30*sign+(sign%2===0?18:12));
      }
      for(const target of targets){
        const spans=movingIntervals(start,end,angleAt,
          x=>({index:Number(x>=target),margin:Math.abs(x-target)}));
        for(const p of spans.slice(1))cuts.push(p.start);
      }
    }
  }
  return cuts;
}

const GHATI=24*60000;
const firstGhatis={0:3,5:6,8:5,9:6,12:9,14:3};
export function yogaCutoff(index,begin,finish){
  if(!Number.isInteger(index)||index<0||index>26||!Number.isSafeInteger(begin)||
     !Number.isSafeInteger(finish)||finish<=begin)throw new RangeError("Invalid full yoga");
  if(index===16||index===26)return finish;
  if(index===18)return begin+Math.ceil((finish-begin)/2);
  return Math.min(finish,begin+(firstGhatis[index]??0)*GHATI);
}

// Recover the whole yoga before clipping. Sunrise is not its start.
function yogaPeriods(sky,start,end){
  const angleAt=t=>sky.epoch(t).instant.angle("Yoga");
  const periods=[];
  for(const [lo,hi] of [[start-30*HOUR,start],[start,end],[end,end+30*HOUR]]){
    for(const p of forwardAngleIntervals({start:lo,end:hi,divisions:27,angleAt})){
      if(periods.at(-1)?.index===p.index)periods.at(-1).end=p.end;
      else periods.push(p);
    }
  }
  const parts=[];
  for(const p of periods){
    if(p.end<=start||p.start>=end)continue;
    if(p.start===start-30*HOUR||p.end===end+30*HOUR)throw new Error("No complete yoga bracket");
    const cutoff=yogaCutoff(p.index,p.start,p.end);
    for(const [from,to,barred] of [[p.start,cutoff,true],[cutoff,p.end,false]]){
      const a=Math.max(from,start),b=Math.min(to,end);
      if(a<b)parts.push({start:a,end:b,index:p.index,barred,begin:p.start,finish:p.end,cutoff});
    }
  }
  return parts;
}

export function transitions(sky,start,end,{lagnaNavamsha=false}={}){
  const asc=t=>calculateLagna(sky.epoch(t).frame());
  const forward=(kind,divisions)=>forwardAngleIntervals({start,end,divisions,
    angleAt:t=>sky.epoch(t).instant.angle(kind)});
  // Each karana boundary covers a potential tithi/paksha change, each
  // lunar quarter covers a potential nakshatra and rashi change.
  const parts={karana:forward("Karana",60),Moon:forward("Moon",108),Sun:forward("Sun",108),
    yoga:yogaPeriods(sky,start,end)};
  if(lagnaNavamsha){
    parts.lagnaPada=forwardAngleIntervals({start,end,divisions:108,stepMs:120000,angleAt:t=>asc(t).sidereal});
  }else{
    const middle=Math.min(end,start+DAY);
    const lagnas=(a,b)=>lagnaIntervals({start:a,end:b,lagnaAt:t=>asc(t).rashi});
    const list=lagnas(start,middle);
    if(end>middle){
      const rest=lagnas(middle,end);
      if(list.at(-1).index===rest[0].index)list.at(-1).end=rest.shift().end;
      list.push(...rest);
    }
    parts.lagna=list;
  }
  for(const body of ["Mercury","Venus","Mars","Jupiter","Saturn",sky.nodeModel+"Rahu"]){
    parts[body]=movingPadaIntervals({start,end,angleAt:t=>sky.epoch(t).instant.angle(body)});
  }
  // Ketu moves through the opposite sector at each Rahu crossing.
  parts[sky.nodeModel+"Ketu"]=parts[sky.nodeModel+"Rahu"].map(r=>({...r,index:(r.index+54)%108}));
  return parts;
}

export function joinPartitions(start,end,parts,extra=[]){
  const times=new Set([start,end]);
  for(const t of extra){
    if(!Number.isSafeInteger(t))throw new RangeError("Invalid boundary");
    if(t>start&&t<end)times.add(t);
  }
  for(const rows of Object.values(parts)){
    if(!Array.isArray(rows)||!rows.length||rows[0].start!==start||rows.at(-1).end!==end)
      throw new RangeError("Missing partition edge");
    for(const [i,r] of rows.entries()){
      if(!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.end)||r.start>=r.end||
          (i>0&&rows[i-1].end!==r.start))throw new RangeError("Gap or overlap");
      times.add(r.end);
    }
  }
  return [...times].sort((a,b)=>a-b);
}
