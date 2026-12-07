import { Suspense, lazy, useEffect, useRef } from 'react';
import { AppProvider, useApp } from './providers/AppProvider.jsx';
import { ChapterRail, Footer, Nav, Preloader } from '../components/layout/index.js';
import { Toast } from '../components/ui/index.js';
import ErrorBoundary from '../components/common/ErrorBoundary.jsx';
import { destroyLenis, initLenis, startScroll } from '../hooks/useScrollProgress.js';
import { usePath } from './router.js';
import { loadDetailPages, loadedDetailPages, matchRoute } from './routes.js';
import { HOME_HEAD, applyHead } from './headMeta.js';
import { warmUpScenes } from '../three/warmup.js';
import { useReveal } from '../motion/reveal.js';
import HeroSection from '../features/hero/sections/HeroSection.jsx';
import WelcomeSection from '../features/welcome/sections/WelcomeSection.jsx';
import CampusTourSection from '../features/campus-tour/sections/CampusTourSection.jsx';
import SchoolsSection from '../features/schools/sections/SchoolsSection.jsx';
import LabsSection from '../features/infrastructure/sections/LabsSection.jsx';
import LibrarySection from '../features/library/sections/LibrarySection.jsx';
import StadiumSection from '../features/sports/sections/StadiumSection.jsx';
import LifeSection from '../features/campus-life/sections/LifeSection.jsx';
import HospitalSection from '../features/hospital/sections/HospitalSection.jsx';
import PlacementsSection from '../features/placements/sections/PlacementsSection.jsx';
import VoicesSection from '../features/community/sections/VoicesSection.jsx';
import LeadershipSection from '../features/community/sections/LeadershipSection.jsx';
import NewsSection from '../features/community/sections/NewsSection.jsx';
import ConvocationSection from '../features/convocation/sections/ConvocationSection.jsx';
import ApplySection from '../features/admissions/sections/ApplySection.jsx';
import FaqSection from '../features/admissions/sections/FaqSection.jsx';
import { isReturningVisit } from './returnVisit.js';

const LazyDetailPage = lazy(() => loadDetailPages().then((m) => ({ default: m.DetailPage })));

// If a page's code cannot load (usually an old tab after a new deploy, or a dropped connection), load
// the address fresh once instead of leaving an empty screen.
function reloadOnce() {
  const key = `reloaded:${window.location.pathname}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');
  window.location.reload();
}

const pageError = (
  <main id="page-content" className="pg pg-404">
    <div className="wrap">
      <h1 className="display">This page did not load</h1>
      <p className="lede">Please check your connection and reload, or call admissions on +91 844 8444 230.</p>
    </div>
  </main>
);

/** A programme, school or not-found page. Renders at once when its code is already loaded. */
function DetailView({ route }) {
  const loaded = loadedDetailPages();
  return (
    <ErrorBoundary fallback={pageError} onError={reloadOnce}>
      {loaded ? (
        <loaded.DetailPage route={route} />
      ) : (
        <Suspense fallback={<main id="page-content" className="pg pg-loading" aria-busy="true" />}>
          <LazyDetailPage route={route} />
        </Suspense>
      )}
    </ErrorBoundary>
  );
}

function AppShell() {
  const { toast, webglEnabled } = useApp();
  const path = usePath();
  const route = matchRoute(path);
  const isHome = route.name === 'home';

  // The home page (scroll film, 3D chapters) is built the first time it is shown and then kept, hidden,
  // while other pages are open: Back returns to the same spot without reloading the film or the scenes.
  const homeBuilt = useRef(false);
  if (isHome) homeBuilt.current = true;
  const homeMounted = homeBuilt.current;
  const homeMain = useRef(null);
  // home content rises into view as it is scrolled to; whatever starts on screen is still under the loading screen
  // a return visit opens as it was left: what is on screen is already shown, only what comes later reveals
  useReveal(homeMain, { active: homeMounted, animateVisible: !isReturningVisit() });

  useEffect(() => {
    initLenis();
    return () => destroyLenis();
  }, []);

  // Fetch the later 3D chapters in the background once the first screen has finished loading.
  useEffect(() => {
    if (isHome) applyHead(HOME_HEAD);
    else {
      // leaving the home page while its loading screen still held the scroll
      document.body.style.overflow = '';
      startScroll();
    }
  }, [isHome]);

  useEffect(() => {
    if (!webglEnabled || !homeMounted) return undefined;
    if (document.readyState === 'complete') {
      warmUpScenes({ delayMs: 0 });
      return undefined;
    }
    const start = () => warmUpScenes({ delayMs: 0 });
    window.addEventListener('load', start, { once: true });
    return () => window.removeEventListener('load', start);
  }, [webglEnabled, homeMounted]);

  return (
    <>
      <a className="skip-link" href={isHome ? '#main-content' : '#page-content'}>
        Skip to content
      </a>
      <Nav isHome={isHome} overPhoto={route.name !== 'notfound'} />
      {homeMounted && (
        <div className="home-view" hidden={!isHome}>
          <Preloader />
          <ChapterRail />
          <main id="main-content" ref={homeMain}>
            <HeroSection />
            <WelcomeSection />
            <CampusTourSection />
            <SchoolsSection />
            <LabsSection />
            <LibrarySection />
            <StadiumSection />
            <LifeSection />
            <HospitalSection />
            <PlacementsSection />
            <VoicesSection />
            <LeadershipSection />
            <NewsSection />
            <ConvocationSection />
            <ApplySection />
            <FaqSection />
          </main>
        </div>
      )}
      {!isHome && <DetailView key={route.path} route={route} />}
      <Footer isHome={isHome} />
      <Toast message={toast.message} visible={toast.visible} />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
