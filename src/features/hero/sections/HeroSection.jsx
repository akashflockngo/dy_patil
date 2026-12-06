import { lazy, useEffect, useRef, useState } from 'react';
import LazyCanvas from '../../../components/common/LazyCanvas.jsx';
import { band, smooth } from '../../../utils/math.js';
import { scrollToTarget, useSectionProgress } from '../../../hooks/useScrollProgress.js';
import { setWarmupHold } from '../../../three/canvasEvents.js';
import { FILM_FROM_GATE, GATE_SCREENS, HERO_HEIGHT_VH, filmFraction, heroPhases } from '../heroTimeline.js';
import { FrameFilm, createScrubber } from '../frameFilm.js';
import { Heading } from '../../../components/ui/Heading.jsx';

// The opening shots of the campus film as frame packs (scripts/build-hero-film.mjs). The full film
// is kept in assets-source/ and is not deployed.
// The gate is the first screen, but its 3D code loads in parallel with the page rather than before it.
const GateScene = lazy(() => import('../three/GateScene.jsx'));

const FILM = {
  large: '/media/video/hero-film-lg.bin', // 1280x720, 4.5 MB: landscape screens
  portrait: '/media/video/hero-film-pt.bin', // the centre 405x720 slice, 1.7 MB: phones held upright
  small: '/media/video/hero-film-sm.bin' // 640x360, 2 MB: small landscape screens, Data Saver, slow networks
};

function pickFilm() {
  const conn = navigator.connection;
  if (conn?.saveData || /(^|-)(2g|3g)$/.test(conn?.effectiveType || '')) return FILM.small;
  // phones held upright; a portrait tablet (3:4) is wider than the 9:16 slice and keeps the full frame
  if (window.innerWidth / window.innerHeight < 0.7) return FILM.portrait;
  return window.innerWidth < 900 ? FILM.small : FILM.large;
}

export default function HeroSection() {
  const section = useRef(null);
  const a = useRef(null);
  const b = useRef(null);
  const c = useRef(null);
  const filmCanvas = useRef(null);
  const hint = useRef(null);
  const bar = useRef(null);
  const player = useRef(null); // { film, scrubber } once loading has started
  const [gateCovered, setGateCovered] = useState(false);
  const covered = useRef(false);
  const holding = useRef(false);

  useEffect(
    () => () => {
      player.current?.abort.abort();
      player.current?.film.close();
      setWarmupHold('hero-film', false);
    },
    []
  );

  // Starts streaming the frames once the visitor is part-way through the gate (not on page load, so
  // a visitor who never scrolls downloads nothing). The canvas keeps showing its poster until the
  // first frame is drawn; if the pack cannot load, the poster simply stays.
  const startFilm = () => {
    if (player.current || !filmCanvas.current) return;
    const film = new FrameFilm(pickFilm());
    const scrubber = createScrubber(filmCanvas.current, film);
    const abort = new AbortController();
    player.current = { film, scrubber, abort };
    film.onProgress = scrubber.refresh;
    film.load(abort.signal).catch(() => {});
  };

  useSectionProgress(section, () => {
    const { gate, film: f, total } = heroPhases(section.current);
    const set = (el, o, y = 0) => {
      if (!el) return;
      el.style.opacity = o;
      el.style.transform = `translate3d(0, ${y}px, 0)`;
      el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    };

    // act 1: the gate
    const oa = 1 - smooth(0.06, 0.16, gate);
    set(a.current, oa, (1 - oa) * -40);
    const ob = band(gate, 0.3, 0.38, 0.56, 0.64);
    set(b.current, ob, (1 - ob) * 30);

    // act 2: the film, scrubbed by scroll, forwards and backwards
    if (gate > 0.25) startFilm();
    if (filmCanvas.current) filmCanvas.current.style.opacity = smooth(FILM_FROM_GATE, FILM_FROM_GATE + 0.13, gate);
    player.current?.scrubber.seek(filmFraction(f));

    // from just before the film until its end, no other chapter is built in the background
    const hold = gate > 0.5 && f < 1;
    if (hold !== holding.current) {
      holding.current = hold;
      setWarmupHold('hero-film', hold);
    }

    // the film fully covers the gate: stop drawing the 3D underneath
    const nowCovered = gate > FILM_FROM_GATE + 0.15;
    if (nowCovered !== covered.current) {
      covered.current = nowCovered;
      setGateCovered(nowCovered);
    }

    const oc = smooth(0.74, 0.86, f);
    set(c.current, oc, (1 - oc) * 30);

    if (hint.current) hint.current.style.opacity = 1 - smooth(0.02, 0.06, gate);
    if (bar.current) bar.current.style.transform = `scaleY(${total})`;
  });

  // "Walk through the gate": glide to where the doors are open and the film begins
  const walkThroughGate = (e) => {
    e.preventDefault();
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToTarget(top + GATE_SCREENS * window.innerHeight * (FILM_FROM_GATE + 0.16));
  };

  return (
    <section id="top" ref={section} className="pin hero" style={{ height: `${HERO_HEIGHT_VH}vh` }}>
      <div className="stage">
        <LazyCanvas
          eager
          paused={gateCovered}
          camera={{ fov: 38, position: [0, 1.75, 25] }}
          fallbackImage="/media/campus/aerial.jpg"
        >
          <GateScene sectionRef={section} />
        </LazyCanvas>
        <canvas ref={filmCanvas} className="hero-film" aria-hidden="true" />
        <div className="hero-shade" />

        <div ref={a} className="hero-copy">
          <p className="hero-name">D Y Patil University, Pune | Ambi</p>
          <Heading as="h1" className="display xl">Crafting futures, nurturing excellence.</Heading>
          <p className="lede light">
            A residential university at Ambi, Talegaon Dabhade, with seven schools: Architecture, Design,
            Engineering &amp; Technology, Hospitality, Law, Management and Pharmacy.
          </p>
          <div className="actions">
            <a
              href="#apply"
              className="btn btn-primary"
              onClick={(e) => {
                e.preventDefault();
                scrollToTarget('#apply');
              }}
            >
              Apply for 2026–27
            </a>
            <a href="#campus" className="btn btn-glass" onClick={walkThroughGate}>
              Walk through the gate
            </a>
          </div>
        </div>

        <div ref={b} className="hero-mid">
          <h2 className="display">Part of the D Y Patil Group since 1983</h2>
          <p className="lede light">
            The group runs more than 182 institutes, including seven universities and campuses across India, and
            counts over 3,75,000 alumni.
          </p>
        </div>

        <div ref={c} className="hero-end">
          <h2 className="display xl">An 80-acre campus at Ambi</h2>
          <p className="lede light">Classrooms, labs, hostels, a library, a multi-sports stadium and a hospital on one site.</p>
        </div>

        <div ref={hint} className="scroll-hint">
          <span className="mouse">
            <i />
          </span>
          Scroll to enter
        </div>
        <div className="progress-line">
          <span ref={bar} />
        </div>
      </div>
    </section>
  );
}
