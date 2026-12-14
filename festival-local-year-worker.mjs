async function loadCatalogue(){
  const response=await fetch(new URL("./data/festival-content-master.json",import.meta.url));
  if(!response.ok)throw new Error("Festival catalogue unavailable");
  return response.json();
}

let active=null;
self.onmessage=async ({data:{type,year,month,location,key}})=>{
  if(type==="prioritize"){
    if(active?.key===key){
      active.month=month;
      active.showMonth?.();
    }
    return;
  }
  if(active)return;
  active={key,month};
  try{
    const shared=Promise.all([
      import("./scripts/annual-festival-panchang-sample.mjs"),
      import("https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/esm/astronomy.js"),
      loadCatalogue()
    ]);
    // Start the remaining dependency downloads in parallel. They must
    // never stand between the first month and its recurring cards.
    const firstModule=import("./scripts/calculate-first-festival-month.mjs").catch(()=>null);
    const annualModules=Promise.all([
      import("./scripts/calculate-local-partial-festival-year.mjs"),
      import("./scripts/annual-shared-slot-evidence.mjs")
    ]);
    annualModules.catch(()=>{}); // the annual await below surfaces any error
    const [{annualFestivalPanchangSampler},astronomy,catalogue]=await shared;
    const sample=annualFestivalPanchangSampler(astronomy),samples=new Map();
    // Both stages use the same observer/calendar/options and noon input.
    // Use worker memory only; reuse the preview's actual astronomy, not UI cards.
    const samplePanchang=(date,observer,options)=>{
      const instant=date.getTime();
      if(!samples.has(instant))samples.set(instant,sample(date,observer,options));
      return samples.get(instant);
    };
    const attempted=new Set();
    try{
      const {calculateFirstFestivalMonth}=await firstModule??{};
      if(calculateFirstFestivalMonth)active.showMonth=()=>{
        const month=active.month;
        if(attempted.has(month))return;
        attempted.add(month);
        try{
          const data=calculateFirstFestivalMonth({year,month,location,catalogue,samplePanchang});
          self.postMessage({type:"first-month",key,year,month,data});
        }catch{/* a partial calculation must not obstruct the full audited result */}
      };
    }catch{/* absence of the optional first batch still allows an annual result */}
    active.showMonth?.();
    const [{calculateLocalPartialFestivalYear},{annualDwadashiRules:rules}]=await annualModules;
    // A macrotask yield (not Promise.resolve) lets queued prioritize messages
    // run while annual sampling is in progress. The same worker and sample
    // cache remain active; no parallel recalculation of the year is started.
    const yieldToWorker=()=>new Promise(resolve=>setTimeout(resolve,0));
    const data=await calculateLocalPartialFestivalYear({year,location,rules,catalogue,astronomy,samplePanchang,yieldToWorker});
    self.postMessage({key,year,data});
  }catch(error){
    self.postMessage({key,year,error:error instanceof Error?error.message:String(error)});
  }
};

// Reply only when the request handler is registered.
self.postMessage({type:"ready"});
