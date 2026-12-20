"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, KeyRound, Send, Trash2 } from "lucide-react";

type Msg = { role: "user" | "model"; text: string };

const MODELS = [
  { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash (سريع)" },
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash" },
  { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro (أدق)" },
];

const KEY_STORE = "ak_gemini_key";
const MODEL_STORE = "ak_gemini_model";

export default function AssistantPage() {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(MODELS[0].id);
  const [saved, setSaved] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      setApiKey(localStorage.getItem(KEY_STORE) || "");
      const m = localStorage.getItem(MODEL_STORE);
      if (m) setModel(m);
      setSaved(Boolean(localStorage.getItem(KEY_STORE)));
    } catch {}
  }, []);

  useEffect(() => {
    if (messages.length === 0) return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, busy]);

  const saveKey = () => {
    try {
      localStorage.setItem(KEY_STORE, apiKey.trim());
      localStorage.setItem(MODEL_STORE, model);
      setSaved(Boolean(apiKey.trim()));
      setError("");
    } catch {
      setError("المتصفح منع التخزين المحلي.");
    }
  };

  const clearAll = () => {
    setMessages([]);
    setError("");
  };

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    if (!apiKey.trim()) {
      setError("محتاج مفتاح Gemini الأول. المفتاح بيتخزن على جهازك بس.");
      return;
    }
    setError("");
    setInput("");
    const next: Msg[] = [...messages, { role: "user", text }];
    setMessages(next);
    setBusy(true);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey.trim()
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: next.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
            systemInstruction: {
              parts: [
                {
                  text: "أنت مساعد منصة «مباشر من أبوخليفة»، منصة محلية لمركز القنطرة غرب وأبوخليفة بمحافظة الإسماعيلية. رد بالعربي المصري البسيط والمختصر، وساعد أهل البلد في الأسئلة اليومية والخدمات والأخبار.",
                },
              ],
            },
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error?.message || `خطأ ${res.status}`);
      }
      const answer =
        json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") ||
        "مفيش رد من الموديل.";
      setMessages((prev) => [...prev, { role: "model", text: answer }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "حصل خطأ في الاتصال.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section data-mb-theme="brand" className="mb-section max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center">
          <Bot className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">المساعد الذكي</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            بيشتغل بمفتاح Gemini مجاني من جوجل. المفتاح بيتخزن على جهازك بس ومبيتبعتش لأي حد غير جوجل.
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 font-bold text-sm">
          <KeyRound className="w-4 h-4 text-[#D4AF37]" />
          <span>مفتاح Gemini</span>
          {saved && <span className="text-[11px] text-emerald-600 font-bold">محفوظ على الجهاز</span>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIza..."
            dir="ltr"
            className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
          />
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={saveKey}
            className="px-4 py-2 rounded-xl bg-[#0A192F] text-white text-sm font-bold cursor-pointer"
          >
            حفظ المفتاح
          </button>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A192F] text-sm font-extrabold"
          >
            اعمل مفتاح مجاني
          </a>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
            >
              <Trash2 className="w-3.5 h-3.5" /> مسح المحادثة
            </button>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3 min-h-[260px]">
        {messages.length === 0 && (
          <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-10">
            اكتب سؤالك تحت، زي: «إيه أخبار مياه الشرب في أبوخليفة؟» أو «اقترح لي صيدلية قريبة».
          </p>
        )}
        <div className="space-y-3">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-[#0A192F] text-white mr-auto"
                  : "bg-slate-100 dark:bg-[#0A192F] text-slate-800 dark:text-slate-100 ml-auto"
              }`}
            >
              {m.text}
            </div>
          ))}
          {busy && <div className="text-xs text-slate-500">بيكتب...</div>}
          <div ref={endRef} />
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-[#DC2626] text-sm p-3">
          {error}
        </div>
      )}

      <div className="flex items-end gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={2}
          placeholder="اكتب رسالتك..."
          className="flex-1 px-3 py-2.5 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm resize-none"
        />
        <button
          type="button"
          onClick={send}
          disabled={busy}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] disabled:opacity-60 text-[#0A192F] font-extrabold text-sm cursor-pointer"
        >
          <Send className="w-4 h-4" />
          ابعت
        </button>
      </div>
    </section>
  );
}
