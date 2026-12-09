import { belongsToColony, isOwnIssue } from "./answers.js";

// Only share data relevant to this resident; omit identities and report details.
export function createAssistantContext({ user = {}, issues = [], announcements = [], fees = [], expenses = [], faqs = [], contacts = [] }) {
  const recent = (items, key) => [...items].sort((a, b) => (Date.parse(b[key]) || 0) - (Date.parse(a[key]) || 0));
  const clip = (value, max = 500) => typeof value === "string" ? value.slice(0, max) : "";
  return {
    pages: ["Home", "Dashboard", "Report Issue", "Report Crime", "Community Hub", "Events", "Lost & Found", "Emergency", "Announcements", "Maintenance", "Expenses", "Profile", "Settings", "FAQs"],
    colony: clip(user.communityName || user.society, 100),
    reports: recent(issues.filter((item) => isOwnIssue(item, user) && item.reportType !== "crime" && !/^(crm|crime)-/i.test(String(item.id))), "updatedAt").slice(0, 20).map((item) => ({ id: clip(item.id, 80), title: clip(item.title, 200), category: clip(item.category, 100), status: clip(item.status, 100), updatedAt: clip(item.updatedAt, 40) })),
    notices: recent(announcements.filter((item) => belongsToColony(item, user)), "date").slice(0, 15).map((item) => ({ title: clip(item.title, 200), content: clip(item.content, 700), important: Boolean(item.important), date: clip(item.date, 40) })),
    maintenance: fees.filter((item) => user.id && item.userId && String(user.id) === String(item.userId)).slice(0, 10).map((item) => ({ amount: item.amount, status: clip(item.status, 100), date: clip(item.date, 40) })),
    expenses: recent(expenses, "date").slice(0, 10).map((item) => ({ category: clip(item.category, 100), amount: item.amount, date: clip(item.date, 40), status: clip(item.status, 100) })),
    faqs: faqs.slice(0, 50).map((item) => ({ question: clip(item.question, 250), answer: clip(item.answer, 1000) })),
    emergencyContacts: contacts.slice(0, 30).map((item) => ({
      name: clip(item.name, 100),
      number: clip(item.number, 40),
      category: clip(item.category, 40),
      desc: clip(item.desc, 200),
    })),
  };
}
