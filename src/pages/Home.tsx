import { PersonalSceneLayer } from '../components/hero/PersonalSceneLayer';
import { Hero } from '../components/hero/Hero';
import { ProjectExhibition } from '../components/exhibition/ProjectExhibition';
import { Journey } from '../components/journey/Journey';
import { Toolkit } from '../components/toolkit/Toolkit';
import { Experience } from '../components/experience/Experience';
import { Contact } from '../components/contact/Contact';
import { useSceneStages } from '../hooks/useScrollProgress';
import { useDocumentMeta } from '../lib/useDocumentMeta';

/**
 * Five chapters over one persistent 3D canvas:
 * 01 Introduction · 02 Projects · 03 Journey · 04 Toolkit · 05 Experience, then Contact.
 * Sections tagged data-stage steer the scene (see scenes/personal/rig.ts).
 */
export default function Home() {
  useDocumentMeta({ path: '/' });
  useSceneStages();

  return (
    <>
      <PersonalSceneLayer />
      <main id="main" className="home">
        <Hero />
        <ProjectExhibition />
        <Journey />
        <Toolkit />
        <Experience />
        <Contact />
      </main>
    </>
  );
}
