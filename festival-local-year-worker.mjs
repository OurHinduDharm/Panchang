import * as astronomy from "https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/esm/astronomy.js";
import {calculateLocalPartialFestivalYear} from "./scripts/calculate-local-partial-festival-year.mjs";

async function loadJson(path){
  const response=await fetch(new URL(path,import.meta.url));
  if(!response.ok)throw new Error("Festival rules unavailable");
  return response.json();
}

self.onmessage=async ({data:{year,location,key}})=>{
  try{
    const [rules,catalogue]=await Promise.all([
      loadJson("./data/dwadashi-vrata-rules.json"),loadJson("./data/festival-content-master.json")
    ]);
    const data=await calculateLocalPartialFestivalYear({year,location,rules,catalogue,astronomy});
    self.postMessage({key,year,data});
  }catch(error){
    self.postMessage({key,year,error:error instanceof Error?error.message:String(error)});
  }
};

// Static imports can suspend on top-level await. The first request must
// not be sent until this module has installed its message handler.
self.postMessage({type:"ready"});
