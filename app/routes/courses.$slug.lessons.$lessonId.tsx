import type { Route } from "./+types/courses.$slug.lessons.$lessonId";
import { LessonErrorBoundary, LessonPage } from "~/components/lesson-page";
import { lessonMeta } from "~/modules/lesson-viewer";
import { actOnLesson, loadLesson } from "~/modules/lesson-viewer/index.server";

export function meta({ loaderData }: Route.MetaArgs) {
  return lessonMeta(loaderData);
}

export function loader({ params, request }: Route.LoaderArgs) {
  return loadLesson({ params, request });
}

export function action({ params, request }: Route.ActionArgs) {
  return actOnLesson({ params, request });
}

export default LessonPage;

export const ErrorBoundary = LessonErrorBoundary;
