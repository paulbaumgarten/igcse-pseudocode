export type TokenType =
  | "IDENTIFIER"
  | "NUMBER"
  | "STRING"
  | "CHAR"
  | "LPAREN"
  | "RPAREN"
  | "LBRACKET"
  | "RBRACKET"
  | "COMMA"
  | "COLON"
  | "ASSIGN"
  | "PLUS"
  | "MINUS"
  | "STAR"
  | "SLASH"
  | "CARET"
  | "EQ"
  | "NEQ"
  | "LT"
  | "GT"
  | "LTE"
  | "GTE"
  | "NEWLINE"
  | "EOF"
  | "KEYWORD";

export type Token = {
  type: TokenType;
  lexeme: string;
  line: number;
  column: number;
};

export const KEYWORDS = new Set([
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
  "ENDCASE",
  "OTHERWISE",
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
]);
