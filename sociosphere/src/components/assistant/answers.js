const STOP_WORDS = new Set("a an and are as at be by can could do does for from get how i in is it me my of on or please show the to us want what when where which who will with your you status complaint complaints issue issues report reports ticket tickets".split(" "));

const words = (value = "") => String(value).toLowerCase().match(/[a-z0-9]+/g) || [];
const usefulWords = (value) => words(value).filter((word) => word.length > 2 && !STOP_WORDS.has(word));
const similar = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)));
const score = (query, text) => {
  const target = words(text);
  return query.filter((word) => target.some((part) => similar(word, part))).length;
};

export function belongsToColony(record, user) {
  const normalize = (value) => String(value || "").trim().toLowerCase();
  const recordId = normalize(record.communityId || record.colonyId);
  const userId = normalize(user.communityId || user.colonyId);
  if (recordId && userId) return recordId === userId;
  const recordCode = normalize(record.societyCode);
  const userCode = normalize(user.societyCode);
  if (recordCode && userCode) return recordCode === userCode;
  const recordName = normalize(record.communityName || record.colonyName || record.society || record.colony);
  const userName = normalize(user.communityName || user.society || user.colonyName);
  return Boolean(recordName && userName && recordName === userName);
}

export function isOwnIssue(issue, user) {
  const email = String(user.email || "").trim().toLowerCase();
  const issueEmail = String(issue.reportedByEmail || "").trim().toLowerCase();
  const own = (user.id && issue.reportedById && String(user.id) === String(issue.reportedById)) ||
    (email && issueEmail && email === issueEmail);
  return Boolean(own && belongsToColony(issue, user));
}

const action = (label, to) => ({ label, to });
const newest = (items, key) => [...items].sort((a, b) => (Date.parse(b[key]) || 0) - (Date.parse(a[key]) || 0));

// Deterministic matching: answers only contain data supplied by the app.
export function answerQuestion(question, { user = {}, issues = [], announcements = [], faqs = [], contacts = [], fees = [] } = {}) {
  const q = question.toLowerCase().trim();
  const tokens = usefulWords(q);

  if (/^(hi|hello|hey|hii+|hola|namaste|good\s+(morning|afternoon|evening))\b[!.?]*$/i.test(q)) {
    return {
      text: "Hi! I'm SocioBot. Ask me about your reported issues, colony notices, emergency helplines (police, ambulance, women safety), maintenance dues, or how to use SocioSphere.",
      source: "Colony assistant",
      actions: [action("Open dashboard", "/citizen/dashboard"), action("Emergency contacts", "/citizen/emergency")],
    };
  }

  const issueIntent = /\b(complaint|complaints|issue|issues|report|reports|ticket|tickets|leak|leakage)\b/.test(q);
  const tracking = /\b(my|mine|status|track|progress|update|reported|issue-\d+)\b/.test(q);
  const helpReporting = /\b(how|where)\b/.test(q) && /\b(report|file|submit|raise|create)\b/.test(q) && !tracking;

  if (/\b(police|ambulance|fire|helpline|emergency|sos|women|child|gas|lpg|electricity|power|health|aiims|mental|security|guard|rwa|highway|disaster)\b/.test(q) && !issueIntent) {
    const id =
      /\bwomen\b/.test(q) ? "e-1091" :
      /\bchild\b/.test(q) ? "e-1098" :
      /\bpolice\b/.test(q) ? "e-100" :
      /\b(ambulance|medical)\b/.test(q) ? "e-102" :
      /\bfire\b/.test(q) ? "e-101" :
      /\b(gas|lpg)\b/.test(q) ? "e-1800-180-1234" :
      /\b(electricity|power)\b/.test(q) ? "e-1912" :
      /\b(water|drain)\b/.test(q) ? "e-1916" :
      /\baiims\b/.test(q) ? "e-1911" :
      /\bmental\b/.test(q) ? "e-9152987821" :
      /\bhealth\b/.test(q) ? "e-104" :
      /\bdisaster\b/.test(q) ? "e-1070" :
      /\bhighway\b/.test(q) ? "e-1073" :
      /\b(security|guard)\b/.test(q) ? "e-colony-security" :
      /\brwa\b/.test(q) ? "e-colony-mgmt" :
      "e-112";
    const contact = contacts.find((item) => item.id === id);
    return {
      text: contact ? `${contact.name}: ${contact.number} (available on the Emergency page).` : "Open the Emergency page for available national, utility, and colony contacts.",
      source: "Emergency contacts", actions: [action("Open emergency contacts", "/citizen/emergency"), { label: "Open SOS", sos: true }],
    };
  }

  if (helpReporting) return { text: "You can describe the problem and submit it using the report form.", source: "Quick action", actions: [action("Open report form", "/citizen/report")] };

  if (issueIntent && (tracking || /\b(water|leak|leakage)\b/.test(q))) {
    const own = issues.filter((issue) => isOwnIssue(issue, user) && issue.reportType !== "crime" && !/^(crm|crime)-/i.test(String(issue.id)));
    const ids = q.match(/\bissue-\d+\b/g) || [];
    const terms = tokens.filter((word) => !["track", "progress", "update", "reported", "latest"].includes(word) && !/^\d+$/.test(word));
    const matches = newest(own.filter((item) => {
      if (ids.length) return ids.includes(String(item.id).toLowerCase());
      return terms.length === 0 || score(terms, `${item.title || ""} ${item.category || ""} ${item.description || ""}`) >= Math.min(terms.length, 2);
    }), "updatedAt");
    return {
      text: matches.length ? `Here ${matches.length === 1 ? "is your matching report" : "are your matching reports"}:` : "I couldn't find a matching report under your account in this colony.",
      items: matches.slice(0, 4).map((item) => `${item.title || "Untitled report"} (${item.id || "no ID"}) — ${item.status || "Status unavailable"}`),
      source: "Your civic reports", actions: [action("Open dashboard", "/citizen/dashboard"), action("Report an issue", "/citizen/report")],
    };
  }

  if (/\b(notice|notices|announcement|announcements|updates|bulletin)\b/.test(q)) {
    const urgent = /\b(urgent|important|priority|critical)\b/.test(q);
    const matches = newest(announcements.filter((item) => belongsToColony(item, user) && (!urgent || item.important === true || /urgent|important|critical|high/i.test(String(item.priority || "")))), "date");
    return {
      text: matches.length ? `${urgent ? "Important notices" : "Latest announcements"} for your colony:` : `No ${urgent ? "important notices" : "announcements"} found for your colony.`,
      items: matches.slice(0, 4).map((item) => `${item.title || "Untitled notice"}${item.content ? ` — ${item.content}` : ""}`),
      source: "Colony announcements", actions: [action("View announcements", "/citizen/announcements")],
    };
  }

  if (/\b(fee|fees|dues|maintenance|payment|payments|ledger)\b/.test(q) && /\b(my|mine|status|due|dues|owed|owe|balance|paid|pending)\b/.test(q)) {
    const own = fees.filter((fee) => user.id && fee.userId && String(fee.userId) === String(user.id));
    return {
      text: own.length ? "Your maintenance records:" : "I couldn't match a maintenance record to your account. Please check with your colony office.",
      items: newest(own, "date").slice(0, 3).map((fee) => `${fee.status || "Status unavailable"} — ${Number.isFinite(Number(fee.amount)) ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(fee.amount)) : "amount unavailable"}${fee.date ? ` · ${fee.date}` : ""}`),
      source: "Colony maintenance ledger",
    };
  }

  const ranked = faqs.map((faq) => ({ faq, score: score(tokens, `${faq.question || ""} ${(faq.tags || []).join(" ")}`) })).sort((a, b) => b.score - a.score);
  const best = ranked[0];
  if (best && best.score >= 2 && best.faq.answer) {
    const link = best.faq.action?.link;
    return { text: best.faq.answer, source: `FAQ: ${best.faq.question}`, actions: link?.startsWith("/") && !link.startsWith("//") ? [action(best.faq.action.label || "Learn more", link)] : [action("Browse FAQs", "/citizen/faqs")] };
  }
  return { text: "I couldn't find a reliable match. Try asking about your report status, colony notices, emergency contacts, or maintenance dues.", source: "No matching answer", actions: [action("Browse FAQs", "/citizen/faqs")] };
}
