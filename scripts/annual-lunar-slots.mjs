// Explicit source identities checked against a second approved catalogue year.
// The reference date identifies that source card and never enters the calculation.
export const lunarSlots = [
  ["नर्मदा जयंती", "माघ", 6, "2029-01-22"],
  ["ललिता षोडशी महाविद्या जयंती", "माघ", 14, "2029-01-30"],
  ["गुरु रविदास जयंती", "माघ", 14, "2029-01-30"],
  ["यशोदा जयंती", "फाल्गुन", 20, "2028-02-15"],
  ["शबरी जयंती", "फाल्गुन", 21, "2026-02-08"],
  ["साधक बामाखेपा आविर्भाव तिथि", "फाल्गुन", 28, "2029-02-11"],
  ["फुलेरा दूज", "फाल्गुन", 1, "2028-02-27"],
  ["श्री महालक्ष्मी जयंती", "फाल्गुन", 14, "2029-02-28"],
  ["चैतन्य महाप्रभु जयंती", "फाल्गुन", 14, "2029-02-28"],
  ["रंग पंचमी", "चैत्र", 19, "2028-03-15"],
  ["शीतला सप्तमी", "चैत्र", 21, "2028-03-16"],
  ["झूलेलाल जयंती", "चैत्र", 1, "2027-04-08"],
  ["लक्ष्मी पंचमी", "चैत्र", 4, "2029-04-19"],
  ["श्री वल्लभाचार्य जयंती", "वैशाख", 25, "2026-04-13"],
  ["आदि शंकराचार्य जयंती", "वैशाख", 4, "2029-05-18"],
  ["सूरदास जयंती", "वैशाख", 4, "2029-05-18"],
  ["गंगा सप्तमी", "वैशाख", 6, "2029-05-20"],
  ["नारद जयंती", "ज्येष्ठ", 15, "2027-05-21"],
  ["महेश नवमी", "ज्येष्ठ", 8, "2027-06-12"],
  ["स्वामी अखण्डानन्द सरस्वती जयंती", "श्रावण", 29, "2029-08-10"],
  ["धर्मसम्राट करपात्री जी महाराज जयंती", "श्रावण", 1, "2029-08-11"],
  ["हरियाली तीज", "श्रावण", 2, "2029-08-12"],
  ["गोस्वामी तुलसीदास जयंती", "श्रावण", 6, "2029-08-16"],
  ["कजरी तीज", "भाद्रपद", 17, "2029-08-27"],
  ["श्री उड़िया बाबा जयंती", "भाद्रपद", 21, "2029-08-31"],
  ["ऋषि पंचमी", "भाद्रपद", 4, "2029-09-12"],
  ["भुवनेश्वरी महाविद्या जयंती", "भाद्रपद", 11, "2028-08-31"],
  ["वाल्मीकि जयंती", "आश्विन", 14, "2029-10-22"],
  ["मीराबाई जयंती", "आश्विन", 14, "2029-10-22"],
  ["चित्रगुप्त पूजा", "कार्तिक", 1, "2027-10-31"],
  ["लाभ पंचमी", "कार्तिक", 4, "2028-10-22"],
  ["गोपाष्टमी", "कार्तिक", 7, "2029-11-13"],
  ["कंस वध", "कार्तिक", 9, "2029-11-15"],
  ["विवाह पंचमी", "मार्गशीर्ष", 4, "2029-12-10"],
  // Catalogue tithi only; distinct from Krishna Matsya and the Varaha Purana sequence.
  ["मत्स्य द्वादशी", "मार्गशीर्ष", 11, "2027-12-10"],
  ["दत्तात्रेय जयंती", "मार्गशीर्ष", 14, "2029-12-20"],
  ["त्रिपुरभैरवी महाविद्या जयंती", "मार्गशीर्ष", 14, "2029-12-20"],
  ["अन्नपूर्णा जयंती", "मार्गशीर्ष", 14, "2029-12-20"],
  // Historical catalogue witnesses only: no bath, puja, fast or parana
  // precedence inferred. Janaki Ashtami is distinct from Vaishakha Sita Navami.
  ["मौनी अमावस्या", "माघ", 29, "2027-02-06"],
  ["जानकी जयंती (सीता अष्टमी)", "फाल्गुन", 22, "2027-02-28"],
  // The approved 2026 card explicitly uses both names for the same observance.
  ["यमुना छठ", "चैत्र", 5, "2026-03-24"],
  ["यमुना जयंती", "चैत्र", 5, "2026-03-24"],
  ["श्री कमला महाविद्या जयंती", "कार्तिक", 29, "2029-11-05"],
  ["बाबा नीब करौरी जयंती", "मार्गशीर्ष", 7, "2029-12-13"],
  // These are independent lunar-slot observations, not a final rule for
  // Holika/Janmashtami-relative celebrations, bathing, puja or marriage.
  ["होली", "चैत्र", 15, "2027-03-22"],
  ["धुलेंडी", "चैत्र", 15, "2027-03-22"],
  ["भाई दूज", "चैत्र", 16, "2027-03-24"],
  ["भ्रातृ द्वितीया", "चैत्र", 16, "2027-03-24"],
  ["शीतला अष्टमी", "चैत्र", 22, "2027-03-30"],
  ["बसोड़ा", "चैत्र", 22, "2027-03-30"],
  ["गौरी पूजन", "चैत्र", 2, "2028-03-29"],
  ["गणगौर", "चैत्र", 2, "2028-03-29"],
  ["दही हांडी", "भाद्रपद", 23, "2027-08-26"],
  ["अनंत चतुर्दशी", "भाद्रपद", 13, "2027-09-14"],
  ["गणेश विसर्जन", "भाद्रपद", 13, "2027-09-14"],
  ["हनुमान पूजा", "कार्तिक", 28, "2027-10-27"],
  ["गोवर्धन पूजा", "कार्तिक", 0, "2027-10-30"],
  ["अन्नकूट", "कार्तिक", 0, "2027-10-30"],
  ["तुलसी विवाह", "कार्तिक", 11, "2027-11-11"],
  // The beginning and completion are separate lunar-slot observations.
  // Do not select the completion by adding a fixed number of civil days.
  ["जयापार्वती व्रत प्रारम्भ", "आषाढ़", 12, "2027-07-16"],
  ["जयापार्वती व्रत समापन", "श्रावण", 17, "2027-07-21"],
];

// Independently documented observance identities, separate from OHD
// historical-card witnesses. These sources establish the lunar slot,
// not an unambiguous local ritual window or publication decision.
export const sourceConfirmedLunarSlots = [
  ["भीष्म अष्टमी", "माघ", 7, "https://www.drikpanchang.com/festivals/bhishma-ashtami/bhishma-ashtami-date-time.html?year=2026"],
  ["भीष्म तर्पण", "माघ", 7, "https://www.shubhdarshika.in/mr-en/info/bhishma-ashtami"],
  ["श्रीरामकृष्ण परमहंस जयंती", "फाल्गुन", 1, "https://www.drikpanchang.com/hindu-saints/ramakrishna/ramakrishna-paramahamsa-jayanti.html?year=2025"],
  ["महाराणा प्रताप जयंती", "ज्येष्ठ", 2, "https://www.maharanapratapsmaraksamiti.org/event/maharana-pratap-jayanti/"],
  ["मध्वाचार्य जयंती", "आश्विन", 9, "https://www.drikpanchang.com/hindu-saints/madhvacharya/madhvacharya-jayanti.html"],
  // Source-supported lunar geometry only. Sikh calendar policy and
  // the two Pausha occurrences remain separate questions for review.
  ["श्री गुरु गोबिंद सिंह जयंती", "पौष", 6, "https://www.drikpanchang.com/calendars/indian/sikh-festivals/jayanti/guru-gobind-jayanti-date.html?year=2027"],
  ["तारा महाविद्या जयंती", "चैत्र", 8, "https://www.drikpanchang.com/festivals/lunar-month/festivals-chaitra.html?lang=en"],
  ["आद्याकाली महाविद्या जयंती", "भाद्रपद", 22, "https://www.drikpanchang.com/festivals/month/festivals-september.html?year=2026"],
  ["विंध्यवासिनी जयंती", "भाद्रपद", 22, "https://www.drikpanchang.com/festivals/month/festivals-september.html?year=2026"],
  ["गोवत्स द्वादशी (बछबारस)", "भाद्रपद", 26, "https://www.drikpanchang.com/festivals/bachha-baras/bachha-baras-dwadashi-date-time.html?year=2026"],
  ["ललिता सप्तमी", "भाद्रपद", 6, "https://www.drikpanchang.com/festivals/month/festivals-september.html?year=2026"],
  ["दूर्वाष्टमी", "भाद्रपद", 7, "https://www.drikpanchang.com/festivals/month/festivals-september.html?year=2026"],
  ["दशावतार व्रत", "भाद्रपद", 9, "https://www.drikpanchang.com/festivals/month/festivals-september.html?year=2026"],
  ["महालक्ष्मी व्रत समापन", "आश्विन", 22, "https://www.drikpanchang.com/festivals/lunar-month/festivals-ashwina.html"],
  ["वैकुण्ठ चतुर्दशी", "कार्तिक", 13, "https://www.drikpanchang.com/festivals/vaikuntha-chaturdashi/vaikuntha-chaturdashi-date-time.html?year=2026"],
  // This is only the lunar slot; venue-specific Arunodaya in Kashi is
  // NOT obtained from the default observer, and must be resolved separately.
  ["मणिकर्णिका स्नान", "कार्तिक", 13, "https://www.drikpanchang.com/vrats/vishweshwara-vrata/manikarnika-snan-date-time.html"],
];
