import type * as monaco from "monaco-editor";

export const IGCSE_LANGUAGE_ID = "igcse-0478";

export const languageConfiguration: monaco.languages.LanguageConfiguration = {
  comments: {
    lineComment: "//"
  },
  brackets: [
    ["(", ")"],
    ["[", "]"]
  ],
  autoClosingPairs: [
    { open: "(", close: ")" },
    { open: "[", close: "]" },
    { open: '"', close: '"' },
    { open: "'", close: "'" }
  ]
};
