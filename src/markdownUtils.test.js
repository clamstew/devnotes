import { describe, expect, it } from "vitest";
import { toggleTaskCheckbox } from "./markdownUtils";

describe("toggleTaskCheckbox", () => {
  it("toggles the targeted GFM task item", () => {
    const source = "- [ ] one\n- [x] two\n- [ ] three";
    expect(toggleTaskCheckbox(source, 1)).toBe(
      "- [ ] one\n- [ ] two\n- [ ] three"
    );
    expect(toggleTaskCheckbox(source, 0)).toBe(
      "- [x] one\n- [x] two\n- [ ] three"
    );
  });
});
