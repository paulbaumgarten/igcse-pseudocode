import { TestResult } from "../exercises/schema";

type Props = {
  results: TestResult[];
};

export const TestResultsPane = ({ results }: Props) => {
  return (
    <section className="pane">
      <h3>Tests</h3>
      {results.length === 0 ? (
        <p>No test results yet.</p>
      ) : (
        <ul className="test-results">
          {results.map((result) => (
            <li key={result.testId} className={result.passed ? "pass" : "fail"}>
              <strong>{result.testId}</strong> - {result.passed ? "PASS" : "FAIL"}
              {!result.passed && result.reasons.length > 0 ? (
                <ul>
                  {result.reasons.map((reason, idx) => (
                    <li key={`${result.testId}-${idx}`}>{reason}</li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
