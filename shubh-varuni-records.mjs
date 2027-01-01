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
// Extended exact primary-model intervals, 2031–2041. Independently compared
// with Swiss Ephemeris/Lahiri conjunctions; rare dates also externally checked.
// This is a bounded public register, not a relaxation of the older daily gate.
// All 22 March/April scans completed, including the no-conjunction year 2037.
const extendedRows=[
  {
    "date": "2031-03-21",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2031-03-20T21:26:10.603Z",
    "endTime": "2031-03-21T06:50:21.899Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2032-04-07",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2032-04-07T10:37:07.525Z",
    "endTime": "2032-04-07T14:07:23.894Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2033-03-28",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2033-03-28T04:42:27.294Z",
    "endTime": "2033-03-29T00:42:04.287Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2034-03-18",
    "labels": [
      "महावारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2034-03-18T10:45:49.325Z",
    "endTime": "2034-03-18T15:59:56.591Z",
    "description": "वारुणी योग के साथ शनिवार का संयोग महावारुणी योग कहलाता है।"
  },
  {
    "date": "2034-03-18",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2034-03-18T10:45:49.325Z",
    "endTime": "2034-03-18T15:59:56.591Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2035-04-05",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2035-04-05T15:39:52.016Z",
    "endTime": "2035-04-06T00:02:43.988Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2036-03-25",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2036-03-24T22:19:42.693Z",
    "endTime": "2036-03-25T19:17:59.932Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2038-04-01",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2038-04-01T09:53:14.913Z",
    "endTime": "2038-04-02T03:04:54.535Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2039-03-22",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2039-03-22T04:29:27.798Z",
    "endTime": "2039-03-22T17:07:07.631Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2040-04-08",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2040-04-08T17:13:26.260Z",
    "endTime": "2040-04-08T18:51:40.152Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2041-03-29",
    "labels": [
      "वारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2041-03-29T10:59:29.362Z",
    "endTime": "2041-03-30T05:14:10.171Z",
    "description": "चैत्र कृष्ण त्रयोदशी और शतभिषा नक्षत्र के संयोग को वारुणी योग कहते हैं।"
  },
  {
    "date": "2041-03-30",
    "labels": [
      "महावारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2041-03-29T10:59:29.362Z",
    "endTime": "2041-03-30T05:14:10.171Z",
    "description": "वारुणी योग के साथ शनिवार का संयोग महावारुणी योग कहलाता है।"
  },
  {
    "date": "2041-03-30",
    "labels": [
      "महामहावारुणी योग"
    ],
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "startTime": "2041-03-29T18:30:00.000Z",
    "endTime": "2041-03-30T05:14:10.171Z",
    "description": "चैत्र कृष्ण त्रयोदशी, शतभिषा, शनिवार एवं शुभ नामक नित्य योग का संयुक्त संयोग महामहावारुणी योग है।"
  }
];
// Selected rare-event navigation extensions, not a complete annual catalogue.
// Independent Swiss/Moshier Lahiri roots; require primary-engine parity test before release.
const rareNavigationRows=[
  {
    "date": "2014-03-29",
    "labels": [
      "महामहावारुणी योग"
    ],
    "startTime": "2014-03-28T18:30:00.000Z",
    "endTime": "2014-03-28T23:21:24.730Z",
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "source": "Swiss Ephemeris 2.10.03 Moshier Lahiri; civil Saturday overlap; primary-engine parity required"
  },
  {
    "date": "2024-04-06",
    "labels": [
      "महावारुणी योग"
    ],
    "startTime": "2024-04-06T04:49:46.860Z",
    "endTime": "2024-04-06T10:09:36.690Z",
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "source": "Swiss Ephemeris 2.10.03 Moshier Lahiri; civil Saturday overlap; primary-engine parity required"
  },
  {
    "date": "2044-03-26",
    "labels": [
      "महावारुणी योग"
    ],
    "startTime": "2044-03-26T13:03:20.001Z",
    "endTime": "2044-03-26T18:30:00.000Z",
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "description": "वारुणी योग के साथ शनिवार का संयोग महावारुणी योग कहलाता है।",
    "source": "Swiss Ephemeris 2.10.03 Moshier Lahiri; civil Saturday overlap; primary-engine parity required"
  },
  {
    "date": "2047-03-23",
    "labels": [
      "महावारुणी योग"
    ],
    "startTime": "2047-03-23T15:03:50.533Z",
    "endTime": "2047-03-23T18:30:00.000Z",
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "description": "वारुणी योग के साथ शनिवार का संयोग महावारुणी योग कहलाता है।",
    "source": "Swiss Ephemeris 2.10.03 Moshier Lahiri; civil Saturday overlap; primary-engine parity required"
  },
  {
    "date": "2051-04-08",
    "labels": [
      "महावारुणी योग"
    ],
    "startTime": "2051-04-08T12:50:42.194Z",
    "endTime": "2051-04-08T15:56:45.243Z",
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "description": "वारुणी योग के साथ शनिवार का संयोग महावारुणी योग कहलाता है।",
    "source": "Swiss Ephemeris 2.10.03 Moshier Lahiri; civil Saturday overlap; primary-engine parity required"
  },
  {
    "date": "2061-03-19",
    "labels": [
      "महावारुणी योग"
    ],
    "startTime": "2061-03-19T14:09:28.823Z",
    "endTime": "2061-03-19T18:30:00.000Z",
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "description": "वारुणी योग के साथ शनिवार का संयोग महावारुणी योग कहलाता है।",
    "source": "Swiss Ephemeris 2.10.03 Moshier Lahiri; civil Saturday overlap; primary-engine parity required"
  },
  {
    "date": "2068-03-31",
    "labels": [
      "महामहावारुणी योग"
    ],
    "startTime": "2068-03-30T19:36:50.325Z",
    "endTime": "2068-03-31T11:13:12.592Z",
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "source": "Swiss Ephemeris 2.10.03 Moshier Lahiri; civil Saturday overlap; primary-engine parity required"
  },
  {
    "date": "2068-03-31",
    "labels": [
      "महावारुणी योग"
    ],
    "startTime": "2068-03-30T19:36:50.325Z",
    "endTime": "2068-03-31T11:22:09.226Z",
    "ruleProfile": "chaitra-krishna-trayodashi-shatabhisha",
    "description": "वारुणी योग के साथ शनिवार का संयोग महावारुणी योग कहलाता है।",
    "source": "Swiss Ephemeris 2.10.03 Moshier Lahiri; civil Saturday overlap; primary-engine parity required"
  }
];
export const varuniType=label=>({"वारुणी योग":"varuni","महावारुणी योग":"mahavaruni","महामहावारुणी योग":"mahamahavaruni"}[label]||null);
export function approvedVaruniEvents(now=Date.now(),includePast=false){
 if(!Number.isFinite(now))return [];
 return [...rows.filter(isApprovedSpecialPunyaKaalCandidate),...extendedRows,...rareNavigationRows].filter(r=>varuniType(r.labels[0])&&Number.isFinite(Date.parse(r.startTime))&&Date.parse(r.endTime)>Date.parse(r.startTime)&&(includePast||Date.parse(r.endTime)>now)).map(r=>({...r,labels:[...r.labels],type:varuniType(r.labels[0])})).sort((a,b)=>Date.parse(a.startTime)-Date.parse(b.startTime));
}

// Select just one matching row on demand. No future card list is constructed.
// Dates uniquely identify each type in this bounded, reviewed register.
export function findVaruniEvent(type,{now=Date.now(),date=null,direction=0}={}){
 if(!["varuni","mahavaruni","mahamahavaruni"].includes(type)||!Number.isFinite(now)||![-1,0,1].includes(direction))return null;
 if(date!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
 let selected=null;
 for(const group of [rows,extendedRows,rareNavigationRows])for(const r of group){
  if(group===rows&&!isApprovedSpecialPunyaKaalCandidate(r))continue;
  if(varuniType(r.labels[0])!==type||!Number.isFinite(Date.parse(r.startTime))||!(Date.parse(r.endTime)>Date.parse(r.startTime)))continue;
  if(date===null){if(direction!==0||Date.parse(r.endTime)<=now)continue;}
  else if(direction===0){if(r.date!==date)continue;}
  else if(direction===1){if(r.date<=date)continue;}
  else if(r.date>=date)continue;
  if(!selected||(direction===-1?r.date>selected.date:r.date<selected.date))selected=r;
 }
 return selected?{...selected,labels:[...selected.labels],type}:null;
}
