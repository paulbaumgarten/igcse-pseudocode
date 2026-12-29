export class RuntimeError extends Error {
  constructor(
    message: string,
    public readonly line: number
  ) {
    super(message);
    this.name = "RuntimeError";
  }
}
