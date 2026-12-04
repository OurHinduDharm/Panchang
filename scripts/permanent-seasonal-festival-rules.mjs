// Each binding carries a source decision and delegates to the existing
// local Panchanga resolver. An unresolved calculation stays unresolved.
import {reviewAnnualSankranti} from "./annual-catalogue-evidence.mjs";
import {buildVaishakhaTritiyaComponentReview} from "./review-vaishakha-tritiya-components.mjs";
import {resolveFestivalObservanceFromAnnualPanchang} from "../festival-rule-engine.mjs";

function annualTithiDecision(observance) {
  return ({year, dailyPanchang}) => {
    const result = resolveFestivalObservanceFromAnnualPanchang({
      id: observance.ruleId, dateType: "tithi", paksha: "शुक्ल पक्ष", monthKind: "regular", ...observance
    }, year, dailyPanchang);
    return {date: result.selectedDate, evidence: result.selectionBasis ?? result.warnings?.[0]};
  };
}

export const seasonalFestivalRules = [
  {
    contentKey: "रथ सप्तमी / सूर्य जयंती",
    ruleId: "dharmasindhu-ratha-saptami-arunodaya",
    ruleVersion: "1",
    source: "धर्मसिन्धु, माघ शुक्ल सप्तमी; मौजूदा अरुणोदय एवं क्षय नियम",
    hinduTithi: "माघ शुक्ल सप्तमी",
    calculate: annualTithiDecision({
      ruleId: "ratha-saptami-review", lunarMonth: "माघ", targetTithiIndex: 6
    })
  },
  {
    contentKey: "नाग पंचमी",
    ruleId: "dharmasindhu-nag-panchami",
    ruleVersion: "1",
    source: "धर्मसिन्धु पृ. 44 और निर्णयसिन्धु पृ. 164, पंचमीनिर्णय; मौजूदा नाग पंचमी व्रत नियम",
    hinduTithi: "श्रावण शुक्ल पंचमी",
    calculate: annualTithiDecision({
      ruleId: "nag-panchami-special-review", lunarMonth: "श्रावण", targetTithiIndex: 4
    })
  },
  {
    contentKey: "श्री मातंगी महाविद्या जयन्ती",
    ruleId: "matangi-jayanti-regular-udaya",
    ruleVersion: "1",
    source: "स्वामी की अनुमोदित सामान्य तिथि नीति; research/matangi-jayanti-window-review.md",
    hinduTithi: "वैशाख शुक्ल तृतीया",
    calculate({year, dailyPanchang}) {
      const {components} = buildVaishakhaTritiyaComponentReview({year, dailyPanchang});
      const matangi = components.find(component => component.id === "matangi-jayanti");
      return {date: matangi?.candidateDate, evidence: matangi?.reason};
    }
  },
  {
    contentKey: "वराह अवतार जयंती",
    ruleId: "varaha-jayanti-aparahna",
    ruleVersion: "1",
    source: "धर्मसिन्धु एवं निर्णयसिन्धु, दशावतार जयंती; scripts/review-avatar-components.mjs",
    hinduTithi: "भाद्रपद शुक्ल तृतीया",
    calculate: annualTithiDecision({
      ruleId: "varaha-jayanti-aparahna", lunarMonth: "भाद्रपद", targetTithiIndex: 2
    })
  },
  {
    contentKey: "मीन संक्रांति",
    ruleId: "sankranti-punya-kala",
    ruleVersion: "1",
    source: "मौजूदा संक्रान्ति पुण्यकाल नियम; scripts/annual-catalogue-evidence.mjs",
    hinduTithi: "सूर्य का मीन राशि में प्रवेश",
    calculate({dailyPanchang}) {
      const row = reviewAnnualSankranti(dailyPanchang).find(item => item.rashi === "मीन");
      return row?.ingressDate && row.ingressDate === row.ritualCandidateDate
        ? {date: row.ingressDate, evidence: "Local ingress and punya kala share the same date"}
        : {};
    }
  }
];
