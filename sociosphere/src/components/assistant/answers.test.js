import test from "node:test";
import assert from "node:assert/strict";
import { answerQuestion } from "./answers.js";

const user = { id: "resident-1", email: "person@example.com", communityId: "colony-a", societyCode: "A-1" };
const issue = { id: "ISSUE-101", title: "Water pipeline leakage", status: "In Progress", reportedByEmail: "person@example.com", communityId: "colony-a" };

test("personal complaint answers only include the user's matching colony reports", () => {
  const result = answerQuestion("What's the status of my water leak complaint?", { user, issues: [issue, { ...issue, id: "ISSUE-102", communityId: "colony-b" }, { ...issue, id: "ISSUE-103", reportedByEmail: "other@example.com" }, { ...issue, id: "ISSUE-104", title: "Water tank inspection" }] });
  assert.equal(result.items.length, 1);
  assert.match(result.items[0], /ISSUE-101.*In Progress/);
  const updated = answerQuestion("Track ISSUE-101", { user, issues: [{ ...issue, status: "Resolved" }] });
  assert.match(updated.items[0], /Resolved/);
});

test("an unmatched report never falls back to another report", () => {
  const result = answerQuestion("Status of my internet complaint", { user, issues: [issue] });
  assert.match(result.text, /couldn't find/i);
  assert.equal(result.items.length, 0);
});

test("urgent notices are restricted to the user's colony", () => {
  const result = answerQuestion("Show urgent colony notices", { user, announcements: [
    { title: "Boil water", important: true, communityId: "colony-a" },
    { title: "Other colony", important: true, communityId: "colony-b" },
    { title: "Social event", important: false, communityId: "colony-a" },
  ] });
  assert.deepEqual(result.items, ["Boil water"]);
});

test("emergency responses use app contacts and open SOS without triggering it", () => {
  const result = answerQuestion("What's the police helpline?", { user, contacts: [{ id: "e-100", name: "Police Helpline", number: "100" }] });
  assert.match(result.text, /100/);
  assert.ok(result.actions.some((item) => item.sos));
});

test("maintenance records require a matching user ID", () => {
  const result = answerQuestion("What are my maintenance dues?", { user, fees: [
    { userId: "resident-1", status: "Pending", amount: 3500 },
    { userId: "resident-2", status: "Overdue", amount: 5000 },
    { name: "Someone", status: "Paid", amount: 7000 },
  ] });
  assert.equal(result.items.length, 1);
  assert.match(result.items[0], /Pending/);
  assert.doesNotMatch(result.items[0], /5,000|7,000/);
});

test("FAQ matches use stored answers, unknown questions get a fallback", () => {
  const faqs = [{ question: "How can I register for community events?", tags: ["events", "RSVP"], answer: "Open the events page.", action: { label: "Events", link: "/citizen/events" } }];
  const found = answerQuestion("How do I register for events?", { user, faqs });
  assert.equal(found.text, "Open the events page.");
  assert.equal(found.actions[0].to, "/citizen/events");
  assert.match(answerQuestion("Tell me about penguins", { user, faqs }).text, /couldn't find/i);
});

test("greetings and specific helplines like women safety are answered accurately", () => {
  const greeting = answerQuestion("hi", { user });
  assert.match(greeting.text, /SocioBot/i);
  const women = answerQuestion("where can i find women safety no", {
    user,
    contacts: [{ id: "e-1091", name: "Women Safety Helpline", number: "1091" }],
  });
  assert.match(women.text, /1091/);
  assert.match(women.text, /Emergency/i);
});
