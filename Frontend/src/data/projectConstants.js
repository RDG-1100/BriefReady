export const PROJECT_STATUSES = {
  ANALYSIS_PENDING: "analysis_pending",
  ANALYSED: "analysed",
};

export const PROJECT_FILTERS = [
  { label: "All", value: "All" },
  { label: "Analysis Pending", value: PROJECT_STATUSES.ANALYSIS_PENDING },
  { label: "Analysed Projects", value: PROJECT_STATUSES.ANALYSED },
];
