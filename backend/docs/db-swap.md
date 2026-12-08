# Swapping the in-memory repositories for Prisma

Controllers and services depend on the async repository interfaces below. Replace each repository implementation with Prisma calls while preserving the returned model shapes. `src/config/db.js` is intentionally a placeholder and does not create a Prisma client.

## `src/repositories/users.repo.js`

| Repository function | Prisma replacement |
| --- | --- |
| `create(data)` | `prisma.user.create({ data })` |
| `findById(id)` | `prisma.user.findUnique({ where: { id } })` |
| `findByClerkId(clerkId)` | `prisma.user.findUnique({ where: { clerkId } })` |
| `findOrCreate(data)` | `prisma.user.upsert({ where: { clerkId: data.clerkId }, update: {}, create: data })` |
| `deleteById(id)` | `prisma.user.delete({ where: { id } })` |

## `src/repositories/projects.repo.js`

| Repository function | Prisma replacement |
| --- | --- |
| `create(data)` | `prisma.project.create({ data })` |
| `findById(id)` | `prisma.project.findUnique({ where: { id } })` |
| `listByUserId(userId, filters)` | `prisma.project.findMany({ where: { userId, status, title/clientName search }, skip, take, orderBy })` and a matching `prisma.project.count({ where })` |
| `update(id, data)` | `prisma.project.update({ where: { id }, data })` |
| `deleteById(id)` | `prisma.project.delete({ where: { id } })` |
| `listByUserIdAll(userId)` | `prisma.project.findMany({ where: { userId } })` |

## `src/repositories/sources.repo.js`

| Repository function | Prisma replacement |
| --- | --- |
| `create(data)` | `prisma.source.create({ data })`; use the unique `(projectId, gmailMessageId)` constraint with `findUnique`/`createMany({ skipDuplicates: true })` for Gmail imports |
| `findById(id)` | `prisma.source.findUnique({ where: { id } })` |
| `listByProjectId(projectId)` | `prisma.source.findMany({ where: { projectId }, orderBy: { createdAt: "asc" } })` |
| `findByProjectAndGmailId(projectId, gmailMessageId)` | `prisma.source.findUnique({ where: { projectId_gmailMessageId: { projectId, gmailMessageId } } })` |
| `deleteById(id)` | `prisma.source.delete({ where: { id } })` |
| `deleteByProjectId(projectId)` | `prisma.source.deleteMany({ where: { projectId } })` |

## `src/repositories/analysis.repo.js`

| Repository function | Prisma replacement |
| --- | --- |
| `create(data)` | `prisma.analysis.create({ data })` |
| `findById(id)` | `prisma.analysis.findUnique({ where: { id } })` |
| `listByProjectId(projectId)` | `prisma.analysis.findMany({ where: { projectId }, orderBy: { createdAt: "desc" } })` |
| `update(id, data)` | `prisma.analysis.update({ where: { id }, data })` |
| `createRequirement(data)` | `prisma.requirement.create({ data })` |
| `listRequirements(analysisId, type)` | `prisma.requirement.findMany({ where: { analysisId, ...(type && { type }) }, orderBy: { position: "asc" } })` |
| `findRequirementById(id)` | `prisma.requirement.findUnique({ where: { id } })` |
| `createQuestion(data)` | `prisma.question.create({ data })` |
| `listQuestions(analysisId)` | `prisma.question.findMany({ where: { analysisId }, orderBy: { position: "asc" } })` |
| `findQuestionById(id)` | `prisma.question.findUnique({ where: { id } })` |
| `updateQuestion(id, data)` | `prisma.question.update({ where: { id }, data })` |
| `deleteQuestion(id)` | `prisma.question.delete({ where: { id } })` |
| `deleteByProjectId(projectId)` | `prisma.analysis.deleteMany({ where: { projectId } })`, with database cascades for requirements and questions |
| `deleteChildrenByAnalysisId(analysisId)` | Transaction containing `prisma.question.deleteMany({ where: { analysisId } })` and `prisma.requirement.deleteMany({ where: { analysisId } })` |

## `src/repositories/briefs.repo.js`

| Repository function | Prisma replacement |
| --- | --- |
| `create(data)` | `prisma.brief.create({ data })`; enforce unique `projectId` in the schema and map unique violations to the service's conflict behavior |
| `findById(id)` | `prisma.brief.findUnique({ where: { id } })` |
| `findByProjectId(projectId)` | `prisma.brief.findUnique({ where: { projectId } })` |
| `update(id, data)` | `prisma.brief.update({ where: { id }, data })` |
| `createChecklistItem(data)` | `prisma.checklistItem.create({ data })` |
| `findChecklistItemById(id)` | `prisma.checklistItem.findUnique({ where: { id } })` |
| `listChecklistItems(briefId)` | `prisma.checklistItem.findMany({ where: { briefId }, orderBy: { position: "asc" } })` |
| `updateChecklistItem(id, data)` | `prisma.checklistItem.update({ where: { id }, data })` |
| `deleteChecklistItem(id)` | `prisma.checklistItem.delete({ where: { id } })` |
| `deleteById(id)` | `prisma.brief.delete({ where: { id } })`, cascading to checklist items |
| `deleteByProjectId(projectId)` | `prisma.brief.deleteMany({ where: { projectId } })`, cascading to checklist items |
