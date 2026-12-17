import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { API, renderAuth } from "@/domains/auth/test/renderAuth";
import { paginar } from "@/domains/user-management/test/fixtures";
import { limparSessao, logarComo } from "@/domains/user-management/test/sessao";
import { server } from "@/test/server";
import { ConfirmProvider } from "@/ui/confirm/ConfirmProvider";
import { PedidoDetalhePage } from "../pages/PedidoDetalhePage";
import { PedidosPage } from "../pages/PedidosPage";
import { SolicitacoesDeCancelamentoPage } from "../pages/SolicitacoesDeCancelamentoPage";
import { itemDaLista, pedido, solicitacao } from "./fixtures";

function renderRotas(rota: string) {
  return renderAuth(
    <ConfirmProvider>
      <Routes>
        <Route path="/pedidos" element={<PedidosPage />} />
        <Route path="/pedidos/:id" element={<PedidoDetalhePage />} />
        <Route
          path="/administracao/solicitacoes-de-cancelamento"
          element={<SolicitacoesDeCancelamentoPage />}
        />
      </Routes>
    </ConfirmProvider>,
    rota,
  );
}

afterEach(limparSessao);

describe("PedidosPage", () => {
  function apiDaLista(linhas = [itemDaLista]) {
    const consultas: URL[] = [];
    server.use(
      http.get(`${API}/orders`, ({ request }) => {
        const url = new URL(request.url);
        consultas.push(url);
        return HttpResponse.json(paginar(linhas, url));
      }),
    );
    return consultas;
  }

  it("lista os pedidos com telefone formatado, entrega, situação e total", async () => {
    logarComo(["orders.index", "orders.create", "orders.view_prices"]);
    apiDaLista([{ ...itemDaLista, late: true }]);
    renderRotas("/pedidos");

    expect(await screen.findByRole("link", { name: "PED-0012" })).toHaveAttribute("href", "/pedidos/12");
    expect(screen.getAllByText("Ana Souza").length).toBeGreaterThan(0);
    expect(screen.getAllByText("(11) 98888-1111").length).toBeGreaterThan(0);
    expect(screen.getAllByText("14/11/2026 09:00").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Atrasado").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Confirmado").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/160,00/).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /Novo pedido/ })).toBeInTheDocument();
  });

  it("sem orders.view_prices não mostra a coluna de total; sem orders.create não há Novo pedido", async () => {
    logarComo(["orders.index"]);
    apiDaLista([{ ...itemDaLista, total_cents: undefined }]);
    renderRotas("/pedidos");

    expect(await screen.findByRole("link", { name: "PED-0012" })).toBeInTheDocument();
    expect(screen.queryByText("Total")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Novo pedido/ })).not.toBeInTheDocument();
  });

  it("envia os filtros ao servidor (busca, situação, tipo, atrasados) e volta à página 1", async () => {
    logarComo(["orders.index"]);
    const consultas = apiDaLista();
    renderRotas("/pedidos");
    await screen.findByRole("link", { name: "PED-0012" });

    await userEvent.type(screen.getByRole("searchbox", { name: "Buscar" }), "ana");
    await userEvent.selectOptions(screen.getByLabelText("Situação"), "in_production");
    await userEvent.selectOptions(screen.getByLabelText("Tipo"), "pickup");
    await userEvent.click(screen.getByLabelText("Só atrasados"));

    await waitFor(() => {
      const url = consultas.at(-1)!;
      expect(url.searchParams.get("search")).toBe("ana");
      expect(url.searchParams.getAll("status[]")).toEqual(["in_production"]);
      expect(url.searchParams.get("fulfillment_type")).toBe("pickup");
      expect(url.searchParams.get("late")).toBe("true");
      expect(url.searchParams.get("page")).toBe("1");
    });
  });
});

describe("PedidosPage: menu de ações da linha", () => {
  function apiDaLista(linha: typeof itemDaLista) {
    server.use(http.get(`${API}/orders`, ({ request }) => HttpResponse.json(paginar([linha], new URL(request.url)))));
  }

  async function abrirMenu() {
    await userEvent.click(await screen.findByRole("button", { name: "Ações do pedido PED-0012" }));
    return screen.findByRole("menu");
  }

  it("mostra só as ações que o status e as permissões liberam", async () => {
    logarComo(["orders.index", "orders.update", "orders.cancel", "orders.handover"]);
    apiDaLista(itemDaLista);
    renderRotas("/pedidos");

    const menu = await abrirMenu();
    expect(within(menu).getByRole("menuitem", { name: "Ver pedido" })).toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: "Editar" })).toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: "Cancelar pedido" })).toBeInTheDocument();
    expect(within(menu).queryByRole("menuitem", { name: /Solicitar cancelamento/ })).not.toBeInTheDocument();
    // Pedido ainda confirmado: não há o que entregar.
    expect(within(menu).queryByRole("menuitem", { name: /Registrar/ })).not.toBeInTheDocument();
  });

  it("sem permissão, o menu só leva ao pedido; pedido concluído não oferece editar nem cancelar", async () => {
    logarComo(["orders.index", "orders.update", "orders.cancel", "orders.request_cancel"]);
    apiDaLista({ ...itemDaLista, status: "completed" });
    renderRotas("/pedidos");

    const menu = await abrirMenu();
    expect(within(menu).getAllByRole("menuitem")).toHaveLength(1);
    expect(within(menu).getByRole("menuitem", { name: "Ver pedido" })).toBeInTheDocument();
  });

  it("registra a retirada direto da lista, depois da confirmação", async () => {
    logarComo(["orders.index", "orders.handover"]);
    apiDaLista({ ...itemDaLista, status: "waiting_pickup", fulfillment_type: "pickup" });
    const chamadas: string[] = [];
    server.use(
      http.post(`${API}/orders/12/handover`, () => {
        chamadas.push("handover");
        return HttpResponse.json({ ...pedido, status: "completed" });
      }),
    );
    renderRotas("/pedidos");

    const menu = await abrirMenu();
    await userEvent.click(within(menu).getByRole("menuitem", { name: "Registrar retirada" }));
    const dialogo = await screen.findByRole("alertdialog");
    expect(chamadas).toEqual([]);
    await userEvent.click(within(dialogo).getByRole("button", { name: "Registrar retirada" }));

    await waitFor(() => expect(chamadas).toEqual(["handover"]));
  });

  it("solicita o cancelamento pelo menu, com o motivo", async () => {
    logarComo(["orders.index", "orders.request_cancel"]);
    apiDaLista(itemDaLista);
    renderRotas("/pedidos");

    const menu = await abrirMenu();
    await userEvent.click(within(menu).getByRole("menuitem", { name: "Solicitar cancelamento" }));

    expect(await screen.findByText(/Solicitar cancelamento de PED-0012/)).toBeInTheDocument();
  });
});

describe("PedidoDetalhePage", () => {
  function apiDoPedido(sobrescrever: Partial<typeof pedido> = {}) {
    const chamadas: { cancelamentos: unknown[]; solicitacoes: unknown[] } = {
      cancelamentos: [],
      solicitacoes: [],
    };
    server.use(
      http.get(`${API}/orders/12`, () => HttpResponse.json({ ...pedido, ...sobrescrever })),
      http.get(`${API}/orders/12/events`, () =>
        HttpResponse.json({
          data: [
            {
              id: 1,
              kind: "created",
              user: { id: 3, name: "Renata Alves" },
              from_status: null,
              to_status: "booked",
              note: null,
              data: {},
              created_at: "2026-11-13T15:02:00-03:00",
            },
          ],
        }),
      ),
      http.post(`${API}/orders/12/cancel`, async ({ request }) => {
        chamadas.cancelamentos.push(await request.json());
        return HttpResponse.json(pedido);
      }),
      http.post(`${API}/orders/12/cancellation_requests`, async ({ request }) => {
        chamadas.solicitacoes.push(await request.json());
        return HttpResponse.json(solicitacao, { status: 201 });
      }),
    );
    return chamadas;
  }

  it("mostra cliente, endereço, bolo com andares, valores e linha do tempo", async () => {
    logarComo(["orders.read", "orders.update"]);
    apiDoPedido();
    renderRotas("/pedidos/12");

    expect(await screen.findByRole("heading", { name: "PED-0012" })).toBeInTheDocument();
    expect(screen.getByText("(11) 98888-1111")).toBeInTheDocument();
    expect(screen.getByText("Rua das Flores, 120 · Apto 4")).toBeInTheDocument();
    expect(screen.getByText("Perto da padaria")).toBeInTheDocument();
    expect(screen.getByText(/1\. Bolo Frozen do Pedro/)).toBeInTheDocument();
    expect(
      screen.getByText(/Andar 1: Redondo 20 cm \(20 cm de diâmetro\) com Pão de ló, 2 camadas/),
    ).toBeInTheDocument();
    expect(screen.getByText("Recheios: Ninho com morango")).toBeInTheDocument();
    expect(await screen.findByText(/Pedido criado — Confirmado/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Editar" })).toHaveAttribute("href", "/pedidos/12/editar");
    // Valores só aparecem com os dados de preço (que a API só manda com orders.view_prices).
    expect(screen.getByText("Valores")).toBeInTheDocument();
  });

  it("esconde os valores quando a API não os manda (sem orders.view_prices)", async () => {
    logarComo(["orders.read"]);
    apiDoPedido({
      pricing: undefined,
      subtotal_cents: undefined,
      delivery_fee_cents: undefined,
      total_cents: undefined,
    });
    renderRotas("/pedidos/12");

    expect(await screen.findByRole("heading", { name: "PED-0012" })).toBeInTheDocument();
    expect(screen.queryByText("Valores")).not.toBeInTheDocument();
  });

  describe("decorações e bloqueio de cancelamento", () => {
    const comDecoracoes = (statusDoBolo: string) => ({
      items: [
        {
          ...pedido.items[0],
          status: statusDoBolo,
          has_decoration: true,
          decorations: [
            {
              id: 1,
              kind: "plaque" as const,
              description: "Nome do Pedro",
              depends_on_cake: false,
              status: "done" as const,
              done_at: "2026-11-14T10:00:00-03:00",
              done_by: { id: 7, name: "Marina Costa" },
            },
            {
              id: 2,
              kind: "glitter" as const,
              description: "Glitter dourado",
              depends_on_cake: true,
              status: "pending" as const,
              done_at: null,
            },
          ],
        },
      ],
    });

    it("mostra o checklist das decorações com o andamento de cada uma", async () => {
      logarComo(["orders.read"]);
      apiDoPedido(comDecoracoes("filled"));
      renderRotas("/pedidos/12");

      expect(await screen.findByText("Decorações (1/2 concluídas)")).toBeInTheDocument();
      expect(screen.getByText("Nome do Pedro")).toBeInTheDocument();
      expect(screen.getByText("Glitter dourado")).toBeInTheDocument();
      expect(screen.getByText("Concluída")).toBeInTheDocument();
      expect(screen.getByText("Pendente")).toBeInTheDocument();
      expect(screen.getByText(/por Marina Costa, 14\/11\/2026 10:00/)).toBeInTheDocument();
      expect(screen.getByText("Depende do bolo")).toBeInTheDocument();
    });

    it("bolo sem decorações diz 'Sem decoração'", async () => {
      logarComo(["orders.read"]);
      apiDoPedido();
      renderRotas("/pedidos/12");

      expect(await screen.findByText("Sem decoração.")).toBeInTheDocument();
    });

    it.each(["decorating", "iced", "decorated"])("com bolo %s o cancelamento fica desabilitado", async (etapa) => {
      logarComo(["orders.read", "orders.request_cancel", "orders.cancel"]);
      apiDoPedido(comDecoracoes(etapa));
      renderRotas("/pedidos/12");

      expect(await screen.findByRole("button", { name: "Cancelar pedido" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Solicitar cancelamento" })).toBeDisabled();
    });

    it("antes do glacê o cancelamento continua disponível", async () => {
      logarComo(["orders.read", "orders.cancel"]);
      apiDoPedido(comDecoracoes("filled"));
      renderRotas("/pedidos/12");

      expect(await screen.findByRole("button", { name: "Cancelar pedido" })).toBeEnabled();
    });
  });

  it("atendente solicita o cancelamento com o motivo", async () => {
    logarComo(["orders.read", "orders.request_cancel"]);
    const chamadas = apiDoPedido();
    renderRotas("/pedidos/12");

    await userEvent.click(await screen.findByRole("button", { name: "Solicitar cancelamento" }));
    const dialogo = await screen.findByRole("dialog");
    await userEvent.click(within(dialogo).getByRole("button", { name: "Enviar solicitação" }));
    expect(await within(dialogo).findByText("Descreva o motivo do cancelamento.")).toBeInTheDocument();

    await userEvent.type(within(dialogo).getByLabelText(/^Motivo/), "A cliente desistiu");
    await userEvent.click(within(dialogo).getByRole("button", { name: "Enviar solicitação" }));

    await waitFor(() =>
      expect(chamadas.solicitacoes).toEqual([
        { cancellation_request: { description: "A cliente desistiu" } },
      ]),
    );
  });

  it("admin cancela direto, com motivo obrigatório", async () => {
    logarComo(["orders.read", "orders.cancel"]);
    const chamadas = apiDoPedido();
    renderRotas("/pedidos/12");

    await userEvent.click(await screen.findByRole("button", { name: "Cancelar pedido" }));
    const dialogo = await screen.findByRole("dialog");
    await userEvent.type(within(dialogo).getByLabelText(/^Motivo/), "Erro de cadastro");
    await userEvent.click(within(dialogo).getByRole("button", { name: "Cancelar pedido" }));

    await waitFor(() =>
      expect(chamadas.cancelamentos).toEqual([{ cancellation_request: { description: "Erro de cadastro" } }]),
    );
  });

  it("pedido cancelado não oferece editar nem cancelar", async () => {
    logarComo(["orders.read", "orders.update", "orders.cancel", "orders.request_cancel"]);
    apiDoPedido({ status: "canceled" });
    renderRotas("/pedidos/12");

    expect(await screen.findByRole("heading", { name: "PED-0012" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Editar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancelar pedido" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Solicitar cancelamento" })).not.toBeInTheDocument();
  });

  it("a linha do tempo nomeia as camadas que entraram e saíram do forno", async () => {
    logarComo(["orders.read"]);
    apiDoPedido();
    const doForno = (id: number, kind: string, hora: string) => ({
      id,
      kind,
      user: { id: 4, name: "Carlos Souza" },
      from_status: null,
      to_status: null,
      note: null,
      data: {},
      created_at: `2026-11-14T${hora}:00-03:00`,
    });
    server.use(
      http.get(`${API}/orders/12/events`, () =>
        HttpResponse.json({
          data: [doForno(2, "bake_started", "07:20"), doForno(3, "bake_finished", "07:55")],
        }),
      ),
    );
    renderRotas("/pedidos/12");

    expect(await screen.findByText("Camada entrou no forno")).toBeInTheDocument();
    expect(screen.getByText("Camada saiu do forno")).toBeInTheDocument();
  });

  it("a linha do tempo diz quem fez cada coisa e nomeia a camada, a decoração e a entrega", async () => {
    logarComo(["orders.read"]);
    apiDoPedido();
    const evento = (id: number, kind: string, user: string, data: object, to_status: string | null = null) => ({
      id,
      kind,
      user: { id, name: user },
      from_status: null,
      to_status,
      note: null,
      data,
      created_at: `2026-11-14T0${id}:00:00-03:00`,
    });
    server.use(
      http.get(`${API}/orders/12/events`, () =>
        HttpResponse.json({
          data: [
            evento(1, "created", "Renata Alves", {}, "booked"),
            evento(2, "bake_started", "Carlos Souza", { item_position: 1, title: "Frozen", tier_level: 1, layer_index: 2 }),
            evento(
              3,
              "decoration_status_changed",
              "Marina Costa",
              { item_position: 1, title: "Frozen", decoration_kind: "glitter", decoration_description: "Dourado" },
              "done",
            ),
            evento(4, "handed_over", "Paula Reis", { fulfillment_type: "pickup" }, "completed"),
          ],
        }),
      ),
    );
    renderRotas("/pedidos/12");

    expect(await screen.findByText(/Pedido criado/)).toBeInTheDocument();
    // "Criado por" no detalhe e o evento na linha do tempo.
    expect(screen.getAllByText(/Renata Alves/).length).toBe(2);
    expect(screen.getByText(/Bolo 1 · Frozen: andar 1, camada 2 entrou no forno/)).toBeInTheDocument();
    expect(screen.getByText(/Carlos Souza/)).toBeInTheDocument();
    expect(screen.getByText(/Bolo 1 · Frozen · Decoração \(Glitter: Dourado\) concluída/)).toBeInTheDocument();
    expect(screen.getByText(/Marina Costa/)).toBeInTheDocument();
    expect(screen.getByText(/Retirada registrada/)).toBeInTheDocument();
    expect(screen.getByText(/Paula Reis/)).toBeInTheDocument();
  });

  it("a linha do tempo nomeia a etapa do bolo e a retirada ou entrega registrada", async () => {
    logarComo(["orders.read"]);
    apiDoPedido();
    const evento = (id: number, kind: string, data: Record<string, unknown>, para: string | null) => ({
      id,
      kind,
      user: { id: 4, name: "Paula Nunes" },
      from_status: null,
      to_status: para,
      note: null,
      data,
      created_at: "2026-11-14T08:00:00-03:00",
    });
    server.use(
      http.get(`${API}/orders/12/events`, () =>
        HttpResponse.json({
          data: [
            evento(2, "item_status_changed", { item_id: 31, item_position: 1, title: "Bolo Frozen" }, "filled"),
            evento(3, "handed_over", { fulfillment_type: "pickup" }, "completed"),
          ],
        }),
      ),
    );
    renderRotas("/pedidos/12");

    expect(await screen.findByText(/Bolo 1 · Bolo Frozen mudou de etapa — Recheado/)).toBeInTheDocument();
    expect(screen.getByText(/Retirada registrada — Concluído/)).toBeInTheDocument();
  });

  describe("registrar entrega ou retirada", () => {
    const aguardando = (tipo: "delivery" | "pickup") => ({
      status: tipo === "delivery" ? "waiting_delivery" : "waiting_pickup",
      fulfillment_type: tipo,
    });

    function apiDaEntrega(resposta?: () => Response) {
      const chamadas: string[] = [];
      server.use(
        http.post(`${API}/orders/12/handover`, () => {
          chamadas.push("handover");
          return resposta?.() ?? HttpResponse.json({ ...pedido, status: "completed" });
        }),
      );
      return chamadas;
    }

    it("confirma e registra a entrega de um pedido aguardando entrega", async () => {
      logarComo(["orders.read", "orders.handover"]);
      apiDoPedido(aguardando("delivery"));
      const chamadas = apiDaEntrega();
      renderRotas("/pedidos/12");

      await userEvent.click(await screen.findByRole("button", { name: "Registrar entrega" }));
      const dialogo = await screen.findByRole("alertdialog");
      expect(within(dialogo).getByText("Registrar a entrega?")).toBeInTheDocument();
      expect(chamadas).toEqual([]);
      await userEvent.click(within(dialogo).getByRole("button", { name: "Registrar entrega" }));

      await waitFor(() => expect(chamadas).toEqual(["handover"]));
    });

    it("o pedido para retirada pede a retirada", async () => {
      logarComo(["orders.read", "orders.handover"]);
      apiDoPedido(aguardando("pickup"));
      renderRotas("/pedidos/12");

      expect(await screen.findByRole("button", { name: "Registrar retirada" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Registrar entrega" })).not.toBeInTheDocument();
    });

    it("não oferece o botão sem orders.handover nem fora de aguardando entrega ou retirada", async () => {
      logarComo(["orders.read"]);
      apiDoPedido(aguardando("delivery"));
      const { unmount } = renderRotas("/pedidos/12");
      expect(await screen.findByRole("heading", { name: "PED-0012" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /^Registrar/ })).not.toBeInTheDocument();
      unmount();

      logarComo(["orders.read", "orders.handover"]);
      apiDoPedido({ status: "in_production" });
      renderRotas("/pedidos/12");
      expect(await screen.findByRole("heading", { name: "PED-0012" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /^Registrar/ })).not.toBeInTheDocument();
    });

    it("segunda tentativa (order_not_ready_for_handover) recarrega o pedido que outra pessoa já concluiu", async () => {
      logarComo(["orders.read", "orders.handover"]);
      apiDoPedido(aguardando("delivery"));
      const chamadas = apiDaEntrega(() =>
        HttpResponse.json(
          { code: "order_not_ready_for_handover", errors: ["O pedido não está pronto para a entrega."] },
          { status: 422 },
        ),
      );
      let leituras = 0;
      server.use(
        http.get(`${API}/orders/12`, () => {
          leituras += 1;
          // A segunda leitura (depois do erro) já traz o pedido concluído.
          return HttpResponse.json({ ...pedido, ...(leituras > 1 ? { status: "completed" } : aguardando("delivery")) });
        }),
      );
      renderRotas("/pedidos/12");

      await userEvent.click(await screen.findByRole("button", { name: "Registrar entrega" }));
      const dialogo = await screen.findByRole("alertdialog");
      await userEvent.click(within(dialogo).getByRole("button", { name: "Registrar entrega" }));

      await waitFor(() => expect(chamadas).toEqual(["handover"]));
      await waitFor(() => expect(screen.queryByRole("button", { name: "Registrar entrega" })).not.toBeInTheDocument());
      expect(leituras).toBeGreaterThan(1);
    });
  });
});

describe("SolicitacoesDeCancelamentoPage", () => {
  it("lista as pendentes e aprova depois da confirmação", async () => {
    logarComo(["orders.approve_cancel"]);
    const consultas: URL[] = [];
    const aprovadas: string[] = [];
    server.use(
      http.get(`${API}/cancellation_requests`, ({ request }) => {
        const url = new URL(request.url);
        consultas.push(url);
        return HttpResponse.json(paginar([solicitacao], url));
      }),
      http.post(`${API}/cancellation_requests/:id/approve`, ({ params }) => {
        aprovadas.push(String(params.id));
        return HttpResponse.json({ ...solicitacao, status: "approved" });
      }),
    );
    renderRotas("/administracao/solicitacoes-de-cancelamento");

    expect(await screen.findByText("A cliente desistiu da festa")).toBeInTheDocument();
    expect(screen.getByText(/Será descartado/)).toBeInTheDocument();
    expect(consultas[0].searchParams.get("status")).toBe("pending");

    await userEvent.click(screen.getByRole("button", { name: "Aprovar cancelamento" }));
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Aprovar" }),
    );

    await waitFor(() => expect(aprovadas).toEqual(["7"]));
  });

  it("nega sem cancelar e troca o filtro de situação", async () => {
    logarComo(["orders.approve_cancel"]);
    const consultas: URL[] = [];
    const negadas: string[] = [];
    server.use(
      http.get(`${API}/cancellation_requests`, ({ request }) => {
        const url = new URL(request.url);
        consultas.push(url);
        return HttpResponse.json(paginar([solicitacao], url));
      }),
      http.post(`${API}/cancellation_requests/:id/deny`, ({ params }) => {
        negadas.push(String(params.id));
        return HttpResponse.json({ ...solicitacao, status: "denied" });
      }),
    );
    renderRotas("/administracao/solicitacoes-de-cancelamento");

    await userEvent.click(await screen.findByRole("button", { name: "Negar" }));
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Negar" }),
    );
    await waitFor(() => expect(negadas).toEqual(["7"]));

    await userEvent.selectOptions(screen.getByLabelText("Situação"), "approved");
    await waitFor(() => expect(consultas.at(-1)?.searchParams.get("status")).toBe("approved"));
  });
});
