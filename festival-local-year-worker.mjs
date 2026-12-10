async function loadCatalogue(){
  const response=await fetch(new URL("./data/festival-content-master.json",import.meta.url));
  if(!response.ok)throw new Error("Festival catalogue unavailable");
  return response.json();
}

self.onmessage=async ({data:{year,location,key}})=>{
  try{
    // Start the astronomy, rules and catalogue requests together. The rules
    // module is also used by the audit, so do not fetch or parse a second copy.
    const [{calculateLocalPartialFestivalYear},{annualDwadashiRules:rules},astronomy,catalogue]=await Promise.all([
      import("./scripts/calculate-local-partial-festival-year.mjs"),
      import("./scripts/annual-shared-slot-evidence.mjs"),
      import("https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/esm/astronomy.js"),
      loadCatalogue()
    ]);
    const data=await calculateLocalPartialFestivalYear({year,location,rules,catalogue,astronomy});
    self.postMessage({key,year,data});
  }catch(error){
    self.postMessage({key,year,error:error instanceof Error?error.message:String(error)});
  }
};

// Reply only after the request handler is registered.
self.postMessage({type:"ready"});
