// Compact projection of the individually approved Pithoragarh conjunctions.
// Source: existing independently calculated monthly catalogue; parity tested.
// Never promote research candidates here automatically.
import {isApprovedSpecialPunyaKaalCandidate} from "./special-punya-kaal-public-approval.mjs";
const rows=[
  {
    "date": "2026-03-17",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2026-03-17T00:52:08.083Z",
    "endTime": "2026-03-17T03:53:26.360Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2027-04-04",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2027-04-03T22:56:57.290Z",
    "endTime": "2027-04-04T11:02:55.133Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2028-03-23",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2028-03-23T05:52:19.768Z",
    "endTime": "2028-03-24T00:03:52.731Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2030-03-31",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2030-03-30T19:12:52.734Z",
    "endTime": "2030-03-31T14:19:26.614Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  }
];
export const varuniType=label=>({"वारुणी योग":"varuni","महावारुणी योग":"mahavaruni","महामहावारुणी योग":"mahamahavaruni"}[label]||null);
export function approvedVaruniEvents(now=Date.now(),includePast=false){
 if(!Number.isFinite(now))return [];
 return rows.filter(r=>isApprovedSpecialPunyaKaalCandidate(r)&&varuniType(r.labels[0])&&(includePast||Date.parse(r.endTime)>now)).map(r=>({...r,labels:[...r.labels],type:varuniType(r.labels[0])})).sort((a,b)=>Date.parse(a.startTime)-Date.parse(b.startTime));
}
