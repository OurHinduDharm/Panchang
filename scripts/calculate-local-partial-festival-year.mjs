import {generateYear} from "./generate-annual-dwadashi-review.mjs";
import {calculateDirectAnnualScope} from "./calculate-direct-annual-scope.mjs";
import {buildPartialRelease} from "./build-partial-festival-release.mjs";

// The same rule engine, coverage audit and release gate as the offline cache.
// No historical city-specific dates enter this calculation.
export async function calculateLocalPartialFestivalYear({year,location,rules,catalogue,astronomy,onProgress=()=>{}}){
  if(!Number.isInteger(year)||year<2031||year>2040||
     !location||typeof location.name!=="string"||!location.name.trim()||
     ![location.latitude,location.longitude,location.elevation].every(Number.isFinite)||
     Math.abs(location.latitude)>63||Math.abs(location.longitude)>180||
     location.elevation< -500||location.elevation>10000||location.timezone!=="Asia/Kolkata"||
     !rules||!Array.isArray(catalogue?.templates)||!astronomy)
    throw new Error("Invalid local annual festival input");
  const years=[];
  for(let y=year-1;y<=year+1;y++){
    onProgress(y);
    const {annualReview}=await generateYear(y,{location,rules,includeLegacyCatalogue:false,
      includeLocalEclipseEvidence:y===year});
    years.push(annualReview);
  }
  const [previous,annual,next]=years;
  const result=calculateDirectAnnualScope({annual,previous,next,catalogue,astronomy});
  return buildPartialRelease(result,year,location.name);
}
