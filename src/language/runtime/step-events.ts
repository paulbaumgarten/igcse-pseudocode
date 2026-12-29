import { StepEvent } from "../../types/trace";

export type StepCollector = {
  steps: StepEvent[];
  emit: (event: Omit<StepEvent, "step" | "timestamp">) => void;
};

export const createStepCollector = (): StepCollector => {
  const steps: StepEvent[] = [];
  return {
    steps,
    emit(event) {
      steps.push({
        ...event,
        step: steps.length + 1,
        timestamp: Date.now()
      });
    }
  };
};
