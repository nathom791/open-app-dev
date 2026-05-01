import type { TaskContext } from "./handoff";

export interface SessionRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  taskContext: TaskContext;
}

export function createSessionRecord(id: string, taskContext: TaskContext): SessionRecord {
  const now = new Date().toISOString();
  return { id, createdAt: now, updatedAt: now, taskContext };
}

export function updateSessionRecord(
  record: SessionRecord,
  taskContext: TaskContext,
): SessionRecord {
  return { ...record, updatedAt: new Date().toISOString(), taskContext };
}
