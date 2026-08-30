"use client";

import { type KeyboardEvent as ReactKeyboardEvent, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Atmosphere from "@/components/Atmosphere";
import SequenceStage from "@/components/SequenceStage";

const MODES = ["FM", "AM", "AUX", "BT"] as const;

function Dial() {
  return (
    <svg className="dial" viewBox="0 0 280 80" aria-hidden="true">
      <line x1="8" y1="38" x2="272" y2="38" stroke="#c4a574" strokeOpacity="0.45" />
      {Array.from({ length: 21 }, (_, index) => {
        const x = 12 + index * 12.8;
        const tall = index % 5 === 0;
        return (
          <line
            key={index}
            x1={x}
            y1={tall ? 22 : 28}
            x2={x}
            y2={tall ? 54 : 48}
            stroke="#e2c79a"
            strokeOpacity={tall ? 0.85 : 0.35}
          />
        );
      })}
      <text x="12" y="74" fill="#9a9186" fontSize="8" letterSpacing="2">
        88
      </text>
      <text x="128" y="74" fill="#c4a574" fontSize="8" letterSpacing="2">
        2030 FM
      </text>
      <text x="250" y="74" fill="#9a9186" fontSize="8" letterSpacing="2">
        108
      </text>
    </svg>
  );
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mode, setMode] = useState<(typeof MODES)[number]>("FM");
  const [tune, setTune] = useState(72);
  const [volume, setVolume] = useState(42);
  const knobRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.075, smoothWheel: true });
    lenisRef.current = lenis;
    const updateLenis = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);
    lenis.on("scroll", (event) => {
      ScrollTrigger.update();
      setScrolled(event.scroll > 24);
    });

    const reveals = document.querySelectorAll("[data-reveal]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16 },
    );
    reveals.forEach((node) => observer.observe(node));

    return () => {
      gsap.ticker.remove(updateLenis);
      lenis.destroy();
      lenisRef.current = null;
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (menuOpen) lenis.stop();
    else lenis.start();
  }, [menuOpen]);

  useEffect(() => {
    const knob = knobRef.current;
    if (!knob) return;
    let dragging = false;
    let lastY = 0;

    const onDown = (event: PointerEvent) => {
      dragging = true;
      lastY = event.clientY;
      knob.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      const delta = lastY - event.clientY;
      lastY = event.clientY;
      setVolume((value) => Math.min(100, Math.max(0, value + delta * 0.6)));
    };
    const onUp = (event: PointerEvent) => {
      dragging = false;
      if (knob.hasPointerCapture(event.pointerId)) knob.releasePointerCapture(event.pointerId);
    };

    knob.addEventListener("pointerdown", onDown);
    knob.addEventListener("pointermove", onMove);
    knob.addEventListener("pointerup", onUp);
    knob.addEventListener("pointercancel", onUp);
    knob.addEventListener("lostpointercapture", onUp);
    return () => {
      knob.removeEventListener("pointerdown", onDown);
      knob.removeEventListener("pointermove", onMove);
      knob.removeEventListener("pointerup", onUp);
      knob.removeEventListener("pointercancel", onUp);
      knob.removeEventListener("lostpointercapture", onUp);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const drawer = drawerRef.current;
    if (!drawer) return;
    const focusable = Array.from(drawer.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));
    focusable[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
      if (event.key !== "Tab" || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const frequency = mode === "FM" ? (88 + (tune / 100) * 20).toFixed(1) : mode === "AM" ? String(530 + Math.round((tune / 100) * 1170)) : mode;
  const frequencyLabel = mode === "FM" ? "MHz" : mode === "AM" ? "kHz" : "SOURCE";

  const closeMenu = () => setMenuOpen(false);
  const onVolumeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2;
    const next = (() => {
      if (event.key === "Home") return 0;
      if (event.key === "End") return 100;
      if (event.key === "ArrowUp" || event.key === "ArrowRight") return Math.min(100, volume + step);
      if (event.key === "ArrowDown" || event.key === "ArrowLeft") return Math.max(0, volume - step);
      return null;
    })();
    if (next !== null) {
      event.preventDefault();
      setVolume(next);
    }
  };

  return (
    <>
      <Atmosphere />
      <div className="site">
        <nav className={`nav${scrolled ? " is-scrolled" : ""}`}>
          <a href="#top" className="wordmark">
            SONORÉ<i>®</i>
          </a>
          <div className="nav-links">
            <a href="#experience">Experience</a>
            <a href="#engineering">Engineering</a>
            <a href="#technology">Technology</a>
            <a href="#atelier">Atelier</a>
          </div>
          <a className="nav-cta" href="#order">
            Commission
          </a>
          <button ref={menuButtonRef} className="menu" aria-label="Open menu" aria-controls="site-menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? "Close" : "Menu"} <span />
          </button>
        </nav>

        <div ref={drawerRef} id="site-menu" className={`drawer${menuOpen ? " is-open" : ""}`} role="dialog" aria-modal="true" aria-label="Site navigation" aria-hidden={!menuOpen} inert={!menuOpen}>
          <a href="#experience" onClick={closeMenu}>
            Experience
          </a>
          <a href="#engineering" onClick={closeMenu}>
            Engineering
          </a>
          <a href="#technology" onClick={closeMenu}>
            Technology
          </a>
          <a href="#atelier" onClick={closeMenu}>
            Atelier
          </a>
          <a href="#order" onClick={closeMenu}>
            Commission
          </a>
        </div>

        <main>
          <section id="top" className="hero">
            <div>
              <p className="eyebrow">SONORÉ / 2030 FM / OBJECT 01</p>
              <h1>
                Sound, <em>composed.</em>
              </h1>
              <p className="hero-copy">
                A precision broadcast instrument in brushed black metal and champagne brass — analogue scale, digital
                certainty, and a voice built for the room.
              </p>
            </div>
            <div className="hero-meta">
              <p className="hero-kicker">Limited atelier series · 2030</p>
              <Dial />
              <a href="#experience" className="circle-link">
                ENTER
                <br />
                THE OBJECT
                <b>↓</b>
              </a>
            </div>
            <div className="hero-floor" />
          </section>

          <section className="intro" data-reveal>
            <div>
              <p className="eyebrow">THE OBJECT</p>
              <h2>An instrument made with the patience of a timepiece.</h2>
            </div>
            <div>
              <p className="lede">
                Every surface is reduced to purpose. The grille, the scale, the knobs and the chassis are placed for
                acoustic clarity, tactile certainty, and a longer life. SONORÉ 2030 FM is not a speaker that happens to
                tune — it is a radio, fully considered.
              </p>
              <div className="stat-row">
                <div>
                  <span>BANDS</span>
                  <strong>FM · AM</strong>
                </div>
                <div>
                  <span>PATHS</span>
                  <strong>AUX · BT</strong>
                </div>
                <div>
                  <span>FINISH</span>
                  <strong>Brass / black</strong>
                </div>
              </div>
            </div>
          </section>

          <section id="sequence">
            <SequenceStage />
          </section>

          <section id="engineering" className="features-wrap">
            <div className="features-head" data-reveal>
              <p className="eyebrow">ENGINEERING</p>
              <h2>Nothing hidden. Nothing accidental.</h2>
            </div>
            <div className="features">
              <article data-reveal>
                <span>01</span>
                <h3>Open acoustic architecture</h3>
                <p>A chambered full-range driver behind a machined grille, tuned for an expansive, balanced field from a compact volume.</p>
              </article>
              <article data-reveal>
                <span>02</span>
                <h3>Brushed metal, champagne edge</h3>
                <p>Black anodised aluminium with restrained brass fittings — a finish meant to be touched, not lit from within.</p>
              </article>
              <article data-reveal>
                <span>03</span>
                <h3>Serviceable by design</h3>
                <p>The exploded architecture is not theatre. Layers separate cleanly so the instrument can be understood, serviced, and kept.</p>
              </article>
            </div>
          </section>

          <section id="technology" className="tech">
            <div data-reveal>
              <p className="eyebrow">TECHNOLOGY</p>
              <h2>Signal, scaled with ceremony.</h2>
              <p className="lede">
                The 2030 FM keeps the ritual of analogue tuning — the gold needle, the printed scale — while the interior
                path is quiet, isolated, and contemporary.
              </p>
            </div>
            <dl className="tech-list" data-reveal>
              <div>
                <dt>TUNER</dt>
                <dd>Dual-band analogue scale with precision detents and a luminous 2030 FM legend.</dd>
              </div>
              <div>
                <dt>CONTROL</dt>
                <dd>Machined bass, treble, mode and volume — concentric brass, tactile stops.</dd>
              </div>
              <div>
                <dt>CHAMBER</dt>
                <dd>Isolated driver well with smoked glass over the frequency window.</dd>
              </div>
              <div>
                <dt>CARRY</dt>
                <dd>Leather handle, champagne hardware, a silhouette meant to sit on a desk or travel.</dd>
              </div>
            </dl>
          </section>

          <section id="atelier" className="atelier">
            <div data-reveal>
              <p className="eyebrow">ATELIER CONSOLE</p>
              <h2>Tune the room as you would the object.</h2>
              <p className="lede">
                A quiet study of the face: mode, frequency and volume — the same grammar as the hardware, without the
                noise of a generic equalizer.
              </p>
            </div>
            <div className="console" data-reveal>
              <div className="console-top">
                <div className="freq">
                  {frequency}
                  <small>
                    {frequencyLabel} · {mode}
                  </small>
                </div>
                <span className="on-air">
                  <i /> ON AIR
                </span>
              </div>
              <div className="modes">
                {MODES.map((item) => (
                  <button key={item} className={mode === item ? "is-on" : ""} onClick={() => setMode(item)} type="button">
                    {item}
                  </button>
                ))}
              </div>
              <div className="scale">
                <div className="scale-track" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={tune}
                  aria-label="Tune frequency"
                  onChange={(event) => setTune(Number(event.target.value))}
                />
              </div>
              <div className="scale-marks">
                <span>88</span>
                <span>96</span>
                <span>100</span>
                <span>108</span>
              </div>
              <div className="knob-row">
                <div
                  ref={knobRef}
                  className="knob"
                  role="slider"
                  tabIndex={0}
                  aria-label="Volume"
                  aria-orientation="vertical"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(volume)}
                  aria-valuetext={`${Math.round(volume)} percent`}
                  onKeyDown={onVolumeKeyDown}
                  style={{ transform: `rotate(${volume * 2.7 - 135}deg)` }}
                />
                <p className="knob-meta">
                  <strong>VOLUME {String(Math.round(volume)).padStart(2, "0")}</strong>
                  Drag the brass knob. The stop is mechanical; the glow remains a whisper.
                </p>
              </div>
            </div>
          </section>

          <section id="specs" className="paper">
            <div data-reveal>
              <p className="eyebrow">MATERIAL STUDY</p>
              <h2>
                Specified as
                <br />
                an instrument.
              </h2>
            </div>
            <dl data-reveal>
              <div>
                <dt>ENCLOSURE</dt>
                <dd>Brushed black aluminium, champagne trim</dd>
              </div>
              <div>
                <dt>WINDOW</dt>
                <dd>Smoked glass, analogue scale</dd>
              </div>
              <div>
                <dt>DRIVER</dt>
                <dd>Full-range / chambered</dd>
              </div>
              <div>
                <dt>INPUTS</dt>
                <dd>FM · AM · AUX · Bluetooth</dd>
              </div>
              <div>
                <dt>POWER</dt>
                <dd>USB-C / 30 W</dd>
              </div>
              <div>
                <dt>DIMENSIONS</dt>
                <dd>260 × 145 × 92 mm</dd>
              </div>
            </dl>
          </section>

          <section id="order" className="final">
            <p className="eyebrow" data-reveal>
              SONORÉ 2030 FM
            </p>
            <h2 data-reveal>
              Make room
              <br />
              for signal.
            </h2>
            <a href="mailto:atelier@sonore.fm" className="order">
              REQUEST ATELIER ACCESS <span>↗</span>
            </a>
          </section>
        </main>

        <footer className="site-footer">
          <a className="wordmark" href="#top">
            SONORÉ<i>®</i>
          </a>
          <p>© 2026 SONORÉ ATELIER</p>
          <div>
            <a href="#">Journal</a>
            <a href="mailto:atelier@sonore.fm">Contact</a>
          </div>
        </footer>
      </div>
    </>
  );
}
