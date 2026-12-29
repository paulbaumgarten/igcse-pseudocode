import { StepEvent } from "../types/trace";

type Props = {
  steps: StepEvent[];
  currentStepIndex: number;
};

export const TracePane = ({ steps, currentStepIndex }: Props) => {
  return (
    <section className="pane">
      <h3>Trace</h3>
      <div className="trace-table-wrapper">
        <table className="trace-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Line</th>
              <th>Statement</th>
              <th>Changes</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((step, index) => (
              <tr key={step.step} className={index === currentStepIndex ? "active-row" : ""}>
                <td>{step.step}</td>
                <td>{step.line}</td>
                <td>{step.statementKind}</td>
                <td>
                  {Object.entries(step.envDiff)
                    .map(([name, diff]) => `${name}: ${JSON.stringify(diff.before)} -> ${JSON.stringify(diff.after)}`)
                    .join(", ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
