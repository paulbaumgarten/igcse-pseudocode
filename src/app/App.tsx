import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { EditorPane } from "../components/EditorPane";
import { ExercisesMenu } from "../components/ExercisesMenu";
import { OutputPane } from "../components/OutputPane";
import { TestResultsPane } from "../components/TestResultsPane";
import { TopBar } from "../components/TopBar";
import { TracePane } from "../components/TracePane";
import { loadExercise, loadExerciseIndex } from "../exercises/loader";
import { loadExerciseProgress, saveExerciseProgress } from "../exercises/progress";
import { Exercise, ExerciseIndex, TestResult } from "../exercises/schema";
import { runExerciseTests } from "../exercises/runner";
import { compile, runProgram } from "../language";
import { buildShareUrl } from "../sharing/encode";
import { getSharePayloadFromUrl } from "../sharing/url-state";
import { createProject, getProject, listProjects, saveProject } from "../storage/projects";
import { loadSettings, saveSettings } from "../storage/settings";
import { Diagnostic } from "../types/diagnostics";
import { StepEvent } from "../types/trace";
import { downloadTextFile } from "../utils/download";

const DEFAULT_CODE = `DECLARE Name : STRING
Name <- "Student"
OUTPUT "Hello", Name`;

type PlaybackMode = "FULL" | "LINE_PER_SECOND" | "STEP";
type ActiveTab = "output" | "trace" | "tests";

export const App = () => {
  const settings = useMemo(() => loadSettings(), []);

  const [code, setCode] = useState(DEFAULT_CODE);
  const [input, setInput] = useState("");
  const [diagnostics, setDiagnostics] = useState<Diagnostic[]>([]);
  const [outputLines, setOutputLines] = useState<string[]>([]);
  const [steps, setSteps] = useState<StepEvent[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [syntaxHighlighting, setSyntaxHighlighting] = useState(settings.syntaxHighlighting);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>(settings.playbackMode);
  const [exerciseIndex, setExerciseIndex] = useState<ExerciseIndex | null>(null);
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>("output");
  const [projectId, setProjectId] = useState<string | null>(null);

  const playbackTimer = useRef<number | null>(null);

  useEffect(() => {
    saveSettings({ syntaxHighlighting, playbackMode });
  }, [syntaxHighlighting, playbackMode]);

  useEffect(() => {
    void loadExerciseIndex().then(setExerciseIndex).catch(() => undefined);

    const shared = getSharePayloadFromUrl();
    if (shared?.code) {
      const shouldLoad = window.confirm("A shared solution was found in this link. Load it into the editor?");
      if (shouldLoad) {
        setCode(shared.code);
      }
    }
  }, []);

  useEffect(() => {
    const compiled = compile(code);
    setDiagnostics(compiled.ok ? [] : compiled.diagnostics);
  }, [code]);

  useEffect(() => {
    return () => {
      if (playbackTimer.current) window.clearInterval(playbackTimer.current);
    };
  }, []);

  const stopPlaybackTimer = (): void => {
    if (playbackTimer.current) {
      window.clearInterval(playbackTimer.current);
      playbackTimer.current = null;
    }
  };

  const runTestsIfExercise = (sourceCode: string): void => {
    if (!activeExercise) {
      setTestResults([]);
      return;
    }

    const results = runExerciseTests(activeExercise, sourceCode);
    setTestResults(results);
    const completed = results.every((r) => r.passed);
    void saveExerciseProgress(activeExercise.id, sourceCode, completed);
  };

  const playSteps = (allSteps: StepEvent[], mode: PlaybackMode): void => {
    stopPlaybackTimer();
    setSteps(allSteps);
    setCurrentStepIndex(allSteps.length ? 0 : -1);

    if (mode === "FULL") {
      setCurrentStepIndex(allSteps.length - 1);
      return;
    }

    if (mode === "LINE_PER_SECOND") {
      let idx = 0;
      playbackTimer.current = window.setInterval(() => {
        idx += 1;
        if (idx >= allSteps.length) {
          stopPlaybackTimer();
          setCurrentStepIndex(allSteps.length - 1);
          return;
        }
        setCurrentStepIndex(idx);
      }, 1000);
      return;
    }

    // STEP mode: do not auto-advance
  };

  const handleRun = (): void => {
    stopPlaybackTimer();
    const result = runProgram(code, input);
    if (!result.ok) {
      setDiagnostics(result.diagnostics);
      setOutputLines([]);
      setSteps([]);
      setCurrentStepIndex(-1);
      runTestsIfExercise(code);
      return;
    }

    setDiagnostics([]);
    setOutputLines(result.outputLines);
    playSteps(result.steps, playbackMode);
    runTestsIfExercise(code);
  };

  const handleStep = (): void => {
    if (steps.length === 0 || currentStepIndex >= steps.length - 1) {
      // if no run yet or finished, run first in step mode
      const result = runProgram(code, input);
      if (!result.ok) {
        setDiagnostics(result.diagnostics);
        return;
      }
      setDiagnostics([]);
      setOutputLines(result.outputLines);
      setSteps(result.steps);
      setCurrentStepIndex(result.steps.length ? 0 : -1);
      runTestsIfExercise(code);
      return;
    }

    setCurrentStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
  };

  const handleNew = (): void => {
    stopPlaybackTimer();
    setCode(DEFAULT_CODE);
    setInput("");
    setOutputLines([]);
    setSteps([]);
    setCurrentStepIndex(-1);
    setTestResults([]);
    setActiveExercise(null);
  };

  const handleDownload = (): void => {
    const payload = {
      version: 1,
      code,
      input,
      exerciseId: activeExercise?.id
    };
    downloadTextFile("igcse-project.json", JSON.stringify(payload, null, 2));
  };

  const handleSaveBrowser = async (): Promise<void> => {
    if (!projectId) {
      const created = await createProject(activeExercise?.title ?? "Untitled Project", code, input, activeExercise?.id);
      setProjectId(created.id);
      window.alert("Saved to browser.");
      return;
    }

    const existing = await getProject(projectId);
    if (!existing) {
      const created = await createProject(activeExercise?.title ?? "Untitled Project", code, input, activeExercise?.id);
      setProjectId(created.id);
      window.alert("Saved to browser.");
      return;
    }

    await saveProject({
      ...existing,
      code,
      input,
      exerciseId: activeExercise?.id
    });
    window.alert("Saved to browser.");
  };

  const handleOpenBrowser = async (): Promise<void> => {
    const projects = await listProjects();
    if (!projects.length) {
      window.alert("No browser-saved projects found yet.");
      return;
    }

    const lines = projects
      .slice()
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((p, i) => `${i + 1}. ${p.name} (${new Date(p.updatedAt).toLocaleString()})`)
      .join("\n");

    const choiceRaw = window.prompt(`Choose project number to open:\n\n${lines}`);
    if (!choiceRaw) return;
    const index = Number(choiceRaw) - 1;
    if (!Number.isInteger(index) || index < 0 || index >= projects.length) {
      window.alert("Invalid project number.");
      return;
    }

    const chosen = projects.sort((a, b) => b.updatedAt - a.updatedAt)[index];
    setProjectId(chosen.id);
    setCode(chosen.code);
    setInput(chosen.input);
    setOutputLines([]);
    setSteps([]);
    setCurrentStepIndex(-1);

    if (chosen.exerciseId && exerciseIndex) {
      const record = exerciseIndex.exercises.find((e) => e.id === chosen.exerciseId);
      if (record) {
        const exercise = await loadExercise(record.file);
        setActiveExercise(exercise);
      }
    } else {
      setActiveExercise(null);
      setTestResults([]);
    }
  };

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    try {
      const parsed = JSON.parse(text) as { code?: string; input?: string; exerciseId?: string };
      if (parsed.code) setCode(parsed.code);
      if (typeof parsed.input === "string") setInput(parsed.input);
      if (parsed.exerciseId && exerciseIndex) {
        const record = exerciseIndex.exercises.find((e) => e.id === parsed.exerciseId);
        if (record) {
          const exercise = await loadExercise(record.file);
          setActiveExercise(exercise);
        }
      }
    } catch {
      // fallback: treat as raw code
      setCode(text);
    }

    event.target.value = "";
  };

  const handleShare = (): void => {
    const url = buildShareUrl({
      v: 1,
      exerciseId: activeExercise?.id,
      title: activeExercise?.title,
      code
    });

    if (url.length > 7000) {
      window.alert("Share link is very long and may not work everywhere. Try shortening your code.");
      return;
    }

    void navigator.clipboard.writeText(url);
    window.alert("Share link copied to clipboard.");
  };

  const handleSelectExercise = async (file: string): Promise<void> => {
    const exercise = await loadExercise(file);
    const progress = await loadExerciseProgress(exercise.id);
    setActiveExercise(exercise);
    setCode(progress?.code ?? exercise.starterCode);
    setInput("");
    setOutputLines([]);
    setSteps([]);
    setCurrentStepIndex(-1);
    setTestResults([]);
  };

  const displayedSteps = currentStepIndex >= 0 ? steps.slice(0, currentStepIndex + 1) : [];
  const highlightLine = currentStepIndex >= 0 ? steps[currentStepIndex]?.line : undefined;

  return (
    <div className="app-root">
      <TopBar
        syntaxHighlighting={syntaxHighlighting}
        onToggleSyntax={() => setSyntaxHighlighting((v) => !v)}
        playbackMode={playbackMode}
        onPlaybackChange={(mode) => setPlaybackMode(mode)}
        onRun={handleRun}
        onStep={handleStep}
        onNew={handleNew}
        onSaveBrowser={() => {
          void handleSaveBrowser();
        }}
        onOpenBrowser={() => {
          void handleOpenBrowser();
        }}
        onDownload={handleDownload}
        onUpload={(e) => {
          void handleUpload(e);
        }}
        onShare={handleShare}
      />

      <main className="main-grid">
        <ExercisesMenu index={exerciseIndex} onSelect={(file) => void handleSelectExercise(file)} />

        <section className="editor-pane-wrap">
          {activeExercise ? (
            <div className="exercise-banner">
              <strong>{activeExercise.title}</strong>
              <p>{activeExercise.prompt}</p>
            </div>
          ) : null}

          <EditorPane
            code={code}
            onCodeChange={setCode}
            diagnostics={diagnostics}
            highlightLine={highlightLine}
            syntaxHighlighting={syntaxHighlighting}
          />

          <div className="input-block">
            <label htmlFor="program-input">Input (one line per INPUT):</label>
            <textarea
              id="program-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={4}
              placeholder="Type input lines here"
            />
          </div>
        </section>

        <section className="right-pane">
          <nav className="tabs">
            <button className={activeTab === "output" ? "active" : ""} onClick={() => setActiveTab("output")}>
              Output
            </button>
            <button className={activeTab === "trace" ? "active" : ""} onClick={() => setActiveTab("trace")}>
              Trace
            </button>
            <button className={activeTab === "tests" ? "active" : ""} onClick={() => setActiveTab("tests")}>
              Tests
            </button>
          </nav>

          {activeTab === "output" ? <OutputPane lines={outputLines} /> : null}
          {activeTab === "trace" ? <TracePane steps={displayedSteps} currentStepIndex={displayedSteps.length - 1} /> : null}
          {activeTab === "tests" ? <TestResultsPane results={testResults} /> : null}

          {diagnostics.length > 0 ? (
            <section className="pane diagnostics-pane">
              <h3>Errors</h3>
              <ul>
                {diagnostics.map((d, i) => (
                  <li key={`${d.line}-${d.column}-${i}`}>
                    Line {d.line}: {d.message}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </section>
      </main>
    </div>
  );
};
