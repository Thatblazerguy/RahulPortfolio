/**
 * Verified project inventory.
 *
 * Sources: each repository's README, file tree and screenshots on github.com/Thatblazerguy,
 * plus the profile README. Numbers are quoted from those READMEs verbatim — nothing is estimated.
 *
 * TODO(rahul): fields marked `confirm` are reasonable defaults that only you can verify
 * (role wording, year). `learnings` are written as technical takeaways grounded in the
 * READMEs; rewrite them in your own voice.
 */

export type Img = { src: string; alt: string; caption?: string };
export type Fact = { value: string; label: string };
export type Layer = { name: string; items: string[] };
export type Bar = { label: string; value: number; highlight?: boolean };
export type Chart = { title: string; caption: string; unit: string; bars: Bar[]; lowerIsBetter?: boolean; source: string };
export type Block = { title: string; body: string };

export type ProjectTheme = 'f1' | 'scribe' | 'cricket' | 'tripwise' | 'venture';

/** What the landing exhibition shows: short, scannable, PRD-sourced. */
export type Exhibit = {
  /** Short name for tight spaces (the project wheel). */
  short: string;
  /** Cover image for the project wheel. */
  cover: Img;
  category: string; description: string; keyFacts: string[]; tech: string[]; stat?: Fact };

export type Project = {
  slug: string;
  index: string;
  name: string;
  category: string;
  year: string;
  role: string; // confirm
  summary: string;
  tagline: string;
  stack: string[];
  showcase: string[];
  links: { github?: string; live?: string; privateNote?: string };
  hero?: Img;
  previews: Img[]; // used on the landing exhibition (layered)
  accent: string;
  theme: ProjectTheme;
  exhibit: Exhibit;
  facts: Fact[];
  caseStudy: {
    intro: string;
    problem: string;
    objectives: string[];
    productThinking: Block[];
    research?: { intro: string; chart?: Chart; table?: { head: string[]; rows: string[][]; source: string } };
    ia: { root: string; groups: { name: string; items: string[] }[] };
    designApproach: Block[];
    interfaceDetails: Img[];
    interaction: Block[];
    architecture: { caption: string; layers: Layer[] };
    challenges: Block[];
    learnings: string[];
    illustrative?: boolean; // true when no product screenshots exist and visuals are diagrams
  };
};

const GH = 'https://github.com/Thatblazerguy';
const f1 = (n: string) => `/images/projects/f1-principal/${n}.webp`;
const cpi = (n: string) => `/images/projects/cricket-intelligence/${n}.webp`;
/** Captured from the local Meeting Scribe app, on its scripted demo meeting (no private recordings). */
const msi = (n: string) => `/images/projects/meeting-scribe/${n}.webp`;
/** Captured from the local TripWise app running on its seeded demo data. */
const twi = (n: string) => `/images/projects/tripwise/${n}.webp`;
/** From the VentureScope repository's own screenshots. */
const vs = (n: string) => `/images/projects/venturescope/${n}.webp`;

export const projects: Project[] = [
  /* ───────────────────────────── 01 · MEETING SCRIBE ───────────────────────────── */
  {
    slug: 'meeting-scribe',
    index: '01',
    name: 'Meeting Scribe',
    category: 'AI / Productivity / Product Design',
    year: '2026',
    role: 'Product design & development',
    summary:
      'An offline-capable AI meeting intelligence application that transforms recorded conversations into structured and actionable documentation.',
    tagline: 'Audio in. Minutes of Meeting out. Zero cloud calls.',
    stack: ['Python', 'faster-whisper', 'spaCy', 'Ollama (local LLM)', 'Silero VAD', 'ECAPA-TDNN', 'SQLite', 'ReportLab', 'Streamlit'],
    showcase: ['Audio processing', 'Speech transcription', 'Speaker diarization', 'Meeting summaries', 'Decisions', 'Action items', 'MoM generation'],
    links: { privateNote: 'The repository is private — a walkthrough is available on request.' },
    hero: { src: msi('transcript'), alt: 'Meeting Scribe meeting view with a speaker-labelled transcript and counts of decisions and action items.' },
    previews: [
      { src: msi('transcript'), alt: 'Speaker-labelled transcript.' },
      { src: msi('decisions'), alt: 'Decisions linked to the transcript.' },
      { src: msi('minutes'), alt: 'Formal Minutes of Meeting preview.' },
    ],
    accent: '#548BFF',
    theme: 'scribe',
    exhibit: {
      short: 'Meeting Scribe',
      cover: { src: msi('transcript'), alt: 'Meeting Scribe meeting view: duration, segments, speakers, decisions and action items above a speaker-labelled transcript.' },
      category: 'AI / Productivity / Offline AI',
      description: 'An offline-capable AI meeting intelligence application that transforms recorded conversations into structured and actionable meeting documentation.',
      keyFacts: ['Speech transcription', 'Speaker diarization', 'Meeting summaries', 'Decisions and action items', 'Automated Minutes of Meeting'],
      tech: ['Python', 'Whisper', 'Resemblyzer'],
      stat: { value: '0', label: 'cloud calls' },
    },
    facts: [
      { value: '0', label: 'cloud calls' },
      { value: '2 h', label: 'max recording length' },
      { value: '2-pass', label: 'rule-based + local LLM extraction' },
      { value: 'MP3 / WAV', label: 'input formats' },
    ],
    caseStudy: {
      intro:
        'Meeting Scribe converts meeting recordings into structured Minutes of Meeting entirely on-device. Transcription, speaker separation and extraction all run locally, and every decision or action item links back to the exact transcript segment it came from.',
      problem:
        'Meeting notes are either skipped or written from memory, and most AI note-takers solve that by uploading the conversation to someone else’s server. For many teams that is a non-starter. The product question: can a laptop alone produce minutes you would actually trust?',
      objectives: [
        'Keep everything local — audio, transcript and extracted data never leave the machine.',
        'Never hallucinate an explicit decision or deadline.',
        'Make every extracted item traceable to its source in the transcript.',
        'Degrade gracefully: if the local LLM is unavailable, still deliver what the rules can find — and say so.',
      ],
      productThinking: [
        { title: 'Rules before the model', body: 'A deterministic spaCy NER + regex pass runs before the local LLM, so explicit decisions and deadlines are captured reliably and the LLM only adds what rules cannot.' },
        { title: 'Traceability as a feature', body: 'Each decision and action item links back to its transcript segment — the minutes are auditable, not just plausible.' },
        { title: 'Honest partial results', body: 'If Ollama is not running, the app falls back to the rule-based pass and the UI clearly labels results as partial.' },
      ],
      research: {
        intro: 'Published CPU-only estimates for a 60-minute recording. GPU acceleration is auto-detected and transcription drops to roughly 3–6 minutes.',
        table: {
          head: ['Stage', '60-min recording (CPU)'],
          rows: [
            ['Transcription (distil-large-v3)', '~15–25 min'],
            ['Rule-based extraction', '< 30 sec'],
            ['LLM extraction (7–8B quantized)', '~2–5 min'],
            ['MoM + PDF export', '< 10 sec'],
          ],
          source: 'meetingscribe README · performance estimates',
        },
      },
      ia: {
        root: 'Meeting Scribe',
        groups: [
          { name: 'Ingest', items: ['Upload MP3 / WAV', 'Validate', 'Normalise to 16 kHz mono'] },
          { name: 'Understand', items: ['Transcribe', 'Clean fillers', 'Diarize speakers'] },
          { name: 'Extract', items: ['Decisions', 'Action items', 'Owners & deadlines', 'Summary'] },
          { name: 'Deliver', items: ['Minutes of Meeting', 'PDF / TXT export', 'History'] },
        ],
      },
      designApproach: [
        { title: 'A pipeline of named stages', body: 'Audio processor, transcription engine, transcript cleaner, intelligence layer, MoM generator, export — each stage is its own module with its own tests, so the flow is easy to reason about.' },
        { title: 'Structure over prose', body: 'Output follows a standard MoM template: decisions, action items with owners and deadlines, discussion points.' },
        { title: 'Provenance in the margin', body: 'Extracted items carry a link to their source segment, keeping the transcript one click away from every claim.' },
      ],
      interfaceDetails: [
        { src: msi('new-meeting'), alt: 'New meeting screen.', caption: 'New meeting — upload a recording or record live; minutes come back in the institutional format, as PDF and TXT.' },
        { src: msi('transcript'), alt: 'Transcript view.', caption: 'Transcript — speaker-labelled segments with corrected and verbatim layers, editable in place.' },
        { src: msi('decisions'), alt: 'Decisions view.', caption: 'Decisions — each one linked back to the transcript passage it came from.' },
        { src: msi('action-items'), alt: 'Action items view.', caption: 'Action items — owners and target dates where they were mentioned, with the source passage one click away.' },
        { src: msi('minutes'), alt: 'Minutes of Meeting preview.', caption: 'Minutes of Meeting — a live preview of the formal minutes, ready to export as PDF or TXT.' },
      ],
      interaction: [
        { title: 'Upload → minutes', body: 'Upload an MP3 or WAV of up to two hours; the pipeline validates, transcribes, extracts and assembles the minutes.' },
        { title: 'History', body: 'Past meetings are stored in SQLite and can be browsed and reopened.' },
        { title: 'Export', body: 'Minutes export as a formatted PDF (ReportLab) or plain text.' },
      ],
      architecture: {
        caption: 'Every stage runs on-device; Ollama is reached over loopback only.',
        layers: [
          { name: 'Audio', items: ['Validation', 'ffmpeg normalisation', 'Silero VAD'] },
          { name: 'Speech', items: ['faster-whisper (large-v3 / distil)', 'Transcript cleaner', 'ECAPA-TDNN diarization'] },
          { name: 'Intelligence', items: ['spaCy NER + regex', 'Local LLM (llama3.1:8b)', 'Merge layer'] },
          { name: 'Output', items: ['MoM generator', 'PDF / TXT export', 'SQLite history'] },
        ],
      },
      challenges: [
        { title: 'Streaming without flicker', body: 'Streaming ASR only commits words that consecutive hypotheses agree on, so the live transcript does not rewrite itself under the reader.' },
        { title: 'Who said what', body: 'Speaker diarization combines Silero VAD, ECAPA-TDNN embeddings, automatic speaker-count estimation and Viterbi resegmentation.' },
        { title: 'Trusting a local LLM', body: 'Running the deterministic pass first means the LLM can enrich the minutes without being the only source of truth.' },
      ],
      learnings: [
        'Privacy is a product decision that shapes every layer, not a setting.',
        'Pairing deterministic extraction with an LLM gives reliability and coverage at the same time.',
        'Long-running local work needs visible progress and honest labels to feel trustworthy.',
      ],
    },
  },

  /* ───────────────────────────── 02 · F1 PRINCIPAL ───────────────────────────── */
  {
    slug: 'f1-principal',
    index: '02',
    name: 'F1 Principal',
    category: 'Sports Technology / Product Design / Simulation',
    year: '2026',
    role: 'Product design & full-stack development',
    summary:
      'A Formula 1 management and simulation platform exploring motorsport strategy, analytics, team management and interactive racing experiences.',
    tagline: 'Run a team across a 24-race season — or govern the sport as the FIA.',
    stack: ['React 19', 'TypeScript', 'Vite', 'Tailwind v4', 'Three.js / R3F', 'Framer Motion', 'Chart.js', 'Supabase', 'OpenF1 API'],
    showcase: ['Live pit wall', 'Race simulation', 'Driver & constructor standings', 'Driver management', 'Academy ecosystem', 'Motorsport analytics', 'Management dashboards'],
    links: { github: `${GH}/f1principalsim`, live: 'https://f1principalsim-orpin.vercel.app' },
    hero: { src: f1('pitwall'), alt: 'F1 Principal live pit wall: circuit map with every car, a timing tower and the pit wall panel during the Australian Grand Prix.' },
    previews: [
      { src: f1('pitwall'), alt: 'Live pit wall with circuit map and timing tower.' },
      { src: f1('standings'), alt: 'Championship standings with progression charts.' },
      { src: f1('pitwall-strategy'), alt: 'Pit strategy tab ranking every pit option.' },
    ],
    accent: '#548BFF',
    theme: 'f1',
    exhibit: {
      short: 'F1 Principal',
      cover: { src: f1('pitwall'), alt: 'F1 Principal live pit wall with circuit map and timing tower.' },
      category: 'Sports Technology / Simulation',
      description: 'A Formula 1 management and simulation platform combining motorsport analytics, race simulation and team management.',
      keyFacts: ['Race simulation', 'Driver and constructor standings', 'Driver management', 'Academy ecosystem'],
      tech: ['JavaScript', 'Vite', 'Tailwind CSS', 'Supabase', 'PostgreSQL', 'OpenF1 API', 'Radix UI'],
      stat: { value: '0.174', label: 'mean regret per pit call' },
    },
    facts: [
      { value: '24', label: 'race season' },
      { value: '44', label: 'circuits in the library' },
      { value: '0.174', label: 'mean regret per pit call' },
      { value: '~55 µs', label: 'per strategy decision' },
    ],
    caseStudy: {
      intro:
        'F1P puts you on the pit wall. Drivers, car development, race weekends, finances and a live race engine — or switch sides and run the sport as the FIA. It began as a vanilla-JS sim with cloud saves and grew into a React 19 product with its own strategy models.',
      problem:
        'Management sims tend to hide their maths. A pit call is either magic or a dice roll, and the player never learns why it worked. F1P set out to make every number on screen come from a model you could inspect — and to make a live race readable at a glance, the way a broadcast timing tower is.',
      objectives: [
        'Make a live race legible: every car, gap, tyre and battle visible without drowning the player.',
        'Give strategy calls a real model underneath, fast enough to run live for every option.',
        'Cover a whole season loop — weekends, development, drivers, academy, finance — in one coherent product.',
        'Run fully offline with local saves; cloud saves are optional.',
      ],
      productThinking: [
        { title: 'One rulebook, two engines', body: 'The quick sim and the live pit wall share the same pace model and race events, so a strategy that works in one behaves the same in the other. Every session runs from a stored seed and can be replayed.' },
        { title: 'Explain the target', body: 'Each Grand Prix is simulated 300 times before the weekend. Objectives are pitched from those odds, and each explanation cites the numbers behind it.' },
        { title: 'Play without an account', body: '“Play offline (local save)” starts a career instantly. Supabase is only needed for cloud saves — a deliberate low-friction first run.' },
      ],
      research: {
        intro:
          'The pit-strategy model imitates a slow Monte Carlo rollout teacher (~113 ms per decision) and runs in about 55 µs. It was evaluated on five held-out circuits against an oracle with 96 rollouts per option. Regret is the positions a pick loses against the best option.',
        chart: {
          title: 'Mean regret per pit decision',
          caption: 'Held-out circuits: Suzuka, Hungaroring, Singapore, Interlagos, Lusail.',
          unit: 'positions',
          lowerIsBetter: true,
          bars: [
            { label: 'Strategy model', value: 0.174, highlight: true },
            { label: 'Race engineer (time-only planner)', value: 0.208 },
            { label: 'Always box now', value: 1.446 },
            { label: 'Random option', value: 1.456 },
          ],
          source: 'f1principalsim README · offline evaluation',
        },
      },
      ia: {
        root: 'F1P',
        groups: [
          { name: 'Team', items: ['Dashboard', 'Drivers', 'Academy', 'Transfer market'] },
          { name: 'Race weekend', items: ['Practice', 'Qualifying', 'Sprint', 'Live pit wall', 'Race report'] },
          { name: 'Factory', items: ['Engineering garage (3D)', 'R&D projects', 'Circuit suitability'] },
          { name: 'Business', items: ['Finance', 'Sponsors', 'Board'] },
          { name: 'FIA mode', items: ['Calendar', 'Regulations', 'Circuit designer', 'Stewards'] },
          { name: 'History', items: ['Standings', 'Race replay', 'Head-to-heads'] },
        ],
      },
      designApproach: [
        { title: 'Broadcast grammar', body: 'The timing tower, battle board and race feed borrow from F1 broadcast graphics: dense, tabular, mono-spaced numbers with team colour as the only strong hue.' },
        { title: 'Panels, not pages', body: 'The pit wall splits into Race, Driver instructions, Pit strategy and Radio tabs, so the circuit map never leaves the screen while you make a call.' },
        { title: 'Every effect shown', body: 'Pace, fuel mix and ERS modes each show their effect before you commit — the interface teaches the model as you use it.' },
      ],
      interfaceDetails: [
        { src: f1('pitwall-strategy'), alt: 'Pit strategy tab.', caption: 'Pit strategy — stint timeline, tyre life, pit window, rejoin estimate and the model’s ranking of every option.' },
        { src: f1('weekend'), alt: 'Race weekend setup.', caption: 'Race weekend — car setup against the model’s targets, circuit map and a planned strategy for both drivers.' },
        { src: f1('hub'), alt: 'Team dashboard.', caption: 'Team dashboard — next race, forecast and objective, constructors’ fight, budget and car performance.' },
        { src: f1('engineering'), alt: '3D engineering garage.', caption: 'Engineering — an interactive 3D garage: pick a part to see what it does and what the factory can bring next.' },
        { src: f1('drivers'), alt: 'Driver profiles.', caption: 'Drivers — ratings, potential, attributes against the teammate, contract terms and morale.' },
        { src: f1('standings'), alt: 'Championship standings.', caption: 'Standings — both championships with podium, gaps, progression charts and momentum.' },
        { src: f1('academy'), alt: 'Driver academy.', caption: 'Academy — scout, sign and develop junior drivers from karting to an F1 seat.' },
        { src: f1('fia-library'), alt: 'FIA circuit library.', caption: 'FIA circuit library — 44 circuits with demand ratings, hosting fees and characteristics.' },
      ],
      interaction: [
        { title: 'Playback control', body: 'Pause, 1× to 16×, next event, next lap or skip to the flag. Space pauses; keys 1–5 set the speed.' },
        { title: 'Map you can interrogate', body: 'Hover a car for position, speed and tyres; click for telemetry; zoom, pan or focus a sector.' },
        { title: 'Broadcast mode', body: 'A larger map and tower with banners for overtakes, fastest laps and retirements — for when you just want to watch.' },
      ],
      architecture: {
        caption: 'Simulation and UI share a single pace model; trained weights ship with the client.',
        layers: [
          { name: 'Interface', items: ['React 19 screens', 'Radix primitives', 'R3F garage', 'Chart.js'] },
          { name: 'Simulation', items: ['LiveRaceEngine', 'Quick race sim', 'Race engineer', 'Pace model'] },
          { name: 'Models', items: ['Pit-strategy MLP ensembles', 'Setup network', 'Monte Carlo forecasts'] },
          { name: 'Data & persistence', items: ['OpenF1 API', 'Local saves', 'Supabase (RLS, Auth)'] },
        ],
      },
      challenges: [
        { title: 'Too slow to be right', body: 'A rollout decision takes ~113 ms — too slow to run live for every pit option. The fix was distillation: value and advantage ensembles in plain JS that learn to imitate the teacher in ~55 µs.' },
        { title: 'Learning the correction, not the physics', body: 'The advantage net also sees the time-only planner’s cost, so it learns a correction on top of tyre maths rather than relearning it.' },
        { title: 'Proving it end-to-end', body: 'Over 200 paired races in the live engine, with safety cars and rival strategies, the model’s calls finished 0.63 places better per car than the planner (SE 0.11).' },
      ],
      learnings: [
        'Distilling an accurate-but-slow simulator into a small network is what made live strategy feel instant.',
        'Showing uncertainty (ensemble spread) in the UI is more honest than a single confident number.',
        'Sharing one rulebook across engines removes a whole class of “why did that happen?” bugs.',
      ],
    },
  },

  /* ───────────────────────────── 03 · CRICKET INTELLIGENCE ───────────────────────────── */
  {
    slug: 'cricket-intelligence',
    index: '03',
    name: 'Cricket Performance Intelligence',
    category: 'Sports Analytics / Data Visualisation',
    year: '2026',
    role: 'Product design & full-stack development',
    summary:
      'A cricket analytics platform focused on exploring player performance, venue statistics, historical records and match simulation.',
    tagline: 'Every metric computed from the deliveries, with its sample size attached.',
    stack: ['React 18', 'Vite', 'Tailwind', 'FastAPI', 'PostgreSQL 16', 'SQLAlchemy 2', 'scikit-learn', 'pandas', 'Docker'],
    showcase: ['Player statistics', 'Venue analytics', 'Historical performance', 'Advanced filters', 'Batter vs bowler matchups', 'Match simulation', 'Win probability'],
    links: { github: `${GH}/CricketPerformanceIntelligence` },
    hero: { src: cpi('dashboard'), alt: 'Cricket Performance Intelligence dashboard: 23,241 matches in the database, players, teams, competitions and venues.' },
    previews: [
      { src: cpi('dashboard'), alt: 'CPI overview dashboard.' },
      { src: cpi('matchup'), alt: 'Batter vs bowler matchup view.' },
      { src: cpi('venue'), alt: 'Venue analytics profile.' },
    ],
    accent: '#D85C5C',
    theme: 'cricket',
    exhibit: {
      short: 'Cricket Intelligence',
      cover: { src: cpi('dashboard'), alt: 'Cricket Performance Intelligence overview dashboard.' },
      category: 'Sports Analytics / Data',
      description: 'A cricket analytics project focused on player performance, historical statistics and data-driven match exploration.',
      keyFacts: ['Player analytics', 'Historical records', 'Statistical exploration', 'Match simulation'],
      tech: ['React', 'Vite', 'Tailwind CSS', 'FastAPI', 'PostgreSQL', 'scikit-learn'],
      stat: { value: '23,241', label: 'matches ingested' },
    },
    facts: [
      { value: '23,241', label: 'matches ingested' },
      { value: '11.7M', label: 'deliveries' },
      { value: '~15,100', label: 'players' },
      { value: '6', label: 'formats, never mixed' },
    ],
    caseStudy: {
      intro:
        'CPI ingests raw Cricsheet ball-by-ball records into a normalised PostgreSQL schema and computes every metric from the deliveries using official scoring rules — then wraps it in scouting, matchups, a Monte Carlo simulator and a calibrated win-probability engine.',
      problem:
        'Career aggregates hide what analysts actually need. A batter striking at 135 overall may strike at 155 against pace and 98 against spin. Small head-to-head samples get over-read, and franchise T20 gets mixed into international numbers.',
      objectives: [
        'Compute every figure from deliveries, following the Laws of Cricket.',
        'Attach a sample size to every number; show undefined ratios as “—”, never zero.',
        'Never mix formats or genders.',
        'Make deep filtering fast enough to feel like browsing.',
      ],
      productThinking: [
        { title: 'Reliability is part of the answer', body: 'Scouting scores carry a reliability label — Established, Limited evidence or Insufficient data — so a small sample never looks as confident as a large one.' },
        { title: 'Shrink before you rank', body: 'Metrics are shrunk towards the comparison group by empirical Bayes and adjusted for run-rate environment before conversion to percentiles.' },
        { title: 'Inference, labelled', body: 'Venue conditions are reported as measured figures; anything inferred from scoring outcomes is labelled as an inference, not a pitch report.' },
      ],
      research: {
        intro:
          'The v2 win-probability engine is trained only on CPI’s own ball-by-ball tables and evaluated once on later, unseen matches. Lower log loss is better; the constant prior is the “know nothing” baseline.',
        chart: {
          title: 'Held-out log loss, T20',
          caption: '2,145 test matches · match-weighted log loss.',
          unit: 'log loss',
          lowerIsBetter: true,
          bars: [
            { label: 'v2 model', value: 0.429, highlight: true },
            { label: 'Venue par', value: 0.575 },
            { label: 'Legacy v1', value: 0.63 },
            { label: 'Elo only', value: 0.64 },
            { label: 'Constant prior', value: 0.692 },
          ],
          source: 'CricketPerformanceIntelligence README · win probability model',
        },
        table: {
          head: ['Format', 'Matches', 'Deliveries'],
          rows: [
            ['T20 (franchise & domestic)', '8,576', '1,966,637'],
            ['T20I', '6,169', '1,391,544'],
            ['ODI', '3,237', '1,713,385'],
            ['ODM (domestic one-day)', '2,094', '1,077,804'],
            ['Test', '923', '1,777,274'],
            ['MDM (domestic multi-day)', '2,242', '3,812,844'],
          ],
          source: 'CricketPerformanceIntelligence README · dataset',
        },
      },
      ia: {
        root: 'CPI',
        groups: [
          { name: 'Overview', items: ['Dashboard'] },
          { name: 'Players', items: ['Directory', 'Profile', 'Comparison', 'Matchups', 'Scouting', 'Similarity'] },
          { name: 'Matches', items: ['Match Centre', 'Match Simulator'] },
          { name: 'Competitions', items: ['Tournaments', 'Team analytics', 'Venue analytics'] },
          { name: 'Markets', items: ['Auction Intelligence'] },
          { name: 'System', items: ['Data sync', 'Import history'] },
        ],
      },
      designApproach: [
        { title: 'Dark analyst console', body: 'A navy-black workspace with one blue accent, grouped sidebar navigation and large numeric heroes — data first, chrome last.' },
        { title: 'Filters as the core UI', body: 'Format, year range, season, opponent, venue, bowling style and phase filters sit on every profile; the interface is built around asking narrower questions.' },
        { title: 'Search from anywhere', body: 'A global player quick search opens with ⌘K, Ctrl+K or “/”.' },
      ],
      interfaceDetails: [
        { src: cpi('player-profile'), alt: 'Player profile.', caption: 'Player profile — format, year, opponent, venue, bowling-style and phase filters with batting and bowling deep dives.' },
        { src: cpi('matchup'), alt: 'Matchup.', caption: 'Matchups — any batter against any bowler: strike rate, dot and boundary %, dismissals and trend.' },
        { src: cpi('scouting'), alt: 'Scouting rankings.', caption: 'Scouting — role-based recruitment rankings, isolated by format and gender.' },
        { src: cpi('match-centre'), alt: 'Match Centre.', caption: 'Match Centre — scorecards and ball-by-ball views with win-probability curves.' },
        { src: cpi('simulator'), alt: 'Match Simulator.', caption: 'Match Simulator — load both Playing XIs, set conditions and simulate one match or thousands.' },
        { src: cpi('venue'), alt: 'Venue profile.', caption: 'Venue analytics — par scores, toss and chasing records, conditions and trends.' },
      ],
      interaction: [
        { title: 'Load XIs your way', body: 'Paste, team-sheet OCR, CSV, presets or saved XIs — resolved against CPI players and validated before a run.' },
        { title: 'Export what you find', body: 'Player profiles export to CSV so analysis can continue elsewhere.' },
        { title: 'Compare side by side', body: 'Players, teams and venues all have compare views with metric-level insights.' },
      ],
      architecture: {
        caption: 'Idempotent ingestion feeds Postgres; FastAPI serves pure analytics modules over REST.',
        layers: [
          { name: 'Frontend', items: ['React 18 + Vite', 'Tailwind', 'React Router 6'] },
          { name: 'API', items: ['FastAPI', 'Scouting engine', 'Match simulator', 'Win probability v2'] },
          { name: 'Data', items: ['PostgreSQL 16', 'Derived aggregates', 'WP curves'] },
          { name: 'Ingestion', items: ['Cricsheet JSON/CSV', 'Checksum sync worker', 'Dependent refresh'] },
        ],
      },
      challenges: [
        { title: 'Getting the rules right', body: 'Wides and no-balls, balls faced, bowler-credited dismissals vs run-outs — each metric follows the Laws, documented in the repo’s cricket-rules reference.' },
        { title: 'Fixing a coin-flip model', body: 'The v1 win-probability model was close to a coin flip in limited-overs cricket. An ablation traced it to label pairing, extreme regularisation, missing chase targets and pooled formats.' },
        { title: 'Simulating real cricket', body: 'Each simulated delivery samples from smoothed phase, matchup and venue rates, with over limits, free hits, super overs and Test follow-ons applied.' },
      ],
      learnings: [
        'Showing sample size and reliability changes how people read a statistic.',
        'A model is only as good as its evaluation split — whole-match, date-ordered partitions kept the results honest.',
        'Precomputed aggregates are what make deep filters feel instantaneous.',
      ],
    },
  },
];

/** Projects 04 and 05: shown in the compact showcase after the 3D exhibition. */
export const moreProjects: Project[] = [
  /* ───────────────────────────── 04 · TRIPWISE ───────────────────────────── */
  {
    slug: 'tripwise',
    index: '04',
    name: 'TripWise',
    category: 'Product Development / Decision Support',
    year: '2026',
    role: 'Product definition, design & full-stack development',
    summary:
      'A travel-oriented digital product exploring structured planning, data-driven recommendations and decision support.',
    tagline: 'Travel smarter. Not harder.',
    stack: ['TypeScript', 'React', 'Vite', 'Tailwind', 'Express', 'MongoDB', 'TanStack Query', 'Zustand', 'MapLibre', 'Vitest'],
    showcase: ['Destination ranking', 'Day-by-day itineraries', 'Budget fitting', 'Labelled live prices', 'Price-drop watch', 'What-if previews'],
    links: { github: `${GH}/TripWise` },
    hero: { src: twi('ranking'), alt: 'TripWise “Where should you go?”: destinations ranked for a trip from Bengaluru, each with a total-cost range, labelled price sources and a score.' },
    previews: [
      { src: twi('ranking'), alt: 'Destination ranking with cost ranges and scores.' },
      { src: twi('itinerary'), alt: 'Day-by-day itinerary beside its route map.' },
      { src: twi('budget'), alt: 'Budget breakdown with the over-budget gap and “Fit my budget”.' },
    ],
    accent: '#548BFF',
    theme: 'tripwise',
    exhibit: {
      short: 'TripWise',
      cover: { src: twi('ranking'), alt: 'TripWise destination ranking.' },
      category: 'Travel / Decision Support',
      description: 'A travel planning and decision-support application.',
      keyFacts: ['Destination ranking', 'Itinerary scheduling', 'Budget optimisation', 'Price-drop detection'],
      tech: ['TypeScript', 'React', 'Vite', 'Tailwind CSS', 'Express', 'MongoDB', 'MapLibre', 'Vitest'],
    },
    facts: [
      { value: '12', label: 'curated destinations' },
      { value: '300', label: 'curated places' },
      { value: '0', label: 'mocked fares' },
      { value: 'Any', label: 'town in India via open data' },
    ],
    caseStudy: {
      intro:
        'TripWise turns a budget, dates and interests into a feasible, priced trip. It ranks destinations, builds a day-by-day itinerary that respects opening hours and travel times, compares labelled prices, fits the trip to a budget and previews the impact of changes before saving.',
      problem:
        'Trip planners either generate a confident itinerary nobody checked, or show prices without saying where they came from. TripWise’s rule: numbers are computed, never generated — and when a provider fails, the page says so.',
      objectives: [
        'Deterministic ranking, scheduling, budget fitting and price-drop detection — all unit-tested.',
        'Every price carries its provider, source, label and when it was last checked.',
        'Never substitute mock data when a live provider fails.',
        'Plan any town in India, not just a curated list.',
      ],
      productThinking: [
        { title: 'Labels as a trust system', body: 'Offers are labelled LIVE, SANDBOX, ESTIMATED or INDICATIVE. Discovery-stage costs are TripWise models and are never shown as bookable prices.' },
        { title: 'Spend the user’s quota carefully', body: 'Booking links are a separate billable call, made only when a traveller clicks “Get booking links”.' },
        { title: 'Refuse a thin plan', body: 'If open data lists fewer than 3 sights, or no airport within 350 km, an import is refused with a reason rather than producing a weak itinerary.' },
      ],
      ia: {
        root: 'TripWise',
        groups: [
          { name: 'Discover', items: ['Describe a trip', 'Help me choose', 'Destination search'] },
          { name: 'Plan', items: ['Itinerary generator', 'Edit & lock days', 'Regenerate'] },
          { name: 'Price', items: ['Flights (Ignav)', 'Hotels (LiteAPI)', 'Unified total cost'] },
          { name: 'Fit', items: ['Budget fitting', 'What-if preview'] },
          { name: 'Watch', items: ['Price watch', 'Notifications'] },
        ],
      },
      designApproach: [
        { title: 'Editorial silence', body: 'The design tokens describe it as “liquid iridescence behind editorial silence”: a monochrome interface of black, white and whisper greys.' },
        { title: 'Sharp or pill, nothing between', body: '0 px corners everywhere except full pills on buttons and tags. No shadows. Inter as the type voice.' },
        { title: 'One chromatic surface', body: 'The iridescent hero media is the only colour; red is kept as the single signal for errors and overspend.' },
      ],
      interfaceDetails: [
        { src: twi('landing'), alt: 'TripWise landing page.', caption: 'Landing — describe a trip in one line (“From Bengaluru in January, ₹45,000, six days, mountains”) or use the step-by-step builder.' },
        { src: twi('ranking'), alt: 'Destination ranking.', caption: 'Help me choose — destinations ranked for your budget, dates and interests, each cost range labelled by source.' },
        { src: twi('itinerary'), alt: 'Itinerary editor with map.', caption: 'Itinerary — a day-by-day plan that respects opening hours and travel time, with per-day routes on the map.' },
        { src: twi('map'), alt: 'Trip map.', caption: 'Map — every stop for every day, filterable by day.' },
        { src: twi('budget'), alt: 'Budget page.', caption: 'Budget — estimated, quoted and confirmed costs; “Fit my budget” finds the changes that close the gap.' },
        { src: twi('dashboard'), alt: 'Home dashboard.', caption: 'Home — upcoming trips against their budgets, fare watches and price-drop notifications.' },
      ],
      interaction: [
        { title: 'Natural-language start', body: 'Describe a trip (“to hampi”) or use the step-by-step form; an optional Gemini parser falls back to a built-in rules parser.' },
        { title: 'Edit with a lock', body: 'Lock the days you like and regenerate the rest; conflicting edits return a clear 409 instead of silently overwriting.' },
        { title: 'Preview before saving', body: 'What-if previews show the budget impact of a change before it is committed.' },
      ],
      architecture: {
        caption: 'A pure domain package holds the algorithms; the API and web app consume it.',
        layers: [
          { name: 'apps/web', items: ['React + Vite + Tailwind', 'TanStack Query', 'MapLibre', 'Recharts', 'dnd-kit'] },
          { name: 'apps/server', items: ['Express API + workers', 'Mongoose models', 'Provider adapters', 'Socket.IO'] },
          { name: 'packages/domain', items: ['Ranking', 'TOPTW ILS optimiser', 'MCKP knapsack', 'Drop detection'] },
          { name: 'Data', items: ['MongoDB', 'Wikidata / OSM', 'Open-Meteo', 'Ignav · LiteAPI'] },
        ],
      },
      challenges: [
        { title: 'Itineraries that obey time', body: 'Scheduling is a team-orienteering problem with time windows, solved with an iterated local search that respects opening hours and travel times.' },
        { title: 'Budget as a knapsack', body: 'Budget fitting is a multiple-choice knapsack, property-tested against brute force with fast-check.' },
        { title: 'Unreliable open data', body: 'Public Overpass servers are often at capacity, so imports never wait more than 8 seconds and missing places are filled in by background retries.' },
      ],
      learnings: [
        'Keeping algorithms in a pure, tested package made the product logic easy to trust and change.',
        'Labelling data provenance is a design problem as much as an engineering one.',
        'Saying “this failed” plainly beats a convincing fake every time.',
      ],
    },
  },

  /* ───────────────────────────── 05 · VENTURESCOPE ───────────────────────────── */
  {
    slug: 'venturescope',
    index: '05',
    name: 'VentureScope',
    category: 'AI / Research / Product Development',
    year: '2026',
    role: 'Product design & development',
    summary:
      'An AI-powered venture intelligence and research project exploring structured information gathering and analysis.',
    tagline: 'An intelligence radar for the gap between research and product.',
    stack: ['React 18', 'Vite', 'D3.js', 'Node / Express', 'Supabase', 'Gemini 2.5 Flash', 'SSE streaming', 'EmailJS'],
    showcase: ['Gap Radar', 'Venture Copilot', 'Investor Intel', 'Weekly Digest', 'Co-Founder Match', 'HEARTBEAT log'],
    links: { github: `${GH}/VentureScope` },
    hero: { src: vs('dashboard'), alt: 'VentureScope Gap Radar dashboard with a pentagon radar chart and domain opportunity cards on a warm brown interface.' },
    previews: [
      { src: vs('dashboard'), alt: 'Gap Radar dashboard.' },
      { src: vs('weekly-digest'), alt: 'Weekly digest.' },
      { src: vs('hero'), alt: 'VentureScope landing hero.' },
    ],
    accent: '#C89B6D',
    theme: 'venture',
    exhibit: {
      short: 'VentureScope',
      cover: { src: vs('dashboard'), alt: 'VentureScope Gap Radar dashboard.' },
      category: 'AI / Venture Intelligence',
      description: 'An AI-powered venture intelligence platform.',
      keyFacts: ['Multi-agent research pipeline', 'GitHub activity analysis', 'Market signal analysis', 'Startup opportunity discovery', 'AI-powered research assistance'],
      tech: ['React', 'Vite', 'D3.js', 'Node.js', 'Express', 'Supabase', 'Gemini'],
    },
    facts: [
      { value: '5', label: 'intelligence modules' },
      { value: '3', label: 'signal sources' },
      { value: '0–100', label: 'whitespace score' },
      { value: '5', label: 'scoring axes' },
    ],
    caseStudy: {
      intro:
        'VentureScope scans the gap between academic research and commercial product activity. A multi-agent pipeline crawls ArXiv, GitHub and market signals, maps them against your own interests and risk appetite, and ranks the whitespace.',
      problem:
        'Early-stage investors and founders triage hundreds of domains. Research momentum and product saturation live in different places, and comparing them by hand is slow. VentureScope puts both on one radar.',
      objectives: [
        'Score domains on a 0–100 whitespace scale from research vs product signals.',
        'Personalise everything through a persistent “SOUL” context: interests and risk appetite.',
        'Make an AI copilot available from every tab without leaving the page.',
        'Show the autonomous pipeline’s activity in real time.',
      ],
      productThinking: [
        { title: 'Five axes, one shape', body: 'Opportunity, Research, Product, Velocity and Readiness are plotted as a pentagon radar, overlaying up to three domains for comparison.' },
        { title: 'Context that persists', body: 'The SOUL context lives in the sidebar across the whole dashboard and is read by the pipeline on every run.' },
        { title: 'See the machine working', body: 'The HEARTBEAT log streams pipeline activity over SSE with colour-coded levels.' },
      ],
      ia: {
        root: 'VentureScope',
        groups: [
          { name: 'Radar', items: ['Gap Radar', 'Explore research'] },
          { name: 'People', items: ['Investor Intel', 'Co-Founder Match'] },
          { name: 'Briefings', items: ['Weekly Digest'] },
          { name: 'System', items: ['HEARTBEAT log', 'Agent status', 'Trigger scan'] },
          { name: 'Everywhere', items: ['Venture Copilot', 'SOUL context'] },
        ],
      },
      designApproach: [
        { title: 'Warm, not neon', body: 'A warm brown design system built on vanilla CSS custom properties, rather than the usual blue-black dashboard palette.' },
        { title: 'Editorial type', body: 'Playfair Display for headings, DM Sans for UI and JetBrains Mono for data and logs.' },
        { title: 'Ambient motion', body: 'An animated warm contour-line canvas on the landing hero, drawn with D3.' },
      ],
      interfaceDetails: [
        { src: vs('hero'), alt: 'Landing hero.', caption: 'Landing — animated contour-line canvas and the hero headline.' },
        { src: vs('dashboard'), alt: 'Gap Radar.', caption: 'Gap Radar — pentagon radar and opportunity cards, with the SOUL sidebar.' },
        { src: vs('copilot'), alt: 'Venture Copilot.', caption: 'Venture Copilot — a floating, streaming Gemini chat available from every tab.' },
        { src: vs('investor-intel'), alt: 'Investor Intel.', caption: 'Investor Intel — fund cards matched to active Gap Radar domains.' },
        { src: vs('weekly-digest'), alt: 'Weekly digest.', caption: 'Weekly Digest — executive summary and a ranked opportunity table.' },
        { src: vs('heartbeat-log'), alt: 'HEARTBEAT log.', caption: 'HEARTBEAT — a live terminal of pipeline activity.' },
      ],
      interaction: [
        { title: 'Streaming copilot', body: 'Responses stream via ReadableStream chunked decoding, with AbortController cancellation.' },
        { title: 'Tag-chip context', body: 'Add domains with Enter, remove the last with Backspace, then “Save to SOUL”.' },
        { title: 'Warm path', body: '“Find Warm Path” animates a four-node connection route to an investor.' },
      ],
      architecture: {
        caption: 'A React client talks to an Express API and a separate agent service.',
        layers: [
          { name: 'Client', items: ['React 18 + Vite', 'D3 radar & canvas', 'Supabase auth'] },
          { name: 'API', items: ['Node + Express', 'Digest endpoints', 'Context PATCH'] },
          { name: 'Agent service', items: ['Skills system', 'ArXiv + GitHub crawl', 'Streaming /chat', 'SSE /logs'] },
          { name: 'Data & AI', items: ['Supabase Postgres', 'Gemini 2.5 Flash', 'SOUL.md'] },
        ],
      },
      challenges: [
        { title: 'Two kinds of signal', body: 'Research volume and product saturation are measured differently; the scoring maps both onto comparable axes.' },
        { title: 'Real-time everywhere', body: 'Copilot streaming and log streaming use different transports (chunked fetch vs EventSource) and both had to survive tab switches.' },
      ],
      learnings: [
        'A visual metaphor (the radar) does more for comprehension than another table.',
        'Making background AI work visible builds trust in its output.',
      ],
    },
  },
];

/** Every project with a case study, in portfolio order. */
export const allProjects: Project[] = [...projects, ...moreProjects];

export const getProject = (slug?: string) => allProjects.find((p) => p.slug === slug);
