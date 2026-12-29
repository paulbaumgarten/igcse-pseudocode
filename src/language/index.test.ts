import { describe, expect, it } from "vitest";
import { compile, runProgram } from "./index";

describe("IGCSE language compile", () => {
  it("rejects lowercase keyword", () => {
    const result = compile("if TRUE THEN\nOUTPUT \"x\"\nENDIF");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.diagnostics[0].message).toContain("must be uppercase");
  });

  it("rejects undeclared variable", () => {
    const result = compile("OUTPUT X");
    expect(result.ok).toBe(false);
  });

  it("runs simple program", () => {
    const result = runProgram("DECLARE X : INTEGER\nX <- 2\nOUTPUT X", { input: "" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.outputLines).toEqual(["2"]);
  });
});
