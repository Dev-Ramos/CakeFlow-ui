import { describe, expect, it } from "vitest";
import {
  apenasDigitos,
  centavosParaMoeda,
  limparMoeda,
  limparTelefone,
  mascararMoeda,
  mascararTelefone,
} from "./formatadores";

describe("telefone", () => {
  it("mascara aos poucos, enquanto a pessoa digita", () => {
    expect(mascararTelefone("")).toBe("");
    expect(mascararTelefone("1")).toBe("(1");
    expect(mascararTelefone("11")).toBe("(11");
    expect(mascararTelefone("119")).toBe("(11) 9");
    expect(mascararTelefone("119888")).toBe("(11) 9888");
    expect(mascararTelefone("1198888")).toBe("(11) 9888-8");
  });

  it("usa o formato de fixo com 10 dígitos e o de celular com 11", () => {
    expect(mascararTelefone("1133334444")).toBe("(11) 3333-4444");
    expect(mascararTelefone("11988881111")).toBe("(11) 98888-1111");
  });

  it("corta no 11º dígito e ignora o que não é número", () => {
    expect(mascararTelefone("119888811112222")).toBe("(11) 98888-1111");
    expect(mascararTelefone("(11) 98888-1111x")).toBe("(11) 98888-1111");
    expect(mascararTelefone("abc")).toBe("");
  });

  it("remascarar o próprio resultado não muda nada (apagar e colar funcionam)", () => {
    const mascarado = mascararTelefone("11988881111");
    expect(mascararTelefone(mascarado)).toBe(mascarado);
    expect(mascararTelefone("(11) 98888-111")).toBe("(11) 9888-8111");
  });

  it("limpa para a API: só dígitos, até 11", () => {
    expect(limparTelefone("(11) 98888-1111")).toBe("11988881111");
    expect(limparTelefone("+55 (11) 98888-1111")).toBe("55119888811");
    expect(apenasDigitos("a1-2 3")).toBe("123");
  });
});

describe("moeda", () => {
  it("preenche da direita para a esquerda, com milhar", () => {
    expect(mascararMoeda("4")).toBe("0,04");
    expect(mascararMoeda("45")).toBe("0,45");
    expect(mascararMoeda("4550")).toBe("45,50");
    expect(mascararMoeda("123456")).toBe("1.234,56");
    expect(mascararMoeda("123456789")).toBe("1.234.567,89");
  });

  it("continua do valor já mascarado e apaga até ficar vazio", () => {
    expect(mascararMoeda("45,505")).toBe("455,05");
    expect(mascararMoeda("45,5")).toBe("4,55");
    expect(mascararMoeda("0,0")).toBe("");
    expect(mascararMoeda("")).toBe("");
    expect(mascararMoeda("abc")).toBe("");
  });

  it("aceita zero digitado no campo vazio", () => {
    expect(mascararMoeda("0")).toBe("0,00");
    expect(mascararMoeda("0,005")).toBe("0,05");
  });

  it("limita a 9 dígitos", () => {
    expect(mascararMoeda("9999999999")).toBe("9.999.999,99");
  });

  it("converte centavos da API em texto mascarado", () => {
    expect(centavosParaMoeda(4550)).toBe("45,50");
    expect(centavosParaMoeda(5)).toBe("0,05");
    expect(centavosParaMoeda(0)).toBe("0,00");
    expect(centavosParaMoeda(123456)).toBe("1.234,56");
    expect(centavosParaMoeda(null)).toBe("");
  });

  it("limpa para a API em centavos; vazio vira NaN", () => {
    expect(limparMoeda("1.234,56")).toBe(123456);
    expect(limparMoeda("0,00")).toBe(0);
    expect(limparMoeda("")).toBeNaN();
  });
});
