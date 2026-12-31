/** Vincent's profile. Only confirmed facts: see docs/CONTENT-SOURCES.md, section V12.1. The former employers are described, never named. */
/** The three areas of work, in this order everywhere. The short form fits lists and the footer. */
export const pillars = ['AI Infrastructure & Sustainable Computing', 'International Business Development', 'Entrepreneurship & AI Product Development'] as const;
export const fields = pillars.join(' · ');
export const positioning = 'I started with the machines that computing depends on, spent more than a year developing the American market from San Francisco, and now build products of my own.';
/** What each area rests on. Shown on the home page and at the top of the two-minute profile. */
export const strands: { title: string; text: string }[] = [
  { title: pillars[0], text: 'Nearly five years in sustainable data centers and immersion cooling: tank concepts, 3D visualization, energy efficiency and technology marketing.' },
  { title: pillars[1], text: 'From San Francisco, I represented a French technology integrator in the United States: AI servers, edge computing and enterprise hardware, from the first meeting to the proposal.' },
  { title: pillars[2], text: 'Founder of CORE and of Notebook from the Valley. I design AI prototypes and websites that people can open and try.' },
];
export const biography = [
  'I am a French entrepreneur and technology professional. My path runs from the machines that make computing possible to the people who bring new technology to market, and now to a venture of my own.',
  'For nearly five years, I worked on sustainable data centers and immersion cooling, close to servers, heat and energy. I then moved to San Francisco to develop the American market for a French technology integrator. Both experiences led to the same question: what could people and artificial intelligence solve together, if the right infrastructure existed? CORE is my attempt to answer it.',
  'I am most useful where these worlds meet. I can discuss a cooling tank with a technical team, a partnership with a founder, and an interface with the people who will use it.',
];
export type Moment = { when: string; title: string; text: string; links?: { label: string; href: string }[] };
/** The journey at a glance. The chapters below it carry the detail. */
export const journey: Moment[] = [
    { when: 'From 2021', title: 'Sustainable computing and immersion cooling', text: 'Technical design, visualization and technology marketing for more efficient data centers.', links: [{ label: 'Read chapter 01', href: '#infrastructure' }] },
  { when: 'February 2025', title: 'MBA, marketing and project management', text: 'The MBA “Expert Marketing et Chef de Projet” from MyDigitalSchool, in France, was officially awarded in February 2025. It combines strategy, communication and digital production.' },
  { when: 'August 2025', title: 'US Representative, Silicon Valley', text: 'Business development in San Francisco for a French company integrating professional computing solutions. The assignment ended in December 2026.', links: [{ label: 'Read chapter 02', href: '#silicon-valley' }] },
  { when: 'January 2026', title: 'Notebook from the Valley', text: 'First articles on AI, infrastructure and the people shaping them.', links: [{ label: 'Notebook from the Valley', href: '/work/notebook-from-the-valley' }] },
  { when: 'August 2026', title: 'Selected as a CES Innovation Awards® judge', text: 'Technology Analyst & Innovation Judge for the 2027 edition, organized by the Consumer Technology Association.', links: [{ label: 'Read chapter 04', href: '#recognition' }] },
  { when: 'September 2026', title: 'Two judging panels and a fellowship', text: 'Approximately 30 innovations reviewed for the CES Innovation Awards® and more than 50 submissions for the Globee® Awards for Innovation. The same month, I became a Climatebase Fellow.', links: [{ label: 'See the judging work', href: '#judging-globee' }] },
  { when: 'October 2026', title: 'A season of building', text: 'Hackathon prototypes around one question: how much can we let an AI agent do, and how do we keep it accountable?', links: [{ label: 'RED QUEEN', href: '/work/red-queen' }, { label: 'PLOT TWIST', href: '/work/plot-twist' }, { label: 'ESCAPE ROOM', href: '/work/escape-room' }] },
  { when: 'Now, and next', title: 'Founder of CORE', text: 'A shared 3D Earth where people and AI agents work on real problems together.', links: [{ label: 'CORE', href: '/work/core' }] },
];
export type Chapter = { id: string; current?: boolean; number: string; title: string; role: string; when: string; lead: string; text: string[]; areasTitle: string; areas: { title: string; text: string }[]; closing: string; links?: { label: string; href: string }[] };
export const chapters: Chapter[] = [
  { id: 'infrastructure', number: '01', title: 'Building the infrastructure', role: 'Sustainable computing & immersion cooling', when: 'Nearly five years, from 2021',
    lead: 'For nearly five years, I worked at the intersection of sustainable computing, data center infrastructure and technology development, with a particular focus on immersion cooling.',
    text: [
      'Immersion cooling places servers directly in a fluid that carries their heat away. Within a French company specialized in this field, I combined technology marketing, technical design and business development. I contributed to cooling-tank concepts, to their 2D and 3D representation, and to projects exploring energy efficiency, thermal management and heat recovery.',
      'The work gave me a practical understanding of what modern computing rests on: dense servers, the power they draw, the heat they release, and the difficulty of adding capacity without wasting energy.',
    ],
    areasTitle: 'What I worked on',
    areas: [
      { title: 'Cooling and heat', text: 'Immersion-cooling tank concepts, thermal management and heat recovery.' },
      { title: 'Technical visualization', text: '2D and 3D representations of tanks, computing systems and energy-efficient infrastructure.' },
      { title: 'Sustainable data centers', text: 'High-performance computing, server density and energy efficiency.' },
      { title: 'Market and partnerships', text: 'Technology marketing, industrial partnerships and business development.' },
    ],
    closing: 'It shaped a conviction I still hold: the future of artificial intelligence depends on better algorithms, and just as much on infrastructure that is more efficient, resilient and accessible.' },
  { id: 'silicon-valley', number: '02', title: 'Connecting technologies across borders', role: 'US Representative & Business Developer', when: 'San Francisco, August 2025 to December 2026',
    lead: 'In August 2025, I moved to San Francisco to develop the American market for a French technology integration company, as its dedicated commercial representative in the United States.',
    text: [
      'My mission was to connect North American technology companies with European hardware integration capabilities. Working directly with founders, executives and technical leaders, I looked for the point where a promising technology, a real deployment need and an industrial partner could meet.',
      'I explored how edge AI, specialized appliances, GPU systems and on-premise platforms could be deployed across several industries. That meant understanding the hardware well enough to qualify a requirement, and the business well enough to know whether the conversation should continue.',
    ],
    areasTitle: 'What the mission involved',
    areas: [
      { title: 'Opening a market', text: 'Identifying and qualifying American technology companies, building a pipeline of opportunities and shaping the go-to-market approach.' },
      { title: 'Building partnerships', text: 'Meeting founders, CEOs, CTOs and technical teams, and exploring partnership, distribution and OEM/ODM possibilities.' },
      { title: 'Advanced computing', text: 'AI servers and workstations, edge and on-premise AI, industrial computing, enterprise hardware and cybersecurity infrastructure.' },
      { title: 'Commercial discussions', text: 'Organizing technical meetings, sourcing technologies, and contributing to proposals and negotiations.' },
    ],
    closing: 'Being inside the Silicon Valley ecosystem showed me how quickly an idea can travel, and how much patient work it takes to bring advanced computing to another market.' },
  { id: 'vision', current: true, number: '03', title: 'Building my own vision', role: 'Entrepreneurship & human-AI collective intelligence', when: 'Founder of CORE, since 2026',
    lead: 'Building on computing infrastructure, international development and digital creation, I founded CORE to explore a different question: how can artificial intelligence help people work together on real-world challenges?',
    text: [
      'CORE brings together a shared 3D Earth, specialized AI agents, investigations based on evidence, and simulations. My ambition is an environment where human insight and machine intelligence reinforce each other, and where solving a problem collectively becomes more accessible, better informed and easier to act on. As its solo founder, I define the vision, design the experience and lead the development of the prototypes.',
      'I also design and build digital experiences for companies and creators. That practice, from the first sketch to the published site, is what allows me to prototype my own ideas.',
    ],
    areasTitle: 'Where CORE stands',
    areas: [
      { title: 'Online today', text: 'An early public prototype: a 3D Earth, San Francisco as its first environment, missions linked to dated sources, and recorded agent investigations.' },
      { title: 'Being tested', text: 'Agent workflows using AI models, and traffic simulations that are not yet calibrated against reality.' },
      { title: 'The vision', text: 'A place where people and AI agents, at a much larger scale, identify problems, investigate them and compare solutions together.' },
    ],
    closing: 'No real-world improvement has been verified yet. Getting to the first one is the work ahead.',
    links: [{ label: 'Discover CORE', href: '/work/core' }, { label: 'See all projects', href: '/work' }] },
];
export type Recognition = { name: string; role: string; year: string; text: string; href?: string; link?: string };
/** A judging mandate: what was reviewed, for whom and when. Entries, companies and scores are confidential and never appear. */
export type Judging = Recognition & { id: string; organizer: string; before?: string; figure: string; counted: string; more: string; method: { title: string; steps: string[]; link: { label: string; href: string } }; facts: { label: string; value: string }[]; brought: string[]; also?: { href: string; label: string } };
export const judging: Judging[] = [
  { id: 'ces', name: 'CES Innovation Awards® 2027', organizer: 'Consumer Technology Association (CTA)', role: 'Technology Analyst & Innovation Judge', year: '2027', before: 'Approximately', figure: '30', counted: 'innovations reviewed',
    text: 'Selected in August 2026 to judge the CES Innovation Awards® 2027, I reviewed approximately 30 technological innovations in September 2026.',
    more: 'I assessed engineering, product functionality, design, technological differentiation and innovation potential. Some of the submissions were connected with energy and sustainability, close to my own work.',
    method: { title: 'How I read a submission', steps: ['Compared with what? The baseline comes before the result.', 'Under which conditions was the figure measured, and does it cover the whole system?', 'What can the product not do? Limits stated early make the rest easier to believe.'], link: { label: 'From CES exhibitor to innovation judge', href: 'https://notebookfromthevalley.com/from-ces-exhibitor-to-innovation-judge/' } },
    facts: [{ label: 'Organizer', value: 'Consumer Technology Association (CTA)' }, { label: 'Edition', value: '2027' }, { label: 'Selected', value: 'August 2026' }, { label: 'Reviews', value: 'September 2026' }, { label: 'Scope', value: 'International technology innovation' }],
    brought: ['Energy Transition & Sustainability', 'Artificial Intelligence', 'Hardware & Computing Infrastructure', 'Sustainable Computing', 'Energy Efficiency', 'Emerging Technologies'], href: 'https://www.ces.tech/innovation-awards/', link: 'CES Innovation Awards' },
  { id: 'globee', name: 'Globee® Awards for Innovation 2026', organizer: 'Globee® Awards', role: 'Innovation Judge', year: '2026', figure: '50+', counted: 'innovation submissions reviewed',
    text: 'As a judge for the 2026 Globee® Awards for Innovation, I contributed to the evaluation of more than 50 submissions.',
    more: 'For each one, I weighed the significance of the achievement, its innovation potential, the results and impact it demonstrated, and the quality of the supporting evidence. My background in technology, artificial intelligence and sustainable infrastructure informed that reading.',
    method: { title: 'The questions I asked each time', steps: ['What was the situation before, and what was changed?', 'How was the result measured, by whom, and over how long?', 'Is there a reason to think that the change caused it?'], link: { label: 'Judging innovation beyond the pitch', href: 'https://notebookfromthevalley.com/judging-innovation-beyond-the-pitch/' } },
    facts: [{ label: 'Organizer', value: 'Globee® Awards' }, { label: 'Edition', value: '2026' }, { label: 'Reviews', value: 'September 2026' }, { label: 'Certificate', value: 'Judging achievement, October 2026' }],
    brought: [], href: 'https://globeeawards.com/innovation/', link: 'Globee Awards for Innovation', also: { href: 'https://globeeawards.com/innovation/judges/', label: 'Judging panel' } },
];
/** Judges admitted to the Globee program, for the whole program and not for one person. */
export const intake = { approved: 312, received: 887 };
export const fellowship: Recognition = { name: 'Climatebase Fellowship', role: 'Climatebase Fellow', year: '2026', text: 'Admitted in September 2026. The Climatebase Fellowship is an online program of about twelve weeks for professionals who want to apply their skills to climate work, with live sessions, small groups and a final project. I take part as a fellow, and my project is CORE.', href: 'https://notebookfromthevalley.com/a-climate-fellowship-in-the-middle-of-the-ai-boom/', link: 'Why I joined' };
/** A professional listing. Not an award, a certification or a competitive selection. */
export const directory: Recognition & { areas: string[] } = { name: 'Experts in Sustainability', role: 'Listed Sustainability Expert', year: 'Professional directory', text: 'I am listed in this international professional directory, which connects organizations with people working across sustainability, energy transition and environmental innovation.', areas: ['Sustainable AI Infrastructure', 'Energy Efficiency', 'Sustainable Computing', 'Data Center Technologies', 'Immersion Cooling', 'Energy Transition'], href: 'https://expertsinsustainability.com/expert/vincent-leguide/', link: 'Public profile' };
export const recognition: Recognition[] = [...judging, fellowship];
export const contributions: Recognition[] = [
  { name: 'Model United Nations', role: 'Participant, Paris', year: '2024', text: 'A diplomatic simulation held in a setting connected to UNESCO: representing a position, negotiating, and finding words that others can accept.' },
  { name: 'Silicon Valley ecosystem', role: 'Exhibitor, speaker, attendee and builder', year: '2025–2026', text: 'Conferences, evening talks and about thirty hackathons. The main ones are listed above, each with the role I had there.' },
  { name: 'Notebook from the Valley', role: 'Founder and writer', year: '2026', text: 'Published articles on artificial intelligence, infrastructure and the technology industry.', href: 'https://notebookfromthevalley.com', link: 'Read the publication' },
];
/** Personal convictions, presented as such. */
export const convictions = [
  { title: 'Technology should expand what people can do.', text: 'A faster model or a more powerful machine is only the beginning. What interests me is what someone becomes able to do with it.' },
  { title: 'Innovation should start from real problems.', text: 'The most useful product questions come from actual constraints: time, energy, money, and the promises people make.' },
  { title: 'Intelligence needs efficient machines.', text: 'I have worked near the servers. When I look at an AI product, I still want to know what runs underneath.' },
  { title: 'Sustainable computing matters more as demand grows.', text: 'If we want far more computation, I believe the way we power and cool it deserves as much ambition as the models themselves.' },
  { title: 'Entrepreneurship can speed up progress.', text: 'A small, determined team can test an idea early, learn in public and give a technology its first real use.' },
  { title: 'People and AI are stronger together.', text: 'Agents can search, compare and simulate at a scale we cannot. People bring experience, responsibility and the courage to decide.' },
];
