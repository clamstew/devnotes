import { describe, expect, it } from "vitest";
import {
  AGENTIC_BUILD_SECTIONS,
  CLASSIC_DEV_SECTIONS,
  DEFAULT_TEMPLATE_ID,
  ISSUE_TEMPLATES,
  TEMPLATE_IDS,
  buildGroupsForTemplate,
  getSectionSuggestionsForIssue,
  getTemplate
} from "./templates";
import {
  createIssue,
  createIssueFromTemplate,
  createSection,
  DEFAULT_SECTION_SUGGESTIONS
} from "./sample-data";
import { isIssueShape } from "./storage";
import { reducer } from "./useIssues";

describe("issue templates", () => {
  it("exposes Classic Dev and Agentic Build with expected sections", () => {
    expect(ISSUE_TEMPLATES.map((template) => template.id)).toEqual([
      TEMPLATE_IDS.classic,
      TEMPLATE_IDS.agentic
    ]);

    expect(CLASSIC_DEV_SECTIONS.map((section) => section.title)).toEqual([
      "Do Next",
      "ToDo",
      "Clean up",
      "Design Review Items",
      "Done",
      "TO PUT on the Pull Request",
      "Have PUT on the Pull Request",
      "Future ideas (within the domain of this issue)",
      "Related Notes",
      "Unrelated Notes"
    ]);

    expect(AGENTIC_BUILD_SECTIONS.map((section) => `${section.icon} ${section.title}`)).toEqual([
      "🎯 Goal & Context",
      "🧠 Key Decisions",
      "❓ Open Questions",
      "🤖 Agent Specs & Prompts",
      "🔴 Next Steps",
      "✅ Shipped & Verified",
      "📣 Comms & Updates",
      "💡 Future Ideas"
    ]);

    expect(DEFAULT_SECTION_SUGGESTIONS).toEqual(CLASSIC_DEV_SECTIONS);
    expect(DEFAULT_TEMPLATE_ID).toBe(TEMPLATE_IDS.classic);
  });

  it("falls back to Classic Dev for unknown template ids", () => {
    expect(getTemplate("nope").id).toBe(TEMPLATE_IDS.classic);
    expect(getTemplate(undefined).id).toBe(TEMPLATE_IDS.classic);
  });

  it("builds unique section groups for a template", () => {
    const classic = buildGroupsForTemplate(TEMPLATE_IDS.classic, createSection);
    const agentic = buildGroupsForTemplate(TEMPLATE_IDS.agentic, createSection);

    expect(classic).toHaveLength(CLASSIC_DEV_SECTIONS.length);
    expect(agentic).toHaveLength(AGENTIC_BUILD_SECTIONS.length);
    expect(new Set(classic.map((section) => section.id)).size).toBe(
      classic.length
    );
    expect(agentic.map((section) => section.title)).toEqual(
      AGENTIC_BUILD_SECTIONS.map((section) => section.title)
    );
  });

  it("creates template issues that round-trip through storage shape checks", () => {
    const classic = createIssueFromTemplate(TEMPLATE_IDS.classic, {
      order: 0
    });
    const agentic = createIssueFromTemplate(TEMPLATE_IDS.agentic, {
      order: 1,
      title: "Agent run"
    });

    expect(classic.templateId).toBe(TEMPLATE_IDS.classic);
    expect(classic.groups.map((group) => group.title)).toEqual(
      CLASSIC_DEV_SECTIONS.map((section) => section.title)
    );
    expect(agentic.templateId).toBe(TEMPLATE_IDS.agentic);
    expect(agentic.groups[0]).toMatchObject({
      title: "Goal & Context",
      icon: "🎯"
    });

    expect(isIssueShape(classic)).toBe(true);
    expect(isIssueShape(agentic)).toBe(true);

    // Legacy issues without templateId remain valid.
    expect(
      isIssueShape(
        createIssue({
          title: "Legacy",
          order: 2,
          groups: []
        })
      )
    ).toBe(true);

    expect(
      isIssueShape({
        id: "bad",
        title: "Bad",
        order: 0,
        summary: "",
        groups: [],
        templateId: 123
      })
    ).toBe(false);
  });

  it("returns template-aware quick-add suggestions", () => {
    const agenticIssue = createIssueFromTemplate(TEMPLATE_IDS.agentic);
    agenticIssue.groups = agenticIssue.groups.slice(0, 2);

    const suggestions = getSectionSuggestionsForIssue(agenticIssue);
    expect(suggestions.map((section) => section.title)).toEqual(
      AGENTIC_BUILD_SECTIONS.map((section) => section.title)
    );

    const legacyIssue = createIssue({ title: "Old", order: 0, groups: [] });
    expect(getSectionSuggestionsForIssue(legacyIssue)).toEqual(
      CLASSIC_DEV_SECTIONS
    );
  });

  it("ADD_ISSUE seeds sections from the chosen template", () => {
    const state = {
      issues: [createIssue({ title: "A", order: 0, groups: [] })],
      activeIssueId: null
    };
    state.activeIssueId = state.issues[0].id;

    const classic = reducer(state, {
      type: "ADD_ISSUE",
      payload: { templateId: TEMPLATE_IDS.classic }
    });
    const classicIssue = classic.issues[classic.issues.length - 1];
    expect(classicIssue.templateId).toBe(TEMPLATE_IDS.classic);
    expect(classicIssue.groups).toHaveLength(CLASSIC_DEV_SECTIONS.length);
    expect(classic.activeIssueId).toBe(classicIssue.id);

    const agentic = reducer(classic, {
      type: "ADD_ISSUE",
      payload: { templateId: TEMPLATE_IDS.agentic }
    });
    const agenticIssue = agentic.issues[agentic.issues.length - 1];
    expect(agenticIssue.templateId).toBe(TEMPLATE_IDS.agentic);
    expect(agenticIssue.groups.map((group) => group.title)).toEqual(
      AGENTIC_BUILD_SECTIONS.map((section) => section.title)
    );

    const defaulted = reducer(agentic, { type: "ADD_ISSUE" });
    const defaultIssue = defaulted.issues[defaulted.issues.length - 1];
    expect(defaultIssue.templateId).toBe(TEMPLATE_IDS.classic);
  });
});
