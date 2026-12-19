"use client";

/**
 * Shoppie AI sales agent chat widget (2026-12-19): bottom-right
 * bubble on every page, EN/မြန်မာ follows the site language toggle.
 * Answers come from /api/agent/chat (FAQ → live product data →
 * Gemini when configured → human fallback).
 */

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/lib/i18n";

type Msg = { from: "user" | "agent"; text: string };

const COPY = {
  en: {
    open: "Chat with us",
    title: "Shoppie assistant",
    hello: "Hello! Ask about products, delivery or payment.",
    placeholder: "Type your question…",
    send: "Send",
    thinking: "Thinking…",
    error: "Something went wrong. Try again.",
    chips: ["Delivery fee?", "How to pay?", "What products do you have?"],
  },
  my: {
    open: "Chat မေးရန်",
    title: "Shoppie assistant",
    hello: "မင်္ဂလာပါ။ ပစ္စည်း၊ ပို့ခ၊ ငွေချေနည်း မေးနိုင်ပါတယ်။",
    placeholder: "မေးခွန်း ရိုက်ပါ…",
    send: "ပို့",
    thinking: "စဉ်းစားနေတယ်…",
    error: "မှားသွားတယ်။ ထပ်စမ်းကြည့်ပါ။",
    chips: ["ပို့ခ ဘယ်လောက်လဲ", "ငွေ ဘယ်လိုချေရမလဲ", "ပစ္စည်း ဘာတွေရှိလဲ"],
  },
} as const;

export function ShopAgent() {
  const { lang } = useLanguage();
  const pathname = usePathname();
  const copy = COPY[lang];
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, busy, open]);

  // Keep admin/staff screens clean.
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/staff")) {
    return null;
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setMessages((m) => [...m, { from: "user", text: message }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, lang }),
      });
      const data = (await res.json().catch(() => null)) as {
        reply?: string;
      } | null;
      setMessages((m) => [
        ...m,
        { from: "agent", text: data?.reply ?? copy.error },
      ]);
    } catch {
      setMessages((m) => [...m, { from: "agent", text: copy.error }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="flex h-[min(70dvh,520px)] w-[min(92vw,360px)] flex-col overflow-hidden rounded-3xl border border-black/10 bg-[#fffdf9] shadow-2xl">
          <div className="flex items-center justify-between bg-[#17140f] px-4 py-3 text-[#f4f3f0]">
            <span className="font-bold">{copy.title}</span>
            <button
              type="button"
              aria-label="Close chat"
              onClick={() => setOpen(false)}
              className="rounded-full px-2 text-lg leading-none"
            >
              ×
            </button>
          </div>
          <div ref={scrollRef} className="flex-1 space-y-2 overflow-x-hidden overflow-y-auto p-3">
            <Bubble from="agent" text={copy.hello} />
            {messages.map((m, i) => (
              <Bubble key={i} from={m.from} text={m.text} />
            ))}
            {busy && <Bubble from="agent" text={copy.thinking} />}
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {copy.chips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => send(chip)}
                    className="max-w-full rounded-full border border-black/15 bg-white px-3 py-1.5 text-left text-sm [overflow-wrap:anywhere]"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}
          </div>
          <form
            className="flex gap-2 border-t border-black/10 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={copy.placeholder}
              className="min-w-0 flex-1 rounded-full border border-black/15 bg-white px-4 py-2 outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-full bg-[#f35c29] px-4 py-2 font-bold text-white disabled:opacity-50"
            >
              {copy.send}
            </button>
          </form>
        </div>
      )}
      <button
        type="button"
        aria-label={copy.open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-[46px] w-[46px] items-center justify-center rounded-full bg-[#f35c29] text-white shadow-xl transition-transform active:scale-95"
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      </button>
    </div>
  );
}

function Bubble({ from, text }: Msg) {
  return (
    <div className={from === "user" ? "flex justify-end" : "flex"}>
      <p
        className={
          // min-w-0 + overflow-wrap:anywhere: a long product URL (or
          // any unbroken word) wraps inside the bubble instead of
          // spilling outside it on a narrow phone screen.
          from === "user"
            ? "max-w-[85%] min-w-0 rounded-2xl rounded-br-sm bg-[#17140f] px-3 py-2 whitespace-pre-wrap text-[#f4f3f0] [overflow-wrap:anywhere]"
            : "max-w-[85%] min-w-0 rounded-2xl rounded-bl-sm bg-[#f4f3f0] px-3 py-2 whitespace-pre-wrap text-[#17140f] [overflow-wrap:anywhere]"
        }
      >
        {text}
      </p>
    </div>
  );
}
