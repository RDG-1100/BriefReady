export const PROJECT_STATUSES = {
  NOT_ANALYSED: "Not Analysed",
  NEEDS_CLARIFICATION: "Needs Clarification",
  AWAITING_CLIENT: "Awaiting Client",
  READY_FOR_BRIEF: "Ready for Brief",
};

export const PROJECT_FILTERS = [
  { label: "All", value: "All" },
  { label: "Not Analyzed", value: PROJECT_STATUSES.NOT_ANALYSED },
  { label: "Ready for Brief", value: PROJECT_STATUSES.READY_FOR_BRIEF },
];
