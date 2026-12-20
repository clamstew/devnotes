import { v4 as uuidv4 } from "uuid";

/** Canonical v1 developer section layout (title + icon). */
export const DEFAULT_SECTION_SUGGESTIONS = [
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

export function createSection({
  title,
  icon = "💡",
  description,
  id = uuidv4()
} = {}) {
  const section = { id, title, icon };
  if (description !== undefined) {
    section.description = description;
  }
  return section;
}

export function createIssue({
  title = "New Issue",
  summary = "Add some details about the issue ...",
  order = 0,
  groups = [],
  id = uuidv4()
} = {}) {
  return { id, title, order, summary, groups };
}

export function createSampleIssues() {
  return [
    createIssue({
      title: "CLA-123",
      order: 0,
      summary: "This is the issue about making the header blue",
      groups: [
        createSection({
          title: "Do Next",
          icon: "🔴",
          description: [
            "## Editable markdown",
            "",
            "Try the **Editor mode** switcher above — Inline Blocks, Live Markdown, or Classic.",
            "",
            "- [ ] Feel inline checklist editing on iPhone",
            "- [ ] Drag this item with the ⠿ handle",
            "- [x] Confirm headings stay heading-sized while editing",
            "",
            "A calm paragraph for eye-tracking across modes."
          ].join("\n")
        }),
        createSection({ title: "ToDo", icon: "🔴" }),
        createSection({ title: "Clean up", icon: "⚠️" }),
        createSection({ title: "Design Review Items", icon: "⚠️" }),
        createSection({ title: "Done", icon: "✅" }),
        createSection({ title: "TO PUT on the Pull Request", icon: "🔴" }),
        createSection({ title: "Have PUT on the Pull Request", icon: "✅" }),
        createSection({
          title: "Future ideas (within the domain of this issue)",
          icon: "💡"
        }),
        createSection({ title: "Related Notes", icon: "💡" }),
        createSection({ title: "Unrelated Notes", icon: "💡" })
      ]
    }),
    createIssue({
      title: "CLA-456",
      order: 1,
      summary: "This is the issue about making the header red again.",
      groups: []
    })
  ];
}

export function createSampleWorkspace() {
  const issues = createSampleIssues();
  return {
    issues,
    activeIssueId: issues[0]?.id ?? null
  };
}

/** @deprecated Prefer createSampleIssues() so IDs stay unique per session. */
export const activeIssues = createSampleIssues();
