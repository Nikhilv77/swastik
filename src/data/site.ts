import sceneImages from './scene-images.json';

export const navigation = [
  { label: 'About', href: '#about' },
  { label: 'Why Swastik', href: '#why-swastik' },
  { label: 'Process', href: '#process' },
  { label: 'Projects', href: '#projects' },
  { label: 'Services', href: '#services' },
] as const;

export const services = [
  { title: 'Interior Fit-outs', image: '/images/service-fit-outs.webp', description: 'Flooring, wall and ceiling finishes, and final fixtures installed to the architect’s specifications.' },
  { title: 'Civil & Carpentry', image: '/images/service-civil.webp', description: 'Building work and site carpentry coordinated around the drawings and the sequence of trades.' },
  { title: 'MEP Coordination', image: '/images/service-mep.webp', description: 'Mechanical, electrical and plumbing layouts coordinated with ceilings, lighting and the interior finishes.' },
  { title: 'Custom Joinery', image: '/images/service-joinery.webp', description: 'Bespoke cabinetry and built-in furniture made to suit the space and its material palette.' },
] as const;

export const process = [
  { title: 'Understand', description: 'Vision, scope and constraints.', detail: 'Agree on the design intent, scope and site constraints.' },
  { title: 'Plan', description: 'Details, timelines and coordination.', detail: 'Set the build sequence, timelines and trade responsibilities.' },
  { title: 'Execute', description: 'On-site delivery with control.', detail: 'Coordinate trades and check details as they’re built.' },
  { title: 'Deliver', description: 'A considered final handover.', detail: 'Review the finishes and walk through the completed space.' },
] as const;

export const featuredProjectView = {
  title: 'Living Pavilion',
  alt: 'A glass-fronted living room with ivory sofas, walnut joinery and a reflecting pool.',
  photo: sceneImages.projects.at(-1)!,
};

export const projectViews = [
  { title: 'Reflecting Pool', file: 'pool', alt: 'A limestone-roofed pavilion and courtyard tree reflected in a still pool.' },
  { title: 'Garden Courtyard', file: 'garden', alt: 'A leafy courtyard tree framed by warm stone, planting and tall windows.' },
  { title: 'Stair Hall', file: 'stair-hall', alt: 'A straight limestone staircase between concrete and walnut walls.' },
  { title: 'Living Pavilion', file: 'pavilion', alt: 'An ivory sofa and timber table beneath a walnut ceiling overlooking the garden.' },
].map(({ title, file, alt }) => {
  const path = `/images/courtyard-${file}`;
  return {
    title,
    alt,
    preview: `${path}-640.webp`,
    photo: { webp: `${path}-1440.webp`, width: 1440, height: 960 },
  };
});
