/**
 * Issue section templates for notes.build.
 *
 * Templates only shape the initial `groups` (and optional `templateId`) on a
 * new issue. Persistence / import keep working for legacy issues that omit
 * `templateId` — sections alone are the source of truth on disk.
 */

export const TEMPLATE_IDS = {
  classic: "classic-dev",
  agentic: "agentic-build"
};

/** Classic developer workflow sections (v1 / Evernote-era checklist). */
export const CLASSIC_DEV_SECTIONS = [
  { title: "Do Next", icon: "🔴" },
  { title: "ToDo", icon: "🔴" },
  { title: "Clean up", icon: "⚠️" },
  { title: "Design Review Items", icon: "⚠️" },
  { title: "Done", icon: "✅" },
  { title: "TO PUT on the Pull Request", icon: "🔴" },
  { title: "Have PUT on the Pull Request", icon: "✅" },
  { title: "Future ideas (within the domain of this issue)", icon: "💡" },
  { title: "Related Notes", icon: "💡" },
  { title: "Unrelated Notes", icon: "💡" }
];

/** Agentic workflow: planning, decisions, agent handoffs, and comms. */
export const AGENTIC_BUILD_SECTIONS = [
  { title: "Goal & Context", icon: "🎯" },
  { title: "Key Decisions", icon: "🧠" },
  { title: "Open Questions", icon: "❓" },
  { title: "Agent Specs & Prompts", icon: "🤖" },
  { title: "Next Steps", icon: "🔴" },
  { title: "Shipped & Verified", icon: "✅" },
  { title: "Comms & Updates", icon: "📣" },
  { title: "Future Ideas", icon: "💡" }
];

/**
 * @typedef {{ id: string, label: string, description: string, icon: string, sections: Array<{ title: string, icon: string }> }} IssueTemplate
 */

/** @type {IssueTemplate[]} */
export const ISSUE_TEMPLATES = [
  {
    id: TEMPLATE_IDS.classic,
    label: "Classic Dev",
    description: "Do Next, ToDo, PR notes, and review checklists.",
    icon: "🛠️",
    sections: CLASSIC_DEV_SECTIONS
  },
  {
    id: TEMPLATE_IDS.agentic,
    label: "Agentic Build",
    description: "Goals, decisions, agent specs, and comms.",
    icon: "🤖",
    sections: AGENTIC_BUILD_SECTIONS
  }
];

export const DEFAULT_TEMPLATE_ID = TEMPLATE_IDS.classic;

/**
 * Look up a template by id. Unknown / missing ids fall back to Classic Dev
 * so older saved data and callers stay safe.
 */
export function getTemplate(templateId) {
  return (
    ISSUE_TEMPLATES.find((template) => template.id === templateId) ||
    ISSUE_TEMPLATES.find((template) => template.id === DEFAULT_TEMPLATE_ID)
  );
}

/**
 * Section suggestions for quick-add, based on the issue's template (or Classic
 * when the issue has no templateId — legacy workspaces).
 */
export function getSectionSuggestionsForIssue(issue) {
  const template = getTemplate(issue?.templateId);
  return template.sections.map((section) => ({ ...section }));
}

/**
 * Build fresh section group objects for a template (unique ids via createSection).
 * @param {string} templateId
 * @param {(partial: object) => object} createSection
 */
export function buildGroupsForTemplate(templateId, createSection) {
  const template = getTemplate(templateId);
  return template.sections.map((section) =>
    createSection({
      title: section.title,
      icon: section.icon
    })
  );
}
