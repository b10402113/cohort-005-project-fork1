type LessonMetaData =
  | { lesson?: { title?: string }; course?: { title?: string } }
  | undefined;

export function lessonMeta(loaderData: LessonMetaData) {
  const title = loaderData?.lesson?.title ?? "Lesson";
  const courseTitle = loaderData?.course?.title ?? "Course";
  return [{ title: `${title} — ${courseTitle} — Cadence` }];
}
