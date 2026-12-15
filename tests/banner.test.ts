import { describe, expect, test } from "bun:test";
import { BANNER_LINES, banner } from "../src/tui/banner";

const strip = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, "");

describe("banner", () => {
  test("todas las filas tienen el mismo ancho (letras alineadas)", () => {
    expect(BANNER_LINES).toHaveLength(6);
    expect(new Set(BANNER_LINES.map((l) => l.length)).size).toBe(1);
  });

  test("muestra el arte, el lema y la versión si cabe", () => {
    const out = strip(banner("1.2.3", 120));
    expect(out.split("\n")).toHaveLength(7);
    expect(out).toContain("v1.2.3");
  });

  test("en terminales estrechas usa una etiqueta de una línea", () => {
    const out = strip(banner("1.2.3", 40));
    expect(out.split("\n")).toHaveLength(1);
    expect(out).toContain("cabinet");
  });
});
