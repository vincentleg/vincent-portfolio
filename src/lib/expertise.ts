/** Expertise told through work actually done. No levels, no scores. */
export type Skill = { name: string; proof: string; href: string; label: string };
export const expertise: Skill[] = [
  { name: 'Immersion cooling, data centers and energy efficiency', proof: 'Contributed to cooling-tank concepts and their 2D and 3D representation, with projects on thermal management and heat recovery.', href: '/about#infrastructure', label: 'Chapter 01' },
  { name: 'AI hardware and edge computing', proof: 'Qualified requirements for AI servers, GPU systems, edge devices and on-premise platforms with American technology companies.', href: '/about#silicon-valley', label: 'Chapter 02' },
  { name: 'International business development', proof: 'Dedicated US representative of a French technology integrator, building a pipeline and partnerships from San Francisco.', href: '/about#silicon-valley', label: 'Chapter 02' },
  { name: 'Technology marketing', proof: 'Presented energy-efficient infrastructure to industrial audiences, combining technical visualization with market positioning.', href: '/about#infrastructure', label: 'Chapter 01' },
  { name: 'Human-AI collaboration', proof: 'Founder of CORE, and author of prototypes where agents propose, code verifies and people decide.', href: '/work/core', label: 'CORE' },
  { name: 'AI and digital product development', proof: 'Designed and built bilingual platforms, from an interactive fantasy universe to a wine catalogue with its private administration.', href: '/work', label: 'All projects' },
];
