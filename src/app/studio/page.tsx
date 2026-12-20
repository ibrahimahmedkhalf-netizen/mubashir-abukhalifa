"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Frame, Lightbulb, Sparkles } from "lucide-react";

const IDEAS: Array<(topic: string) => string> = [
  (t) => `إعلان خدمة: «${t}» متوفر النهارده في أبوخليفة. اتصل واحجز.`,
  (t) => `سؤال للناس: إيه أكتر حاجة محتاجينها في «${t}»؟ اكتب لنا في التعليقات.`,
  (t) => `تنبيه: كل اللي يخص «${t}» هتلاقيه في المنصة أول بأول.`,
  (t) => `شكر وتقدير: شكرًا لكل اللي ساهم في «${t}» النهارده.`,
  (t) => `خبر قصير: آخر تطور في «${t}» من مباشر من أبوخليفة.`,
];

export default function StudioPage() {
  const [text, setText] = useState("");
  const [topic, setTopic] = useState("");
  const [ideas, setIdeas] = useState<string[]>([]);
  const [preview, setPreview] = useState<string>("");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const wrap = (ctx: CanvasRenderingContext2D, value: string, maxWidth: number) => {
    const words = value.split(/\s+/);
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  };

  const render = async (value?: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#0A192F");
    g.addColorStop(0.55, "#112A4E");
    g.addColorStop(1, "#081528");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#D4AF37";
    ctx.lineWidth = 10;
    ctx.strokeRect(28, 28, W - 56, H - 56);
    ctx.strokeStyle = "rgba(212,175,55,0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    try {
      const logo = new Image();
      logo.src = "/assets/img/royal/logo-final-600.webp";
      await new Promise<void>((resolve, reject) => {
        logo.onload = () => resolve();
        logo.onerror = () => reject(new Error("logo"));
      });
      const lw = 200;
      const lh = (logo.height / logo.width) * lw;
      ctx.drawImage(logo, (W - lw) / 2, 110, lw, lh);
    } catch {
      /* لو الشعار مش متاح، نكمل بالكلام */
    }

    ctx.textAlign = "center";
    ctx.direction = "rtl";
    ctx.fillStyle = "#F5D061";
    ctx.font = "bold 34px Cairo, Tajawal, sans-serif";
    ctx.fillText("مباشر من أبوخليفة", W / 2, 400);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 56px Cairo, Tajawal, sans-serif";
    const lines = wrap(ctx, (value ?? text) || "اكتب نص المنشور هنا", W - 220).slice(0, 7);
    let y = 500;
    for (const line of lines) {
      ctx.fillText(line, W / 2, y);
      y += 84;
    }

    ctx.fillStyle = "#D4AF37";
    ctx.fillRect(W / 2 - 90, H - 210, 180, 4);

    ctx.fillStyle = "#CBD5E1";
    ctx.font = "28px Cairo, Tajawal, sans-serif";
    ctx.fillText("is.gd/abokhalifa", W / 2, H - 150);
    ctx.fillText("القنطرة غرب — الإسماعيلية", W / 2, H - 110);

    setPreview(canvas.toDataURL("image/png"));
  };

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("text");
    if (t) {
      setText(t);
      void render(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "post-mubashir.png";
    a.click();
  };

  return (
    <section data-mb-theme="brand" className="mb-section max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center">
          <Frame className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">استوديو التصميم</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            اكتب الكلام وهيتحط جوه إطار الهوية، وبعدها نزّله صورة جاهزة للنشر.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
          <label className="block text-sm font-bold">نص المنشور</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            placeholder="اكتب نص المنشور..."
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm resize-none"
          />
          <button
            type="button"
            onClick={() => render()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A192F] text-white text-sm font-bold cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#F5D061]" />
            اعمل المنشور
          </button>
          {preview && (
            <button
              type="button"
              onClick={download}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A192F] text-sm font-extrabold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              تنزيل المنشور صورة
            </button>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-center">
          <canvas ref={canvasRef} className="w-full max-w-[360px] rounded-xl border border-slate-200 dark:border-slate-800" />
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 font-extrabold">
          <Lightbulb className="w-5 h-5 text-[#D4AF37]" />
          <span>أفكار منشورات</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="الموضوع، مثال: مياه الشرب"
            className="flex-1 min-w-[200px] px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
          />
          <button
            type="button"
            onClick={() => setIdeas(IDEAS.map((fn) => fn(topic.trim() || "الخدمات")))}
            className="px-4 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A192F] text-sm font-extrabold cursor-pointer"
          >
            طلّع أفكار
          </button>
        </div>
        {ideas.length > 0 && (
          <ul className="space-y-2 text-sm">
            {ideas.map((idea, i) => (
              <li key={i} className="rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 px-3 py-2">
                {idea}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
