import { describe, expect, it, beforeEach, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import {
  EmojiPicker,
  computePopoverPosition,
  extractSingleEmoji,
  filterEmojiGroups
} from "./EmojiPicker";
import { IssueDataProvider } from "./useIssues";
import { ModalProvider } from "./useModals";
import { ListOfLists } from "./List";
import { createIssue, createSection } from "./sample-data";
import { STORAGE_KEYS, loadWorkspace } from "./storage";

describe("emoji catalog helpers", () => {
  it("filters curated groups by keyword", () => {
    const matches = filterEmojiGroups("agent");
    const emojis = matches.flatMap((group) =>
      group.emojis.map((entry) => entry.emoji)
    );
    expect(emojis).toEqual(expect.arrayContaining(["🤖", "🧠"]));
    expect(emojis).not.toContain("🔴");
  });

  it("extracts a single custom emoji and rejects plain text", () => {
    expect(extractSingleEmoji("🚀")).toBe("🚀");
    expect(extractSingleEmoji("  ⚠️  ")).toBe("⚠️");
    expect(extractSingleEmoji("abc")).toBeNull();
    expect(extractSingleEmoji("🚀🎉")).toBeNull();
    expect(extractSingleEmoji("")).toBeNull();
  });

  it("places the popover below without covering the trigger", () => {
    const anchor = { top: 100, bottom: 140, left: 40, width: 44, height: 40 };
    const metrics = {
      offsetTop: 0,
      offsetLeft: 0,
      width: 1280,
      height: 800
    };
    const position = computePopoverPosition(anchor, metrics);
    expect(position.placement).toBe("below");
    expect(position.top).toBeGreaterThanOrEqual(anchor.bottom);
    expect(position.top + position.maxHeight).toBeLessThanOrEqual(800);
  });

  it("places the popover above when there is little room below", () => {
    const anchor = { top: 720, bottom: 760, left: 40, width: 44, height: 40 };
    const metrics = {
      offsetTop: 0,
      offsetLeft: 0,
      width: 1280,
      height: 800
    };
    const position = computePopoverPosition(anchor, metrics);
    expect(position.placement).toBe("above");
    expect(position.top + position.maxHeight).toBeLessThanOrEqual(anchor.top);
    expect(position.top).toBeGreaterThanOrEqual(0);
  });

  it("prefers above when below would squeeze but above fits full height", () => {
    // Mirrors a mid-list section (~Clean up) on a 1280×800 desktop.
    const anchor = { top: 520, bottom: 548, left: 47, width: 44, height: 28 };
    const metrics = {
      offsetTop: 0,
      offsetLeft: 0,
      width: 1280,
      height: 800
    };
    const position = computePopoverPosition(anchor, metrics);
    expect(position.placement).toBe("above");
    expect(position.maxHeight).toBe(360);
    expect(position.top + position.maxHeight).toBeLessThanOrEqual(anchor.top);
  });

  it("keeps maxHeight viewport-based so filtered content can grow again", () => {
    const anchor = { top: 80, bottom: 120, left: 20, width: 44, height: 40 };
    const metrics = {
      offsetTop: 0,
      offsetLeft: 0,
      width: 393,
      height: 852
    };
    const position = computePopoverPosition(anchor, metrics);
    expect(position.maxHeight).toBeGreaterThanOrEqual(300);
    expect(position.width).toBeLessThanOrEqual(393 - 20);
    expect(position.left).toBeGreaterThanOrEqual(10);
    expect(position.left + position.width).toBeLessThanOrEqual(393 - 10);
  });
});

describe("EmojiPicker", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("opens on trigger click and closes via Escape", async () => {
    render(<EmojiPicker value="🔴" onChange={() => {}} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Change section emoji" })
    );
    expect(screen.getByTestId("emoji-picker-popover")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByLabelText("Search emoji")).toHaveFocus();
    });

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("emoji-picker-popover")).not.toBeInTheDocument();
  });

  it("closes when clicking outside the popover", () => {
    render(<EmojiPicker value="🔴" onChange={() => {}} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Change section emoji" })
    );
    expect(screen.getByTestId("emoji-picker-popover")).toBeInTheDocument();

    fireEvent.pointerDown(screen.getByTestId("emoji-picker-backdrop"));
    expect(screen.queryByTestId("emoji-picker-popover")).not.toBeInTheDocument();
  });

  it("selects a curated emoji and closes", () => {
    const onChange = vi.fn();
    render(<EmojiPicker value="🔴" onChange={onChange} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Change section emoji" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Use 🚀" }));

    expect(onChange).toHaveBeenCalledWith("🚀");
    expect(screen.queryByTestId("emoji-picker-popover")).not.toBeInTheDocument();
  });

  it("filters the grid and accepts a custom emoji", () => {
    const onChange = vi.fn();
    render(<EmojiPicker value="🔴" onChange={onChange} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Change section emoji" })
    );

    fireEvent.change(screen.getByLabelText("Search emoji"), {
      target: { value: "bug" }
    });

    const popover = screen.getByTestId("emoji-picker-popover");
    expect(within(popover).getByRole("button", { name: "Use 🐛" })).toBeInTheDocument();
    expect(
      within(popover).queryByRole("button", { name: "Use 🚀" })
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Custom emoji"), {
      target: { value: "🌈" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Use" }));

    expect(onChange).toHaveBeenCalledWith("🌈");
  });
});

function renderList(workspace) {
  return render(
    <IssueDataProvider initialState={workspace}>
      <ModalProvider>
        <ListOfLists />
      </ModalProvider>
    </IssueDataProvider>
  );
}

function workspaceWithSection(icon = "🔴") {
  const issue = createIssue({
    id: "issue-1",
    title: "CLA-123",
    order: 0,
    groups: [
      createSection({
        id: "section-a",
        title: "Do Next",
        icon,
        description: "- [ ] alpha"
      })
    ]
  });
  return {
    issues: [issue],
    activeIssueId: issue.id
  };
}

describe("section emoji picker persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("updates a section emoji and persists it to localStorage", () => {
    renderList(workspaceWithSection("🔴"));

    fireEvent.click(
      screen.getByRole("button", { name: "Change emoji for Do Next" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Use 🎯" }));

    expect(
      screen.getByRole("button", { name: "Change emoji for Do Next" })
    ).toHaveTextContent("🎯");

    // IssueDataProvider persists on state change (skips only the first mount write
    // of the bootstrap state, then writes every subsequent change).
    act(() => {
      // Flush any pending effects from the icon update.
    });

    const stored = loadWorkspace();
    expect(stored?.issues?.[0]?.groups?.[0]?.icon).toBe("🎯");
    expect(window.localStorage.getItem(STORAGE_KEYS.workspace)).toContain("🎯");
  });
});
