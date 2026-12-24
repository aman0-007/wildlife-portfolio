import { lazy, Suspense, useEffect, useRef, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation, useNavigationType, useParams } from 'react-router';
import { Cursor } from '@/components/Cursor';
import { ExhibitionProvider, useExhibition } from '@/components/Exhibition';
import { Footer } from '@/components/Footer';
import { Nav } from '@/components/Nav';
import { ErrorBoundary, Loading, Missing } from '@/components/States';
import { draftVersion, editing, leavePreview, preview, watchDraft } from '@/lib/preview';
import { Home } from '@/pages/Home';

const StoryPage = lazy(() => import('@/pages/StoryPage'));
const SpeciesPage = lazy(() => import('@/pages/SpeciesPage'));
const AdminPage = lazy(() => import('@/admin/AdminPage'));
const EditLayer = lazy(() => import('@/components/EditLayer'));
const hash = import.meta.env.VITE_ROUTER === 'hash';
const Router = hash ? HashRouter : BrowserRouter;
const basename = hash ? undefined : import.meta.env.BASE_URL.replace(/\/$/, '');

const places = new Map<string, number>();

/** The old page fades, the new one starts at its top. Going back returns to where the visitor was. */
function Pages() {
  const location = useLocation();
  const { jumpTop, scrollTo } = useExhibition();
  const back = useNavigationType() === 'POP';
  const { key } = location;
  useEffect(() => {
    const note = () => { places.set(key, window.scrollY); };
    // Wait until this page has replaced the old one before noting its position
    const t = setTimeout(() => addEventListener('scroll', note, { passive: true }), 700);
    return () => { clearTimeout(t); removeEventListener('scroll', note); };
  }, [key]);
  const arrive = () => {
    const y = back ? places.get(key) : undefined;
    jumpTop();
    if (y) setTimeout(() => scrollTo(y, true), 60);
  };
  const first = useRef(true);
  useEffect(() => { first.current = false; }, []);
  return (
    <AnimatePresence mode="wait" onExitComplete={arrive}>
      <motion.div key={location.pathname} initial={first.current ? false : { opacity: 0 }} animate={{ opacity: 1 }}
        exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: 'easeInOut' }}>
        <Suspense fallback={<Loading />}>
          <Routes location={location}>
            <Route path="/" element={<Home back={back} />} />
            <Route path="/stories/:slug" element={<StoryPage />} />
            <Route path="/species/:slug" element={<SpeciesPage />} />
            <Route path="*" element={<Missing what="The page you followed does not exist, or has moved on." />} />
          </Routes>
        </Suspense>
        <Footer />
      </motion.div>
    </AnimatePresence>
  );
}

/** Shared links to one photograph open it over the gallery. */
const SharedPhoto = () => <Navigate to={`/?photo=${useParams().id}`} replace />;

function Site() {
  useSyncExternalStore(watchDraft, draftVersion);
  return (
    <ExhibitionProvider>
      <Nav />
      <Pages />
      {preview && !editing && (
        <p className="fixed bottom-4 left-4 z-[75] flex min-h-12 items-center gap-4 bg-lichen px-4 text-sm font-medium text-ink">
          Preview of unpublished changes <button type="button" className="min-h-11 underline underline-offset-2" onClick={leavePreview}>Leave</button>
        </p>
      )}
      {editing ? <Suspense><EditLayer /></Suspense> : <Cursor />}
    </ExhibitionProvider>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <Router basename={basename}>
          <Routes>
            <Route path="/admin" element={<Suspense fallback={<Loading />}><AdminPage /></Suspense>} />
            <Route path="/photo/:id" element={<SharedPhoto />} />
            <Route path="*" element={<Site />} />
          </Routes>
        </Router>
      </MotionConfig>
    </ErrorBoundary>
  );
}
