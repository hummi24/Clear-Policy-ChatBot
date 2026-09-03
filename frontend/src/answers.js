// Canned demo answers, ported verbatim from the design mockup's
// data-dc-script block (project "Chatbot UI mockups",
// "UN Policy Assistant.dc.html"). These stand in until this UI is wired to
// a real backend (see api.js).
export const CANNED = [
  {
    text: "Home leave travel is granted once every 24 months for staff serving at designated duty stations, and once every 12 months at duty stations with especially difficult conditions. Eligibility begins after 12 months of qualifying service.",
    cite: "Staff Rule 5.2 (a)–(c) · ST/AI/2015/2 §4 · updated 12 Jun 2026",
  },
  {
    text: "The daily subsistence allowance is set by ICSC for each duty station and covers lodging, meals and incidental expenses. Claims above the published rate need written authorisation from the certifying officer before travel.",
    cite: "ST/AI/2013/3 §12 · ICSC DSA circular, Aug 2026",
  },
  {
    text: "Before any award above USD 40,000, a vendor sanction and eligibility check must be recorded in the procurement file, including UN Global Marketplace status and the consolidated sanctions list screening.",
    cite: "Procurement Manual rev. 8 §9.4 · ST/SGB/2018/1",
  },
];

export const OUTSIDE_ACTIVITY_ANSWER = {
  text: "Outside activities, including honours, gifts and remuneration from any external source, require prior written approval from the Secretary-General through your head of office. Approval is refused where the activity conflicts with your official functions or the interests of the Organization.",
  cite: "Staff Regulation 1.2 (n)–(p) · ST/AI/2000/13 §6",
};

export const SUGGESTIONS = [
  { cat: "Leave", q: "How often can I take home leave travel?", answer: CANNED[0] },
  { cat: "Travel", q: "How is the travel allowance rate determined for an official mission?", answer: CANNED[1] },
  { cat: "Procurement", q: "When is a vendor sanction check required?", answer: CANNED[2] },
  { cat: "Conduct", q: "Do I need approval for an outside activity?", answer: OUTSIDE_ACTIVITY_ANSWER },
];
