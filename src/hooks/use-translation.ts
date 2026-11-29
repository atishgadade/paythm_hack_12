import { useBusiness } from "@/context/BusinessContext";
import { createTranslator } from "@/lib/i18n";

export function useT() {
  const { preferences } = useBusiness();
  return createTranslator(preferences.language);
}
