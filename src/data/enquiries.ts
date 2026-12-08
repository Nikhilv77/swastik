export const roles = ['Architect', 'Interior designer', 'Homeowner', 'Other'] as const;
export const projectTypes = ['Residential', 'Commercial', 'Hospitality', 'Other'] as const;
export const projectStages = ['Early design', 'Drawings in progress', 'Ready for quotation', 'Work underway'] as const;

export const briefFields = [
  ['name', 'Name'], ['role', 'Role'], ['email', 'Email'], ['studio', 'Studio'], ['phone', 'Phone'],
  ['type', 'Project type'], ['location', 'Location'], ['stage', 'Project stage'],
] as const;
