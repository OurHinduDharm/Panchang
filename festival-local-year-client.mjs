import {isPartialFestivalYear,isFirstFestivalMonth} from "./festival-partial-year.mjs";

export function normalizeFestivalObserver(location){
  if(!location||location.elevationStatus==="unknown"||
     location.timeZone!=="Asia/Kolkata"||
     ![location.lat,location.lon,location.elevation].every(Number.isFinite)||
     Math.abs(location.lat)>63||Math.abs(location.lon)>180||
     location.elevation< -500||location.elevation>10000)
    throw new Error("Exact IST festival observer required");
  const name=String(location.name||"").trim();
  if(!name)throw new Error("Location name unavailable");
  return {name,latitude:location.lat,longitude:location.lon,elevation:location.elevation,timezone:location.timeZone};
}

export function isCanonicalFestivalObserver(location){
  return location.latitude===29.5828&&location.longitude===80.2182&&
    location.elevation===1650&&location.timezone==="Asia/Kolkata";
}

export function festivalObserverCacheKey(year,location){
  return JSON.stringify([year,location.latitude,location.longitude,location.elevation,location.timezone,location.name]);
}

// One in-flight worker; month changes reuse the same annual calculation.
// Coordinates stay in memory, never in a persistent store.
let pending=null;
export function cancelLocalFestivalYear(){
  if(pending)pending.cancel();
}
export function loadLocalFestivalYear(year,location,month,onFirstMonth){
  function subscribe(task){
    task.month=month;
    task.onFirstMonth=onFirstMonth;
    const existing=task.firstMonths.get(month);
    if(existing)task.onFirstMonth?.(existing);
    else task.prioritize?.(month);
    return task.promise;
  }
  const key=festivalObserverCacheKey(year,location);
  if(pending?.key===key)return subscribe(pending);
  cancelLocalFestivalYear();
  let worker,url,timer,resolvePromise,rejectPromise;
  const promise=new Promise((resolve,reject)=>{resolvePromise=resolve;rejectPromise=reject;});
  const task={key,promise,month,onFirstMonth,firstMonths:new Map(),cancel:()=>finish(new DOMException("Aborted","AbortError"))};
  pending=task;
  function finish(error,data){
    if(pending!==task)return;
    pending=null;
    clearTimeout(timer);
    if(worker)worker.terminate();
    if(url)URL.revokeObjectURL(url);
    if(error)rejectPromise(error);else resolvePromise(data);
  }
  try{
    // A same-origin blob bootstrap is necessary on Blogger; its only code
    // imports the fixed shared worker URL, not any user-provided text.
    const scriptUrl=new URL("./festival-local-year-worker.mjs",import.meta.url);
    url=URL.createObjectURL(new Blob(["import "+JSON.stringify(scriptUrl.href)+";"],{type:"text/javascript"}));
    worker=new Worker(url,{type:"module"});
    let requestSent=false;
    task.prioritize=month=>{
      if(!requestSent)return;
      try{worker.postMessage({type:"prioritize",key,month});}
      catch(error){finish(error);}
    };
    worker.onmessage=({data:reply})=>{
      if(reply?.type==="ready"){
        if(!requestSent){
          requestSent=true;
          try{worker.postMessage({key,year,location,month:task.month});}
          catch(error){finish(error);}
        }
        return;
      }
      if(!requestSent)return;
      if(reply?.key!==key||reply.year!==year)return;
      if(reply?.type==="first-month"){
        if(isFirstFestivalMonth(reply.data,year,reply.month,location.name)){
          task.firstMonths.set(reply.month,reply.data);
          if(reply.month===task.month)task.onFirstMonth?.(reply.data);
        }
        return;
      }
      if(reply.error)return finish(new Error(reply.error));
      if(!isPartialFestivalYear(reply.data,year,location.name))return finish(new Error("Invalid local calendar"));
      finish(null,reply.data);
    };
    worker.onerror=()=>finish(new Error("Local calendar calculation unavailable"));
    worker.onmessageerror=()=>finish(new Error("Invalid worker reply"));
    timer=setTimeout(()=>finish(new Error("Local calendar calculation timed out")),180000);
  }catch(error){finish(error);}
  return promise;
}
