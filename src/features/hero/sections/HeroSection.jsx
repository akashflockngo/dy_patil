import { lazy, useEffect, useRef } from 'react';
import LazyCanvas from '../../../components/common/LazyCanvas.jsx';
import { band, lerp, smooth } from '../../../utils/math.js';
import { scrollToTarget, useSectionProgress } from '../../../hooks/useScrollProgress.js';
import { setWarmupHold } from '../../../three/canvasEvents.js';
import { ENTER_AT, GATE_SCREENS, HERO_HEIGHT_VH, heroPhases, veilAt } from '../heroTimeline.js';
import { ROOMS, roomInView, walkAt } from '../interiorWalk.js';
import { Heading } from '../../../components/ui/Heading.jsx';

// The gate is the first screen, but its 3D code loads in parallel with the page rather than before it.
// The same scene then walks on through the academic building (three/InteriorWalk.jsx).
const GateScene = lazy(() => import('../three/GateScene.jsx'));

export default function HeroSection() {
  const section = useRef(null);
  const a = useRef(null);
  const b = useRef(null);
  const c = useRef(null);
  const veil = useRef(null);
  const shade = useRef(null);
  const room = useRef(null);
  const roomShown = useRef(-1);
  const hint = useRef(null);
  const bar = useRef(null);
  const holding = useRef(false);

  useEffect(() => () => setWarmupHold('hero-walk', false), []);

  useSectionProgress(section, () => {
    const { gate, walk: f, total } = heroPhases(section.current);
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

    // act 2: a warm light covers the change of scene, then the walk through the building
    if (veil.current) {
      const v = veilAt(gate);
      veil.current.style.opacity = v;
      veil.current.style.visibility = v < 0.01 ? 'hidden' : 'visible';
    }
    const inView = gate >= ENTER_AT ? roomInView(walkAt(f)) : { index: -1, strength: 0 };
    if (room.current) {
      if (inView.index >= 0 && inView.index !== roomShown.current) {
        roomShown.current = inView.index;
        room.current.dataset.room = String(inView.index);
        room.current.querySelector('b').textContent = ROOMS[inView.index].title;
        room.current.querySelector('span').textContent = ROOMS[inView.index].text;
      }
      // hidden while the warm light covers the change of scene, so it never labels a blank screen
      const shown = inView.strength * (1 - veilAt(gate));
      set(room.current, shown, (1 - shown) * 16);
    }

    // from just before the walk until its end, no other chapter is built in the background
    const hold = gate > 0.5 && f < 1;
    if (hold !== holding.current) {
      holding.current = hold;
      setWarmupHold('hero-walk', hold);
    }

    const oc = smooth(0.74, 0.86, f);
    set(c.current, oc, (1 - oc) * 30);
    // the shade keeps the opening copy and the closing title readable; inside, the rooms stay clear
    // eased through the change of scene with the dissolve, so it never jumps at the switch
    if (shade.current) {
      const inside = 0.12 + 0.88 * oc;
      shade.current.style.opacity = gate < ENTER_AT ? lerp(1, inside, veilAt(gate)) : inside;
    }

    if (hint.current) hint.current.style.opacity = 1 - smooth(0.02, 0.06, gate);
    if (bar.current) bar.current.style.transform = `scaleY(${total})`;
  });

  // "Walk through the gate": glide to just inside the building
  const walkThroughGate = (e) => {
    e.preventDefault();
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToTarget(top + GATE_SCREENS * window.innerHeight * (ENTER_AT + 0.1));
  };

  return (
    <section id="top" ref={section} className="pin hero" style={{ height: `${HERO_HEIGHT_VH}vh` }}>
      <div className="stage">
        <LazyCanvas
          eager
          camera={{ fov: 38, position: [0, 1.75, 25] }}
          fallbackImage="/media/posters/top.webp"
        >
          <GateScene sectionRef={section} />
        </LazyCanvas>
        <div ref={veil} className="hero-veil" aria-hidden="true" />
        <div ref={shade} className="hero-shade" />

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

        <p ref={room} className="hero-room" aria-hidden="true">
          <b />
          <span />
        </p>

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
