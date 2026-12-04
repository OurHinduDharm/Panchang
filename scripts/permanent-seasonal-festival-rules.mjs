// Each binding carries a source decision and delegates to the existing
// local Panchanga resolver. An unresolved calculation stays unresolved.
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
  }
];
