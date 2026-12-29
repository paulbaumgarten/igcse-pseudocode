import { dbPromise } from "../storage/db";

export const saveExerciseProgress = async (exerciseId: string, code: string, completed: boolean): Promise<void> => {
  const db = await dbPromise;
  await db.put("exerciseProgress", {
    exerciseId,
    code,
    completed,
    updatedAt: Date.now()
  });
};

export const loadExerciseProgress = async (
  exerciseId: string
): Promise<{ exerciseId: string; code: string; completed: boolean; updatedAt: number } | undefined> => {
  const db = await dbPromise;
  return db.get("exerciseProgress", exerciseId);
};
