import type { Architecture, Framework } from "../core/types";
import { backendArchitectures } from "./architectures/backend";
import { frontendArchitectures } from "./architectures/frontend";
import { fullstackArchitectures } from "./architectures/fullstack";
import { backendFrameworks } from "./frameworks/backend";
import { frontendFrameworks } from "./frameworks/frontend";
import { fullstackFrameworks } from "./frameworks/fullstack";
import { ARCHITECTURE_ELEMENTS } from "./elements";
import { ARCHITECTURE_EXAMPLES } from "./examples";
import { ARCHITECTURE_RULES } from "./rules";

export const builtinFrameworks: Framework[] = [...frontendFrameworks, ...backendFrameworks, ...fullstackFrameworks].map(
  (f) => ({ ...f, source: "builtin" }),
);

export const builtinArchitectures: Architecture[] = [
  ...frontendArchitectures,
  ...backendArchitectures,
  ...fullstackArchitectures,
].map((a) => ({
  ...a,
  source: "builtin",
  rules: ARCHITECTURE_RULES[a.id],
  examples: ARCHITECTURE_EXAMPLES[a.id],
  elements: ARCHITECTURE_ELEMENTS[a.id],
}));
