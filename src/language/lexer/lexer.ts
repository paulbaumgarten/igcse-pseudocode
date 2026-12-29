import { KEYWORDS, Token, TokenType } from "./tokens";
import { LexError } from "./errors";

const isDigit = (c: string): boolean => c >= "0" && c <= "9";
const isAlpha = (c: string): boolean => /[A-Za-z_]/.test(c);
const isAlphaNumeric = (c: string): boolean => /[A-Za-z0-9_]/.test(c);

export const lex = (source: string): Token[] => {
  const tokens: Token[] = [];
  let i = 0;
  let line = 1;
  let column = 1;

  const add = (type: TokenType, lexeme: string, tokenLine = line, tokenColumn = column): void => {
    tokens.push({ type, lexeme, line: tokenLine, column: tokenColumn });
  };

  const peek = (): string => source[i] ?? "\0";
  const peekNext = (): string => source[i + 1] ?? "\0";

  const advance = (): string => {
    const c = source[i++] ?? "\0";
    if (c === "\n") {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
    return c;
  };

  while (i < source.length) {
    const c = peek();

    if (c === " " || c === "\t" || c === "\r") {
      advance();
      continue;
    }

    if (c === "\n") {
      const tokenLine = line;
      const tokenColumn = column;
      advance();
      add("NEWLINE", "\\n", tokenLine, tokenColumn);
      continue;
    }

    if (c === "/" && peekNext() === "/") {
      while (peek() !== "\n" && peek() !== "\0") advance();
      continue;
    }

    const tokenLine = line;
    const tokenColumn = column;

    if (c === "(") {
      advance();
      add("LPAREN", c, tokenLine, tokenColumn);
      continue;
    }
    if (c === ")") {
      advance();
      add("RPAREN", c, tokenLine, tokenColumn);
      continue;
    }
    if (c === "[") {
      advance();
      add("LBRACKET", c, tokenLine, tokenColumn);
      continue;
    }
    if (c === "]") {
      advance();
      add("RBRACKET", c, tokenLine, tokenColumn);
      continue;
    }
    if (c === ",") {
      advance();
      add("COMMA", c, tokenLine, tokenColumn);
      continue;
    }
    if (c === ":") {
      advance();
      add("COLON", c, tokenLine, tokenColumn);
      continue;
    }
    if (c === "+") {
      advance();
      add("PLUS", c, tokenLine, tokenColumn);
      continue;
    }
    if (c === "*") {
      advance();
      add("STAR", c, tokenLine, tokenColumn);
      continue;
    }
    if (c === "/") {
      advance();
      add("SLASH", c, tokenLine, tokenColumn);
      continue;
    }
    if (c === "^") {
      advance();
      add("CARET", c, tokenLine, tokenColumn);
      continue;
    }

    if (c === "<") {
      if (peekNext() === "-") {
        advance();
        advance();
        add("ASSIGN", "<-", tokenLine, tokenColumn);
      } else if (peekNext() === ">") {
        advance();
        advance();
        add("NEQ", "<>", tokenLine, tokenColumn);
      } else if (peekNext() === "=") {
        advance();
        advance();
        add("LTE", "<=", tokenLine, tokenColumn);
      } else {
        advance();
        add("LT", "<", tokenLine, tokenColumn);
      }
      continue;
    }

    if (c === ">") {
      if (peekNext() === "=") {
        advance();
        advance();
        add("GTE", ">=", tokenLine, tokenColumn);
      } else {
        advance();
        add("GT", ">", tokenLine, tokenColumn);
      }
      continue;
    }

    if (c === "=") {
      advance();
      add("EQ", "=", tokenLine, tokenColumn);
      continue;
    }

    if (c === "-") {
      advance();
      add("MINUS", "-", tokenLine, tokenColumn);
      continue;
    }

    if (c === '"') {
      advance();
      let value = "";
      while (peek() !== '"' && peek() !== "\0" && peek() !== "\n") value += advance();
      if (peek() !== '"') throw new LexError("Unterminated string literal", tokenLine, tokenColumn);
      advance();
      add("STRING", value, tokenLine, tokenColumn);
      continue;
    }

    if (c === "'") {
      advance();
      const charValue = advance();
      if (peek() !== "'") throw new LexError("Invalid CHAR literal", tokenLine, tokenColumn);
      advance();
      add("CHAR", charValue, tokenLine, tokenColumn);
      continue;
    }

    if (isDigit(c)) {
      let number = "";
      let hasDot = false;
      while (isDigit(peek()) || (!hasDot && peek() === ".")) {
        if (peek() === ".") hasDot = true;
        number += advance();
      }
      add("NUMBER", number, tokenLine, tokenColumn);
      continue;
    }

    if (isAlpha(c)) {
      let ident = "";
      while (isAlphaNumeric(peek())) ident += advance();

      const upper = ident.toUpperCase();
      if (KEYWORDS.has(upper)) {
        if (ident !== upper) {
          throw new LexError(`keyword '${ident}' must be uppercase '${upper}'.`, tokenLine, tokenColumn);
        }
        add("KEYWORD", upper, tokenLine, tokenColumn);
      } else {
        add("IDENTIFIER", ident, tokenLine, tokenColumn);
      }
      continue;
    }

    throw new LexError(`Unexpected character '${c}'`, tokenLine, tokenColumn);
  }

  tokens.push({ type: "EOF", lexeme: "", line, column });
  return tokens;
};
