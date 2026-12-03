import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { UserRole } from "~/db/schema";
import { plainText } from "~/lib/text";
import { createLessonNotes, MAX_NOTE_LENGTH } from "../index.server";

const NOW = new Date(2026, 9, 6, 12, 0, 0);

function minutesAfterNow(minutes: number) {
  return new Date(NOW.getTime() + minutes * 60_000);
}

let db: TestDb;
let notes: ReturnType<typeof createLessonNotes>;
let base: ReturnType<typeof seedBaseData>;
let lessonIds: number[];

beforeEach(() => {
  db = createTestDb();
  notes = createLessonNotes(db);
  base = seedBaseData(db);

  const module = db
    .insert(schema.modules)
    .values({ courseId: base.course.id, title: "Basics", position: 1 })
    .returning()
    .get();

  lessonIds = [1, 2].map(
    (position) =>
      db
        .insert(schema.lessons)
        .values({ moduleId: module.id, title: `Lesson ${position}`, position })
        .returning()
        .get().id
  );
});

describe("saving a Note", () => {
  it("writes a Note with the body trimmed", () => {
    notes.save(base.user.id, lessonIds[0], "  Rewatch at 4:20  ", NOW);

    expect(notes.get(base.user.id, lessonIds[0])).toMatchObject({
      body: "Rewatch at 4:20",
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    });
  });

  it("replaces the body and moves the last-edited time on when saved again", () => {
    notes.save(base.user.id, lessonIds[0], "First thought", NOW);
    notes.save(
      base.user.id,
      lessonIds[0],
      "Second thought",
      minutesAfterNow(5)
    );

    expect(notes.get(base.user.id, lessonIds[0])).toMatchObject({
      body: "Second thought",
      createdAt: NOW.toISOString(),
      updatedAt: minutesAfterNow(5).toISOString(),
    });
  });

  it("never leaves a Student with two Notes on the same Lesson", () => {
    notes.save(base.user.id, lessonIds[0], "First thought", NOW);
    notes.save(base.user.id, lessonIds[0], "Second thought", NOW);

    expect(notes.list(base.user.id)).toHaveLength(1);
    expect(() =>
      db
        .insert(schema.notes)
        .values({
          userId: base.user.id,
          lessonId: lessonIds[0],
          body: plainText("Dupe"),
        })
        .run()
    ).toThrow();
  });

  it("accepts a Note of exactly the maximum length", () => {
    expect(
      notes.save(base.user.id, lessonIds[0], "a".repeat(MAX_NOTE_LENGTH), NOW)
    ).toMatchObject({
      ok: true,
    });
  });

  it("refuses a Note over the maximum length", () => {
    expect(
      notes.save(
        base.user.id,
        lessonIds[0],
        "a".repeat(MAX_NOTE_LENGTH + 1),
        NOW
      )
    ).toEqual({
      ok: false,
      error: `Note must be ${MAX_NOTE_LENGTH} characters or fewer`,
    });
    expect(notes.get(base.user.id, lessonIds[0])).toBeUndefined();
  });

  it("refuses a Note that is only whitespace", () => {
    expect(notes.save(base.user.id, lessonIds[0], "   ", NOW)).toEqual({
      ok: false,
      error: "Write something before saving your note",
    });
  });

  it("keeps the body exactly as typed, Markdown characters included", () => {
    notes.save(base.user.id, lessonIds[0], "# not a heading\n*not bold*", NOW);

    expect(notes.get(base.user.id, lessonIds[0])?.body).toBe(
      "# not a heading\n*not bold*"
    );
  });

  it("keeps one Student's Note private from another Student", () => {
    const other = db
      .insert(schema.users)
      .values({
        name: "Other",
        email: "other@example.com",
        role: UserRole.Student,
      })
      .returning()
      .get();
    notes.save(base.user.id, lessonIds[0], "My thought", NOW);

    expect(notes.get(other.id, lessonIds[0])).toBeUndefined();
  });
});

describe("listing Notes", () => {
  it("lists only the Student's own Notes, most recently edited first, with their Lesson and Course", () => {
    const other = db
      .insert(schema.users)
      .values({
        name: "Other",
        email: "other@example.com",
        role: UserRole.Student,
      })
      .returning()
      .get();
    notes.save(base.user.id, lessonIds[0], "On lesson 1", NOW);
    notes.save(base.user.id, lessonIds[1], "On lesson 2", minutesAfterNow(5));
    notes.save(
      base.user.id,
      lessonIds[0],
      "On lesson 1, edited",
      minutesAfterNow(10)
    );
    notes.save(other.id, lessonIds[0], "Someone else's", minutesAfterNow(15));

    expect(notes.list(base.user.id)).toMatchObject([
      {
        body: "On lesson 1, edited",
        lesson: {
          id: lessonIds[0],
          title: "Lesson 1",
          courseTitle: "Test Course",
          courseSlug: "test-course",
        },
      },
      {
        body: "On lesson 2",
        lesson: {
          id: lessonIds[1],
          title: "Lesson 2",
          courseTitle: "Test Course",
          courseSlug: "test-course",
        },
      },
    ]);
  });
});
