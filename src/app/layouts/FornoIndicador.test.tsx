import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { API, renderAuth } from "@/domains/auth/test/renderAuth";
import { statusDoForno } from "@/domains/oven/test/fixtures";
import type { OvenState } from "@/domains/oven/types/oven";
import { limparSessao, logarComo } from "@/domains/user-management/test/sessao";
import { server } from "@/test/server";
import { FornoIndicador } from "./FornoIndicador";

afterEach(limparSessao);

function apiDoForno(estado: OvenState) {
  server.use(http.get(`${API}/oven_status`, () => HttpResponse.json(statusDoForno(estado))));
}

describe("FornoIndicador", () => {
  it("forno ativo: chama animada", async () => {
    logarComo(["oven.view"]);
    apiDoForno("active");
    renderAuth(<FornoIndicador />);

    const indicador = await screen.findByRole("img", { name: "Forno ativo" });
    expect(indicador.querySelector("svg")).toHaveClass("chama-animada");
  });

  it.each<[OvenState, string]>([
    ["closed", "Forno encerrado hoje"],
    ["not_lit", "Forno ainda não aceso"],
  ])("forno %s: chama parada e cinza", async (estado, rotulo) => {
    logarComo(["oven.view"]);
    apiDoForno(estado);
    renderAuth(<FornoIndicador />);

    const indicador = await screen.findByRole("img", { name: rotulo });
    const chama = indicador.querySelector("svg");
    expect(chama).not.toHaveClass("chama-animada");
    expect(chama).toHaveClass("text-outline");
  });

  it("leva à fila do forno para quem a vê", async () => {
    logarComo(["oven.view", "bake_list.index"]);
    apiDoForno("active");
    renderAuth(<FornoIndicador />);

    expect(await screen.findByRole("link", { name: "Forno ativo" })).toHaveAttribute("href", "/fila-do-forno");
  });

  it("sem oven.view não aparece nem consulta o forno", async () => {
    logarComo(["orders.index"]);
    apiDoForno("active");
    const { container } = renderAuth(<FornoIndicador />);

    await new Promise((r) => setTimeout(r, 50));
    expect(container).toBeEmptyDOMElement();
  });
});
