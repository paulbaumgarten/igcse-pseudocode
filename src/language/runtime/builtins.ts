import { RuntimeError } from "./errors";

export const callBuiltin = (name: string, args: unknown[], line: number): unknown => {
  switch (name) {
    case "DIV": {
      const [a, b] = args as [number, number];
      if (b === 0) throw new RuntimeError("DIV by zero", line);
      return Math.floor(a / b);
    }
    case "MOD": {
      const [a, b] = args as [number, number];
      if (b === 0) throw new RuntimeError("MOD by zero", line);
      return a % b;
    }
    case "LENGTH":
      return String(args[0] ?? "").length;
    case "LCASE":
      return String(args[0] ?? "").toLowerCase();
    case "UCASE":
      return String(args[0] ?? "").toUpperCase();
    case "SUBSTRING": {
      const input = String(args[0] ?? "");
      const start = Number(args[1]);
      const length = Number(args[2]);
      const zeroBased = Math.max(start - 1, 0);
      return input.slice(zeroBased, zeroBased + length);
    }
    default:
      return undefined;
  }
};
