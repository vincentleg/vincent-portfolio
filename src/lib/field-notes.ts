/** Events Vincent has written about attending, or built something at. The role is always stated: attending is not speaking.
 *  Sources: articles on Notebook from the Valley and the project repositories; see docs/CONTENT-SOURCES.md, section V14. */
export type FieldNote = { event: string; where: string; role: 'Attendee' | 'Visitor' | 'Participant'; text: string; link?: { label: string; href: string } };
const wrote = { label: 'Read the article', href: 'https://notebookfromthevalley.com/what-nvidia-gtc-ces-google-i-o-and-dell-technologies-world-reveal-about-the-next-decade-of-computing/' };
export const fieldNotes: { title: string; note: string; items: FieldNote[] }[] = [
  { title: 'Watching the industry', note: 'Conferences and visits', items: [
    { event: 'NVIDIA GTC', where: 'San Jose', role: 'Attendee', text: 'Accelerated computing, and everything needed to power and cool it.', link: { label: 'Read about NVIDIA', href: 'https://notebookfromthevalley.com/nvidia-the-company-powering-the-ai-revolution/' } },
    { event: 'CES', where: 'Las Vegas', role: 'Attendee', text: 'Where infrastructure becomes products that people can hold.', link: wrote },
    { event: 'Google I/O', where: 'Mountain View', role: 'Attendee', text: 'How AI models reach developers and everyday software.' },
    { event: 'Dell Technologies World', where: 'Las Vegas', role: 'Attendee', text: 'AI seen from the enterprise side: servers, storage and deployment.' },
    { event: 'Apple Park', where: 'Cupertino', role: 'Visitor', text: 'A visit to a place built around one idea of design.', link: { label: 'Read about the visit', href: 'https://notebookfromthevalley.com/visiting-apple-park-where-vision-becomes-reality/' } },
  ] },
  { title: 'Building under pressure', note: 'Hackathons, and what came out of them', items: [
    { event: 'Decision-Grade AI hackathon', where: 'Stanford', role: 'Participant', text: 'A gateway that refuses to finalize unsupported AI claims.', link: { label: 'PLOT TWIST', href: '/work/plot-twist' } },
    { event: 'Harness Engineering hackathon', where: 'San Francisco Tech Week', role: 'Participant', text: 'A test bench that attacks payment recovery policies.', link: { label: 'RED QUEEN', href: '/work/red-queen' } },
    { event: 'Cyberdefense hackathon', where: 'San Francisco', role: 'Participant', text: 'A containment drill for AI agents, with real isolation tests.', link: { label: 'ESCAPE ROOM', href: '/work/escape-room' } },
    { event: 'AI commerce hackathon', where: 'San Francisco area', role: 'Participant', text: 'A way to decide when an ordering agent must ask first.', link: { label: 'Intent Firewall', href: '/work/intent-firewall' } },
  ] },
];
