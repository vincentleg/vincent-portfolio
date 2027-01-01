/** Editorial layer of each project. Facts come from the public sites, the repositories and Vincent's own brief;
 *  docs/CONTENT-SOURCES.md records where each one was checked. Evidence rows stay in projects.ts. */
export type Story = {
  /** 8 to 15 words, shown beside the planet and in lists. */
  pitch: string;
  /** 40 to 70 words, shown beside the planet. */
  brief: string;
  role: string;
  /** The one thing worth remembering. */
  distinctive: string;
  /** 100 to 180 words in total. */
  overview: string[];
  contribution: string;
  solution: { title: string; text: string }[];
  results: string;
  seo: { title: string; description: string };
};

const stories: Record<string, Story> = {
  forge: {
    pitch: 'A cinematic 3D armor workshop, connected to real research on exoskeletons and human mobility.',
    brief: 'FORGE starts from Tony Stark’s ambition in Iron Man and asks what science could really make of it. Visitors assemble a mechanical suit in 3D, then enter an institute that studies each part: publications, numerical simulations, open obstacles. It is an independent, civil and non-commercial program. No physical prototype exists.',
    role: 'Founder, designer and developer',
    distinctive: 'Its own calculations have already refuted three of its hypotheses, and it says so.',
    overview: [
      'I created FORGE on December 31, 2026, as an independent, civil and non-commercial research program. Its subjects are exoskeletons, wearable robotics, human augmentation and personal aerial mobility. Its starting point is a work of fiction: the technological ambition of Tony Stark in Iron Man.',
      'The project has two sides. The first is a cinematic 3D experience, with a residence above the ocean, a robotic workshop and a configurator where a suit is assembled part by part. The second is a research institute, with ten departments, a library of 68 publications and nine numerical studies that visitors can run.',
      'One side raises the question, the other examines it. FORGE remains exploratory research: there is no physical prototype, and nothing has been validated by experiment.',
    ],
    contribution: 'I founded FORGE and set its direction: a civil and unarmed program, sources for every claim, and limits shown openly. I designed the experience, the suits, the interface and the structure of the institute, then developed the site, from the 3D scenes to the numerical studies. The publications it relies on belong to their authors.',
    solution: [
      { title: 'A suit built part by part', text: 'The wearer starts without armor. On the bench, 53 models of parts cover 23 locations on the body, from the boots to the visor, with rules that block incompatible combinations.' },
      { title: 'A sequence worthy of a film', text: 'Robotic arms fit the chosen parts, the suit takes off along the coast, returns and is taken apart. The interface presents the flight as cinema, not as engineering.' },
      { title: 'An institute behind the scenes', text: 'Ten departments cover robotics, aerospace, materials, energy, interfaces, embedded computing, manufacturing, safety, heat and human physiology. The base holds 191 research records, 184 of them public.' },
      { title: 'A library that admits what it has read', text: '68 publications can be searched, filtered and exported. 52 were read by their abstract and none in full, and every record says which.' },
      { title: 'Nine studies to run', text: 'Visitors change a mass, a battery or a thickness and see the result: the cost of walking in armor, the heat of a sealed enclosure, the power needed to hover.' },
      { title: 'Feasibility, including bad news', text: 'Sixteen obstacles stay open. In the calculations, the elbow locks too early, and a 25 kg battery cannot keep an equipped wearer in the air for ten minutes.' },
    ],
    results: 'FORGE 0.4 is online and open without an account, in French. It is exploratory research: no suit has been built, no physical test has been carried out, and no result has been validated by experiment. The studies are simple models that help choose the next question.',
    seo: { title: 'FORGE: Exoskeleton Research & 3D Armor Lab', description: 'FORGE is Vincent Leguide’s independent research program on exoskeletons and human augmentation: a 3D armor configurator and an institute with 68 publications and 9 numerical studies.' },
  },
  core: {
    pitch: 'A shared 3D Earth where people and AI agents investigate real problems together.',
    brief: 'CORE is the venture I am building from the ground up. It places people and specialized AI agents on the same 3D Earth, in front of the same evidence, so they can investigate a local problem, compare possible responses in simulation and disagree in the open. An early public prototype is online, with San Francisco as its first demonstration environment.',
    role: 'Solo founder, product design and development',
    distinctive: 'Agents propose, code verifies, and accountable people make every decision.',
    overview: [
      'CORE starts from a simple observation: the problems that shape daily life rarely belong to one person, one discipline or one institution. A dangerous crossing, or a street dug up twice in the same year, concerns residents, engineers and public bodies at once. Yet they seldom look at the same evidence.',
      'I founded CORE to give them a common place to work. On a 3D Earth, people and specialized AI agents can examine the same problem, gather dated sources, compare possible responses and keep their disagreements visible. Agents propose, a deterministic gateway checks their work, and people decide.',
      'What exists today is an early prototype. What I am working toward is far larger: an infrastructure through which human and artificial intelligence could take on real problems together, starting with cities, territories and industry.',
    ],
    contribution: 'I am the solo founder of CORE. I define its vision, its rules and its priorities, design the experience and lead the development of the prototypes: the 3D Earth, the agent workflows, the simulations and the public site. I also set the limits the project imposes on itself, including the rule that nothing reaches the real world without human authorization.',
    solution: [
      { title: 'An Earth to enter', text: 'A navigable 3D globe leads from the planet to the street. San Francisco came first, with its neighborhoods, landmarks and dated public records on works and permits.' },
      { title: 'Missions built on evidence', text: 'Each mission connects a problem to dated public data. On December 27, 2026, the public progress page counted 11 missions, 19 sourced findings and 12 gaps declared rather than guessed.' },
      { title: 'Specialized agents', text: 'Agents investigate, criticize and revise a proposal, and dissent stays on the record. Public visitors follow recorded runs; some local workflows use AI models.' },
      { title: 'Simulation, with its limits', text: 'Alternatives are compared before anyone acts. The traffic study of San Francisco’s SoMa district tests four scenarios in an uncalibrated model, and says so.' },
      { title: 'A place for people', text: 'Residents and experts can add what they know. For now a contribution stays in the visitor’s own browser; shared accounts and expert review are still ahead.' },
    ],
    results: 'CORE is online as a public prototype. Its progress page reports zero independently verified improvements in the real world, and I want that figure to stay visible until it can honestly change. There are no customers or signed partnerships to announce.',
    seo: { title: 'CORE: Human-AI Collective Intelligence on a 3D Earth', description: 'CORE is Vincent Leguide’s entrepreneurial project: a shared 3D Earth where people and specialized AI agents investigate real problems, compare simulations and decide together.' },
  },
  'responsive-utility': {
    pitch: 'An energy company’s invisible science, turned into a website people can explore.',
    brief: 'Responsive Utility works on predictive AI, digital twins and the resilience of energy infrastructure. I rebuilt its web experience so that a hospital director, an elected official or an industrial site manager can understand the subject by looking at it. The site is bilingual, with interactive 3D scenes and a separate experience prepared for CES 2027 in Las Vegas.',
    role: 'Web design, development and integration',
    distinctive: 'An interactive energy model explains the subject before a single technical paragraph does.',
    overview: [
      'Responsive Utility is a French company working where energy, buildings and artificial intelligence meet. Its subject matters to hospitals, public bodies and industry, but it is difficult to picture: a grid under stress or a building losing heat does not photograph well.',
      'I rebuilt the company’s web experience around that difficulty. Visitors can turn a 3D energy model, switch it from normal operation to extreme heat, or slide between the architectural and thermal views of a building. The detail comes afterward, in pages organized by solution and by sector, in French and in English.',
      'A second experience, with its own navigation and identity, was prepared for CES 2027. It gives visitors at the show a quick way into the subject and helps them prepare a conversation with the team.',
    ],
    contribution: 'I shaped the site’s architecture, art direction and interface, then developed and integrated it: the bilingual pages, the 3D and thermal scenes, the CES microsite, performance and search optimization. The predictive models, the research and the scientific results belong to Responsive Utility. My work was to make them understandable.',
    solution: [
      { title: 'A model in three states', text: 'On the homepage, a hospital, housing, industry and renewable generation share one 3D scene that reacts to normal operation, extreme heat and a stressed grid.' },
      { title: 'The heat you cannot see', text: 'A comparison tool moves between the architectural, technical and thermal views of a building, and its state after intervention.' },
      { title: 'Pages for each reader', text: 'Dedicated pages address solutions, sectors and research, so each audience finds its own entry point instead of a general brochure.' },
      { title: 'A CES 2027 experience', text: 'A separate microsite speaks to visitors in Las Vegas, with illustrated scenarios for hospitals and public buildings.' },
      { title: 'Two languages, kept in step', text: 'French and English share one typed structure, so a missing translation is caught while the site is being built.' },
    ],
    results: 'The site is online at its working address and its code is public. The scenes are educational: they are labeled as illustrative and use no measurements from real facilities.',
    seo: { title: 'Responsive Utility: Interactive Energy & Deeptech Website', description: 'How Vincent Leguide designed and developed a bilingual website for Responsive Utility, with interactive 3D energy scenes and a dedicated CES 2027 experience.' },
  },
  amidonia: {
    pitch: 'A fantasy role-playing universe that visitors explore instead of reading from page one.',
    brief: 'Amidonia is an original tabletop role-playing game with its own nations, gods, peoples and rules. I turned that dense universe into a bilingual website: an interactive map, an observatory of magic, a divine family tree and a character creator that knows the rules and explains them as you play.',
    role: 'UX/UI design, content architecture and development',
    distinctive: 'Its character creator checks every choice against the rulebook, and cites the page.',
    overview: [
      'Amidonia is a complete fantasy world: nations and their history, a pantheon, thirteen elements of magic, peoples, trades, creatures and the rules that bind them. Its author had written it all down. The question was how someone could enter it without reading a full rulebook first.',
      'I designed and built the website that opens that door. Each type of knowledge takes the form that suits it: geography is a map, magic an observatory, lineage a family tree, and the rules a guided character creator. A newcomer can wander; a player in the middle of a session can find one precise answer.',
      'Everything exists in French and English, from the illustrated chapters to the rulebook, which can be searched online or downloaded.',
    ],
    contribution: 'I was responsible for the web experience: UX and interface design, the architecture of the content, navigation, front-end development, the interactive scenes and the engine behind the character creator. The universe, its lore, its rules and its illustrations are the work of the game’s author, and this case study makes no claim on them.',
    solution: [
      { title: 'A world to navigate', text: 'An interactive map leads to ten illustrated places. History unfolds along a timeline, and 52 creatures are linked to the lands and peoples around them.' },
      { title: 'Magic made visible', text: 'In the Flux observatory, choosing one of thirteen elements lights up everything it is made of.' },
      { title: 'A family of gods', text: 'The pantheon is a genealogy that can be searched, zoomed and explored by keyboard. Reported lineage is drawn differently from attested lineage.' },
      { title: 'A character engine', text: 'Ten guided steps, from level 0 to 20. The engine checks each choice, never silently erases a decision, and prepares a sheet to print or export.' },
      { title: 'Made for the table', text: 'A light Table mode favors quick reading during play. The web rulebook and its PDF are built from the same structured content.' },
      { title: 'Two languages, any screen', text: 'Every page exists in French and English, and layouts adapt from a desktop to a phone.' },
    ],
    results: 'The site is online, with 181 pages in each language, and its 111 automated tests passed at the last review. It is a non-commercial project. The map borders are provisional and the English translation still awaits the author’s approval; the site says both.',
    seo: { title: 'AMIDONIA: An Interactive Fantasy RPG Universe', description: 'How Vincent Leguide designed and built the bilingual website of Amidonia, an original tabletop RPG: interactive map, magic observatory, pantheon and character creator.' },
  },
  'red-queen': {
    pitch: 'A chamber where AI recovery strategies are attacked until only the sound ones survive.',
    brief: 'When a payment fails, an AI agent that simply tries again can charge a customer twice. RED QUEEN looks for the recovery strategy that will not. It attacks each candidate with simulated failures, uses every weakness it finds to shape the next version, and promotes only a policy that survives all 54 scenarios.',
    role: 'Concept, design and full-stack development',
    distinctive: 'Every accepted strategy has been attacked in all 54 failure scenarios.',
    overview: [
      'In Through the Looking-Glass, the Red Queen has to keep running just to stay in place. Software that recovers from failure has a similar life: each fix meets a new way to break.',
      'I built RED QUEEN during the Harness Engineering hackathon at San Francisco Tech Week to explore a question behind many AI agents. How do you know that a recovery strategy is safe, rather than merely plausible? The project takes a concrete case, a payment that fails halfway, and treats every proposed fix as a suspect.',
      'A verifier attacks the strategy with simulated faults. When it finds a way to charge twice or to report a false success, that counterexample guides the next generation. The visitor watches the policy evolve from a blind retry to a version that holds.',
    ],
    contribution: 'I designed the experiment and its interface, then built the policy interpreter, the simulated payment provider, the verifier and the guided demonstration. I also decided how the project labels its own claims: what is simulated, what comes from an AI model and what does not.',
    solution: [
      { title: 'A payment that can fail badly', text: 'The simulated provider keeps a ledger and can time out before or after the charge, which is precisely when a naive retry becomes dangerous.' },
      { title: 'An independent attacker', text: 'The verifier goes through 54 scenarios per policy, checking for double charges, false successes and loops that never end.' },
      { title: 'Evolution by counterexample', text: 'Blind retry charges twice. Checking the ledger first can read stale data. A stable idempotency key survives. Each failure explains the next step.' },
      { title: 'A two-minute guided demo', text: 'Eight chapters tell the story from first failure to promotion, and visitors can then attack the policy themselves.' },
    ],
    results: 'A live demo and the full source code are public. Passing the suite means the policy holds within these 54 scenarios, not that it is safe everywhere. No real payment is ever made.',
    seo: { title: 'RED QUEEN: Stress-Testing AI Agent Recovery', description: 'RED QUEEN attacks AI-agent recovery policies with 54 simulated payment failures and promotes only those that survive. A hackathon prototype by Vincent Leguide.' },
  },
  'plot-twist': {
    pitch: 'A 3D courtroom for AI answers: no evidence, no permission to act.',
    brief: 'A fluent AI answer can hide one claim that nobody checked. PLOT TWIST takes a trust report apart, claim by claim, and shows what each one allows: act, wait, stop or ask a human. The model suggests, but only the server grants permission, so an unsupported claim cannot slip into a final decision.',
    role: 'Solo builder: concept, 3D interface and engine',
    distinctive: 'The model proposes; only the server can authorize the final document.',
    overview: [
      'We tend to judge an AI answer as a whole: it sounds right, or it does not. Decisions deserve a finer reading, because a single report can contain solid facts, a contradicted figure and something nobody ever verified.',
      'I built PLOT TWIST alone during the Decision-Grade AI hackathon at Stanford, in the track devoted to trust agents. It imports real trust-analysis reports produced by Ezio, asks how the answer is meant to be used, and separates its claims one by one. Each possible action then receives a permit: active, suspended, blocked, or in need of a human.',
      'The result is a small 3D world called the Trame, where the visitor sees a decision being held back, and why. When the evidence is insufficient, the system still delivers something useful: a labeled draft, a refusal or a precise question.',
    ],
    contribution: 'I worked as a solo builder, from the concept to the submission. I designed the Trame and its guide, Scout, developed the permit engine and the server gateway, and connected Ezio’s reports, TokenRouter’s models and Keenable’s search. AI coding assistants supported the development.',
    solution: [
      { title: 'Claims, not verdicts', text: 'A report is broken into individual claims, each tied to an excerpt that must exist word for word in the original text.' },
      { title: 'Four kinds of permit', text: 'Every action is ACTIVE, SUSPENDED, BLOCKED or NEEDS_HUMAN, and the reason stays visible.' },
      { title: 'New sources, treated carefully', text: 'The agent can look for further sources. They remain candidates, never proof, until their context has been checked.' },
      { title: 'A gateway that can say no', text: 'The final document is released only after the server has examined that exact version. A human review is recorded as judgment, not as evidence.' },
    ],
    results: 'The public demo replays two recorded analyses, while permissions are still computed live on the server. In both real runs, the gateway refused to finalize the document and explained its decision. The checks limit what the model can do; they do not prove that a statement is true.',
    seo: { title: 'PLOT TWIST: Evidence Before AI Decisions', description: 'PLOT TWIST examines AI answers claim by claim and lets the server, not the model, grant permission to act. Built solo by Vincent Leguide at a Stanford hackathon.' },
  },
  'escape-room': {
    pitch: 'A fire drill for AI agents: break the boundary, restore it, prove it.',
    brief: 'What happens when an AI agent gains access it should never have had? ESCAPE ROOM rehearses that moment. It detects the change, tests whether the boundary has truly failed, applies one approved correction and runs the same tests again. The drill ends only when the evidence shows that the agent is contained.',
    role: 'Concept, security engine and web experience',
    distinctive: 'Recovery is declared only after the original tests pass a second time.',
    overview: [
      'Companies run fire drills long before a fire. ESCAPE ROOM applies the same idea to AI agents: before trusting one, prove that you can contain it.',
      'I built the project during a cyberdefense hackathon in San Francisco. A local engine places an agent in a disposable container with two boundaries: no route to the network and no access to a synthetic secret. The configuration then drifts, the boundaries fail, and the response begins. It can use only actions from an approved list, tries at most twice, and hands over to a human when it has no authority to fix the cause.',
      'The website replays recorded runs of that engine as an interactive drill. Visitors move through the crisis step by step and can inspect the evidence behind each decision.',
    ],
    contribution: 'I conceived the drill, developed the engine and its decision rules, and designed the web experience that makes its evidence readable. One choice matters to me in particular: the response is deterministic. No language model holds the keys during an incident.',
    solution: [
      { title: 'Two boundaries to defend', text: 'Network access and a synthetic canary file are tested with real probes, inside sandboxes that are destroyed after each run.' },
      { title: 'A response with limited powers', text: 'The engine follows fixed states from monitoring to recovery and can only apply approved corrections.' },
      { title: 'Four ways a crisis can go', text: 'Scenarios cover a standard breach, a repair that fails verification, a cause outside the agent’s authority and a drift that returns.' },
      { title: 'Evidence at every step', text: 'Timed events, test results and an incident report show what happened and why the case was closed, or escalated.' },
    ],
    results: 'The interactive replay is public, and so is the code. Its recorded runs report successful containment, a passing Semgrep rule and a complete cleanup. It remains a hackathon prototype with synthetic secrets, not a security product.',
    seo: { title: 'ESCAPE ROOM: Containment Drills for AI Agents', description: 'ESCAPE ROOM rehearses an AI-agent security incident: detect the drift, restore the boundary and prove it with evidence. A cyberdefense prototype by Vincent Leguide.' },
  },
  orqo: {
    pitch: 'A business-development partner that finds what two companies could really do together.',
    brief: 'You leave an event with twenty contacts and no idea which one matters. ORQO researches the companies behind them, compares what each side needs and offers, and tests possible collaborations from both points of view. A built-in critic rejects the weak ones, so that what remains is a concrete reason to talk again.',
    role: 'Product design and full-stack development',
    distinctive: 'A match is revealed only when both companies have privately agreed to it.',
    overview: [
      'Business development is full of good conversations that go nowhere. I know the situation from the inside: you meet someone interesting, exchange details, and the real question remains unanswered. What could our two companies actually do together?',
      'ORQO, short for Opportunity Relationship Qualification & Orchestration, is my attempt to answer it. The system studies both companies from their official sources, looks for complementary needs and capabilities, and proposes specific business structures instead of a generic compatibility score. A critic then tries to reject each idea.',
      'What survives comes with its evidence, assumptions, risks and next step. If both sides show interest, privately and separately, ORQO opens a shared match and prepares the meeting. Dormant relationships are examined again when something relevant changes.',
    ],
    contribution: 'ORQO comes directly from my experience in business development. I defined the product and its method, designed the interface in French and English, and built the application, from the reasoning engine to accounts, workspaces and the public demo.',
    solution: [
      { title: 'Research with sources', text: 'ORQO reads official company websites and keeps the origin of every capability or need it identifies.' },
      { title: 'Both sides of the table', text: 'An opportunity is examined from each company’s position. An idea that benefits only one of them does not go far.' },
      { title: 'A critic in the room', text: 'Nine checks look for weak evidence, unrealistic assumptions and missing information before an idea is shown.' },
      { title: 'Private consent first', text: 'Interest is collected confidentially. Neither company learns about a match until both have agreed.' },
      { title: 'From match to meeting', text: 'The product prepares a meeting brief and watches the conditions that could reopen an old conversation.' },
    ],
    results: 'The application is online, with accounts and workspaces, and an open demo runs with fictional companies. ORQO is still in development: calendar and CRM connections do not exist yet, and several research integrations have not been verified in production.',
    seo: { title: 'ORQO: Finding the Business Behind a Relationship', description: 'ORQO researches two companies, tests how they could work together and rejects weak ideas. A business-development product designed and built by Vincent Leguide.' },
  },
  'intent-firewall': {
    pitch: 'It tells a harmless order change from one that breaks the customer’s promise.',
    brief: 'Lunch will arrive fifteen minutes late. For a relaxed team meal, nobody minds. Before a client meeting, it changes everything. Intent Firewall keeps the customer’s purpose attached to the order, so a restaurant’s AI agent knows when it can adapt alone, when it must ask and when it should stop.',
    role: 'Product concept, design and development',
    distinctive: 'The same fifteen-minute delay receives two different answers, for a good reason.',
    overview: [
      'As AI agents begin to shop and order for people, small changes become a real question. Ask the customer about everything and the agent is useless. Accept everything and it eventually betrays the person it serves.',
      'Intent Firewall explores a third way. I built it for a hackathon on AI commerce, around a restaurant order whose purpose travels with it. When the kitchen proposes a change, a model weighs that change against the reason for the order. Firm rules then have the last word: a missed deadline always means asking, and unverified information always means waiting.',
      'The demo makes the idea tangible in under a minute. The same delay, from 12:30 to 12:45, is judged once for a client meeting and once for a casual lunch.',
    ],
    contribution: 'I imagined the product, wrote its decision policy, designed the interface and developed the application, including its connection to ZooWork’s Instinct model. My main design choice was to keep the model’s opinion and the final decision visibly separate.',
    solution: [
      { title: 'Purpose travels with the order', text: 'Deadline, budget and reason are recorded when the order is placed, then used to judge each change.' },
      { title: 'Four possible answers', text: 'The agent can adapt automatically, ask the customer, hold until facts are verified, or block the change.' },
      { title: 'Confidence is not enough', text: 'Automatic adaptation requires verified information and at least 80% confidence. Hard limits override the model.' },
      { title: 'A receipt for every decision', text: 'Each result shows what the model suggested, which rule applied and why.' },
    ],
    results: 'The prototype can be tried online and its code is public. It is a decision sandbox: the orders are simulated, no restaurant receives them and no customer is contacted.',
    seo: { title: 'Intent Firewall: When Should an AI Agent Ask?', description: 'Intent Firewall decides whether an AI agent can accept an order change or must ask the customer first. An agentic commerce prototype by Vincent Leguide.' },
  },
  handshake: {
    pitch: 'It remembers the promises made in conversation and follows them to completion.',
    brief: '“I’ll send you the deck.” “Let me introduce you two.” Good conversations end with small promises, and most of them fade. Handshake captures them, shows who has the next move and asks permission before acting. A promise is marked as kept only when there is evidence that it happened.',
    role: 'Product concept, interface and prototype',
    distinctive: 'Its central question is refreshingly human: who has the ball?',
    overview: [
      'Relationships are often built on very small commitments. Sending a document, making an introduction, calling back after a trip: none of them is difficult, and all of them are easy to forget.',
      'Handshake is an agent designed around those promises. You describe a conversation, and it identifies what was agreed. Every open loop then has an owner: you, Handshake, the other person, or simply time. The interface answers one question at a glance, and it is the question people actually ask: who has the ball?',
      'I wanted the product to be strict about two things. It must ask before it acts in someone’s name, and it must not confuse an action with an outcome. A message that was sent is not yet a promise that was kept.',
    ],
    contribution: 'I developed the concept, the vocabulary and the interface, and built the prototype presented here. Most of the work went into the states of a promise: what counts as open, waiting, authorized or truly complete.',
    solution: [
      { title: 'Capture in plain words', text: 'A short account of a conversation is enough to identify the promise and the result it implies.' },
      { title: 'Four owners', text: 'Open loops are sorted by who must move next: you, the agent, the other person or time.' },
      { title: 'Permission before action', text: 'Handshake presents what it intends to do and waits for consent.' },
      { title: 'Kept means kept', text: 'A loop closes when there is evidence of the outcome, not when a task has been launched.' },
    ],
    results: 'A public preview lets visitors try the experience with a fictional conversation; external actions are disabled there. Delivery through real messaging or calendar services has not been verified for this portfolio.',
    seo: { title: 'Handshake: An Agent That Keeps Promises Alive', description: 'Handshake turns promises made in conversation into tracked outcomes, with consent before action and evidence before closure. A prototype by Vincent Leguide.' },
  },
  steward: {
    pitch: 'When a plan collapses, it protects what the plan was meant to achieve.',
    brief: 'A cancelled flight is not really about the flight. It is about the meeting, the budget and the evening that depended on it. Steward traces those consequences, reduces seven possible flights to three real choices and asks for one clear approval. It then acts within strict limits and checks that the day has been saved.',
    role: 'Product design and full-stack development',
    distinctive: 'Maximum intelligence, minimum necessary authority.',
    overview: [
      'Most assistants react to an event. Steward asks what the event puts at risk. In its main scenario, a flight is cancelled the evening before an important meeting. Finding another plane is easy; finding the one that saves the meeting without damaging the rest of the week takes judgment.',
      'I built Steward to study how much an agent can do with very little power. It maps the commitments, money and preferences connected to the flight, compares the alternatives and presents a short decision, which can be approved from a phone. Only then may it act, inside a set of rules that defines what it can do freely, what needs consent and what is forbidden.',
      'The work is finished when receipts confirm the intended result, not when a booking button has been pressed.',
    ],
    contribution: 'I designed the product and its visual world, wrote the constitution that governs the agent, and developed the workflow: impact analysis, signed approvals, limited tools and verification of the outcome.',
    solution: [
      { title: 'Consequences first', text: 'Steward follows a disruption through the calendar, the budget and the people who are waiting.' },
      { title: 'Seven options, three choices', text: 'Seven flights are compared, then reduced to three futures with their tradeoffs written plainly.' },
      { title: 'Approval in one gesture', text: 'A signed link opens the decision on a phone. It authorizes that choice and nothing else.' },
      { title: 'A constitution', text: 'Actions are classed from green to black, from freely allowed to never permitted.' },
      { title: 'Proof of recovery', text: 'Receipts are checked against the original goal before the case is closed.' },
    ],
    results: 'The code is public and an open demo runs in a synthetic world, without an account. Flights, payments and calendar changes are simulated, and connections to real services remain planned.',
    seo: { title: 'Steward: Outcome Recovery With Limited Authority', description: 'Steward compares alternatives when plans break, asks for one approval and verifies the result. An AI agent prototype designed and built by Vincent Leguide.' },
  },
  'notebook-from-the-valley': {
    pitch: 'My independent notes on the technology, people and infrastructure behind Silicon Valley.',
    brief: 'I started Notebook from the Valley to write down what I was seeing in California while it was still fresh. The publication covers companies, conferences and founders, but it keeps returning to what lies underneath: chips, energy, data centers and the physical side of intelligence.',
    role: 'Founder, writer and editor',
    distinctive: 'Notes on technology from someone who has worked close to the machines underneath.',
    overview: [
      'From a distance, Silicon Valley can look like a succession of launches and valuations. Living there showed me something slower and more interesting: engineers discussing cooling over coffee, founders changing their minds, and an industry discovering that intelligence needs electricity.',
      'Notebook from the Valley is where I wrote it down. It is an independent, first-person publication about artificial intelligence, infrastructure and the people building both. Some articles look closely at a company such as NVIDIA or Y Combinator. Others follow a visit, a ride in an autonomous car or an evening among founders.',
      'My years around data centers give the notebook its angle. Behind each announcement, I look for the machine, the energy and the decision that made it possible.',
    ],
    contribution: 'I founded the publication, chose its editorial line, and write and edit its articles. The notebook reflects my own observations; it does not speak for the companies or events it describes.',
    solution: [
      { title: 'Companies, seen up close', text: 'Profiles of organizations such as NVIDIA, Y Combinator and Andreessen Horowitz, and of what makes them work.' },
      { title: 'People and ideas', text: 'Portraits of figures who shape the field, including Fei-Fei Li and Sam Altman.' },
      { title: 'Scenes from the field', text: 'First-hand accounts of places and events, from Apple Park to a journey with Waymo.' },
      { title: 'The physical side of AI', text: 'Analysis of energy, hardware, data centers and the rise of physical AI.' },
    ],
    results: 'The publication is online in a new design, with articles dated from January 2026 onwards. I do not publish readership figures.',
    seo: { title: 'Notebook from the Valley: Notes on AI & Infrastructure', description: 'Notebook from the Valley is the independent publication founded by Vincent Leguide on Silicon Valley, artificial intelligence and the infrastructure underneath.' },
  },
  'wines-horizon': {
    pitch: 'A premium wine house online, from the vineyard photograph to the first quote.',
    brief: 'Wines Horizon selects family estates and presents them to buyers in France and abroad. I designed and developed a bilingual site that gives each estate its own place, with full-screen photography, an interactive map and detailed wine pages. Behind it, a private administration lets the team manage the catalogue and prepare quotes.',
    role: 'Visual identity, UX and full-stack development',
    distinctive: 'Visitors see the landscapes; the team runs the entire catalogue behind them.',
    overview: [
      'A wine is easier to understand once you have seen where it comes from. That idea guided the website of Wines Horizon, a French trading and export house working with family estates from Champagne to Corsica.',
      'I designed the experience around places before products. Full-screen landscapes open the visit, a map of France leads to the estates, and each profile introduces the people, the vineyard and the wines. Buyers can compare cuvées, build a selection and send a request, in French or in English.',
      'The second half of the project is invisible to visitors. I built the administration through which the team edits pages, estates, wines and photographs, keeps commercial conditions private and prepares draft quotes. The site had to feel like a wine house on one side and work like a professional tool on the other.',
    ],
    contribution: 'I worked on the visual identity, the user experience, the structure of the catalogue and the complete development, from the public site to the administration, its backups and its deployment. The estates, the wines and the commercial activity belong to Wines Horizon and its partners.',
    solution: [
      { title: 'A map of terroirs', text: 'Thirteen estates in five regions appear on an interactive map that zooms to each village.' },
      { title: 'Profiles with a story', text: 'Each estate has its own page, with its growers, landscapes, farming practices and wines.' },
      { title: 'A catalogue for professionals', text: 'Wines can be filtered by region, appellation, certification or style, then added to a selection.' },
      { title: 'Requests, not a shop', text: 'Visitors send a commercial request. Prices stay private and appear only in the internal draft quote.' },
      { title: 'An editor for the team', text: 'Pages are composed in French and English, previewed as drafts, then published, with a history that can be compared and restored.' },
    ],
    results: 'The site is online at its own address, wineshorizon.com. On December 27, 2026, its homepage listed 13 estates, 5 regions and 79 wines. No sales or traffic figures are presented here.',
    seo: { title: 'Wines Horizon: Premium Wine Discovery Website', description: 'How Vincent Leguide designed and developed Wines Horizon, a bilingual website for family wine estates, with an interactive map, a catalogue and a private administration.' },
  },
};

/** New entries stay publishable before anyone has written their story. */
export const storyOf = (p: { slug: string; hook: string; summary: string; category: string; name: string; next: string; decision: string }): Story => stories[p.slug] ?? {
  pitch: p.hook, brief: p.summary, role: 'Design and development', distinctive: p.category, overview: [p.summary], contribution: p.decision, solution: [], results: p.next, seo: { title: p.name, description: p.summary },
};
export const wordCount = (text: string) => text.trim().split(/\s+/).length;
