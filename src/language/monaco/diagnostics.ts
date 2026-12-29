import type * as monaco from "monaco-editor";
import { Diagnostic } from "../../types/diagnostics";

export const applyDiagnostics = (
  monacoInstance: typeof monaco,
  model: monaco.editor.ITextModel,
  diagnostics: Diagnostic[]
): void => {
  monacoInstance.editor.setModelMarkers(
    model,
    "igcse",
    diagnostics.map((d) => ({
      startLineNumber: d.line,
      startColumn: d.column,
      endLineNumber: d.line,
      endColumn: d.column + 1,
      message: d.message,
      severity: monacoInstance.MarkerSeverity.Error
    }))
  );
};
