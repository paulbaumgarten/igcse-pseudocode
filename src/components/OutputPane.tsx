type Props = {
  lines: string[];
};

export const OutputPane = ({ lines }: Props) => {
  return (
    <section className="pane">
      <h3>Output</h3>
      <pre className="console-output">{lines.join("\n")}</pre>
    </section>
  );
};
