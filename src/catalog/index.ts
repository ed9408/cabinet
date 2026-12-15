import type { Architecture, Framework } from "../core/types";
import { backendArchitectures } from "./architectures/backend";
import { frontendArchitectures } from "./architectures/frontend";
import { fullstackArchitectures } from "./architectures/fullstack";
import { backendFrameworks } from "./frameworks/backend";
import { frontendFrameworks } from "./frameworks/frontend";
import { fullstackFrameworks } from "./frameworks/fullstack";

export const builtinFrameworks: Framework[] = [...frontendFrameworks, ...backendFrameworks, ...fullstackFrameworks];

export const builtinArchitectures: Architecture[] = [
  ...frontendArchitectures,
  ...backendArchitectures,
  ...fullstackArchitectures,
].map((a) => ({ ...a, source: "builtin" }));
