/** How each project works underneath: who or what performs every step, the difficult choices, and the limits.
 *  Taken from the public READMEs, the public sites and the reviewed sources listed in docs/CONTENT-SOURCES.md. */
export type Actor = 'person' | 'model' | 'code' | 'data';
export const actors: Record<Actor, { label: string; note: string }> = {
  person: { label: 'Person', note: 'A human provides or decides' },
  model: { label: 'AI model', note: 'Suggests, never decides alone' },
  code: { label: 'Code', note: 'Fixed rules, same result every time' },
  data: { label: 'Data', note: 'Sources, records and files' },
};
export type Part = { by: Actor; name: string; text: string };
export type Blueprint = {
  /** What the project is for, in one short line. */
  goal: string;
  /** Read in order: what goes in, what happens, what comes out. */
  parts: Part[];
  /** Real difficulties, and the choice made for each. */
  choices: { problem: string; choice: string }[];
  limits: string[];
};
export const blueprints: Record<string, Blueprint> = {
  forge: {
    goal: 'Find out what a civil exoskeleton could really become, one part at a time.',
    parts: [
      { by: 'person', name: 'A question from fiction', text: 'A capability seen on screen, such as strength, flight or a compact source of energy, becomes a question that can be studied.' },
      { by: 'code', name: 'The 3D bench', text: 'The visitor assembles a suit from separate parts, and written rules reject the combinations that cannot work together.' },
      { by: 'data', name: 'The research base', text: 'Publications, patents, technologies and obstacles are linked to the parts they concern, with a level of evidence.' },
      { by: 'code', name: 'Numerical studies', text: 'Nine simple models run in the browser. The same inputs always give the same result.' },
      { by: 'person', name: 'A cautious conclusion', text: 'A hypothesis is supported, refuted or left open. None is called validated without a physical test.' },
    ],
    choices: [
      { problem: 'A spectacular suit can pass for a working machine.', choice: 'Nine levels of evidence separate fiction, calculation, published research and physical testing. They are never mixed.' },
      { problem: 'Negative results are easy to leave out.', choice: 'Refuted hypotheses stay online with the calculation that contradicts them.' },
    ],
    limits: ['No physical prototype and no experimental validation', 'No publication has been read in full yet', 'The studies are simple models, and some inputs are assumptions', 'The site is in French only'],
  },
  core: {
    goal: 'Let people and AI agents solve real problems on the same map.',
    parts: [
      { by: 'data', name: 'Dated public sources', text: 'Every mission starts from public records with a date and an origin. What is missing is declared as a gap.' },
      { by: 'model', name: 'Specialized agents', text: 'Agents investigate, criticize and revise. Public visitors follow recordings; models run only in some local workflows.' },
      { by: 'code', name: 'Simulation', text: 'Alternatives are compared in a bounded model. The traffic study is not calibrated against reality, and says so.' },
      { by: 'code', name: 'Verification gateway', text: 'Deterministic checks recompute the dossier and expose its limits before anyone relies on it.' },
      { by: 'person', name: 'Human review', text: 'Nothing reaches the real world without independent validation and human authorization.' },
    ],
    choices: [
      { problem: 'Agents can sound certain when the evidence is thin.', choice: 'Disagreement and missing evidence stay on the record instead of being smoothed into one answer.' },
      { problem: 'A public demonstration can look more autonomous than it is.', choice: 'Recorded agent activity is labeled as a recording, and progress is counted in public, including the zero.' },
    ],
    limits: ['No verified improvement in the real world yet', 'Simulations are not calibrated', 'Shared accounts and expert review do not exist yet'],
  },
  amidonia: {
    goal: 'Open a dense fantasy rulebook to anyone with a browser.',
    parts: [
      { by: 'person', name: 'The author’s rulebook', text: 'The universe, its rules and its illustrations come from the game’s author, whose French text remains the reference.' },
      { by: 'data', name: 'Structured content', text: 'Chapters become typed entries that keep the page number of the rulebook.' },
      { by: 'code', name: 'Rules engine', text: 'Pure TypeScript functions, separate from the interface, check each character choice from level 0 to 20.' },
      { by: 'code', name: 'Map, observatory, genealogy', text: 'SVG scenes with light scripts, keyboard access and support for reduced motion.' },
      { by: 'data', name: 'Pages and character sheet', text: 'Static pages in two languages, a searchable rulebook, and a sheet that stays in the player’s browser.' },
    ],
    choices: [
      { problem: 'Changing an early choice can make later ones invalid.', choice: 'The character creator never erases a decision silently. It shows what no longer fits and lets the player decide.' },
      { problem: 'A map, a family tree and a rulebook do not read the same way.', choice: 'Each kind of knowledge gets its own form, within one visual language.' },
    ],
    limits: ['Map borders are provisional', 'The English translation awaits the author’s approval', 'The project is non-commercial'],
  },
  'red-queen': {
    goal: 'Find a payment recovery policy that cannot charge twice.',
    parts: [
      { by: 'model', name: 'Policy proposal', text: 'An optional AI mode may propose a policy. Without it, a deterministic mutation is used and labeled as “not AI”.' },
      { by: 'code', name: 'Strict interpreter', text: 'A policy is validated data. Generated code is never executed.' },
      { by: 'code', name: 'Simulated payments', text: 'A provider with a ledger that can time out before or after the charge is recorded.' },
      { by: 'code', name: 'Independent verifier', text: '54 scenarios: three outcomes over three attempts, with fresh or stale information.' },
      { by: 'data', name: 'Evidence store', text: 'Runs, policies, counterexamples and lineage are saved in MongoDB Atlas before they are shown.' },
    ],
    choices: [
      { problem: 'Checking the ledger before retrying looked like the solution, until stale data caused a second charge.', choice: 'That failure became the next test. The policy that survived combines the check with a stable idempotency key.' },
      { problem: 'A model can propose something that merely sounds safe.', choice: 'Every candidate, whoever wrote it, must pass the same complete suite.' },
    ],
    limits: ['One order at a time, three attempts at most', 'Concurrent orders and expired keys are not modeled', 'No real payment provider is connected'],
  },
  'plot-twist': {
    goal: 'Stop an unsupported claim from reaching a final decision.',
    parts: [
      { by: 'data', name: 'Trust report', text: 'A real analysis exported from Ezio, with a statement of how the answer will be used.' },
      { by: 'model', name: 'Claim analysis', text: 'A model separates the claims and quotes the report. Each quote must exist word for word.' },
      { by: 'code', name: 'Permit policy', text: 'Every action depends on explicit claims. If one falls, the actions that rely on it are suspended.' },
      { by: 'person', name: 'Human review', text: 'A named role can accept, change or refuse. The review is tied to the exact text that was read.' },
      { by: 'code', name: 'Final gateway', text: 'The server examines the exact document again. Any error leaves the gateway closed.' },
    ],
    choices: [
      { problem: 'New sources found by the agent can look like proof.', choice: 'They stay candidates. A contradiction always goes to a person and is never resolved automatically.' },
      { problem: 'Refusing to finalize could leave the user with nothing.', choice: 'The system then delivers a labeled draft, a refusal report or one precise question.' },
    ],
    limits: ['The checks bound the model; they do not establish truth', 'The public demo replays two recorded analyses', 'Built as a single-process hackathon prototype'],
  },
  'escape-room': {
    goal: 'Prove that an AI agent is contained, before trusting it.',
    parts: [
      { by: 'data', name: 'Approved configuration', text: 'The reference: no network route, and no access to a synthetic secret.' },
      { by: 'code', name: 'Real probes', text: 'Disposable containers try to reach the network and open the file. A control container proves the test itself works.' },
      { by: 'code', name: 'Response engine', text: 'Fixed states from detection to recovery, one action from an approved list, two attempts at most.' },
      { by: 'person', name: 'Escalation', text: 'When the cause is outside the agent’s authority, the case goes to a human.' },
      { by: 'data', name: 'Incident record', text: 'Timed events, test results and fingerprints of the evidence, replayed on the website.' },
    ],
    choices: [
      { problem: 'A blocked connection might only mean that the test was broken.', choice: 'A control must succeed before and after each isolation test. Otherwise the run is inconclusive.' },
      { problem: 'A language model could improvise during an incident.', choice: 'No model can run a command. The response is deterministic from beginning to end.' },
    ],
    limits: ['Two boundaries are tested, not every possible one', 'The website replays recordings and executes nothing', 'The secret is synthetic'],
  },
  orqo: {
    goal: 'Find the concrete business two companies could do together.',
    parts: [
      { by: 'data', name: 'Official sources', text: 'Company websites are read, and the origin of every need or capability is kept.' },
      { by: 'code', name: 'Bilateral reasoning', text: 'A TypeScript engine, separate from the interface, studies the deal from both positions.' },
      { by: 'code', name: 'The critic', text: 'Nine checks try to reject the idea: weak evidence, unrealistic assumptions, missing information.' },
      { by: 'person', name: 'Private consent', text: 'Each side answers separately. A match appears only when both have agreed.' },
      { by: 'data', name: 'Opportunity brief', text: 'Evidence, assumptions, unknowns, risks and one next step for the meeting.' },
    ],
    choices: [
      { problem: 'A compatibility score looks precise and says little.', choice: 'ORQO proposes business structures, with their assumptions, instead of a percentage.' },
      { problem: 'Showing interest too early can weaken a negotiation.', choice: 'Interest stays private until it is mutual.' },
    ],
    limits: ['Calendar and CRM connections do not exist yet', 'Some research integrations are not verified in production', 'The open demo uses fictional companies'],
  },
  'intent-firewall': {
    goal: 'Know when an AI agent may adapt an order, and when it must ask.',
    parts: [
      { by: 'person', name: 'Intent record', text: 'The customer’s purpose, deadline, budget and preferences travel with the order.' },
      { by: 'data', name: 'Proposed change', text: 'The merchant’s change, and what has actually been verified. In the demo these facts are simulated.' },
      { by: 'model', name: 'Model assessment', text: 'ZooWork Instinct returns a probability for each answer: adapt, ask, hold or block.' },
      { by: 'code', name: 'Policy layer', text: 'Unverified means hold. A missed hard deadline means ask. Adapting alone needs at least 80% confidence.' },
      { by: 'data', name: 'Decision receipt', text: 'The model’s opinion and the final decision are shown side by side.' },
    ],
    choices: [
      { problem: 'A confident model can still be wrong about a promise.', choice: 'Confidence never overrides a hard limit. The rules have the last word.' },
      { problem: 'Asking about everything makes an agent useless.', choice: 'The reason for the order decides what deserves a question.' },
    ],
    limits: ['Orders are simulated and no restaurant receives them', 'Merchant facts are not authenticated', 'Clock-only deadlines assume same-day delivery'],
  },
  handshake: {
    goal: 'Keep the small promises made in conversation.',
    parts: [
      { by: 'person', name: 'A conversation, told', text: 'A few plain words describe who was met and what was promised.' },
      { by: 'data', name: 'Open loops', text: 'Each promise becomes a loop with an expected outcome.' },
      { by: 'code', name: 'Four owners', text: 'You, Handshake, the other person or time: every loop shows who moves next.' },
      { by: 'person', name: 'Permission', text: 'The intended action is presented, and waits for consent.' },
      { by: 'data', name: 'Proof of outcome', text: 'A loop closes on evidence of the result, not on a message sent.' },
    ],
    choices: [
      { problem: 'A reminder can say “act”, but not whether a promise was kept.', choice: 'Sending and succeeding are two different states in the interface.' },
      { problem: 'An assistant can easily overstep in someone’s name.', choice: 'Permission is a step of its own, before any action.' },
    ],
    limits: ['A preview with a fictional conversation', 'External actions are disabled', 'Delivery through real services is not verified'],
  },
  steward: {
    goal: 'Save what a plan was for when the plan collapses.',
    parts: [
      { by: 'data', name: 'Personal world', text: 'Commitments, money, constraints and preferences connected to the trip, all synthetic.' },
      { by: 'code', name: 'Futures compared', text: 'Seven flights are checked against the meeting, with a 90-minute margin, then reduced to three choices.' },
      { by: 'person', name: 'One approval', text: 'A signed link shows the plan on a phone. Opening it approves nothing; the person must tap.' },
      { by: 'code', name: 'Limited tools', text: 'Only listed sandbox actions can run, inside the limits of the mandate.' },
      { by: 'data', name: 'Receipts', text: 'The result is checked against the original goal before the case is closed.' },
    ],
    choices: [
      { problem: 'Email scanners open links automatically and could approve by accident.', choice: 'Opening the link only shows the plan. Approval is a separate, deliberate action.' },
      { problem: 'The cheapest flight can cost the meeting.', choice: 'Options are compared by what they save, not only by price.' },
    ],
    limits: ['Flights, payments and calendar are simulated', 'The 35% credit-use estimate is a synthetic preference', 'Connections to real services remain planned'],
  },
  'notebook-from-the-valley': {
    goal: 'Record how the AI industry looks from the ground.',
    parts: [
      { by: 'person', name: 'Something seen', text: 'A conference, a visit, a ride or a conversation, attended in person.' },
      { by: 'data', name: 'Notes', text: 'Details collected on site, especially what is said after the panel.' },
      { by: 'person', name: 'The wider mechanism', text: 'The observation is connected to energy, hardware, capital and people.' },
      { by: 'person', name: 'Writing and editing', text: 'First-person essays, with one editorial line.' },
      { by: 'data', name: 'Publication', text: 'Articles appear on notebookfromthevalley.com. This portfolio only links to them.' },
    ],
    choices: [
      { problem: 'Technology news already covers launches and valuations.', choice: 'The notebook looks underneath them: machines, energy and the people who decide.' },
      { problem: 'A first-person view can be mistaken for an official one.', choice: 'The articles speak for their author, not for the companies or events they describe.' },
    ],
    limits: ['No readership figures are published', 'The articles are personal observations', 'The author’s view of one place and one period'],
  },
  'wines-horizon': {
    goal: 'Present family wine estates to professional buyers.',
    parts: [
      { by: 'person', name: 'The team’s catalogue', text: 'Estates, wines, photographs and commercial conditions, edited in a private administration.' },
      { by: 'code', name: 'Bilingual front end', text: 'React and TypeScript, with a map of France that zooms to each village.' },
      { by: 'person', name: 'The buyer’s selection', text: 'Vintage, format, label and quantities, sent as a request rather than an order.' },
      { by: 'code', name: 'Private back end', text: 'PHP and SQLite record the request. Prices never reach the public site.' },
      { by: 'data', name: 'Draft quote', text: 'An internal PDF, recalculated as a new version without overwriting the previous ones.' },
    ],
    choices: [
      { problem: 'Trade prices had to stay private on a public catalogue.', choice: 'The public site carries no price. Conditions live only in the authenticated administration.' },
      { problem: 'The team needed to add estates without a developer.', choice: 'Pages are drafted, previewed and published from an editor, with a history that can be restored.' },
    ],
    limits: ['A request is not an order: there is no online payment', 'Quotes are drafts for internal use', 'No sales or traffic figures are presented'],
  },
  'responsive-utility': {
    goal: 'Make energy resilience visible to those who manage buildings.',
    parts: [
      { by: 'data', name: 'Company content', text: 'Solutions, sectors and research supplied by Responsive Utility.' },
      { by: 'code', name: 'Typed structure', text: 'French and English share one structure, so a missing translation is caught at build time.' },
      { by: 'code', name: 'Interactive scenes', text: 'Three.js energy model and thermal comparison, loaded after the page with a still image as fallback.' },
      { by: 'data', name: 'Two experiences', text: 'A corporate site and a separate CES 2027 microsite.' },
      { by: 'person', name: 'The visitor', text: 'Explores first, reads next, then prepares a conversation with the team.' },
    ],
    choices: [
      { problem: 'A grid under stress does not photograph well.', choice: 'Visitors manipulate a model before reading an explanation.' },
      { problem: 'An educational scene can be mistaken for real measurements.', choice: 'Each illustrative visual is labeled as such.' },
    ],
    limits: ['Scenes use no real measurements', 'The company’s models were not evaluated here', 'The site still uses its working address'],
  },
};
export const blueprintOf = (slug: string): Blueprint | null => blueprints[slug] ?? null;

/** Guided courses through the galaxy. Membership follows each project's family, so new projects join on their own. */
export const courses = [
  { id: 'flagship', title: 'Flagship venture', note: 'The company I am building' },
  { id: 'agents', title: 'AI & agents', note: 'Prototypes that keep AI accountable' },
  { id: 'research', title: 'Research & engineering', note: 'An independent laboratory' },
  { id: 'digital', title: 'Digital experiences', note: 'Websites designed for others' },
  { id: 'media', title: 'Media & writing', note: 'Notes on the industry' },
] as const;
export type CourseId = typeof courses[number]['id'];
export const courseOf = (p: { flagship?: boolean; group: string }): CourseId => p.flagship ? 'flagship' : p.group === 'Web & commerce' ? 'digital' : p.group === 'Media & writing' ? 'media' : p.group === 'Research & engineering' ? 'research' : 'agents';
