# Rahul Rajkumar — Portfolio

Design-led portfolio with a scroll-driven WebGL glass installation.
React 19 · TypeScript · Vite · Three.js / React Three Fiber · GSAP ScrollTrigger · Motion · Tailwind v4.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build → dist/
npm run preview
```

Deploy on Vercel as a Vite project (`vercel.json` rewrites routes to `index.html`).

## Structure

Six chapters on one page, over one persistent WebGL canvas, then a short contact close:

1. **Introduction**: refractive glass installation (cricket ball, Formula-style car, interface sheets behind vertical fins).
2. **About**: a short hello (`src/components/about-intro/`, copy in `about.intro` in `src/data/about.ts`) linking to `/about`, ending on a "Scroll more to explore" cue.
3. **Signature projects**: one pinned section. Page scroll turns a project wheel (`src/components/ui/works-wheel.tsx`, shadcn-style) through all five projects: Meeting Scribe (longest dwell) → F1 Principal → Cricket Performance Intelligence → TripWise → VentureScope, with the front project's details beside it. Phones get a plain card list. The 3D objects are fitted to a measured DOM slot (`.pw-slot` → `sceneStore.slot` → `CameraRig` → `fitSlot` in rig.ts), so card, screenshot and object share one axis at every size.
   Every project has a 3D object beside the wheel: microphone, car on its circuit, cricket ball, then a TripWise terrain tile with a route that draws itself, and a VentureScope glass radar with orbiting signal nodes (both decorative, no data implied). The timeline (turns and dwells) is defined at the top of `ProjectExhibition.tsx`.
4. **Journey**: UAE → the move → Bengaluru, on a globe with a drawn route.
5. **Toolkit, awards, certifications**: one compact sheet.
6. **Experience**: SOYL AI progression, with RITMUNSOC/school leadership in a separate, secondary panel.

`/about` is a standalone page (portrait, story, education, experience, skills, awards, interests). Its copy lives in `src/data/about.ts`; education, roles, awards and certifications are read from their own data files.

`/recruiter` is recruiter mode: a plain one-page summary (wins first, then experience, projects with one proof line each, education, skills). No 3D scene, no side nav, and it prints cleanly (Cmd+P). The "Recruiter mode" switch in the top bar toggles between it and the homepage. Copy lives in `src/data/recruiter.ts`.

`/work/:slug` keeps a detailed case study for each of the three projects ("View project").

## How the 3D works

One canvas (`src/scenes/personal/PersonalGlassInstallation.tsx`) loads lazily after the HTML. The page works fully without it (poster fallback).

Sections tagged `data-stage` drive a narrative stage from 0 to 11 through GSAP ScrollTrigger (`hooks/useScrollProgress.ts`). `scenes/personal/rig.ts` maps it to the scene, and its `weights` object holds every exhibit's timing in one place:

| Stage | Section | Scene |
|---|---|---|
| 0 → 1 | Hero | Fins part, ball drifts, car turns |
| 1 → 5 | Project wheel | Glass parts; the project objects sit right of the wheel. Their timing follows the wheel's scroll (`sceneStore.exhibit` → rig `ex`): microphone + minutes assembling → waveform morphs into a circuit and the car arrives → circuit becomes a data ring around the ball |
| 5 → 8 | Journey | Globe: Dubai → route draws → Bengaluru |
| 9 → 10 | Toolkit, Experience | Canvas steps back (low opacity) |
| 11 | Contact | Glass installation reassembles |

| File | Role |
|---|---|
| `scenes/personal/config.ts` | All tunables, plus phone / tablet presets (`objects.wheelExhibit` places the project objects beside the wheel; `objects.exhibit` places the globe) |
| `scenes/personal/GlassPanels.tsx` + `shaders.ts` | Refractive fins. The capture pass is skipped entirely when no fins are on screen |
| `scenes/exhibits/MeetingScribeScene.tsx` | Condenser microphone, sound rings, documentation sheets, speaker indicators |
| `scenes/exhibits/MorphLine.tsx` | The continuous thread: waveform → circuit → data ring |
| `scenes/exhibits/F1Scene.tsx` | Car (shared `CarModel`), telemetry sheet, sector markers |
| `scenes/exhibits/CricketScene.tsx` | Ball (shared `BallModel`), orbit arcs, abstract bar composition (no data implied) |
| `scenes/exhibits/TripWiseScene.tsx` | Terrain tile with contour lines, a self-drawing route, rising stops and a destination pin |
| `scenes/exhibits/VentureScene.tsx` | Glass radar disc: five axes, a radar shape that grows in, a sweep, signal nodes feeding the hub |
| `scenes/exhibits/JourneyScene.tsx` | Globe, graticule, pins, great-circle route |
| `scenes/exhibits/common.tsx` | `Gate` mounts each exhibit only near its chapter, so far-away geometry is never in memory |

Reduced motion snaps to calm, discrete compositions. Phones get fewer fins, lower detail and objects above the copy.

## Editing content

All copy lives in `src/data/`. Components never hard-code content.

| File | What |
|---|---|
| `profile.ts` | Name, role, hero copy, email, résumé path, site URL |
| `about.ts` | The /about page: portrait, story, interests, résumé skill groups |
| `recruiter.ts` | Recruiter mode: headline, wins, role bullets, project pitches + proof, `openTo` line (hidden while null) |
| `projects.ts` | The three projects: `exhibit` (landing) and `caseStudy` (detail page) |
| `academics.ts` | School, results, university, **CGPA**, journey places |
| `achievements.ts` / `certifications.ts` | Awards and credentials (add a `url` to link a credential) |
| `toolkit.ts` | Skill groups |
| `experience.ts` | SOYL AI roles and the separate leadership panel |
| `social.ts` | Links, nav, chapters |

**Screenshots.** F1 Principal and Cricket PI come from their public repos; VentureScope from its repo's own screenshots. Meeting Scribe's were captured from the local app (`~/Desktop/meetingscribemainpulled/meeting-scribe`, Streamlit on port 8590) using only the scripted "Selection Meeting" demo, never the private recordings in its database. TripWise's were captured from the local app (`~/Tripwise`, seeded demo data, web on port 5190). Neither repo was modified.

## Before going live: TODO(rahul)

1. **Recruiter mode "Open to" line:** set `openTo` in `src/data/recruiter.ts` (e.g. roles and dates) to show it.
2. **Meeting Scribe stack:** the landing shows Python, Whisper, Resemblyzer (from the brief). Resemblyzer is used in the speaker-enrolment prototype (`~/Desktop/meetingscribesmthng`); the current app (`~/Desktop/meetingscribemainpulled/meeting-scribe`) uses faster-whisper and SpeechBrain ECAPA-TDNN, which is what the case study lists. Decide which to show.
3. **Credential links:** done for SnowPro (verified 2026-11-30). NPTEL entries are intentionally unlinked.
4. **Domain:** update `profile.siteUrl`, `index.html` (canonical / OG), `public/robots.txt` and `public/sitemap.xml`.

Removed pieces (statement, philosophy, about, capabilities, experiments, TripWise, VentureScope) are kept in `_archive/` outside the build. Delete that folder when you no longer need it.
