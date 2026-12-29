export type ExerciseTest = {
  id: string;
  name: string;
  visible: boolean;
  input: string[];
  expectOutputLines: string[];
  expectVars: Array<{ name: string; expected: unknown }>;
};

export type Exercise = {
  id: string;
  title: string;
  prompt: string;
  starterCode: string;
  hints?: string[];
  tests: ExerciseTest[];
  settings?: {
    maxSteps?: number;
    allowInputPrompt?: boolean;
  };
};

export type ExerciseIndex = {
  version: number;
  exercises: Array<{
    id: string;
    title: string;
    file: string;
    difficulty: "easy" | "medium" | "hard";
    tags: string[];
  }>;
};

export type TestResult = {
  testId: string;
  passed: boolean;
  reasons: string[];
  actualOutputLines: string[];
  expectedOutputLines: string[];
  varAssertions: Array<{ name: string; passed: boolean; expected: unknown; actual: unknown }>;
};
