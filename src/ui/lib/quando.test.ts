import { describe, expect, it } from "vitest";
import { quandoCurto, quandoNaLista, rotuloDoDia, tempoRelativo } from "./quando";

// 18/12/2026 10:00 no ateliê (-03:00).
const AGORA = new Date("2026-12-18T13:00:00Z");

describe("quandoCurto", () => {
  it("hoje e ontem usam a palavra", () => {
    expect(quandoCurto("2026-12-18T10:14:00-03:00", AGORA)).toBe("Hoje 10:14");
    expect(quandoCurto("2026-12-17T17:20:00-03:00", AGORA)).toBe("Ontem 17:20");
  });

  it("outro dia mostra a data, com o ano só quando é de outro ano", () => {
    expect(quandoCurto("2026-11-13T16:30:00-03:00", AGORA)).toBe("13/11 16:30");
    expect(quandoCurto("2025-11-13T16:30:00-03:00", AGORA)).toBe("13/11/2025 16:30");
  });
});

describe("quandoNaLista", () => {
  it("hoje mostra só a hora", () => {
    expect(quandoNaLista("2026-12-18T09:45:00-03:00", AGORA)).toBe("09:45");
    expect(quandoNaLista("2026-12-17T17:20:00-03:00", AGORA)).toBe("Ontem 17:20");
  });
});

describe("tempoRelativo", () => {
  it("minutos, horas e dias", () => {
    expect(tempoRelativo("2026-12-18T09:59:30-03:00", AGORA)).toBe("agora");
    expect(tempoRelativo("2026-12-18T09:57:00-03:00", AGORA)).toBe("há 3 min");
    expect(tempoRelativo("2026-12-18T08:30:00-03:00", AGORA)).toBe("há 1 h");
    expect(tempoRelativo("2026-12-16T10:00:00-03:00", AGORA)).toBe("há 2 d");
  });

  it("passada uma semana, vira a data", () => {
    expect(tempoRelativo("2026-12-01T10:00:00-03:00", AGORA)).toBe("01/12 10:00");
  });
});

describe("rotuloDoDia", () => {
  it("divisor do chat", () => {
    expect(rotuloDoDia("2026-12-18T10:14:00-03:00", AGORA)).toBe("Hoje, 18 de dezembro");
    expect(rotuloDoDia("2026-12-17T10:14:00-03:00", AGORA)).toBe("Ontem, 17 de dezembro");
    expect(rotuloDoDia("2026-03-05T10:14:00-03:00", AGORA)).toBe("5 de março de 2026");
  });
});
