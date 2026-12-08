import { router } from "expo-router";
/** Navigates to an app path such as "/search?q=leo" (typed routes are not generated in this repo). */
export const go = (path: string) => router.push(path as never);
