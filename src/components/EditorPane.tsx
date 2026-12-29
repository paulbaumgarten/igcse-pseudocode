import { useEffect, useRef } from "react";
import * as monaco from "monaco-editor";
import { applyDiagnostics } from "../language/monaco/diagnostics";
import { IGCSE_LANGUAGE_ID, languageConfiguration } from "../language/monaco/language-config";
import { monarchLanguage } from "../language/monaco/tokenizer";
import { Diagnostic } from "../types/diagnostics";

type Props = {
  code: string;
  onCodeChange: (code: string) => void;
  diagnostics: Diagnostic[];
  highlightLine?: number;
  syntaxHighlighting: boolean;
};

let languageRegistered = false;

const ensureLanguage = (): void => {
  if (languageRegistered) return;
  monaco.languages.register({ id: IGCSE_LANGUAGE_ID });
  monaco.languages.setLanguageConfiguration(IGCSE_LANGUAGE_ID, languageConfiguration);
  monaco.languages.setMonarchTokensProvider(IGCSE_LANGUAGE_ID, monarchLanguage);
  languageRegistered = true;
};

export const EditorPane = ({ code, onCodeChange, diagnostics, highlightLine, syntaxHighlighting }: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const decorationIds = useRef<string[]>([]);

  useEffect(() => {
    ensureLanguage();

    if (!containerRef.current) return;

    const model = monaco.editor.createModel(code, syntaxHighlighting ? IGCSE_LANGUAGE_ID : "plaintext");
    const editor = monaco.editor.create(containerRef.current, {
      model,
      minimap: { enabled: false },
      fontSize: 15,
      lineNumbers: "on",
      automaticLayout: true,
      scrollBeyondLastLine: false
    });

    editor.onDidChangeModelContent(() => {
      onCodeChange(editor.getValue());
    });

    editorRef.current = editor;

    return () => {
      editor.dispose();
      model.dispose();
    };
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    const model = editor.getModel();
    if (!model) return;

    if (model.getValue() !== code) model.setValue(code);
  }, [code]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    const model = editor.getModel();
    if (!model) return;

    monaco.editor.setModelLanguage(model, syntaxHighlighting ? IGCSE_LANGUAGE_ID : "plaintext");
  }, [syntaxHighlighting]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const model = editor.getModel();
    if (!model) return;

    if (syntaxHighlighting) {
      applyDiagnostics(monaco, model, diagnostics);
    } else {
      monaco.editor.setModelMarkers(model, "igcse", []);
    }
  }, [diagnostics, syntaxHighlighting]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    decorationIds.current = editor.deltaDecorations(
      decorationIds.current,
      highlightLine
        ? [
            {
              range: new monaco.Range(highlightLine, 1, highlightLine, 1),
              options: {
                isWholeLine: true,
                className: "current-line-highlight"
              }
            }
          ]
        : []
    );

    if (highlightLine) {
      editor.revealLineInCenter(highlightLine);
    }
  }, [highlightLine]);

  return <div ref={containerRef} className="editor-container" />;
};
