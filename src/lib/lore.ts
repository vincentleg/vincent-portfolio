/** One line on arrival: why this world looks the way it does, and what the project behind it is for.
 *  The planets are a metaphor; every fact comes from the goal of the project in blueprints.ts. A project without a line simply shows none. */
const lines: Record<string, string> = {
  core: 'A living Earth, because the project is built on one: people and AI agents solving real problems on the same map.',
  amidonia: 'A world under mist, for a dense fantasy rulebook now open to anyone with a browser.',
  'red-queen': 'Two moons that never stop racing, for a search that keeps going: a payment recovery policy that cannot charge twice.',
  'plot-twist': 'A giant that turned over on its side, as a conclusion should when the evidence behind it does not hold.',
  'escape-room': 'A sealed world, because the question here is containment: proving it before trusting an AI agent.',
  orqo: 'Two worlds side by side, for two companies and the concrete business they could do together.',
  'intent-firewall': 'A world behind a selective shield, for a project about when an AI agent may adapt an order, and when it must ask.',
  handshake: 'Two rings that hold each other, for the small promises made in conversation.',
  steward: 'A giant that keeps every path in balance, for the moment a plan collapses and its purpose has to be saved.',
  'notebook-from-the-valley': 'A world of ink and paper, for a record of how the AI industry looks from the ground.',
  'wines-horizon': 'Terraced hills in the last light of day, for family wine estates and the professionals who buy from them.',
  forge: 'A world plated in red, gold and titanium, for a laboratory that asks what a suit from the cinema would take in reality.',
};
export const loreOf = (slug: string) => lines[slug] ?? null;
