import { describe, expect, it } from "vite-plus/test";

import {
  derivePendingUserInputMaxHeight,
  deriveQuestionTextMaxHeight,
} from "./pendingUserInputLayout";

describe("derivePendingUserInputMaxHeight", () => {
  it("uses the free room above the composer on a tall screen", () => {
    expect(
      derivePendingUserInputMaxHeight({
        windowHeight: 1024,
        keyboardHeight: 0,
        navigationHeaderHeight: 64,
        composerOverlapHeight: 80,
      }),
    ).toBe(868);
  });

  it("keeps the keyboard bound room on a phone with the keyboard open", () => {
    expect(
      derivePendingUserInputMaxHeight({
        windowHeight: 850,
        keyboardHeight: 336,
        navigationHeaderHeight: 56,
        composerOverlapHeight: 90,
      }),
    ).toBe(356);
  });

  it("clamps to the minimum when little room is left", () => {
    expect(
      derivePendingUserInputMaxHeight({
        windowHeight: 400,
        keyboardHeight: 300,
        navigationHeaderHeight: 50,
        composerOverlapHeight: 80,
      }),
    ).toBe(160);
  });
});

describe("deriveQuestionTextMaxHeight with a tall card", () => {
  it("gives a long question more than the squeezed strip when answers are tall", () => {
    expect(
      deriveQuestionTextMaxHeight({
        cardMaxHeight: 868,
        footerHeight: 70,
        answersHeight: 400,
        hasNext: true,
      }),
    ).toBe(298);
  });
});
