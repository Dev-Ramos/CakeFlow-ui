import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { API, renderAuth } from "@/domains/auth/test/renderAuth";
import { limparSessao, logarComo } from "@/domains/user-management/test/sessao";
import { server } from "@/test/server";
import { ConfirmProvider } from "@/ui/confirm/ConfirmProvider";
import { FilaDoFornoPage } from "../pages/FilaDoFornoPage";
import type { OvenState, QueueLayerPayload } from "../types/oven";
import { aguardando, assando, detalheDaCamada, evento, extra, HOJE, statusDoForno } from "./fixtures";

const TUDO = [
  "bake_list.index",
  "bake_list.read_sheet",
  "oven.view",
  "oven.toggle",
  "layers.start_bake",
  "layers.finish_bake",
];

function renderFila() {
  return renderAuth(
    <ConfirmProvider>
      <Routes>
        <Route path="/fila-do-forno" element={<FilaDoFornoPage />} />
      </Routes>
    </ConfirmProvider>,
    "/fila-do-forno",
  );
}

interface Opcoes {
  estado?: OvenState;
  queue?: QueueLayerPayload[];
  extras?: QueueLayerPayload[];
  /** Resposta da transição (padrão: 200 com a camada no novo status). */
  transicao?: () => Response;
}

function apiDoForno({ estado = "active", queue = [aguardando, assando], extras = [extra], transicao }: Opcoes = {}) {
  const chamadas = {
    eventos: [] as unknown[],
    transicoes: [] as { id: string; corpo: unknown }[],
    extras: [] as unknown[],
    filas: [] as URL[],
  };
  server.use(
    http.get(`${API}/oven_status`, () => HttpResponse.json(statusDoForno(estado))),
    http.get(`${API}/oven_events`, () =>
      HttpResponse.json({
        data:
          estado === "not_lit"
            ? []
            : [evento(10, "active", "07:02"), evento(11, "closed", "12:30"), evento(12, "active", "15:05")],
      }),
    ),
    http.post(`${API}/oven_events`, async ({ request }) => {
      const corpo = (await request.json()) as { status: OvenState };
      chamadas.eventos.push(corpo);
      return HttpResponse.json(statusDoForno(corpo.status), { status: 201 });
    }),
    http.get(`${API}/bake_queue`, ({ request }) => {
      chamadas.filas.push(new URL(request.url));
      return HttpResponse.json({ data: { queue, extras } });
    }),
    http.get(`${API}/cake_layers/:id`, () => HttpResponse.json(detalheDaCamada)),
    http.post(`${API}/cake_layers/:id/transition`, async ({ params, request }) => {
      const corpo = (await request.json()) as { to: string };
      chamadas.transicoes.push({ id: String(params.id), corpo });
      if (transicao) return transicao();
      return HttpResponse.json({ ...aguardando, status: corpo.to, order_status: "in_production" });
    }),
    http.post(`${API}/cake_layers`, async ({ request }) => {
      chamadas.extras.push(await request.json());
      return HttpResponse.json({ data: [extra, { ...extra, id: 91 }] }, { status: 201 });
    }),
    http.get(`${API}/pan_specs/options`, () =>
      HttpResponse.json({ data: [{ value: 2, label: "Redondo 20 cm", hint: null }] }),
    ),
    http.get(`${API}/batter_types/options`, () =>
      HttpResponse.json({ data: [{ value: 3, label: "Chocolate", hint: null }] }),
    ),
  );
  return chamadas;
}

const linhaDa = async (codigo: string, camada: RegExp) =>
  (await screen.findAllByRole("row")).find(
    (linha) => within(linha).queryByText(codigo) && within(linha).queryByText(camada),
  )!;

afterEach(limparSessao);

describe("FilaDoFornoPage — forno do dia", () => {
  it("mostra o forno ativo, quem acendeu e o histórico com o reacendimento marcado", async () => {
    logarComo(TUDO);
    apiDoForno();
    renderFila();

    expect(await screen.findByRole("heading", { name: "Forno ativo" })).toBeInTheDocument();
    expect(screen.getByText(/Aceso às 07:02 por Carlos Souza/)).toBeInTheDocument();
    const historico = screen.getByRole("region", { name: "Histórico de hoje" });
    expect(await within(historico).findByText("15:05")).toBeInTheDocument();
    expect(within(historico).getAllByText("Forno ativo")).toHaveLength(2);
    expect(within(historico).getByText("Forno encerrado")).toBeInTheDocument();
    // Só o "active" depois do "closed" é reacendimento.
    expect(within(historico).getAllByText("Reacendido")).toHaveLength(1);
  });

  it("acende o forno sem confirmação", async () => {
    logarComo(TUDO);
    const chamadas = apiDoForno({ estado: "not_lit" });
    renderFila();

    await userEvent.click(await screen.findByRole("button", { name: "Acender forno" }));
    await waitFor(() => expect(chamadas.eventos).toEqual([{ status: "active" }]));
  });

  it("encerra o forno depois de confirmar", async () => {
    logarComo(TUDO);
    const chamadas = apiDoForno();
    renderFila();

    await userEvent.click(await screen.findByRole("button", { name: "Encerrar forno" }));
    const dialogo = await screen.findByRole("alertdialog", { name: "Encerrar o forno do dia?" });
    await userEvent.click(within(dialogo).getByRole("button", { name: "Encerrar forno" }));
    await waitFor(() => expect(chamadas.eventos).toEqual([{ status: "closed" }]));
  });

  it("reacender avisa do custo e envia confirm: true", async () => {
    logarComo(TUDO);
    const chamadas = apiDoForno({ estado: "closed" });
    renderFila();

    expect(await screen.findByText(/novas fornadas bloqueadas/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reacender forno" }));
    const dialogo = await screen.findByRole("alertdialog", { name: "Reacender o forno?" });
    expect(within(dialogo).getByText(/Reacender tem custo/)).toBeInTheDocument();
    await userEvent.click(within(dialogo).getByRole("button", { name: "Reacender forno" }));
    await waitFor(() => expect(chamadas.eventos).toEqual([{ status: "active", confirm: true }]));
  });

  it("sem oven.toggle não há botões do forno; sem oven.view não há painel", async () => {
    logarComo(["bake_list.index", "oven.view"]);
    apiDoForno();
    const { unmount } = renderFila();
    expect(await screen.findByRole("heading", { name: "Forno ativo" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Encerrar forno" })).not.toBeInTheDocument();
    unmount();

    logarComo(["bake_list.index"]);
    renderFila();
    expect((await screen.findAllByText("PED-0007")).length).toBeGreaterThan(0);
    expect(screen.queryByRole("heading", { name: "Forno ativo" })).not.toBeInTheDocument();
  });
});

describe("FilaDoFornoPage — fila", () => {
  it("lista as camadas por entrega e os extras em seção própria, pedindo a fila de hoje", async () => {
    logarComo(TUDO);
    const chamadas = apiDoForno();
    renderFila();

    const linha = await linhaDa("PED-0007", /Camada 1/);
    expect(within(linha).getByText("09:00")).toBeInTheDocument();
    expect(within(linha).getByText("Bolo 1 • Andar 1 • Camada 1")).toBeInTheDocument();
    expect(within(linha).getByText("Aguardando forno")).toBeInTheDocument();
    expect(within(linha).getByRole("link", { name: "PED-0007" })).toHaveAttribute("href", "/pedidos/7");
    expect(screen.getByText("EXT-90")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Todas (2)" })).toBeInTheDocument();
    expect(chamadas.filas[0].searchParams.get("date")).toBe(HOJE);
  });

  it("coloca no forno e tira do forno enviando to e from", async () => {
    logarComo(TUDO);
    const chamadas = apiDoForno();
    renderFila();

    await userEvent.click(await screen.findByRole("button", { name: "Colocar no forno (PED-0007, camada 41)" }));
    await waitFor(() =>
      expect(chamadas.transicoes).toEqual([{ id: "41", corpo: { to: "baking", from: "waiting_bake" } }]),
    );
    await userEvent.click(screen.getByRole("button", { name: "Saiu do forno (PED-0007, camada 42)" }));
    await waitFor(() =>
      expect(chamadas.transicoes[1]).toEqual({ id: "42", corpo: { to: "baked", from: "baking" } }),
    );
  });

  it("com o forno não ativo a fila é só leitura, mas o que está assando pode sair do forno", async () => {
    logarComo(TUDO);
    apiDoForno({ estado: "closed" });
    renderFila();

    expect(await screen.findByText("Fila somente leitura.")).toBeInTheDocument();
    await screen.findByText("EXT-90");
    expect(screen.queryByRole("button", { name: /Colocar no forno/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Criar bolo extra" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Saiu do forno (PED-0007, camada 42)" })).toBeEnabled();
  });

  it("em 409 stale_status recarrega a fila", async () => {
    logarComo(TUDO);
    const chamadas = apiDoForno({
      transicao: () =>
        HttpResponse.json({ code: "stale_status", errors: ["A camada mudou"] }, { status: 409 }),
    });
    renderFila();

    await userEvent.click(await screen.findByRole("button", { name: /Colocar no forno \(PED-0007/ }));
    await waitFor(() => expect(chamadas.filas.length).toBeGreaterThanOrEqual(2));
  });

  it("filtra por status", async () => {
    logarComo(TUDO);
    apiDoForno();
    renderFila();

    await userEvent.click(await screen.findByRole("button", { name: "Assando (1)" }));
    expect(screen.queryByText("Bolo 1 • Andar 1 • Camada 1")).not.toBeInTheDocument();
    expect(screen.getByText("Bolo 1 • Andar 1 • Camada 2")).toBeInTheDocument();
  });

  it("outro dia pede a fila daquela data e fica só leitura", async () => {
    logarComo(TUDO);
    const chamadas = apiDoForno();
    renderFila();

    await userEvent.click(await screen.findByRole("button", { name: "Próximo dia" }));
    await waitFor(() => expect(chamadas.filas.at(-1)!.searchParams.get("date")).toBe("2026-11-30"));
    expect(await screen.findByText("Só a fila de hoje aceita colocar camadas no forno.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Colocar no forno/ })).not.toBeInTheDocument();
  });

  it("abre a ficha técnica da camada com o snapshot e os ingredientes", async () => {
    logarComo(TUDO);
    apiDoForno();
    renderFila();

    await userEvent.click(await screen.findByRole("button", { name: "Ficha técnica (PED-0007, camada 41)" }));
    const gaveta = await screen.findByRole("dialog", { name: "Ficha técnica • PED-0007 • Andar 1" });
    expect(within(gaveta).getByText("Somente leitura")).toBeInTheDocument();
    expect(await within(gaveta).findByText("600 g")).toBeInTheDocument();
    expect(within(gaveta).getByText("180 °C")).toBeInTheDocument();
    expect(within(gaveta).getByText("35 min")).toBeInTheDocument();
    expect(within(gaveta).getByText("Farinha")).toBeInTheDocument();
    expect(within(gaveta).getByText("300 g")).toBeInTheDocument();
    expect(within(gaveta).getByText("Sem açúcar")).toBeInTheDocument();
  });

  it("sem bake_list.read_sheet não há botão de ficha técnica", async () => {
    logarComo(["bake_list.index", "oven.view", "layers.start_bake"]);
    apiDoForno();
    renderFila();

    expect(await screen.findByRole("button", { name: /Colocar no forno \(PED-0007/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Ficha técnica/ })).not.toBeInTheDocument();
    // Sem layers.finish_bake não dá para tirar do forno.
    expect(screen.queryByRole("button", { name: /Saiu do forno/ })).not.toBeInTheDocument();
  });

  it("cria bolos extras com forma, massa, quantidade e observações", async () => {
    logarComo(TUDO);
    const chamadas = apiDoForno();
    renderFila();

    await userEvent.click(await screen.findByRole("button", { name: "Criar bolo extra" }));
    const dialogo = await screen.findByRole("dialog", { name: "Criar bolo extra" });
    await userEvent.click(within(dialogo).getByRole("combobox", { name: /Forma/ }));
    await userEvent.click(await screen.findByRole("option", { name: "Redondo 20 cm" }));
    await userEvent.click(within(dialogo).getByRole("combobox", { name: /Massa/ }));
    await userEvent.click(await screen.findByRole("option", { name: "Chocolate" }));
    const quantidade = within(dialogo).getByLabelText(/Quantidade/);
    await userEvent.clear(quantidade);
    await userEvent.type(quantidade, "2");
    await userEvent.type(within(dialogo).getByLabelText("Observações"), "Vitrine");
    await userEvent.click(within(dialogo).getByRole("button", { name: "Criar extras" }));

    await waitFor(() =>
      expect(chamadas.extras).toEqual([
        { cake_layer: { pan_spec_id: 2, batter_type_id: 3, quantity: 2, notes: "Vitrine" } },
      ]),
    );
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Criar bolo extra" })).not.toBeInTheDocument());
  });

  it("não deixa criar extras fora de 1 a 50", async () => {
    logarComo(TUDO);
    const chamadas = apiDoForno();
    renderFila();

    await userEvent.click(await screen.findByRole("button", { name: "Criar bolo extra" }));
    const dialogo = await screen.findByRole("dialog", { name: "Criar bolo extra" });
    const quantidade = within(dialogo).getByLabelText(/Quantidade/);
    await userEvent.clear(quantidade);
    await userEvent.type(quantidade, "51");
    await userEvent.click(within(dialogo).getByRole("button", { name: "Criar extras" }));

    expect(await within(dialogo).findByText("De 1 a 50 unidades.")).toBeInTheDocument();
    expect(within(dialogo).getByText("Selecione a forma.")).toBeInTheDocument();
    expect(chamadas.extras).toHaveLength(0);
  });
});
