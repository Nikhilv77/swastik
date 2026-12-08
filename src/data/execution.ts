export const serviceScopes = [
  {
    title: 'Residential interiors',
    scope: 'Coordinate fit-outs from civil preparation through finishes, fixtures and joinery.',
    inputs: 'Share the floor plans, finish schedule and joinery details for quotation.',
  },
  {
    title: 'Villas and bungalows',
    scope: 'Plan the agreed civil work, services and interior fit-out around the site conditions, drawings and approvals.',
    inputs: 'Share the architectural drawings, site location, current stage and expected programme.',
  },
  {
    title: 'Civil and finishing works',
    scope: 'Coordinate agreed civil alterations, carpentry, flooring, wall finishes and ceiling works.',
    inputs: 'Share marked-up drawings, existing site conditions and the specified materials.',
  },
  {
    title: 'Site execution coordination',
    scope: 'Sequence trades, review service interfaces and raise drawing queries with the design team.',
    inputs: 'Share the list of appointed trades, service drawings and milestone dates.',
  },
] as const;

export const executionPhases = [
  {
    title: 'Review the project',
    firstStage: 1,
    stages: [
      { title: 'Briefing', detail: 'Agree the project goals, initial scope and points of contact.' },
      { title: 'Drawing review', detail: 'Review the latest drawings and specifications. Bring open questions to the design team.' },
      { title: 'Site verification', detail: 'Check dimensions, access and site conditions. Flag any differences with the drawings before pricing.' },
    ],
  },
  {
    title: 'Agree the plan',
    firstStage: 4,
    stages: [
      { title: 'Scope and quotation', detail: 'Set out inclusions, exclusions, trade responsibilities, estimated dates and payment milestones.' },
      { title: 'Approvals and mobilisation', detail: 'Confirm approved drawings and finishes, then arrange trades, materials and site access.' },
    ],
  },
  {
    title: 'Build and hand over',
    firstStage: 6,
    stages: [
      { title: 'Execution and reporting', detail: 'Build to approved drawings. Share weekly updates and document how approved changes affect cost or timing.' },
      { title: 'Handover', detail: 'Walk through the work, agree the snag list and share project records and product information.' },
    ],
  },
] as const;
