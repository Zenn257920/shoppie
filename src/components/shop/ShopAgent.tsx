"use client";

/**
 * Shoppie AI sales agent chat widget (2026-12-19): bottom-right
 * bubble on every page, EN/မြန်မာ follows the site language toggle.
 * Answers come from /api/agent/chat (FAQ → live product data →
 * Gemini when configured → human fallback).
 */

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import { parseChat, type ChatInline } from "@/lib/chat-format";
import { formatKs } from "@/lib/utils";

type ProductCard = {
  id: string;
  name: string;
  price: number;
  imageUrl: string | null;
  stockText: string;
  inStock: boolean;
};
type Msg = { from: "user" | "agent"; text: string; products?: ProductCard[] };

const COPY = {
  en: {
    open: "Chat with us",
    title: "Shoppie assistant",
    hello: "Hello! Ask about products, delivery or payment.",
    placeholder: "Type your question…",
    send: "Send",
    thinking: "Thinking…",
    viewProduct: "View product",
    online: "online",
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
    viewProduct: "ပစ္စည်းကြည့်ရန်",
    online: "online",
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
        products?: ProductCard[];
      } | null;
      setMessages((m) => [
        ...m,
        {
          from: "agent",
          text: data?.reply ?? copy.error,
          products: data?.products,
        },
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
            <span className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#f35c29] font-black text-white">
                S
              </span>
              <span>
                <span className="block leading-tight font-bold">{copy.title}</span>
                <span className="block text-xs leading-tight opacity-70">
                  ● {copy.online}
                </span>
              </span>
            </span>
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
            <Bubble from="agent" text={copy.hello} viewProduct={copy.viewProduct} />
            {messages.map((m, i) => (
              <Bubble
                key={i}
                from={m.from}
                text={m.text}
                products={m.products}
                viewProduct={copy.viewProduct}
              />
            ))}
            {busy && <TypingDots label={copy.thinking} />}
            {!busy && (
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

function Inline({ parts }: { parts: ChatInline[] }) {
  return (
    <>
      {parts.map((part, i) =>
        part.type === "bold" ? (
          <strong key={i} className="font-extrabold text-[#d9481a]">
            {part.text}
          </strong>
        ) : part.type === "link" ? (
          <Link
            key={i}
            href={part.href}
            className="mx-0.5 inline-block rounded-full bg-[#f35c29] px-2.5 py-0.5 align-baseline text-[13px] font-bold text-white no-underline"
          >
            {part.text}
          </Link>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}

function Bubble({
  from,
  text,
  products,
  viewProduct,
}: Msg & { viewProduct: string }) {
  if (from === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] min-w-0 rounded-2xl rounded-br-sm bg-[#17140f] px-3 py-2 whitespace-pre-wrap text-[#f4f3f0] [overflow-wrap:anywhere]">
          {text}
        </p>
      </div>
    );
  }
  return (
    <div className="flex">
      <div className="max-w-[88%] min-w-0 rounded-2xl rounded-bl-sm border border-black/5 bg-white px-3 py-2 text-[#17140f] shadow-sm [overflow-wrap:anywhere]">
        {parseChat(text).map((block, i) =>
          block.type === "list" ? (
            <ul key={i} className="my-1 list-disc space-y-0.5 pl-5">
              {block.items.map((item, j) => (
                <li key={j}>
                  <Inline parts={item} />
                </li>
              ))}
            </ul>
          ) : (
            <p key={i} className={i > 0 ? "mt-1.5" : undefined}>
              {block.lines.map((line, j) => (
                <span key={j} className={j > 0 ? "block" : undefined}>
                  <Inline parts={line} />
                </span>
              ))}
            </p>
          ),
        )}
        {products?.map((product) => (
          <div
            key={product.id}
            className="mt-2.5 overflow-hidden rounded-2xl border border-black/10 bg-white"
          >
            {product.imageUrl && (
              // Product photos live on Blob; plain img keeps the
              // chat bundle light (same as ProductCard pattern).
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.imageUrl}
                alt={product.name}
                loading="lazy"
                className="h-28 w-full bg-[#f7f3ec] object-cover"
              />
            )}
            <div className="p-3">
              <p className="font-extrabold">{product.name}</p>
              <p className="mt-1 flex items-center justify-between gap-2">
                <span className="font-black text-[#f35c29]">
                  {formatKs(product.price)}
                </span>
                <span
                  className={
                    product.inStock
                      ? "text-[13px] font-bold text-[#1a7f4b]"
                      : "text-[13px] font-bold text-red-600"
                  }
                >
                  ● {product.stockText}
                </span>
              </p>
              <Link
                href={`/products/${product.id}`}
                className="mt-2.5 block rounded-full bg-[#f35c29] py-2.5 text-center font-extrabold text-white no-underline"
              >
                {viewProduct}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TypingDots({ label }: { label: string }) {
  return (
    <div className="flex" role="status" aria-label={label}>
      <div className="flex gap-1.5 rounded-2xl rounded-bl-sm border border-black/5 bg-white px-4 py-3.5 shadow-sm">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-2 w-2 animate-bounce rounded-full bg-[#f35c29]"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}
