import { RuntimeError } from "./errors";

export type FileMode = "READ" | "WRITE" | "APPEND";

type VirtualFile = {
  name: string;
  lines: string[];
  pointer: number;
  mode: FileMode;
  isOpen: boolean;
};

export class InMemoryFileSystem {
  private readonly files = new Map<string, VirtualFile>();

  open(name: string, mode: FileMode, line: number): void {
    const existing = this.files.get(name);
    if (mode === "WRITE") {
      this.files.set(name, { name, lines: [], pointer: 0, mode, isOpen: true });
      return;
    }

    if (!existing) {
      if (mode === "READ") throw new RuntimeError(`File '${name}' does not exist`, line);
      this.files.set(name, { name, lines: [], pointer: 0, mode, isOpen: true });
      return;
    }

    existing.mode = mode;
    existing.isOpen = true;
    if (mode === "READ") existing.pointer = 0;
    if (mode === "APPEND") existing.pointer = existing.lines.length;
  }

  write(name: string, value: string, line: number): void {
    const file = this.requireOpen(name, line);
    if (file.mode !== "WRITE" && file.mode !== "APPEND") {
      throw new RuntimeError(`File '${name}' is not open for writing`, line);
    }
    file.lines.push(value);
  }

  read(name: string, line: number): string {
    const file = this.requireOpen(name, line);
    if (file.mode !== "READ") throw new RuntimeError(`File '${name}' is not open for reading`, line);
    if (file.pointer >= file.lines.length) throw new RuntimeError(`End of file reached for '${name}'`, line);
    const value = file.lines[file.pointer];
    file.pointer += 1;
    return value;
  }

  close(name: string, line: number): void {
    const file = this.files.get(name);
    if (!file || !file.isOpen) throw new RuntimeError(`File '${name}' is not open`, line);
    file.isOpen = false;
  }

  private requireOpen(name: string, line: number): VirtualFile {
    const file = this.files.get(name);
    if (!file || !file.isOpen) throw new RuntimeError(`File '${name}' is not open`, line);
    return file;
  }
}
