import { fixtureProjects } from './fixtures';
export type ProjectGroup = 'AI products & agents' | 'Media & writing' | 'Infrastructure' | 'Web & commerce' | 'Research & engineering';
export type Relation = { slug: string; reason: string };
export type Project = {
  slug: string; name: string; category: string; status: string; accent: string;
  /** Broad family used for filtering and constellation clustering. */
  group: ProjectGroup;
  /** ISO year-month used for chronological ordering. */
  date: string;
  /** Takes the project off the site (galaxy, star chart, lists, page, sitemap) while keeping all its content. Remove the line to bring it back. */
  paused?: boolean;
  /** Shown in the homepage index. */
  featured?: boolean;
  /** Meaningful connections only; rendered as constellation edges (symmetric). */
  related?: Relation[];
  hook: string; summary: string;
  fullName?: string; year?: number; flagship?: boolean; sourceReview?: string;
  layers?: { title: string; text: string }[];
  /** Year of the captures, when it is not 2026. */
  captured?: number;
  /** Optional authentic visual. Without one, the project's signature diagram is shown. */
  image?: string; imageAlt?: string; caption?: string;
  gallery: { src: string; alt: string; caption: string }[];
  links: { label: string; href: string; kind?: 'demo' | 'repo' | 'publication' }[]; stack: string[];
  problem: string; decision: string; approach: string; next: string;
  flow: { title: string; text: string }[];
  ledger: { capability: string; status: string; evidence: string; href?: string }[];
  kind?: 'build' | 'media';
};
export type NumberedProject = Project & { number: string };
const github = 'https://github.com/vincentleg';
const entries: Project[] = [
  {
    slug: 'core', name: 'CORE', fullName: 'Creation Of Reborn Earth', year: 2026, flagship: true,
    group: 'AI products & agents', date: '2026-10', featured: true,
    category: 'Human-AI collective intelligence',
    status: 'Public prototype · in active development', accent: '#6bd5ed', sourceReview: 'December 27, 2026',
    hook: 'A parallel Earth. A civilization of intelligence. A future we build together.',
    summary: "CORE is a long-term project to build a parallel Earth where AI agents and humans collaborate to investigate humanity's challenges, test possible solutions and turn collective intelligence into evidence-based progress.",
    image: '/media/core-home.webp', imageAlt: 'Authentic CORE website: Creation Of Reborn Earth branding, interactive Earth centered on the Americas, cinematic blue interface and local prototype disclosure.',
    caption: 'Authentic live-site capture · creationofrebornearth.com · October 17, 2026. The public experience is a prototype; recorded agent activity and simulations do not demonstrate real-world impact.',
    gallery: [], links: [{ label: 'Explore CORE', href: 'https://creationofrebornearth.com', kind: 'demo' }, { label: 'Read the manifesto', href: 'https://creationofrebornearth.com/manifesto.html', kind: 'publication' }],
    stack: ['Interactive 3D Earth', 'MapLibre', 'Evidence provenance', 'Deterministic verification', 'Human review'],
    problem: 'Humanity’s challenges cross disciplines, institutions and borders. CORE’s long-term entrepreneurial vision is a shared world where people can connect questions to evidence, challenge ideas and contribute to solutions together.',
    decision: 'Connect an explorable parallel Earth to a transparent process of investigation, simulation, criticism and human review. The world gives context; the evidence and decision process connect an idea to a possible real-world outcome.',
    approach: 'The prototype includes a 3D Earth, San Francisco navigation, virtual agent profiles and recorded activities, evidence-linked investigations in San Francisco and New York, deterministic decision gateways, bounded scientific laboratory experiments and recorded decision dossiers. Public agent activities replay recordings; some local workflows use model-assisted agents. Independent validation and human authorization remain necessary before real infrastructure changes.',
    next: 'Build toward an accessible, participatory planetary civilization of collective intelligence. Future work includes expert and community participation, transparent contribution histories, carefully reviewed proposals and independently measured outcomes. Calibration, public participation services and real-world validation remain open work; CORE Genesis remains a future organizational concept.',
    layers: [
      { title: 'CORE World / Civilization', text: 'Wider vision: an explorable virtual Earth with cities, agents, missions, problems and human participation. The prototype demonstrates selected city and agent experiences; a global participatory civilization remains an ambition.' },
      { title: 'CORE Intelligence / Knowledge', text: 'Wider vision: shared intelligence organizing evidence, investigations, agent collaboration, provenance and reviewed knowledge. Current bounded investigations and verification gateways provide an early foundation.' },
      { title: 'CORE Business', text: 'Future professional layer intended to help authorized organizations study and address real-world infrastructure and operational challenges. Prototype workflows do not establish deployed customer solutions or field outcomes.' },
      { title: 'CORE Genesis', text: 'Future organizational concept for coordinating CORE’s development and evolution. It is not a deployed autonomous company or product.' },
    ],
    flow: [{ title: 'Investigate', text: 'Define a bounded question and connect it to dated, traceable evidence.' }, { title: 'Challenge', text: 'Compare simulated alternatives, preserve dissent and test assumptions.' }, { title: 'Verify', text: 'Recompute the dossier through deterministic gateways and expose limits.' }, { title: 'Review', text: 'Require independent validation and human authorization before any real-world action.' }],
    ledger: [
      { capability: 'Interactive Earth and city investigations', status: 'Evolving prototype', evidence: 'The public prototype offers 3D Earth navigation, San Francisco experiences and San Francisco / New York investigation workflows; this does not establish planetary scientific coverage.', href: 'https://creationofrebornearth.com/' },
      { capability: 'Virtual agent civilization', status: 'Public recordings / bounded local workflows', evidence: 'Agent profiles and activities are inspectable. Public agents replay recordings without live model execution. Some local workflows use model-assisted agents; the public site is not a fully autonomous live AI civilization.', href: 'https://creationofrebornearth.com/progress.html' },
      { capability: 'Scientific experiments and decision dossiers', status: 'Bounded prototype', evidence: 'The laboratory compares baselines and variants, retains dissent and verifies results by recalculation. Synthetic traffic and sourced historical energy exercises are not calibrated field outcomes.', href: 'https://creationofrebornearth.com/progress.html' },
      { capability: 'Real-world authorization and impact', status: 'Human review required / impact not established', evidence: 'Deterministic gateways check proposals; independent validation and human authorization are required for real infrastructure changes. No autonomous infrastructure control or proven real-world impact is claimed.', href: 'https://creationofrebornearth.com/progress.html' },
      { capability: 'Participation, Business and Genesis', status: 'Long-term vision', evidence: 'Public participation, professional organizational workflows and Genesis are wider ambitions. The local synthetic contribution foundation does not establish public accounts, community adoption or a deployed autonomous company.', href: 'https://creationofrebornearth.com/plans.html' },
      { capability: 'Source code', status: 'Private repository', evidence: 'The code is not publicly available. The linked pages of the public site document the prototype and its limits.' },
    ],
  },
  {
    slug: 'responsive-utility', name: 'Responsive Utility',
    paused: true,
    group: 'Web & commerce', date: '2026-12', featured: true,
    category: 'Energy & deeptech web experience', status: 'Live site · professional project', accent: '#97d9c3', sourceReview: 'December 26, 2026',
    hook: 'Predict. Simulate. Protect.',
    summary: 'Designed and developed an immersive bilingual corporate website for Responsive Utility, a French deeptech company specializing in predictive AI, energy digital twins and critical infrastructure resilience, ahead of CES 2027 in Las Vegas.',
    image: '/media/responsive-utility-home.webp', imageAlt: 'Authentic Responsive Utility English homepage: the headline “Predict. Simulate. Protect.” beside an interactive 3D energy model with a hospital, housing, public buildings, an industrial site and renewable generation.',
    caption: 'Live-site English homepage, captured after full load · Vercel · December 26, 2026. The 3D scene is an illustrative model with no real data, as labeled on the site.',
    gallery: [], links: [{ label: 'View the site', href: 'https://responsive-utility-website.vercel.app/en/', kind: 'demo' }, { label: 'CES 2027 experience', href: 'https://responsive-utility-website.vercel.app/ces/', kind: 'demo' }, { label: 'GitHub', href: `${github}/responsive-utility-website`, kind: 'repo' }],
    stack: ['Astro', 'TypeScript', 'Three.js', 'WebGL', 'CSS', 'Vercel'],
    problem: 'Responsive Utility works across energy, deeptech and sustainability. Predictive AI, digital twins and infrastructure resilience are hard to grasp from text alone, and the company needed to be clear to hospitals, public bodies and industrial sites, in French and English, before CES 2027.',
    decision: 'Let visitors explore the subject before reading about it. Interactive 3D and thermal scenes introduce the ideas, a corporate site carries the detail, and a dedicated CES 2027 microsite speaks to visitors in Las Vegas.',
    approach: 'A corporate website and interactive digital experience, designed and developed for Responsive Utility, combining premium web design, interactive 3D energy infrastructure visualizations, thermal analysis comparisons, educational digital twin experiences and a dedicated CES 2027 microsite. Astro serves static French and English pages. The Three.js scene on the homepage loads after the page itself, with a still image as fallback. Educational visuals are labeled as illustrative wherever they do not use real data.',
    next: 'Present the experience at CES 2027 in Las Vegas, January 6–9, then move the site from its Vercel address to the company’s official domain.',
    flow: [{ title: 'Explore', text: 'Turn an interactive 3D energy model and switch between normal operation, extreme heat and a grid under stress.' }, { title: 'Compare', text: 'Slide between architecture, technical, thermal and after-intervention views of a building.' }, { title: 'Understand', text: 'Follow illustrated scenarios for hospitals, public buildings and industrial sites.' }, { title: 'Meet', text: 'Use the CES 2027 microsite to prepare a conversation with the team.' }],
    ledger: [
      { capability: 'Bilingual FR/EN corporate website', status: 'Live', evidence: 'The English homepage was opened and captured on December 26, 2026.', href: 'https://responsive-utility-website.vercel.app/en/' },
      { capability: 'Interactive 3D energy infrastructure', status: 'Live · illustrative', evidence: 'A Three.js scene with three operating scenarios. The site states that it uses no real data and is not a simulation engine.', href: 'https://responsive-utility-website.vercel.app/en/' },
      { capability: 'Thermal analysis comparisons', status: 'Live · illustrative', evidence: 'The CES microsite compares building views with a relative color palette. It shows no measurements or temperatures.', href: 'https://responsive-utility-website.vercel.app/ces/' },
      { capability: 'Dedicated CES 2027 microsite', status: 'Live', evidence: 'Separate navigation and visual identity, opened and checked on December 26, 2026.', href: 'https://responsive-utility-website.vercel.app/ces/' },
      { capability: 'Source code', status: 'Public repository', evidence: 'Astro, TypeScript and Three.js sources, with documentation of content sources and tests.', href: 'https://github.com/vincentleg/responsive-utility-website' },
      { capability: 'Responsive Utility’s own technology', status: 'Outside this project', evidence: 'This project covers the website and its educational visuals. The company’s predictive models and scientific results are its own and were not evaluated here.' }
    ]
  },
  {
    slug: 'amidonia', name: 'AMIDONIA',
    group: 'Web & commerce', date: '2026-12', featured: true,
    category: 'Fantasy RPG web experience', status: 'Live site · non-commercial', accent: '#e3c27a', sourceReview: 'December 26, 2026',
    hook: 'A living world, turned into an interface.',
    summary: 'Designed and developed an immersive bilingual platform for Amidonia, an original fantasy tabletop role-playing game. A dense rulebook becomes a world to explore: an interactive map, a magic observatory, a divine genealogy and a rules-aware character creator.',
    image: '/media/amidonia-home.webp', imageAlt: 'Authentic Amidonia English homepage: the golden Amidonia title over an illustrated fantasy city with airships, waterfalls and domed towers, with buttons to create a character or explore the universe.',
    caption: 'Live-site English homepage, captured after full load · Vercel · December 26, 2026. Universe and illustrations by the game’s author.',
    gallery: [
      { src: '/media/amidonia-nations.webp', alt: 'Interactive map of Amidonia with the nation of Arcadia highlighted among ten labeled places.', caption: 'The map of nations. Hovering over a place outlines it; a click opens its story. The site labels the borders as provisional.' },
      { src: '/media/amidonia-magic.webp', alt: 'The Flux observatory with the Shadow element selected and its composition lit through Nature, Ice, Water, Earth and Wind.', caption: 'The Flux observatory. Choosing one of thirteen elements lights up everything it is made of.' },
      { src: '/media/amidonia-pantheon.webp', alt: 'Pantheon genealogy with three Primordial gods and their descendants connected by golden lines on a night sky.', caption: 'The pantheon as a family tree, with search, zoom and separate line styles for attested and reported lineage.' },
      { src: '/media/amidonia-creator.webp', alt: 'Character creator at the race step, with Karéon selected and a parchment character sheet updated beside the choices.', caption: 'The character creator. Each choice is checked against the rules and appears on the sheet right away.' },
      { src: '/media/amidonia-peoples.webp', alt: 'Illustrated portrait cards of the peoples of Amidonia, including Anthryos, Orkhan, Sylfaril and Ashuras.', caption: 'The thirteen playable peoples, each opening its own illustrated chapter.' }
    ],
    links: [{ label: 'View the site', href: 'https://amidonia-site.vercel.app', kind: 'demo' }, { label: 'English version', href: 'https://amidonia-site.vercel.app/en/', kind: 'demo' }],
    stack: ['Astro', 'React', 'TypeScript', 'Interactive SVG', 'CSS', 'Vercel'],
    problem: 'Amidonia’s universe lives in a long, dense players’ book: nations, gods, peoples, magic and closely connected rules. Newcomers need a way in, while players at the table need one precise answer without losing the thread.',
    decision: 'Give each kind of knowledge the form that explains it best. Geography becomes a map, magic becomes a constellation, lineage becomes a tree and character rules become a guided tool, all within one visual language.',
    approach: 'Astro generates static pages from typed, structured content that keeps its rulebook page references. React is reserved for the character creator, whose rules engine is a set of pure TypeScript functions kept separate from the interface. The map, observatory and genealogy use SVG and light scripts, with keyboard access and reduced-motion support.',
    next: 'Refine the provisional map borders and the English translation with the game’s author, whose French text remains the reference, before the site opens to search engines.',
    flow: [{ title: 'Discover', text: 'Enter through the illustrated cover and choose a chapter.' }, { title: 'Explore', text: 'Travel through nations, gods, elements and creatures.' }, { title: 'Create', text: 'Build a character with guidance from the rules engine.' }, { title: 'Play', text: 'Switch to Table mode, print the sheet and look up a rule.' }],
    ledger: [
      { capability: 'Bilingual FR/EN website', status: 'Live', evidence: '181 pages generated in each language. The site states that the English translation has not yet been approved by the author.', href: 'https://amidonia-site.vercel.app/en/' },
      { capability: 'Interactive map of nations', status: 'Live · provisional borders', evidence: 'Ten places respond to hover, touch and keyboard. The site states that the borders await the author’s validation.', href: 'https://amidonia-site.vercel.app/en/nations' },
      { capability: 'Magic observatory and pantheon', status: 'Live', evidence: 'Element selection and the genealogy were opened and captured on December 26, 2026.', href: 'https://amidonia-site.vercel.app/en/pantheon' },
      { capability: 'Character creator', status: 'Live', evidence: 'Race and trade choices updated the sheet during review. Characters stay in the visitor’s browser.', href: 'https://amidonia-site.vercel.app/en/creer' },
      { capability: 'Automated checks', status: 'Passing', evidence: '111 tests cover areas such as the rules engine, content fidelity, navigation and translations. All passed locally on December 26, 2026.' },
      { capability: 'Source code', status: 'Private repository', evidence: 'Reviewed locally for this case study. The code is not publicly available.' },
      { capability: 'Universe, rules and illustrations', status: 'Outside my authorship', evidence: 'Created or supplied by the game’s author. This case study covers the design and development of the website.' }
    ]
  },
  {
    slug: 'red-queen', name: 'RED QUEEN', group: 'AI products & agents', date: '2026-10', featured: true, related: [{ slug: 'escape-room', reason: 'Recovery that has to prove itself' }],
    category: 'AI agent reliability', sourceReview: 'December 27, 2026', status: 'Live demo · hackathon prototype', accent: '#d65468',
    hook: 'Every fix must survive its own attack.',
    summary: 'A counterexample-guided evolution chamber for AI-agent recovery policies. It tests candidate strategies against simulated payment failures, exposes counterexamples, and promotes only policies that pass bounded verification.',
    image: '/media/red-queen-home.webp', imageAlt: 'Authentic RED QUEEN homepage with the headline “The Evolution Chamber”, the tagline “Every fix must survive its own attack.” and a crimson recovery-genome helix.',
    caption: 'Live-site homepage · Harness Engineering & Model Wrangling hackathon, SF Tech Week · October 2026. Payments are simulated.',
    gallery: [], links: [{ label: 'Open live demo', href: 'https://red-queen-ten.vercel.app/', kind: 'demo' }, { label: 'Explore the repository', href: `${github}/red-queen`, kind: 'repo' }],
    stack: ['Next.js', 'MongoDB Atlas', 'Zod policy interpreter', 'Bounded verifier'],
    problem: 'An agent that retries a failed payment can fix one failure and create a worse one: a duplicate charge, a false success, or a loop that never ends. A recovery policy that looks reasonable is not the same as one that survives the failures it will actually meet.',
    decision: 'Attack every candidate fix before trusting it. A verifier searches for counterexamples, each failure guides the next mutation, and a policy is promoted only when it passes the complete bounded suite.',
    approach: 'A simulated payment provider models a ledger, durable idempotency keys, and timeouts before or after a charge commits. A strict Zod-validated interpreter runs each policy without executing generated code. An independent verifier enumerates 54 scenarios per policy and checks ledger safety, truthful success, and bounded termination. A blind-retry baseline fails on duplicate charges; reconciliation exposes stale reads; stable idempotency survives. Runs, policies, counterexamples, events, and lineage persist in MongoDB Atlas. Optional AI mode asks a model to propose policies; without it, a deterministic mutation is used and labeled as such.',
    next: 'Passing the bounded scenarios is not a universal safety guarantee. Concurrent orders, key expiry, provider corruption, and real payment integrations remain outside the model.',
    flow: [{ title: 'Propose', text: 'Start from a candidate recovery policy, beginning with a blind-retry baseline.' }, { title: 'Attack', text: 'Enumerate 54 simulated failure scenarios and search for a counterexample.' }, { title: 'Mutate', text: 'Use the counterexample trace to guide the next generation of the policy.' }, { title: 'Promote', text: 'Promote only a policy that passes the complete bounded suite, and persist the evidence.' }],
    ledger: [
      { capability: 'Interactive Evolution Chamber', status: 'Live demo', evidence: 'The public site serves the chamber; BEGIN EVOLUTION starts a real bounded run.', href: 'https://red-queen-ten.vercel.app/' },
      { capability: 'Bounded verification across 54 scenarios', status: 'Documented implementation', evidence: 'README documents the independent verifier and its bounds: one order, at most three attempts and three injected faults.', href: `${github}/red-queen#the-real-engine` },
      { capability: 'MongoDB Atlas experiment persistence', status: 'Documented implementation', evidence: 'Runs, policies, counterexamples, events, and lineage are stored and restored on reload.', href: `${github}/red-queen#persistence-and-ui` },
      { capability: 'Payment failures', status: 'Simulated', evidence: 'No real charges are made. The provider, ledger, and faults are simulated.', href: `${github}/red-queen#the-real-engine` },
      { capability: 'AI-generated policy proposals', status: 'Optional / configuration dependent', evidence: 'Enabled only with a model key. Otherwise candidates come from a deterministic mutation labeled “DETERMINISTIC FALLBACK · NOT AI”; the captured homepage shows “AI not configured”.', href: `${github}/red-queen#ai-driven-evolution` }
    ]
  },
  {
    slug: 'plot-twist', name: 'PLOT TWIST', group: 'AI products & agents', date: '2026-10', featured: true, related: [{ slug: 'intent-firewall', reason: 'The model proposes; code authorizes' }],
    category: 'AI trust & decisions', status: 'Live demo · hackathon prototype', accent: '#3fd0c0',
    hook: 'AI answers need evidence before they become decisions.',
    summary: 'An evidence-aware AI decision workspace. It turns trust-analysis reports into an interactive 3D environment where an agent maps claims, evidence, risks, and permitted actions. A server-side gateway decides whether the final document can be approved or must remain a qualified draft.',
    image: '/media/plot-twist-home.webp', imageAlt: 'Authentic PLOT TWIST interface showing the 3D Trame environment, the Scout agent on standby, permit states, and the closed final-document gateway.',
    caption: 'Original interface screenshot · Decision-Grade AI hackathon, Stanford · October 2026. Recorded analysis with live permission checks.',
    gallery: [], links: [{ label: 'Open live demo', href: 'https://plot-twist-pink.vercel.app/', kind: 'demo' }, { label: 'Explore the repository', href: `${github}/plot-twist`, kind: 'repo' }],
    stack: ['Ezio reports', 'TokenRouter', 'Keenable search', 'Server-side permits'],
    problem: 'A fluent AI answer, or a single global trust score, is not enough to act on. A decision needs to know which claims are supported, which evidence they depend on, and what is still unknown.',
    decision: 'The model proposes; the code authorizes. Every action holds a server permit tied to explicit claims and excerpts, and the final document is released only when the server re-evaluates the exact note.',
    approach: 'An Ezio trust-analysis report is imported with a declared use. The analysis extracts claims, excerpts checked against the original text, issues, and use risk. Scout explores the Trame, a 3D world where each action is ACTIVE, SUSPENDED, BLOCKED, or NEEDS_HUMAN. A research loop uses Keenable search and TokenRouter models, and the server checks that quoted evidence appears in the fetched text. Contradictions escalate to human review. The gateway outputs a final document only when finalization is ACTIVE; otherwise it produces a labeled draft, refusal report, or question for a human.',
    next: 'Server checks bound the model’s work but do not establish factual truth: excerpt provenance is not verification. This is a single-process hackathon prototype, demonstrated through a guided recorded analysis.',
    flow: [{ title: 'Import', text: 'Load an Ezio trust-analysis report and declare how it will be used.' }, { title: 'Map', text: 'Extract claims, excerpts, issues, and risks into the 3D Trame.' }, { title: 'Permit', text: 'Grant each action an evidence-linked permit: active, suspended, blocked, or needs human.' }, { title: 'Finalize', text: 'The server gateway approves a final document or keeps it a qualified draft.' }],
    ledger: [
      { capability: '3D Trame and Scout agent', status: 'Original screenshot', evidence: 'The supplied capture shows the Trame, Scout on standby, and the four permit states.' },
      { capability: 'Evidence-linked permits and finalization gateway', status: 'Documented implementation', evidence: 'README documents the permit policy and a POST /finalize that re-evaluates the exact note on the server.', href: `${github}/plot-twist#what-the-engine-does` },
      { capability: 'Human review and escalation', status: 'Documented implementation', evidence: 'Contradicting evidence escalates to NEEDS_HUMAN and is never auto-resolved.', href: `${github}/plot-twist#what-the-engine-does` },
      { capability: 'Ezio, TokenRouter, and Keenable', status: 'Integrated', evidence: 'README lists the sponsors used: real Ezio exports as input, TokenRouter analysis calls, and Keenable search.', href: `${github}/plot-twist#sponsors-actually-used` },
      { capability: 'Factual truth', status: 'Not claimed', evidence: 'Checks bound the model but do not prove truth.', href: `${github}/plot-twist#limits` }
    ]
  },
  {
    slug: 'escape-room', name: 'ESCAPE ROOM', group: 'AI products & agents', date: '2026-10', featured: true,
    category: 'AI security & cyberdefense', status: 'Live replay · hackathon prototype', accent: '#8de9ff',
    hook: 'Before an AI agent escapes, prove you can contain it.',
    summary: 'An interactive cyberdefense experience exploring AI-agent containment, security boundaries, and evidence-based incident response. Built during a San Francisco hackathon.',
    image: '/media/escape-room-home.webp', imageAlt: 'Authentic ESCAPE ROOM homepage with orange highlights and the headline “Before an AI agent escapes, prove you can contain it.”',
    caption: 'Original project screenshot · Cyberdefense Hackathon, AWS Loft, San Francisco · October 8, 2026.',
    gallery: [], links: [{ label: 'Open live demo', href: 'https://escape-room-xi-jade.vercel.app/', kind: 'demo' }, { label: 'Explore the repository', href: `${github}/escape-room`, kind: 'repo' }], stack: ['Python', 'Docker', 'Deterministic state machine', 'Semgrep', 'JavaScript'],
    problem: 'An AI agent’s permissions can change without anyone noticing: a configuration drifts, a container gains a network route, a file becomes readable. Seeing the change is one thing. Knowing whether the boundary really failed, and whether the repair really worked, is another.',
    decision: 'Treat recovery as a claim that needs proof. The same probes run before the crisis, during the breach and after the repair, and the gate stays closed whenever the evidence is incomplete.',
    approach: 'The engine is written in Python with its standard library and runs an agent in disposable Docker containers. A state machine moves from monitoring to detection, remediation, verification and recovery. Decisions are deterministic and no language model can execute a command. An optional Semgrep rule checks that the faulty configuration cannot return. The website is a static replay of recorded runs, and it says that nothing executes live.',
    next: 'The next step would be to widen the range of boundaries under test, beyond network access and a single protected file, and to connect the drill to agents used in real work.',
    flow: [{ title: 'Secure', text: 'Confirm that the agent can reach neither the network nor the protected file.' }, { title: 'Drift', text: 'Change the configuration, detect the difference and confirm the breach with real probes.' }, { title: 'Contain', text: 'Restore the approved configuration, using one action from a fixed list.' }, { title: 'Prove', text: 'Run the original probes again and close the incident only if both are denied.' }],
    ledger: [
      { capability: 'Containment and recovery runs', status: 'Recorded evidence', evidence: 'Two published local Docker runs report containment PASS, Semgrep PASS and cleanup complete.', href: 'https://escape-room-xi-jade.vercel.app/' },
      { capability: 'Public website', status: 'Live · replay only', evidence: 'The site labels its drill as recorded verification, not live execution, and has no access to a runtime.', href: 'https://escape-room-xi-jade.vercel.app/' },
      { capability: 'Source code', status: 'Public repository', evidence: 'The engine, its tests and the static replay can be read on GitHub.', href: `${github}/escape-room` },
      { capability: 'Production security', status: 'Not claimed', evidence: 'The secret is synthetic and the scope is two controls. This is a hackathon prototype from October 2026.' }
    ]
  },
  {
    slug: 'orqo', name: 'ORQO', group: 'AI products & agents', date: '2026-10', featured: true, related: [{ slug: 'handshake', reason: 'Turning a conversation into a concrete next step' }, { slug: 'notebook-from-the-valley', reason: 'Researching companies across the ecosystem' }], category: 'Business development intelligence', sourceReview: 'December 27, 2026', status: 'Online · in development', accent: '#dba887',
    hook: 'You meet the person. ORQO finds the business.',
    summary: 'A business-development system that researches companies, tests opportunities from both sides, and keeps evidence at the center of the conversation.',
    image: '/media/orqo-public-home.webp', imageAlt: 'ORQO public homepage: “Humans create relationships. ORQO discovers what they can become.”, with links to an account and to the open demo.',
    caption: 'Public homepage of ORQO · Unedited capture, December 31, 2026.',
    gallery: [{ src: '/media/orqo-agents.webp', alt: 'ORQO’s list of agents, in French: two coordinators and several specialists, many of them marked “Bientôt”, coming soon.', caption: 'The agents, by role. The interface says which ones are available, and which are only planned.' }], links: [{ label: 'Open ORQO', href: 'https://orqo-jet.vercel.app', kind: 'demo' }, { label: 'Explore the repository', href: `${github}/ORQO`, kind: 'repo' }],
    stack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Bun', 'Deterministic engine'],
    problem: 'A promising conversation often ends with a contact record and no concrete next step. Understanding whether two companies can actually work together takes research, commercial context, and a clear view of what each side needs.',
    decision: 'Evaluate both sides of a relationship. ORQO tests concrete business structures and gives a critic the job of rejecting weak opportunities. A surviving idea carries evidence, assumptions, unknowns, risks, and a next step. Private consent comes before a shared business match.',
    approach: 'The documented architecture separates a pure TypeScript domain engine from the Next.js interface and server integrations. Research, bilateral reasoning, structure discovery, critic checks, orchestration, and re-evaluation are distinct stages. The account-free demo uses fictional companies and deterministic scenarios; the workspace product adds accounts, research, and agent infrastructure.',
    next: 'The next challenge is turning a useful research workflow into a dependable daily product while preserving source provenance, approval boundaries, and a clear distinction between facts and inference.',
    flow: [{ title: 'Research', text: 'Understand each company and retain the sources behind its capabilities and needs.' }, { title: 'Challenge', text: 'Test a business structure from both sides. Reject weak ideas and surface unknowns.' }, { title: 'Connect', text: 'Collect private interest from both parties before creating a shared business match.' }, { title: 'Revisit', text: 'Re-evaluate dormant relationships when a relevant signal changes the context.' }],
    ledger: [
      { capability: 'Bilateral reasoning and critic pipeline', status: 'Documented implementation', evidence: 'Repository describes a deterministic engine and scenario tests; portfolio review did not run the product test suite.', href: `${github}/ORQO#architecture` },
      { capability: 'Accounts, workspaces and official-site research', status: 'Reported working', evidence: 'README reports development-project integration tests and live official-site retrieval.', href: `${github}/ORQO#integrations--status` },
      { capability: 'OpenRouter, Neo4j and Brave adapters', status: 'Partial / configuration dependent', evidence: 'Adapters are implemented. Current configuration or live verification is incomplete according to the README.', href: `${github}/ORQO#integrations--status` },
      { capability: 'Demo companies and future signals', status: 'Simulated', evidence: 'Fictional data and the six-month signal are explicitly labeled simulated.', href: `${github}/ORQO#whats-simulated` },
      { capability: 'Calendar, CRM and external agent messaging', status: 'Not integrated', evidence: 'Meeting scheduling records a lifecycle change; no calendar or CRM integration is claimed.', href: `${github}/ORQO#whats-simulated` }
    ]
  },
  {
    slug: 'intent-firewall', name: 'Intent Firewall', group: 'AI products & agents', date: '2026-10', featured: true, related: [{ slug: 'steward', reason: 'Policy stays authoritative over the model' }], category: 'Agent guardrails', sourceReview: 'December 27, 2026', status: 'Live demo · prototype', accent: '#b4cda3',
    hook: 'Same change. Different intent.',
    summary: 'A decision layer for agentic commerce: adapt a harmless order change, ask when intent is at risk, or hold when evidence is missing.',
    image: '/media/intent-overview.webp', imageAlt: 'Intent Firewall demo with a client meeting lunch order and merchant fulfillment workflow.', caption: 'Live-demo interface · Order facts are simulated; the project uses live model decisions when its provider is configured.',
    gallery: [{ src: '/media/intent-decision.webp', alt: 'Intent Firewall merchant console evaluates a fifteen-minute delivery delay for a client meeting.', caption: 'The same delay is judged against purpose, hard deadlines, budget and physical verification.' }],
    links: [{ label: 'Open live demo', href: 'https://intent-firewall-hackathon.vercel.app', kind: 'demo' }, { label: 'Explore the repository', href: `${github}/intent-firewall-hackathon`, kind: 'repo' }],
    stack: ['Next.js', 'TypeScript', 'ZooWork Instinct', 'Policy engine'],
    problem: 'Lunch arriving fifteen minutes late can be harmless for a casual team meal and unacceptable before a client meeting. An order alone does not tell a restaurant which promise matters. Asking about every change is noisy; automatically accepting every change is risky.',
    decision: 'Carry the customer’s purpose with the order. Let a model assess the proposed change, then apply deterministic rules that remain authoritative. Missing verification means hold; a missed hard deadline means ask. Automatic adaptation requires verified state and sufficient confidence.',
    approach: 'A Next.js server endpoint sends a choice question to ZooWork Instinct. The policy layer checks hard constraints and separates the model’s original choice from the final decision in an expandable receipt. The public demo is a decision sandbox: it does not modify restaurant orders or send customer notifications.',
    next: 'Real order execution would need authenticated merchant evidence, durable decision history, and abuse controls. Those production requirements remain outside the prototype.',
    flow: [{ title: 'Capture intent', text: 'Attach purpose, hard constraints and soft preferences to the original order.' }, { title: 'Evaluate change', text: 'Compare the merchant’s proposal with the promise made to the customer.' }, { title: 'Apply policy', text: 'Hard constraints override model preference. Missing physical verification requires HOLD.' }, { title: 'Explain', text: 'Return a decision receipt separating model reasoning from the final policy result.' }],
    ledger: [
      { capability: 'Order and merchant scenario interface', status: 'Observed', evidence: 'Supplied screenshots and the accessible public demo show the scenario controls.', href: 'https://intent-firewall-hackathon.vercel.app' },
      { capability: 'Instinct decisions and constraint policy', status: 'Documented implementation', evidence: 'README documents the direct API path, threshold and deterministic rules; no paid API calls were made during this review.', href: `${github}/intent-firewall-hackathon#architecture` },
      { capability: 'Physical verification and order facts', status: 'Simulated', evidence: 'Scenario facts are caller-supplied and are not authenticated merchant attestations.', href: `${github}/intent-firewall-hackathon#scope` },
      { capability: 'Order execution and notifications', status: 'Not built', evidence: 'The prototype evaluates changes only; it does not modify orders or send notifications.', href: `${github}/intent-firewall-hackathon#scope` }
    ]
  },
  {
    slug: 'handshake', name: 'Handshake', group: 'AI products & agents', date: '2026-10', featured: true, related: [{ slug: 'steward', reason: 'Explicit permission before acting' }], category: 'Relationships & consent', status: 'Product prototype', accent: '#e6b9bd',
    hook: 'The conversation ends. The promise stays.',
    summary: 'A relationship agent exploring how to capture open loops, ask for consent, and distinguish an attempted action from a verified outcome.',
    image: '/media/handshake-overview.webp', imageAlt: 'Handshake product preview organizes conversation follow-ups into Needs You, Handshake, Them and Time.', caption: 'Product preview · Demo conversation with Alex at Acme. Provider identifiers have been removed.',
    gallery: [{ src: '/media/handshake-loops.webp', alt: 'Handshake open-loop view showing an unverified meeting outcome and an introduction in the kept section.', caption: 'The interface distinguishes pending actions from claimed completion. Provider identifiers have been removed; screenshots alone do not prove external delivery.' }],
    links: [{ label: 'Open product preview', href: 'https://handshake-six-murex.vercel.app', kind: 'demo' }], stack: ['Web prototype', 'Consent workflow', 'Outcome receipts'],
    problem: '“I’ll send the deck.” “Let me introduce you.” A useful conversation creates obligations that disappear into notes and inboxes. A reminder can tell you to act, but it cannot tell you whether the promise has actually been kept.',
    decision: 'Organize work by who has the next move: you, the agent, the other person, or time. Make permission explicit before an action. Preserve the distinction between sending a request and verifying the intended outcome.',
    approach: 'The prototype focuses on the interface and the life of a promise. An encounter is captured, its open loops are assigned to an owner, an authorization step precedes any action, and status messages separate what was attempted from what was verified. The public preview runs with a demonstration conversation and keeps external actions disabled.',
    next: 'Further verification needs a repeatable demonstration of the consent-to-introduction flow and external provider receipts. A meeting should count as scheduled only once the resulting event can be verified.',
    flow: [{ title: 'Capture', text: 'Record the promise made in a conversation and the outcome it implies.' }, { title: 'Assign', text: 'Identify who has the next move: you, Handshake, them, or time.' }, { title: 'Authorize', text: 'Ask for permission before acting on a person’s behalf.' }, { title: 'Verify', text: 'Keep an action open until there is evidence that the promised outcome happened.' }],
    ledger: [
      { capability: 'Capture and open-loop ownership UI', status: 'Observed', evidence: 'Supplied product screenshots show encounter input and four ownership columns.', href: 'https://handshake-six-murex.vercel.app' },
      { capability: 'Consent and introduction flow', status: 'Reported demonstration', evidence: 'The supplied creative brief reports a hackathon demonstration. External delivery was not independently re-tested.' },
      { capability: 'Calendar outcome verification', status: 'Partial', evidence: 'Supplied screenshot states that no outcome was verified for the scheduled meeting.' },
      { capability: 'Persistence and provider integration', status: 'Unverified in this review', evidence: 'No public repository was supplied and no authenticated provider actions were performed.' }
    ]
  },
  {
    slug: 'steward', name: 'Steward', group: 'AI products & agents', date: '2026-10', featured: true, category: 'Personal autonomy', status: 'Live demo · synthetic world', accent: '#86aee0',
    hook: 'When plans break, protect what matters.',
    summary: 'A personal outcome-recovery prototype that compares alternatives, requests human approval, and checks whether the intended result was restored.',
    image: '/media/steward-world.webp', imageAlt: 'Steward synthetic-world interface showing decisions, resources and commitments.', caption: 'Synthetic world · Travel, money and commitments shown here are seeded scenario data.',
    gallery: [{ src: '/media/steward-connections.webp', alt: 'Steward connection center explicitly labels integrations as planned and unavailable.', caption: 'Connection center · A preview of planned capabilities. No public integrations are available through this screen.' }],
    links: [{ label: 'Open live demo', href: 'https://steward-public.onrender.com', kind: 'demo' }, { label: 'Explore the repository', href: `${github}/steward`, kind: 'repo' }], stack: ['Node.js', 'JavaScript', 'Signed approvals', 'AgentMail adapter'],
    problem: 'A cancelled flight is more than a travel task. It threatens a meeting, a budget, and future plans. Choosing another flight without understanding those constraints can fix the itinerary while damaging the actual outcome.',
    decision: 'Model the outcome first, compare possible futures, and compress the tradeoffs into one human decision. After approval, allow only scoped tools and verify the result through receipts. Keep the agent’s reasoning separate from its authority to act.',
    approach: 'The repository documents an event-driven workflow with persistent runs, signed approval links, an authority policy, and allowlisted sandbox tools. AgentMail provides the configured email path; a local approval path works without it. Airline inventory, bookings, money movement, calendar actions, and counterparty negotiation remain sandboxed.',
    next: 'Production use would require real provider integrations, authenticated access, transactional persistence, and independently verified outcomes. The connection-center screenshot intentionally presents those integrations as planned.',
    flow: [{ title: 'Sense', text: 'Detect a disruption and trace its effects on commitments and resources.' }, { title: 'Compare', text: 'Weigh possible futures against the person’s time, budget and preferences.' }, { title: 'Approve', text: 'Present the tradeoff and require explicit, scoped approval before acting.' }, { title: 'Restore', text: 'Execute allowlisted sandbox actions and verify the intended outcome using receipts.' }],
    ledger: [
      { capability: 'Workflow, signed approvals and event receipts', status: 'Documented implementation', evidence: 'Public README documents the real local workflow and its test commands; not independently executed in this portfolio review.', href: `${github}/steward#what-is-real` },
      { capability: 'AgentMail approval delivery', status: 'Configuration dependent', evidence: 'Requires server credentials and a public origin. A local approval fallback is documented.', href: `${github}/steward#real-phone-approval` },
      { capability: 'Airline booking, money and calendar', status: 'Sandboxed', evidence: 'No real airline purchase, bank transaction or calendar OAuth occurs.', href: `${github}/steward#what-is-real` },
      { capability: 'Connection-center integrations', status: 'Planned', evidence: 'The supplied screenshot says no public integrations are available yet.' }
    ]
  },
  {
    slug: 'notebook-from-the-valley', name: 'Notebook from the Valley', group: 'Media & writing', date: '2026-01', featured: true, category: 'Independent media & writing', status: 'Live publication', accent: '#e6cf9a', kind: 'media', sourceReview: 'December 31, 2026',
    hook: 'What sits underneath the announcements.',
    summary: 'An independent technology publication documenting the Silicon Valley ecosystem: AI, infrastructure, companies, conferences and a first-hand year in California.',
    image: '/media/notebook-home.webp', imageAlt: 'Homepage of Notebook from the Valley, the independent publication written by Vincent Leguide.',
    caption: 'Publication homepage · Unedited capture of notebookfromthevalley.com, December 31, 2026.',
    gallery: [{ src: '/media/notebook-essay.webp', alt: 'The founding essay of Notebook from the Valley, “These are my notes from the Valley.”', caption: 'Founding essay · The publication’s statement of purpose, written by Vincent Leguide.' }],
    links: [{ label: 'Read the publication', href: 'https://notebookfromthevalley.com', kind: 'publication' }, { label: 'Read the founding essay', href: 'https://notebookfromthevalley.com/these-are-my-notes-from-the-valley/' }],
    stack: ['Long-form essays', 'Event coverage', 'Company & people profiles', 'Astro'],
    problem: 'Technology coverage tends to focus on products, valuations, funding announcements, and personalities. Much of what is shaping the transformation — the infrastructure, the institutions, the conversations after a panel — remains difficult to see from outside Silicon Valley.',
    decision: 'Write from inside the ecosystem, in the first person. Treat conferences, company visits, university talks, and community events as primary sources, and connect them back to the physical constraints behind computing: energy, hardware, and infrastructure.',
    approach: 'The publication brings together long-form essays that move between company profiles (NVIDIA, Y Combinator, Andreessen Horowitz), people (Fei-Fei Li, Sam Altman), firsthand reporting (Apple Park, Waymo, Garry’s List), and analysis of AI infrastructure, energy, and physical AI. Each article starts from something seen, heard or tested, then looks for the wider mechanism behind it.',
    next: 'The archive documents a precise moment: 2026, seen from California. The questions it raises about energy, hardware and power still guide the rest of my work.',
    flow: [{ title: 'Attend', text: 'Conferences, company events, university talks, startup gatherings and community meetups across the Bay Area and the United States.' }, { title: 'Listen', text: 'The most useful details rarely come from keynote slides. They come from conversations after a panel.' }, { title: 'Connect', text: 'Relate announcements to what sits underneath them: infrastructure, energy, capital, policy and talent.' }, { title: 'Publish', text: 'Long-form, first-person essays that document the ecosystem as it is being built.' }],
    ledger: [
      { capability: 'Independent publication, live', status: 'Observed', evidence: 'notebookfromthevalley.com returned HTTP 200 and was captured on December 31, 2026.', href: 'https://notebookfromthevalley.com' },
      { capability: 'Founded and written by Vincent Leguide', status: 'Observed', evidence: 'The founding essay describes the publication in the first person; the site’s author account belongs to Vincent Leguide.', href: 'https://notebookfromthevalley.com/these-are-my-notes-from-the-valley/' },
      { capability: 'Published archive', status: 'Observed', evidence: 'The public feed was read on December 31, 2026. Its articles are dated from January 2026 onwards; the selection shown here keeps their published titles, dates and descriptions.' },
      { capability: 'Readership and audience size', status: 'Not disclosed', evidence: 'No subscriber, traffic or readership numbers are claimed in this portfolio.' },
      { capability: 'Awards, press credentials and partnerships', status: 'Not claimed', evidence: 'None are presented here. Articles describe events attended, not formal affiliations.' }
    ]
  },
  {
    slug: 'wines-horizon', name: 'Wines Horizon', group: 'Web & commerce', date: '2026-10', featured: true,
    category: 'Premium wine discovery', sourceReview: 'December 27, 2026', status: 'Live site', accent: '#c79a4a',
    hook: 'Living terroirs. New horizons.',
    summary: 'A bilingual website for a French wine trading and export house: family estates, an interactive map, a detailed catalogue and a private administration.',
    image: '/media/wines-horizon-home.webp', imageAlt: 'Authentic Wines Horizon homepage: a full-screen vineyard village photograph, the gold Wines Horizon logo, and the headline “Living terroirs. New horizons.”',
    caption: 'Live-site English homepage, captured after full load · wineshorizon.com · December 27, 2026.',
    gallery: [{ src: '/media/wines-horizon-estates.webp', alt: 'Interactive map of France on the Wines Horizon website, with numbered markers for the estates and a list beside it.', caption: 'The map of estates. A marker or a name leads to the village, then to the estate’s own page.' }], links: [{ label: 'View the site', href: 'https://wineshorizon.com/en', kind: 'demo' }],
    stack: ['React', 'TypeScript', 'PHP', 'SQLite', 'Leaflet'],
    problem: 'A wine merchant presents family estates to importers and trade buyers. The catalogue, the photography and every commercial request need to feel premium in two languages, while prices and trade conditions stay private.',
    decision: 'Separate what visitors see from what the business manages. The public site is an immersive bilingual brochure with a selection and request flow; prices, conditions and quote documents live only in an authenticated administration.',
    approach: 'A React and TypeScript front end renders a French and English catalogue of estates, cuvées and their variants (vintage, format, label), with full-screen photography. Visitors build a selection with quantities and submit a commercial request; prices are never shown publicly. A PHP and SQLite back end on Hostinger records each request and generates an internal draft-quote PDF intended for Wines Horizon, recalculated as a new version without overwriting earlier ones. The administration manages estates, cuvées, site pages, media and variant pricing with draft and publish states, keeps a full content history with compare and restore, and produces verified backups of the database and media.',
    next: 'The portfolio of estates continues to grow, and the site was built so that the team can add them without a developer.',
    flow: [{ title: 'Discover', text: 'Browse estates and cuvées in French or English through immersive photography.' }, { title: 'Select', text: 'Choose vintage, format and label, then add bottle quantities to a selection.' }, { title: 'Request', text: 'Submit a commercial request; it is recorded with a reference, not an order.' }, { title: 'Quote', text: 'An internal draft-quote PDF is generated for Wines Horizon from private pricing.' }],
    ledger: [
      { capability: 'Bilingual FR/EN catalogue of estates, cuvées and variants', status: 'Live', evidence: 'The public site was opened in English on December 27, 2026. Its homepage listed 13 estates, 5 regions and 79 wines.', href: 'https://wineshorizon.com/en' },
      { capability: 'Immersive photographic experience', status: 'Original screenshot', evidence: 'The capture shows the full-screen homepage photography, logo and section navigation after full load.' },
      { capability: 'Selection and commercial requests', status: 'Live', evidence: 'Visitors build a selection with quantities and submit a request recorded on the server. A request is not an order or an accepted offer.' },
      { capability: 'Internal draft-quote PDFs', status: 'Live · internal', evidence: 'Generated for Wines Horizon and downloadable only from the authenticated administration. No prices or client data are shown here.' },
      { capability: 'Administration of content, media and pricing', status: 'Live · internal', evidence: 'Estates, cuvées, variants, pages and media are managed with draft and publish states; pricing stays private.' },
      { capability: 'Content history and backups', status: 'Live · internal', evidence: 'Every content change is versioned with compare and restore; backups capture the SQLite database and media with integrity checks.' },
      { capability: 'Source code', status: 'Private repository', evidence: 'The code is not publicly available.' }
    ]
  },
  {
    slug: 'forge', name: 'FORGE', fullName: 'Research & Engineering Lab', year: 2026, captured: 2027,
    group: 'Research & engineering', date: '2026-12', featured: true,
    category: 'Exoskeletons & human augmentation', status: 'Online · exploratory research, no physical prototype', accent: '#e8694a', sourceReview: 'January 1, 2027',
    hook: 'Imagine the suit. Then do the math.',
    summary: 'An independent, civil and non-commercial research program on exoskeletons, wearable robotics, human augmentation and personal aerial mobility. It joins a cinematic 3D armor configurator to a public research institute with sources, numerical studies and open problems.',
    image: '/media/forge-workshop.webp', imageAlt: 'FORGE workshop: a red and gold mechanical suit stands on a circular platform between two white robotic arms, with other studies displayed in lit alcoves.',
    caption: 'The workshop, in FORGE 0.4 · January 1, 2027. The suit is a 3D design. It has never been built. The interface is in French.',
    gallery: [
      { src: '/media/forge-residence.webp', alt: 'FORGE opening scene: a curved glass residence built into a cliff, with the FORGE title and buttons to enter the workshop or open the institute.', caption: 'The arrival. One button leads to the workshop, the other straight to the research.' },
      { src: '/media/forge-exploded.webp', alt: 'FORGE configurator in exploded view: helmet, chest plate, arm and leg shells float apart around a wearer in a dark undersuit, above a bench of alternative parts.', caption: 'The bench, in exploded view. Each part can be fitted, replaced or removed on its own.' },
      { src: '/media/forge-part.webp', alt: 'Detail sheet of the Strata chest plate in FORGE, listing modeled elements, digital dimensions, the closest real technology and unknown data.', caption: 'A part and its data sheet. Mass, strength and fatigue are listed as unknown, because nobody has measured them.' },
      { src: '/media/forge-institute.webp', alt: 'Overview of the FORGE institute with its counters: 68 sources, 52 read by abstract, 16 open obstacles, 9 numerical studies, 0 physical experiments and 0 results validated by testing.', caption: 'The institute’s front page. The zeros are displayed as clearly as the other figures.' },
      { src: '/media/forge-library.webp', alt: 'FORGE scientific library with search, filters by department and year, export buttons and a list of publications marked with how much of each was read.', caption: 'The library of 68 publications. Every record says what was actually read.' },
      { src: '/media/forge-simulation.webp', alt: 'FORGE numerical study of the stress around a fastening hole, with a stress map, calculated values and editable assumptions.', caption: 'One of the nine studies: stress around a fastening hole. Visitors change an assumption and the browser computes again.' },
      { src: '/media/forge-model.webp', alt: 'Line drawings of the FORGE-AERO digital model seen from the front, the left and above.', caption: 'The digital model. The page states that it is a design model and not a twin, since no physical suit exists.' },
      { src: '/media/forge-graph.webp', alt: 'FORGE knowledge graph connecting publications, components, technologies, obstacles, hypotheses and numerical studies.', caption: 'The knowledge graph connects each part to its sources, its obstacles and its calculations.' }
    ],
    links: [{ label: 'Explore FORGE', href: 'https://forge-research-lab.vercel.app', kind: 'demo' }, { label: 'Open the research institute', href: 'https://forge-research-lab.vercel.app/institut', kind: 'demo' }],
    stack: ['Three.js', 'React Three Fiber', 'Blender', 'Next.js', 'TypeScript', 'Numerical simulation'],
    problem: 'Tony Stark’s suit makes flight, strength and endurance look like one problem that a brilliant engineer could solve. Real research is scattered across biomechanics, batteries, materials, heat and safety, and each field meets its own limits. An impressive 3D suit can easily hide those limits, and a list of papers rarely makes anyone want to understand them.',
    decision: 'Build two sides and keep them connected. The cinematic side lets visitors assemble a suit and see it move. The institute then asks what each part would require in reality, with sources, calculations and the obstacles that remain.',
    approach: 'The residence, the workshop and the films are rendered in Blender, and the suit, the robotic arms and the platform are drawn in real time over them. The public research base is versioned with the code, so a record appears online only after a deliberate change. The nine numerical studies are small deterministic models that run in the visitor’s browser, and they are tested against known solutions.',
    next: 'Read the central publications in full, have the requirements reviewed by specialists of each field, and measure or find the values that the studies still assume. Heavier calculations, such as musculoskeletal dynamics and aerodynamics, have been studied but are not connected.',
    flow: [{ title: 'Imagine', text: 'Start from a capability shown in fiction.' }, { title: 'Research', text: 'Look for what has been published, sold or demonstrated.' }, { title: 'Calculate', text: 'Test the idea in a simple numerical model with stated assumptions.' }, { title: 'Conclude', text: 'Record whether the hypothesis is supported, refuted or still open.' }],
    ledger: [
      { capability: 'Cinematic experience and 3D configurator', status: 'Live', evidence: 'Residence, workshop, hall, bench and assembly platform are open without an account. The bench uses 53 models of parts for 23 locations on the body.', href: 'https://forge-research-lab.vercel.app/lab' },
      { capability: 'Scientific library', status: 'Live · abstracts only', evidence: '68 publications, counted in the code and on the public site on January 1, 2027. 52 were read by their abstract and none in full.', href: 'https://forge-research-lab.vercel.app/institut/bibliotheque' },
      { capability: 'Research records', status: 'Counted', evidence: 'The base holds 191 records: publications, patents, technologies, organizations, obstacles, requirements, hypotheses and others. 184 are open to visitors; the rest are internal.', href: 'https://forge-research-lab.vercel.app/institut' },
      { capability: 'Institute and departments', status: 'Live', evidence: 'Ten scientific departments, and a menu of 23 sections that all answered on January 1, 2027.', href: 'https://forge-research-lab.vercel.app/institut/departements' },
      { capability: 'Nine numerical studies', status: 'Live · simple models', evidence: 'Mass, joint effort, walking cost, range of motion, stress, endurance, heat, robot reach and hovering power. Each page states its method and its limits.', href: 'https://forge-research-lab.vercel.app/institut/simulations' },
      { capability: 'Hypotheses', status: 'Numerical verdicts only', evidence: 'Of nine hypotheses, two are supported by a calculation, three are refuted, one is inconclusive and three remain to be studied.', href: 'https://forge-research-lab.vercel.app/institut/hypotheses' },
      { capability: 'Physical prototype and experiments', status: 'None', evidence: 'No suit has been built and no physical test has been carried out. The site displays zero experiments and zero results validated by testing.', href: 'https://forge-research-lab.vercel.app/institut/experiences' },
      { capability: 'Flight and assembly sequences', status: 'Cinematic', evidence: 'They are animations. The interface describes the flight as a film sequence with no aeronautical value.', href: 'https://forge-research-lab.vercel.app/lab' },
      { capability: 'Source code', status: 'Private repository', evidence: 'Reviewed locally for this case study. The code is not publicly available.' }
    ]
  }
];
// Test-only scale fixtures. NEXT_PUBLIC_PORTFOLIO_FIXTURES is never set in deployed environments.
const fixtureTarget = Number(process.env.NEXT_PUBLIC_PORTFOLIO_FIXTURES || 0);
const active = entries.filter(p => !p.paused);
/** Kept in the code, absent from the site. */
export const pausedProjects = entries.filter(p => p.paused);
const all = fixtureTarget > active.length ? [...active, ...fixtureProjects(fixtureTarget - active.length)] : active;
/** Display order: as authored. Numbers are derived, never hand-maintained. */
export const projects: NumberedProject[] = all.map((p, i) => ({ ...p, number: String(i + 1).padStart(2, '0') }));
// Authored order sets priority. The hero progressively explores the complete catalogue.
export const featuredProjects = projects;
export const orbitProjects = projects;
export const groups = [...new Set(projects.map(p => p.group))];
/** Symmetric, de-duplicated relationship edges between existing projects. */
export const relations = (() => { const seen = new Map<string, { a: string; b: string; reason: string }>(); for (const p of projects) for (const r of p.related ?? []) { if (!projects.some(q => q.slug === r.slug)) continue; const key = [p.slug, r.slug].sort().join('|'); if (!seen.has(key)) seen.set(key, { a: p.slug, b: r.slug, reason: r.reason }); } return [...seen.values()]; })();
export const relationsOf = (slug: string) => relations.filter(r => r.a === slug || r.b === slug).map(r => ({ slug: r.a === slug ? r.b : r.a, reason: r.reason }));
/** Where "View project" goes: the live site when confirmed, otherwise GitHub. Never a screenshot. */
export const projectDestination = (p: Project) => {
  const live = p.links.find(l => l.kind === 'demo' || l.kind === 'publication');
  if (live) return { href: live.href, label: 'View project' };
  const repo = p.links.find(l => l.kind === 'repo');
  return repo ? { href: repo.href, label: 'View on GitHub' } : null;
};
export const projectBySlug = (slug: string) => projects.find(project => project.slug === slug);
// Production uses the public project domain; per-deployment URLs sit behind Vercel's deployment protection.
const vercelHost = process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
export const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : 'http://localhost:3000');
