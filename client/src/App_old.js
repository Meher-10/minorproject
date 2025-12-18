import React, { useMemo, useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Loader2,
  Copy,
  Download,
  BookOpen,
  Sparkles,
  Flower2,
  Wand2,
  RefreshCcw,
  Image as ImageIcon,
  Volume2,
} from "lucide-react";

/**
 * Gita Vaani — Scroll Edition (Serene + Devotional)
 * -------------------------------------------------
 * • POSTs to http://127.0.0.1:8000/ask with { question }
 * • Falls back to DEFAULT_SAMPLE if the backend isn't reachable
 * • Answers + verses render as ancient parchment scrolls (with decorative caps)
 * • Fully responsive, background covers perfectly with tasteful overlays
 * • Small control lets you update the background image (URL)
 * • Copy/Download still available; refined typography; auto-scroll on answer
 * • NEW: Verse recitation playback via Volume2 icon per verse card
 */

// Default background (change to any URL)
const DEFAULT_BG = "images/krishna-arjuna.png";

const DEFAULT_SAMPLE = {
  question: "What is the premise of Bhagavad Gita?",
  queries: ["Answer:", "…"],
  contexts: [],
  answer:
    "Answer:\nThe Gita's premise is to perform one's duty (dharma) without attachment to outcomes…",
};

function classNames(...arr) {
  return arr.filter(Boolean).join(" ");
}

// Subtle falling petals
const petals = new Array(12).fill(0).map((_, i) => ({
  key: i,
  delay: (i % 4) * 1.2 + Math.random() * 0.4,
  duration: 16 + Math.random() * 10,
  x: Math.random() * 120 - 60,
}));

// Parchment / scroll helpers
const Parchment = ({ children, glow = false, className = "" }) => (
  <div
    className={classNames(
      "relative mx-auto w-full rounded-[18px] border border-[#f5e6c6]/60",
      "bg-[radial-gradient(100%_100%_at_50%_0%,#f7eed3_0%,#f1e4c2_40%,#ead9b7_70%,#e2cfa8_100%)]",
      "shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_30px_60px_-20px_rgba(61,44,6,.25),0_6px_18px_rgba(61,44,6,.18)]",
      glow && "ring-1 ring-[#ffeec4]",
      className
    )}
    style={{
      backgroundBlendMode: "multiply",
      WebkitMaskImage:
        "radial-gradient(20px_20px_at_20px_20px,#000_98%,transparent),radial-gradient(20px_20px_at_calc(100%-20px)_20px,#000_98%,transparent),radial-gradient(20px_20px_at_20px_calc(100%-20px),#000_98%,transparent),radial-gradient(20px_20px_at_calc(100%-20px)_calc(100%-20px),#000_98%,transparent)",
      maskImage:
        "radial-gradient(20px_20px_at_20px_20px,#000_98%,transparent),radial-gradient(20px_20px_at_calc(100%-20px)_20px,#000_98%,transparent),radial-gradient(20px_20px_at_20px_calc(100%-20px),#000_98%,transparent),radial-gradient(20px_20px_at_calc(100%-20px)_calc(100%-20px),#000_98%,transparent)",
      maskComposite: "exclude",
    }}
  >
    {/* edge aging */}
    <div className="pointer-events-none absolute inset-0 rounded-[18px] ring-1 ring-[#e8d8b6]/70" />
    <div className="pointer-events-none absolute inset-0 rounded-[18px] bg-[radial-gradient(60%_110%_at_50%_-10%,rgba(255,255,255,.75),transparent_70%)]" />

    <div className="relative p-6 md:p-8">{children}</div>
  </div>
);

const ScrollHeader = ({ icon, title, hint }) => (
  <div className="mb-3 flex items-center justify-between">
    <div className="flex items-center gap-2 text-[#6b5b3a]">
      {icon}
      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#725f38]">
        {title}
      </span>
    </div>
    {hint ? (
      <span className="text-[11px] italic text-[#7a6a46] opacity-80">{hint}</span>
    ) : null}
  </div>
);

export default function GitaVaaniScrollUI() {
  const [question, setQuestion] = useState("");
  const [data, setData] = useState(DEFAULT_SAMPLE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [bgUrl, setBgUrl] = useState(DEFAULT_BG);
  const [showHindi, setShowHindi] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);
  const [showSanskrit, setShowSanskrit] = useState(true);
  const [usedFallback, setUsedFallback] = useState(true);
  const answerRef = useRef(null);

  // --- Audio controller for verse recitation ---
  const audioRef = useRef(new Audio());
  const [playingId, setPlayingId] = useState(null);

  // Extract chapter + verse numbers from strings like:
  //   v.chapter = "Chapter 3"
  //   v.verse   = "Verse 3.20" or "Verse 37"
  const parseChapterVerse = (v) => {
    const ch = parseInt((v?.chapter || "").match(/\d+/)?.[0] || "", 10);
    const m = (v?.verse || "").match(/(\d+)(?:\.(\d+))?$/);
    const verse = m ? parseInt(m[2] || m[1], 10) : NaN;
    return { ch, verse };
  };

  const keyFor = (v) => {
    const { ch, verse } = parseChapterVerse(v);
    return `${ch}-${verse}`;
  };

  const playVerse = async (v) => {
    const { ch, verse } = parseChapterVerse(v);
    if (!Number.isFinite(ch) || !Number.isFinite(verse)) return;
    const src = `https://cdn.jsdelivr.net/gh/gita/gita@main/data/verse_recitation/${ch}/${verse}.mp3`;
    const audio = audioRef.current;

    // If clicking the same verse while it's playing, restart from the beginning.
    if (audio.src === src && !audio.paused) {
      audio.currentTime = 0;
      try {
        await audio.play();
      } catch (e) {
        console.error("Audio replay failed:", e);
      }
      return;
    }

    // Switch track and play
    if (audio.src !== src) audio.src = src;
    try {
      await audio.play();
      setPlayingId(keyFor(v));
    } catch (e) {
      console.error("Audio play failed:", e);
    }
  };

  useEffect(() => {
    const onEnded = () => setPlayingId(null);
    const onPause = () => setPlayingId(null);
    const a = audioRef.current;
    a.addEventListener("ended", onEnded);
    a.addEventListener("pause", onPause);
    return () => {
      a.removeEventListener("ended", onEnded);
      a.removeEventListener("pause", onPause);
    };
  }, []);

  const stripAnswerLabel = (ans) => ans?.replace(/^\s*Answer:\s*/i, "").trim();
  const paragraphs = useMemo(
    () => (data?.answer ? stripAnswerLabel(data.answer).split(/\n\n+/) : []),
    [data]
  );

  const copyAnswer = async () => {
    if (!data?.answer) return;
    try {
      await navigator.clipboard.writeText(stripAnswerLabel(data.answer));
    } catch {}
  };

  const downloadJSON = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gita-vaani-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleUseSample = () => {
    setData(DEFAULT_SAMPLE);
    setUsedFallback(true);
    setError("");
    setTimeout(() => answerRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const handleAsk = async () => {
    setError("");
    setLoading(true);
    setUsedFallback(false);
    try {
      const response = await fetch("http://127.0.0.1:8000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      if (!response.ok) throw new Error(`Backend returned ${response.status}`);
      const json = await response.json();
      if (!json || !json.answer || !json.contexts)
        throw new Error("Unexpected response shape. Using default sample instead.");
      setData(json);
    } catch (e) {
      console.error(e);
      setError("Could not reach local backend. Showing a default sample response.");
      setData(DEFAULT_SAMPLE);
      setUsedFallback(true);
    } finally {
      setLoading(false);
      setTimeout(() => answerRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden text-[#2b2a28]"
      style={{
        fontFamily:
          "ui-serif, Georgia, 'Noto Serif', 'Noto Serif Devanagari', serif",
      }}
    >
      {/* Background (perfect fit + parallax feel) */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <img
          src={bgUrl}
          alt="Devotional background"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Golden veil + vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_20%,rgba(255,234,186,0.5),transparent_70%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(25,29,32,0.15),rgba(25,29,32,0.3))]" />
        <div className="absolute inset-0 backdrop-blur-[1.5px]" />
      </div>

      {/* Floating petals */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        {petals.map((p) => (
          <motion.div
            key={p.key}
            initial={{ opacity: 0, y: -90, x: p.x }}
            animate={{
              opacity: [0, 0.8, 0.8, 0],
              y: [-90, 240, 720, 880],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute left-1/2 top-0 text-[#e5c27b] drop-shadow"
          >
            <span className="select-none text-2xl">❀</span>
          </motion.div>
        ))}
      </div>

      {/* Header */}
      <header className="relative z-10 mx-auto max-w-7xl px-4 pt-8 pb-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 place-content-center rounded-2xl bg-white/30 shadow-xl ring-1 ring-white/40 backdrop-blur-md">
              <Sparkles className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight text-white drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
                Gita Vaani
              </h1>
              <p className="text-sm text-white">The Voice of Gita</p>
            </div>
          </div>
        </div>

        {/* Mantra ribbon */}
        <div className="mt-4 rounded-2xl bg-white/35 px-4 py-2 text-center text-sm text-[#5a4f36] shadow ring-1 ring-white/50 backdrop-blur-md">
          🕉️  श्रीमद्भगवद्गीता  •  May wisdom dawn gently like the morning sun.
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-24">
        {/* Input Scroll */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <Parchment glow>
            <ScrollHeader
              icon={<BookOpen className="h-5 w-5" />}
              title="Your Question"
              hint={usedFallback ? "Sample ready" : undefined}
            />
            <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
              <div>
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g., What is the premise of the Bhagavad Gita?"
                  className="min-h-[120px] w-full rounded-xl border border-[#ead9b7] bg-[#fbf3dd]/70 px-4 py-3 text-[#2e2b28] shadow-inner outline-none transition focus:border-[#e6d6a1] focus:bg-[#fbf3dd]"
                />
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#5d533b]">
                  <button
                    onClick={() => setQuestion("What is karma yoga?")}
                    className="rounded-full bg-[#fff7e4] px-3 py-1 ring-1 ring-[#ead9b7] hover:bg-white"
                  >
                    What is karma yoga?
                  </button>
                  <button
                    onClick={() => setQuestion("How to act without attachment?")}
                    className="rounded-full bg-[#fff7e4] px-3 py-1 ring-1 ring-[#ead9b7] hover:bg-white"
                  >
                    How to act without attachment?
                  </button>
                  <button
                    onClick={() => setQuestion("What does Gita say about fear?")}
                    className="rounded-full bg-[#fff7e4] px-3 py-1 ring-1 ring-[#ead9b7] hover:bg-white"
                  >
                    What does Gita say about fear?
                  </button>
                </div>
              </div>
              <div className="flex gap-3 md:flex-col">
                <button
                  onClick={handleAsk}
                  disabled={loading || !question.trim()}
                  className={classNames(
                    "inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-base font-semibold shadow-lg ring-1 backdrop-blur-md",
                    loading || !question.trim()
                      ? "bg-[#f4ead0] text-[#766c57] ring-[#ead9b7] cursor-not-allowed"
                      : "bg-gradient-to-br from-[#f0e0b3]/90 to-[#e8c98a]/90 text-[#3b2f15] ring-[#f6e7bd] hover:from-[#f6e7bd] hover:to-[#e6c177]"
                  )}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" /> Reciting…
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-5 w-5" /> Ask Krishna
                    </>
                  )}
                </button>
                <button
                  onClick={handleUseSample}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#fff7e4] px-6 py-3 text-base font-semibold text-[#3f392e] shadow ring-1 ring-[#ead9b7] md:w-full hover:bg-white"
                >
                  <RefreshCcw className="h-5 w-5" /> Use Sample
                </button>
              </div>
            </div>
            {error && (
              <div className="mt-4 rounded-xl bg-[#fff7e4] px-3 py-2 text-sm text-[#6a5d46] ring-1 ring-[#ead9b7]">
                {error}
              </div>
            )}
          </Parchment>
        </motion.div>

        {/* Results */}
        {data && (
          <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.05 }}
              >
                <Parchment>
                  <ScrollHeader
                    icon={<BookOpen className="h-5 w-5" />}
                    title="Question"
                  />
                  <h2 className="text-xl font-bold leading-snug text-[#2b261e]">
                    {data?.question || question || "—"}
                  </h2>
                </Parchment>
              </motion.div>

              {/* Answer as a grand scroll */}
              <motion.div
                ref={answerRef}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.1 }}
              >
                <Parchment glow>
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[#6b5b3a]">
                      <Sparkles className="h-5 w-5" />
                      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#725f38]">
                        Answer Scroll
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={copyAnswer}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#ead9b7] bg-[#fff7e4]/80 px-3 py-1.5 text-sm text-[#3d3527] shadow hover:bg-white"
                      >
                        <Copy className="h-4 w-4" /> Copy
                      </button>
                      <button
                        onClick={downloadJSON}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#ead9b7] bg-[#fff7e4]/80 px-3 py-1.5 text-sm text-[#3d3527] shadow hover:bg-white"
                      >
                        <Download className="h-4 w-4" /> JSON
                      </button>
                    </div>
                  </div>

                  <div className="prose prose-slate max-w-none">
                    {paragraphs.length === 0 ? (
                      <p className="text-[#4b4331]">No answer yet.</p>
                    ) : (
                      paragraphs.map((p, i) => (
                        <p
                          key={i}
                          className="leading-relaxed text-[#2e2a22] first:indent-6 first:first-letter:mr-1 first:first-letter:text-4xl first:first-letter:font-bold first:first-letter:text-[#6c5a36]"
                        >
                          {p}
                        </p>
                      ))
                    )}
                  </div>
                </Parchment>
              </motion.div>
            </div>

            {/* Right Pane */}
            <motion.aside
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.15 }}
              className="space-y-6"
            >
              <Parchment>
                <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#725f38]">
                  Display Options
                </h3>
                <div className="space-y-2 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={showSanskrit}
                      onChange={(e) => setShowSanskrit(e.target.checked)}
                    />
                    <span>Sanskrit</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={showHindi}
                      onChange={(e) => setShowHindi(e.target.checked)}
                    />
                    <span>Hindi</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={showEnglish}
                      onChange={(e) => setShowEnglish(e.target.checked)}
                    />
                    <span>English</span>
                  </label>
                </div>
              </Parchment>

              <Parchment>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#725f38]">
                  Devotional Note
                </h3>
                <p className="text-sm text-[#3b3326]">
                  “Perform your duty with love and without attachment. Let wisdom
                  light your action, and compassion soften your heart.”
                </p>
              </Parchment>
            </motion.aside>
          </section>
        )}

        {/* Padyas / Contexts */}
        {data?.contexts?.length > 0 && (
          <section className="mt-10">
            <div className="mb-4 flex items-center gap-2 text-white">
              <Flower2 className="h-5 w-5" />
              <h3 className="text-sm font-semibold uppercase tracking-wide">
                Selected Padyas (Verses)
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {data.contexts.map((v, idx) => (
                <motion.article
                  key={v.id || idx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.03 * idx }}
                >
                  <Parchment>
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-[#756542]">
                      <span className="rounded-full bg-[#fff7e4] px-2 py-0.5 font-semibold ring-1 ring-[#ead9b7]">
                        {v.chapter}
                      </span>
                      <span className="rounded-full bg-[#fff7e4] px-2 py-0.5 ring-1 ring-[#ead9b7]">
                        {v.chapter_title}
                      </span>
                      <span className="rounded-full bg-[#fff7e4] px-2 py-0.5 ring-1 ring-[#ead9b7]">
                        {v.verse}
                      </span>

                      {/* Recitation Button */}
                      <button
                        onClick={() => playVerse(v)}
                        title="Play recitation"
                        className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#fff7e4] px-2 py-1 ring-1 ring-[#ead9b7] hover:bg-white transition"
                      >
                        <Volume2 className="h-4 w-4 text-[#6b5b3a]" />
                        <span className="text-[11px] font-medium text-[#5f5439]">
                          {playingId === keyFor(v) ? "Playing…" : ""}
                        </span>
                      </button>
                    </div>

                    {showSanskrit && (
                      <blockquote className="mb-3 rounded-2xl bg-[#fff7e4] p-3 text-lg leading-relaxed text-[#2b261e] ring-1 ring-[#ead9b7]">
                        <span className="block select-text font-semibold">
                          {v.sanskrit}
                        </span>
                      </blockquote>
                    )}

                    {showHindi && (
                      <p className="mb-2 text-sm leading-relaxed text-[#2f2a22]">
                        <span className="font-semibold">हिंदी:</span> {v.hindi}
                      </p>
                    )}

                    {showEnglish && (
                      <p className="text-sm leading-relaxed text-[#2f2a22]">
                        <span className="font-semibold">English:</span> {v.english}
                      </p>
                    )}
                  </Parchment>
                </motion.article>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Footer mantra */}
      <footer className="relative z-10 border-t border-white/50 bg-white/40 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-6 text-center text-sm text-[#4b4431]">
          <div className="mb-2">🕉️ हरि ओम तत् सत् • Jai Shri Krishna</div>
          <div>
            Built for local backend at <code>127.0.0.1:8000/ask</code>. Falls back
            to a sample when offline.
          </div>
        </div>
      </footer>
    </div>
  );
}
