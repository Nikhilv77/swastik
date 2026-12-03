export const navigation = [
  { label: 'About', href: '#about' },
  { label: 'Why Swastik', href: '#why-swastik' },
  { label: 'Services', href: '#services' },
  { label: 'Process', href: '#process' },
  { label: 'Projects', href: '#projects' },
] as const;

export const services = [
  { title: 'Interior Fit-outs', lines: ['Interior', 'Fit-outs'], description: 'Interior finishes, fixtures and the details that bring a space together.' },
  { title: 'Civil & Carpentry', lines: ['Civil &', 'Carpentry'], description: 'Coordinated building work and carefully executed carpentry.' },
  { title: 'MEP Coordination', lines: ['MEP', 'Coordination'], description: 'Mechanical, electrical and plumbing services coordinated with the design.' },
  { title: 'Custom Joinery', lines: ['Custom', 'Joinery'], description: 'Bespoke cabinetry and joinery shaped around the drawings and material palette.' },
] as const;

export const process = [
  { title: 'Understand', description: 'Vision, scope and constraints.' },
  { title: 'Plan', description: 'Details, timelines and coordination.' },
  { title: 'Execute', description: 'On-site delivery with control.' },
  { title: 'Deliver', description: 'A considered final handover.' },
] as const;
