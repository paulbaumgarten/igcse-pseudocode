import { Exercise, ExerciseIndex } from "./schema";

export const loadExerciseIndex = async (): Promise<ExerciseIndex> => {
  const res = await fetch(`${import.meta.env.BASE_URL}exercises/index.json`);
  if (!res.ok) throw new Error("Failed to load exercise index");
  return res.json() as Promise<ExerciseIndex>;
};

export const loadExercise = async (file: string): Promise<Exercise> => {
  const res = await fetch(`${import.meta.env.BASE_URL}exercises/${file}`);
  if (!res.ok) throw new Error("Failed to load exercise file");
  return res.json() as Promise<Exercise>;
};
