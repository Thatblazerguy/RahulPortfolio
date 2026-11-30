import { PersonalSceneLayer } from '../components/hero/PersonalSceneLayer';
import { Hero } from '../components/hero/Hero';
import { AboutIntro } from '../components/about-intro/AboutIntro';
import { ProjectExhibition } from '../components/exhibition/ProjectExhibition';
import { Journey } from '../components/journey/Journey';
import { Toolkit } from '../components/toolkit/Toolkit';
import { Experience } from '../components/experience/Experience';
import { Contact } from '../components/contact/Contact';
import { useSceneStages } from '../hooks/useScrollProgress';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { useIsPhone } from '../hooks/useIsPhone';
import { ProjectsMobile } from '../components/mobile/ProjectsMobile';
import { JourneyMobile } from '../components/mobile/JourneyMobile';
import { ToolkitMobile } from '../components/mobile/ToolkitMobile';
// After the section components: phone overrides for Experience and Contact.
import '../components/mobile/sections-mobile.css';

/**
 * Six chapters over one persistent 3D canvas:
 * 01 Introduction · 02 About · 03 Projects · 04 Journey · 05 Toolkit · 06 Experience, then Contact.
 * Sections tagged data-stage steer the scene (see scenes/personal/rig.ts).
 */
export default function Home() {
  useDocumentMeta({ path: '/' });
  // Phones swap in their own layouts, so the scroll triggers are rebuilt on a breakpoint change.
  const phone = useIsPhone();
  useSceneStages([phone]);

  return (
    <>
      <PersonalSceneLayer />
      <main id="main" className="home">
        <Hero />
        <AboutIntro />
        {phone ? <ProjectsMobile /> : <ProjectExhibition />}
        {phone ? <JourneyMobile /> : <Journey />}
        {phone ? <ToolkitMobile /> : <Toolkit />}
        <Experience />
        <Contact />
      </main>
    </>
  );
}
