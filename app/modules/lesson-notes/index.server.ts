import { db } from "~/db";
import { getNote, listNotes, saveNote, type Db } from "./lib/notes.server";

export type { Note, SaveNoteResult } from "./lib/notes.server";
export { MAX_NOTE_LENGTH } from "./index";

/**
 * Lesson notes bound to a database. The app uses `lessonNotes`, which reads the
 * app database; tests build their own against a test database.
 */
export function createLessonNotes(database: Db) {
  return {
    /** The Student's Note on the Lesson, if they have written one. */
    get(studentId: number, lessonId: number) {
      return getNote(database, studentId, lessonId);
    },

    /** Writes or replaces the Student's Note on the Lesson. */
    save(studentId: number, lessonId: number, body: string, now: Date) {
      return saveNote(database, studentId, lessonId, body, now);
    },

    /** The Student's Notes, most recently edited first. */
    list(studentId: number) {
      return listNotes(database, studentId);
    },
  };
}

// Pure so a route importing this only for its loader doesn't pull the
// database into the client bundle (see `~/db`).
export const lessonNotes = /* @__PURE__ */ createLessonNotes(db);
