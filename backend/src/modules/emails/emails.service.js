import { analysisRepository } from "../../repositories/analysis.repo.js";
import { projectsRepository } from "../../repositories/projects.repo.js";
import { sourcesRepository } from "../../repositories/sources.repo.js";
import { usersRepository } from "../../repositories/users.repo.js";
import { ApiError } from "../../utils/ApiError.js";
import { assertOwner } from "../../utils/ownership.js";
import { aiService } from "../analysis/ai.service.js";
import { sendMessage } from "../gmail/gmail.service.js";

function extractValidEmail(sender) {
  if (typeof sender !== "string") return "";

  const trimmedSender = sender.trim();
  const bracketedAddress = trimmedSender.match(/<([^<>]+)>/);
  const candidate = (bracketedAddress?.[1] ?? trimmedSender).trim();

  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(candidate)
    ? candidate
    : "";
}

function getClientRecipient(sources, ownerEmail) {
  const ownerAddress = extractValidEmail(ownerEmail).toLowerCase();
  const orderedSources = [
    ...sources.filter((source) => source.type === "GMAIL"),
    ...sources.filter((source) => source.type !== "GMAIL"),
  ];

  for (const source of orderedSources) {
    const email = extractValidEmail(source.sender);
    if (email && email.toLowerCase() !== ownerAddress) return email;
  }

  return "";
}

function getClarificationItems(requirements, questions) {
  const requirementsWithClosedQuestions = new Set(
    questions
      .filter(
        (question) =>
          question.status === "ASKED" || question.status === "ANSWERED",
      )
      .map((question) => question.requirementId)
      .filter(Boolean),
  );
  const unresolvedRequirements = requirements.filter(
    (requirement) =>
      (requirement.type === "UNCLEAR" || requirement.type === "MISSING") &&
      !requirementsWithClosedQuestions.has(requirement.id),
  );
  const pendingQuestions = questions.filter(
    (question) => question.status === "PENDING",
  );
  const pendingRequirementIds = new Set(
    pendingQuestions.map((question) => question.requirementId).filter(Boolean),
  );
  const unresolvedCount =
    pendingQuestions.length +
    unresolvedRequirements.filter(
      (requirement) => !pendingRequirementIds.has(requirement.id),
    ).length;

  return { unresolvedRequirements, pendingQuestions, unresolvedCount };
}

export async function generateProjectClarificationEmail(projectId, userId) {
  const project = await projectsRepository.findById(projectId);
  assertOwner(project, userId);

  const analyses = await analysisRepository.listByProjectId(projectId);
  const analysis = analyses[0];
  if (!analysis || analysis.status !== "DONE") {
    throw new ApiError(
      409,
      "A completed analysis is required to draft a clarification email",
    );
  }

  const [requirements, questions, sources, owner] = await Promise.all([
    analysisRepository.listRequirements(analysis.id),
    analysisRepository.listQuestions(analysis.id),
    sourcesRepository.listByProjectId(projectId),
    usersRepository.findById(userId),
  ]);
  const to = getClientRecipient(sources, owner?.email);
  const { unresolvedRequirements, pendingQuestions, unresolvedCount } =
    getClarificationItems(requirements, questions);

  if (unresolvedCount === 0) {
    return {
      to,
      subject: "",
      body: "",
      canSend: Boolean(to),
      unresolvedCount: 0,
      needsClarification: false,
      message: "No new clarification email is needed.",
    };
  }

  const unresolvedRequirementIds = new Set(
    unresolvedRequirements.map((requirement) => requirement.id),
  );
  const generationRequirements = requirements
    .filter(
      (requirement) =>
        requirement.type === "CONFIRMED" ||
        unresolvedRequirementIds.has(requirement.id),
    )
    .map(({ id, type, text, reason }) => ({ id, type, text, reason }));
  const generationQuestions = pendingQuestions.map(
    ({ id, requirementId, text }) => ({
      id,
      requirementId,
      text,
      status: "PENDING",
    }),
  );

  const { subject, body } = await aiService.generateClarificationEmail({
    project,
    analysis,
    requirements: generationRequirements,
    questions: generationQuestions,
  });

  return {
    to,
    subject,
    body,
    canSend: Boolean(to),
    unresolvedCount,
    needsClarification: true,
    ...(!to && {
      message: "No valid client email was found in the project sources. Add a recipient before sending.",
    }),
  };
}

export async function sendProjectClarificationEmail(
  projectId,
  userId,
  clerkId,
  { to, subject, body },
) {
  const project = await projectsRepository.findById(projectId);
  assertOwner(project, userId);

  return sendMessage(clerkId, { to, subject, body });
}
