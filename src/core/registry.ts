import { t, tr } from "../i18n";
import { CabinetError, type Architecture, type Framework, type ProjectType, type Runtime } from "./types";

export interface FrameworkFilter {
  /** Incluir frameworks compuestos (monorepo). */
  composite?: boolean;
  /** Si se indica, los frameworks sin framework (`runtime`) solo se incluyen si su runtime está aquí. */
  runtimes?: Set<Runtime>;
}

export class Registry {
  readonly frameworks: Framework[];
  readonly architectures: Architecture[];

  constructor(frameworks: Framework[], architectures: Architecture[]) {
    // Un framework personalizado con el mismo id que otro lo reemplaza, igual que las arquitecturas.
    const fws = new Map<string, Framework>();
    for (const f of frameworks) fws.set(f.id, f);
    this.frameworks = [...fws.values()];
    // Una arquitectura posterior (de usuario) con el mismo id reemplaza a la anterior.
    const byId = new Map<string, Architecture>();
    for (const a of architectures) byId.set(a.id, a);
    this.architectures = [...byId.values()];
  }

  frameworksFor(type: ProjectType, { composite = true, runtimes }: FrameworkFilter = {}): Framework[] {
    return this.frameworks.filter(
      (f) =>
        f.type === type && (composite || !f.composite) && (!runtimes || !f.runtime || runtimes.has(f.runtime)),
    );
  }

  isCompatible(arch: Architecture, fw: Framework): boolean {
    return arch.appliesTo.includes(fw.type) && (!arch.frameworks || arch.frameworks.includes(fw.id));
  }

  archsFor(frameworkId: string): Architecture[] {
    const fw = this.framework(frameworkId);
    return this.architectures.filter((a) => this.isCompatible(a, fw));
  }

  framework(id: string): Framework {
    const fw = this.frameworks.find((f) => f.id === id);
    if (!fw) throw new CabinetError(t.unknownFramework(id, this.frameworks.map((f) => f.id)));
    return fw;
  }

  arch(id: string, frameworkId?: string): Architecture {
    const arch = this.architectures.find((a) => a.id === id);
    if (!arch) throw new CabinetError(t.unknownArch(id, this.architectures.map((a) => a.id)));
    if (frameworkId) {
      const fw = this.framework(frameworkId);
      if (!this.isCompatible(arch, fw))
        throw new CabinetError(t.incompatibleArch(arch.id, tr(fw.name), this.archsFor(fw.id).map((a) => a.id)));
    }
    return arch;
  }
}
