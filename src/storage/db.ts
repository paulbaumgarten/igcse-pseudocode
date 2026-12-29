import { openDB } from "idb";
import { Project } from "../types/project";

const DB_NAME = "igcse-pseudocode-db";
const DB_VERSION = 1;

type AppDB = {
  projects: {
    key: string;
    value: Project;
    indexes: { "by-updatedAt": number };
  };
  exerciseProgress: {
    key: string;
    value: {
      exerciseId: string;
      code: string;
      completed: boolean;
      updatedAt: number;
    };
  };
};

export const dbPromise = openDB<AppDB>(DB_NAME, DB_VERSION, {
  upgrade(db) {
    const projects = db.createObjectStore("projects", { keyPath: "id" });
    projects.createIndex("by-updatedAt", "updatedAt");

    db.createObjectStore("exerciseProgress", { keyPath: "exerciseId" });
  }
});
