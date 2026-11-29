import { describe, expect, it } from "vitest";
import { formatarReais } from "./dinheiro";

describe("dinheiro", () => {
  it("formata centavos em reais", () => {
    expect(formatarReais(4500).replace(/\s/g, " ")).toBe("R$ 45,00");
    expect(formatarReais(0).replace(/\s/g, " ")).toBe("R$ 0,00");
  });
});
