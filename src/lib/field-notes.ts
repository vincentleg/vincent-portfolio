/** Events, visits and hackathons. The role is always stated: exhibiting, speaking, attending, visiting and judging are different things.
 *  Only presence stated in the first person, with a consistent date, is listed. Judging has its own section (profile.ts).
 *  Sources: articles on Notebook from the Valley and the project repositories; see docs/CONTENT-SOURCES.md, sections V14 and V16. */
export type FieldNote = { event: string; where: string; role: 'Exhibitor' | 'Speaker' | 'Sponsor representative' | 'Attendee' | 'Visitor' | 'Participant'; text: string; link?: { label: string; href: string } };
const article = (slug: string, label = 'Read the article') => ({ label, href: `https://notebookfromthevalley.com/${slug}/` });
export const fieldNotes: { title: string; note: string; items: FieldNote[] }[] = [
  { title: 'Presenting and listening', note: 'Conferences, talks and visits', items: [
    { event: 'CES 2026', where: 'Las Vegas, January 2026', role: 'Exhibitor', text: 'Presenting computing and AI infrastructure as part of my job. My role as a judge came later, and was separate from it.', link: article('from-ces-exhibitor-to-innovation-judge') },
    { event: 'AI Talks', where: 'Palo Alto, October 2025', role: 'Speaker', text: 'Edge AI, explained from the camera on a factory line back to the machine beside it and the heat it gives off.', link: article('speaking-about-edge-ai-in-america') },
    { event: 'AI Talks', where: 'San Francisco, September 2025', role: 'Sponsor representative', text: 'A table in the room, and one minute on stage.' },
    { event: 'NVIDIA GTC', where: 'San Jose, March 2026', role: 'Attendee', text: 'Accelerated computing, and everything needed to power and cool it.' },
    { event: 'HumanX', where: 'San Francisco, April 2026', role: 'Attendee', text: 'Four days among the people who sell AI, buy it and finance it.', link: article('humanx-walking-through-the-ai-economy') },
    { event: 'Cerebras Supernova', where: 'August 2026', role: 'Attendee', text: 'The unveiling of a new machine, and why the speed of an answer comes down to memory and power.', link: article('cerebras-supernova-the-race-to-make-ai-think-faster') },
  ] },
  { title: 'Building under pressure', note: 'Four of about thirty hackathons, and what came out of them', items: [
    { event: 'Decision-Grade AI hackathon', where: 'Stanford', role: 'Participant', text: 'A gateway that refuses to finalize unsupported AI claims.', link: { label: 'PLOT TWIST', href: '/work/plot-twist' } },
    { event: 'Harness Engineering hackathon', where: 'San Francisco Tech Week', role: 'Participant', text: 'A test bench that attacks payment recovery policies.', link: { label: 'RED QUEEN', href: '/work/red-queen' } },
    { event: 'Cyberdefense hackathon', where: 'San Francisco', role: 'Participant', text: 'A containment drill for AI agents, with real isolation tests.', link: { label: 'ESCAPE ROOM', href: '/work/escape-room' } },
    { event: 'AI Commerce Gallery hackathon', where: 'San Francisco, October 2026', role: 'Participant', text: 'A way to decide when an ordering agent must ask first.', link: { label: 'Intent Firewall', href: '/work/intent-firewall' } },
  ] },
];
