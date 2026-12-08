import { useMemo } from "react";
import { translatorFor, type Translator } from "@streamwise/shared";
import { useLibrary } from "../state/library";
/** Translator bound to the interface language stored in preferences (English/Tamil). */
export function useT(): Translator { const { lib } = useLibrary(); return useMemo(() => translatorFor(lib.preferences.uiLanguage), [lib.preferences.uiLanguage]); }
