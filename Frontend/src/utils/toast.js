import toast from "react-hot-toast";

export const toastOptions = {
  duration: 3500,
  className: "briefready-toast",
  style: {
    width: "100%",
    maxWidth: "min(420px, calc(100vw - 32px))",
    minHeight: "48px",
    padding: "12px 16px",
    background: "var(--briefready-toast-background)",
    color: "var(--briefready-toast-text)",
    border: "1px solid var(--briefready-toast-border)",
    borderRadius: "var(--radius-card)",
    boxShadow: "var(--briefready-toast-shadow)",
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: "14px",
    lineHeight: 1.45,
    gap: "10px",
  },
  success: {
    iconTheme: {
      primary: "#16a34a",
      secondary: "#ffffff",
    },
  },
  error: {
    iconTheme: {
      primary: "#dc2626",
      secondary: "#ffffff",
    },
  },
};

export const toastNotifications = {
  gmailConnected: () => toast.success("Gmail connected successfully!"),
  gmailConnectionFailed: () =>
    toast.error("Couldn't connect Gmail. Please try again."),
  emailsImported: (count) =>
    toast.success(
      count === 1
        ? "Email imported successfully!"
        : `${count} emails imported successfully!`,
    ),
  emailImportFailed: (multiple) =>
    toast.error(
      multiple
        ? "Some emails couldn't be imported. Please try again."
        : "Failed to import email. Please try again.",
    ),
  analysisCompleted: () =>
    toast.success("Project analysis completed successfully!"),
  analysisFailed: () =>
    toast.error("Couldn't analyse this email. Please try again."),
  clarificationEmailSent: () =>
    toast.success("Clarification email sent successfully!"),
  clarificationEmailFailed: () =>
    toast.error("Failed to send clarification email. Please try again."),
};
