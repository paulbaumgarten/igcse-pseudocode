import { dbPromise } from "./db";
import { Project } from "../types/project";

export const createProject = async (name: string, code: string, input: string, exerciseId?: string): Promise<Project> => {
  const id = crypto.randomUUID();
  const now = Date.now();
  const project: Project = { id, name, code, input, exerciseId, createdAt: now, updatedAt: now };
  const db = await dbPromise;
  await db.put("projects", project);
  return project;
};

export const saveProject = async (project: Project): Promise<void> => {
  const db = await dbPromise;
  await db.put("projects", { ...project, updatedAt: Date.now() });
};

export const getProject = async (id: string): Promise<Project | undefined> => {
  const db = await dbPromise;
  return db.get("projects", id);
};

export const listProjects = async (): Promise<Project[]> => {
  const db = await dbPromise;
  return db.getAllFromIndex("projects", "by-updatedAt");
};
