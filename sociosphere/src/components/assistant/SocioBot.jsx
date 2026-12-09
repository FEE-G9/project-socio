import React, { useEffect, useRef, useState } from "react";
import { Bot, ArrowUpRight, MessageCircle, Send, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useFAQ } from "../../context/FAQContext";
import { getIssues } from "../../data/mockIssues";
import { getAnnouncements } from "../../data/mockAnnouncements";
import { getSocietyExpenses, getSocietyMaintenanceRecords } from "../../data/mockFinance";
import { ALL_CONTACTS } from "../../data/emergencyContacts";
import CitizenSOSModal from "../ui/CitizenSOSModal";
import { answerQuestion } from "./answers";
import { createAssistantContext } from "./context";

const PROMPTS = ["What's the status of my water leak complaint?", "Show urgent colony notices", "What's the police helpline?", "What are my maintenance dues?"];
const INTRO = { role: "bot", text: "Hi! I'm SocioBot. Ask me about your reports, colony notices, maintenance dues, or emergency contacts.", source: "Your colony assistant" };

function storedFinance(kind, societyCode) {
  try {
    const records = JSON.parse(localStorage.getItem(`sociosphere_${kind}_${societyCode}`) || "[]");
    return Array.isArray(records) ? records : [];
  } catch { return []; }
}

export default function SocioBot() {
  const { user } = useAuth();
  const { faqs } = useFAQ();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([INTRO]);
  const [loading, setLoading] = useState(false);
  const requestRef = useRef(null);
  const inputRef = useRef(null);
  const endRef = useRef(null);
  const launcherRef = useRef(null);

  useEffect(() => {
    requestRef.current?.abort();
    requestRef.current = null;
    setLoading(false);
    setMessages([INTRO]);
    setInput("");
    return () => requestRef.current?.abort();
  }, [user?.id, user?.email, user?.communityId]);
  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();
    const onKeyDown = (event) => { if (event.key === "Escape") { setOpen(false); launcherRef.current?.focus(); } };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);
  useEffect(() => { if (open) endRef.current?.scrollIntoView({ block: "nearest" }); }, [messages, open]);

  const ask = async (question) => {
    const query = question.trim();
    if (!query || requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setMessages((current) => [...current, { role: "user", text: query }]);
    setInput("");
    let fallback;
    try {
      const issues = getIssues();
      const announcements = getAnnouncements();
      const code = user?.societyCode;
      const hasSampleLedger = ["GC-101", "SN-202"].includes(code);
      const fees = !code ? [] : hasSampleLedger ? getSocietyMaintenanceRecords(code, user.society || user.communityName) : storedFinance("fees", code);
      const expenses = !code ? [] : hasSampleLedger ? getSocietyExpenses(code, user.society || user.communityName) : storedFinance("expenses", code);
      const data = { user, issues, announcements, fees, expenses, faqs, contacts: ALL_CONTACTS };
      fallback = answerQuestion(query, data);
      const response = await fetch("/api/sociobot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: query, context: createAssistantContext(data), history: messages.slice(1).slice(-6).map(({ role, text }) => ({ role, text })) }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Gemini unavailable");
      const result = await response.json();
      if (typeof result.answer !== "string" || !result.answer.trim()) throw new Error("Empty Gemini answer");
      if (!controller.signal.aborted) setMessages((current) => [...current, { role: "bot", text: result.answer, source: "Gemini · website and colony data", actions: fallback.source === "No matching answer" ? undefined : fallback.actions }]);
    } catch {
      if (!controller.signal.aborted) setMessages((current) => [...current, { role: "bot", ...(fallback || { text: "I couldn't read the latest colony data. Please try again or open the relevant page.", actions: [{ label: "Open dashboard", to: "/citizen/dashboard" }] }), source: fallback ? `Local answer · ${fallback.source}` : "Data unavailable" }]);
    } finally {
      if (requestRef.current === controller) { requestRef.current = null; setLoading(false); }
    }
  };

  const runAction = (item) => {
    setOpen(false);
    if (item.sos) setSosOpen(true);
    else if (item.to) navigate(item.to);
  };

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="sociobot-panel"
        aria-label={open ? "Close SocioBot" : "Open SocioBot"}
        title="Ask SocioBot AI"
        className="fixed bottom-[calc(212px+env(safe-area-inset-bottom))] right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-xl transition-all duration-200 hover:scale-105 hover:from-emerald-500 hover:to-teal-500 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:right-6 md:bottom-[152px]"
      >
        {open ? <X size={24} /> : <Bot size={24} />}
        {!open && (
          <span className="pointer-events-none absolute -right-1 -top-1 rounded-full bg-slate-900 px-1.5 py-0.5 text-[9px] font-black tracking-wide text-emerald-300 ring-2 ring-white dark:ring-slate-950">
            AI
          </span>
        )}
      </button>

      {open && (
        <section id="sociobot-panel" role="dialog" aria-label="SocioBot assistant" className="fixed bottom-20 left-4 right-4 z-50 flex h-[min(540px,calc(100dvh-11rem))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:bottom-6 sm:left-auto sm:right-24 sm:h-[min(590px,calc(100dvh-6rem))] sm:w-[390px]">
          <header className="flex items-center gap-3 bg-emerald-700 px-5 py-4 text-white">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15"><Bot size={22} /></div>
            <div className="min-w-0 flex-1"><h2 className="font-bold">SocioBot</h2><p className="text-xs text-emerald-100">Your colony assistant</p></div>
            <button type="button" onClick={() => { setOpen(false); launcherRef.current?.focus(); }} aria-label="Close SocioBot" className="rounded-lg p-2 hover:bg-white/15"><X size={18} /></button>
          </header>
          <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950" aria-live="polite" aria-relevant="additions">
            {messages.map((message, index) => (
              <div key={index} className={message.role === "user" ? "ml-8 flex justify-end" : "mr-4"}>
                {message.role === "user" ? <p className="rounded-2xl rounded-br-sm bg-emerald-700 px-4 py-3 text-sm text-white">{message.text}</p> : (
                  <div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                    <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400"><MessageCircle size={12} />{message.source}</p>
                    <p className="whitespace-pre-wrap break-words">{message.text}</p>
                    {message.items?.length > 0 && <ul className="mt-3 space-y-2">{message.items.map((item, itemIndex) => <li key={itemIndex} className="rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed dark:bg-slate-800">{item}</li>)}</ul>}
                    {message.actions?.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{message.actions.map((item) => <button key={item.label} type="button" onClick={() => runAction(item)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300">{item.label}<ArrowUpRight size={13} /></button>)}</div>}
                  </div>
                )}
              </div>
            ))}
            {messages.length === 1 && <div className="flex flex-wrap gap-2">{PROMPTS.map((prompt) => <button key={prompt} type="button" disabled={loading} onClick={() => ask(prompt)} className="rounded-full border border-emerald-200 bg-white px-3 py-2 text-left text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-900 dark:bg-slate-900 dark:text-emerald-300">{prompt}</button>)}</div>}
            {loading && <p className="text-xs text-slate-500" role="status">SocioBot is thinking…</p>}
            <div ref={endRef} />
          </div>
          <form onSubmit={(event) => { event.preventDefault(); ask(input); }} className="border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 pl-3 focus-within:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"><input ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} maxLength={500} aria-label="Ask SocioBot" placeholder="Ask about your colony..." className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white" /><button type="submit" disabled={!input.trim() || loading} aria-label="Send message" className="rounded-xl bg-emerald-700 p-2.5 text-white hover:bg-emerald-800 disabled:opacity-40"><Send size={17} /></button></div>
            <p className="mt-2 text-center text-[10px] text-slate-400">Questions, report summaries, fees and colony data may be sent to Google Gemini.</p>
          </form>
        </section>
      )}
      <CitizenSOSModal isOpen={sosOpen} onClose={() => setSosOpen(false)} />
    </>
  );
}
