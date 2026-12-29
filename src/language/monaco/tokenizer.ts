import type * as monaco from "monaco-editor";

const keywords = [
  "DECLARE",
  "CONSTANT",
  "ARRAY",
  "OF",
  "INTEGER",
  "REAL",
  "BOOLEAN",
  "CHAR",
  "STRING",
  "IF",
  "THEN",
  "ELSE",
  "ENDIF",
  "FOR",
  "TO",
  "STEP",
  "NEXT",
  "WHILE",
  "DO",
  "ENDWHILE",
  "REPEAT",
  "UNTIL",
  "OUTPUT",
  "INPUT",
  "CASE",
  "OF",
  "OTHERWISE",
  "ENDCASE",
  "PROCEDURE",
  "ENDPROCEDURE",
  "FUNCTION",
  "RETURNS",
  "RETURN",
  "ENDFUNCTION",
  "CALL",
  "TRUE",
  "FALSE",
  "AND",
  "OR",
  "NOT",
  "OPENFILE",
  "READFILE",
  "WRITEFILE",
  "CLOSEFILE",
  "READ",
  "WRITE",
  "APPEND",
  "DIV",
  "MOD",
  "LENGTH",
  "LCASE",
  "UCASE",
  "SUBSTRING"
];

export const monarchLanguage: monaco.languages.IMonarchLanguage = {
  ignoreCase: false,
  defaultToken: "",
  keywords,
  tokenizer: {
    root: [
      [/\/\/.*/, "comment"],
      [/"([^"\\]|\\.)*"/, "string"],
      [/'([^'\\]|\\.)'/, "string"],
      [/\b\d+(?:\.\d+)?\b/, "number"],
      [/\b[A-Z_][A-Z0-9_]*\b/, {
        cases: {
          "@keywords": "keyword",
          "@default": "identifier"
        }
      }],
      [/\b[a-zA-Z_][a-zA-Z0-9_]*\b/, "identifier"],
      [/<-|<>|<=|>=|=|<|>|\+|-|\*|\/|\^/, "operator"],
      [/[()\[\],:]/, "delimiter"]
    ]
  }
};
