import { runProgram } from "../language";
import { Exercise, TestResult } from "./schema";

export const runExerciseTests = (exercise: Exercise, code: string): TestResult[] => {
  return exercise.tests.map((test) => {
    const result = runProgram(code, { input: test.input.join("\n") });
    if (!result.ok) {
      return {
        testId: test.id,
        passed: false,
        reasons: result.diagnostics.map((d) => `Line ${d.line}: ${d.message}`),
        actualOutputLines: [],
        expectedOutputLines: test.expectOutputLines,
        varAssertions: []
      };
    }

    const reasons: string[] = [];
    const outputPass = JSON.stringify(result.outputLines) === JSON.stringify(test.expectOutputLines);
    if (!outputPass) reasons.push("Output did not match expected lines");

    const varAssertions = test.expectVars.map((assertion) => {
      const actual = result.finalVariables[assertion.name];
      const passed = JSON.stringify(actual) === JSON.stringify(assertion.expected);
      if (!passed) reasons.push(`Variable ${assertion.name} expected ${JSON.stringify(assertion.expected)} got ${JSON.stringify(actual)}`);
      return { name: assertion.name, passed, expected: assertion.expected, actual };
    });

    return {
      testId: test.id,
      passed: outputPass && varAssertions.every((v) => v.passed),
      reasons,
      actualOutputLines: result.outputLines,
      expectedOutputLines: test.expectOutputLines,
      varAssertions
    };
  });
};
