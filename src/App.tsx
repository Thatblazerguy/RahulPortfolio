import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { Dock } from './components/navigation/Dock';
import { Cursor } from './components/interactions/Cursor';
import { LiquidGlass } from './components/interactions/LiquidGlass';
import { Footer } from './components/footer/Footer';
import { useReducedMotion } from './hooks/useReducedMotion';
import Home from './pages/Home';
import { scrollToId } from './lib/scroll';

const About = lazy(() => import('./pages/About'));
const Recruiter = lazy(() => import('./pages/Recruiter'));
const ProjectDetails = lazy(() => import('./pages/ProjectDetails'));
const NotFound = lazy(() => import('./pages/NotFound'));

/** Restore scroll on route change; honour #hash links into the landing page. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      const t = setTimeout(() => scrollToId(id, { instant: true }), 80);
      return () => clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  useReducedMotion();
  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <ScrollManager />
      <Dock />
      <Cursor />
      <LiquidGlass />
      <Suspense fallback={<div className="route-loading" aria-busy="true" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/recruiter" element={<Recruiter />} />
          <Route path="/work/:slug" element={<ProjectDetails />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Footer />
      <div className="grain" aria-hidden />
    </MotionConfig>
  );
}
