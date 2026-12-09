import test from "node:test";
import assert from "node:assert/strict";
import { createAssistantContext } from "./context.js";

test("Gemini context excludes other residents and colonies and sensitive report fields", () => {
  const user = { id: "u1", email: "one@example.com", communityId: "a", communityName: "Colony A" };
  const data = createAssistantContext({
    user,
    issues: [
      { id: "1", title: "Leak", status: "Open", reportedByEmail: user.email, communityId: "a", description: "private description" },
      { id: "2", title: "Other person", reportedByEmail: "two@example.com", communityId: "a" },
      { id: "3", title: "Other colony", reportedByEmail: user.email, communityId: "b" },
    ],
    announcements: [{ title: "Our notice", colonyId: "a" }, { title: "Other notice", colonyId: "b" }],
    fees: [{ userId: "u1", amount: 1, status: "Paid" }, { userId: "u2", amount: 2 }],
    contacts: [{ id: "e-1091", name: "Women Safety Helpline", number: "1091", category: "national", desc: "24x7 helpline" }],
  });
  assert.deepEqual(data.reports.map((item) => item.title), ["Leak"]);
  assert.deepEqual(data.notices.map((item) => item.title), ["Our notice"]);
  assert.deepEqual(data.maintenance.map((item) => item.amount), [1]);
  assert.deepEqual(data.emergencyContacts.map((item) => item.number), ["1091"]);
  assert.doesNotMatch(JSON.stringify(data), /one@example\.com|private description|Other person|Other colony/);
});
