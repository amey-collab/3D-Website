"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const FRAME_COUNT = 192;
const frameUrl = (index: number) => `/frames/frame_${String(index + 1).padStart(4, "0")}.png`;

const CHAPTERS = [
  { at: 0, index: "01", title: "Assembled.", line: "The instrument, complete." },
  { at: 0.12, index: "02", title: "On air.", line: "Signal takes form in brass and amber light." },
  { at: 0.28, index: "03", title: "Study.", line: "The camera enters the object." },
  { at: 0.45, index: "04", title: "Exploded.", line: "Architecture, revealed with intention." },
  { at: 0.62, index: "05", title: "Interior.", line: "Every layer has a reason to exist." },
  { at: 0.78, index: "06", title: "Notation.", line: "Engineering, drawn as a presentation." },
];

const CALLOUTS = [
  { at: 0.46, side: "left" as const, x: "14%", y: "58%", title: "Front panel", detail: "Anodised aluminium, champagne edge" },
  { at: 0.5, side: "left" as const, x: "16%", y: "38%", title: "Analogue scale", detail: "FM / AM, optically printed" },
  { at: 0.54, side: "left" as const, x: "38%", y: "46%", title: "Driver", detail: "Full-range, chambered" },
  { at: 0.58, side: "right" as const, x: "58%", y: "34%", title: "Main board", detail: "Signal path, isolated" },
  { at: 0.62, side: "right" as const, x: "78%", y: "28%", title: "Chassis", detail: "Brushed black metal" },
  { at: 0.66, side: "right" as const, x: "72%", y: "68%", title: "Tuning stack", detail: "Machined brass, concentric" },
];

function chapterAt(progress: number) {
  let current = CHAPTERS[0];
  for (const chapter of CHAPTERS) {
    if (progress >= chapter.at) current = chapter;
  }
  return current;
}

export default function SequenceStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const images = useRef<(HTMLImageElement | null)[]>(Array(FRAME_COUNT).fill(null));
  const renderedIndex = useRef(-1);
  const targetIndex = useRef(0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const lineRef = useRef<HTMLParagraphElement>(null);
  const indexRef = useRef<HTMLParagraphElement>(null);
  const chapterRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const calloutsRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(0);
  const [failed, setFailed] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return;

    let raf = 0;
    let disposed = false;

    const draw = (index: number) => {
      const image = images.current[index];
      if (!image?.naturalWidth) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.floor(window.innerWidth * ratio);
      const height = Math.floor(window.innerHeight * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
      const drawWidth = image.naturalWidth * scale;
      const drawHeight = image.naturalHeight * scale;
      context.fillStyle = "#070605";
      context.fillRect(0, 0, width, height);
      context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
      renderedIndex.current = index;
      if (frameRef.current) {
        frameRef.current.style.left = `${(width - drawWidth) / 2 / ratio}px`;
        frameRef.current.style.top = `${(height - drawHeight) / 2 / ratio}px`;
        frameRef.current.style.width = `${drawWidth / ratio}px`;
        frameRef.current.style.height = `${drawHeight / ratio}px`;
      }
    };

    const tick = () => {
      if (renderedIndex.current !== targetIndex.current) draw(targetIndex.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const loadFrame = (index: number, attempt = 0) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        if (!disposed) {
          images.current[index] = image;
          setLoaded((n) => n + 1);
          if (index === targetIndex.current || renderedIndex.current === -1) draw(index);
        }
      };
      image.onerror = () => {
        if (disposed) return;
        if (attempt < 2) {
          window.setTimeout(() => loadFrame(index, attempt + 1), 250 * (attempt + 1));
        } else {
          setFailed((count) => count + 1);
        }
      };
      image.src = `${frameUrl(index)}${attempt ? `?retry=${attempt}` : ""}`;
    };
    for (let index = 0; index < FRAME_COUNT; index += 1) {
      loadFrame(index);
    }

    const applyHud = (progress: number) => {
      const chapter = chapterAt(progress);
      if (titleRef.current) titleRef.current.textContent = chapter.title;
      if (lineRef.current) lineRef.current.textContent = chapter.line;
      if (indexRef.current) {
        indexRef.current.textContent = `${chapter.index} / ${String(FRAME_COUNT).padStart(2, "0")}`;
      }
      if (chapterRef.current) chapterRef.current.textContent = chapter.index;
      if (barRef.current) barRef.current.style.width = `${Math.round(progress * 100)}%`;
      if (copyRef.current) {
        copyRef.current.style.opacity = progress > 0.82 ? "0" : "1";
        copyRef.current.style.transform = progress > 0.82 ? "translateY(12px)" : "none";
      }
      if (calloutsRef.current) {
        const show = progress >= 0.45 && progress <= 0.72;
        calloutsRef.current.classList.toggle("is-on", show);
        const nodes = calloutsRef.current.querySelectorAll<HTMLElement>("[data-at]");
        nodes.forEach((node) => {
          const at = Number(node.dataset.at);
          node.classList.toggle("is-visible", show && progress >= at);
        });
      }
    };

    const trigger = ScrollTrigger.create({
      trigger: ".sequence-scroll",
      start: "top top",
      end: "bottom bottom",
      scrub: 0.22,
      onUpdate: (self) => {
        targetIndex.current = Math.round(self.progress * (FRAME_COUNT - 1));
        applyHud(self.progress);
      },
    });

    applyHud(0);
    const redraw = () => {
      renderedIndex.current = -1;
    };
    window.addEventListener("resize", redraw);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      trigger.kill();
      window.removeEventListener("resize", redraw);
    };
  }, []);

  return (
    <div className="sequence-scroll" id="experience">
      <div className="sequence-pin">
        <canvas ref={canvasRef} aria-label="Scroll-controlled SONORÉ radio transformation" />
        <div className="sequence-hud" aria-hidden="true">
          <p ref={indexRef}>01 / {String(FRAME_COUNT).padStart(2, "0")}</p>
          <span className="loading-line">
            <i style={{ width: `${(loaded / FRAME_COUNT) * 100}%` }} />
          </span>
          <p>{failed > 0 ? `${failed} FRAME${failed === 1 ? "" : "S"} UNAVAILABLE` : loaded === FRAME_COUNT ? "SEQUENCE READY" : "LOADING ASSETS"}</p>
        </div>
        {failed > 0 && <p className="sequence-status" role="status">Some sequence frames could not be loaded. Refresh to retry.</p>}
        <div className="sequence-progress" aria-hidden="true">
          <b ref={chapterRef}>01</b>
          <span>
            <i ref={barRef} />
          </span>
        </div>
        <div className="callouts" ref={calloutsRef} aria-hidden="true">
          <div className="callout-frame" ref={frameRef}>
            {CALLOUTS.map((callout) => (
              <div
                key={callout.title}
                className={`callout is-${callout.side}`}
                data-at={callout.at}
                style={{ left: callout.x, top: callout.y }}
              >
                {callout.title}
                <small>{callout.detail}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="sequence-copy" ref={copyRef} aria-hidden="true">
          <p className="eyebrow">SONORÉ / OBJECT 01</p>
          <h2 ref={titleRef}>Assembled.</h2>
          <p className="chapter-line" ref={lineRef}>
            The instrument, complete.
          </p>
          <p className="scroll-note">
            SCROLL TO DISASSEMBLE <b>↓</b>
          </p>
        </div>
      </div>
    </div>
  );
}
