import { normalizedRiskLevel, riskTone } from "../format";

describe("riskTone", () => {
  it.each([
    ["low", "good"],
    ["medium", "warn"],
    ["high", "bad"],
  ] as const)("maps %s risk to %s", (riskLevel, expected) => {
    expect(riskTone(riskLevel)).toBe(expected);
  });

  it.each([undefined, null, "", "unknown", "unrecognized"])(
    "keeps missing or unrecognized risk neutral (%s)",
    (riskLevel) => {
      expect(riskTone(riskLevel)).toBe("neutral");
      expect(normalizedRiskLevel(riskLevel)).toBe("unknown");
    },
  );
});
