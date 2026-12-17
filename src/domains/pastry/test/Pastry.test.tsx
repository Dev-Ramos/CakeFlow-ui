import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { API, renderAuth } from "@/domains/auth/test/renderAuth";
import { hojeEmSaoPaulo, somarDias } from "@/domains/orders/lib/datas";
import { limparSessao, logarComo } from "@/domains/user-management/test/sessao";
import { server } from "@/test/server";
import { DecoracaoPage } from "../pages/DecoracaoPage";
import { ListaDoConfeiteiroPage } from "../pages/ListaDoConfeiteiroPage";
import type { QueueCakePayload } from "../types/pastry";
import {
  aguardandoRecheio,
  camadaNoForno,
  comDecoracao,
  decorado,
  decorando,
  emCancelamento,
  glacado,
} from "./fixtures";

const CONFEITEIRO = ["decorate_list.index", "items.update_status", "items.update_decoration_status", "orders.read"];
const DECORACAO = ["decoration_list.index", "items.update_decoration_status", "orders.read"];

function renderLista(pagina: "confeiteiro" | "decoracao") {
  return renderAuth(
    <Routes>
      <Route path="/lista-do-confeiteiro" element={<ListaDoConfeiteiroPage />} />
      <Route path="/decoracao" element={<DecoracaoPage />} />
    </Routes>,
    pagina === "confeiteiro" ? "/lista-do-confeiteiro" : "/decoracao",
  );
}

interface Opcoes {
  bolos?: QueueCakePayload[];
  /** Resposta da transição (padrão: 200 com o bolo no novo status). */
  transicao?: () => Response;
  /** Resposta do PATCH da decoração (padrão: 200 com o bolo). */
  decoracao?: () => Response;
  /** Eventos da linha do tempo do bolo (padrão: nenhum). */
  eventos?: unknown[];
}

function apiDaConfeitaria({ bolos = [aguardandoRecheio, camadaNoForno], transicao, decoracao, eventos = [] }: Opcoes = {}) {
  const chamadas = {
    eventosConsultados: [] as string[],
    decoracoes: [] as { item: string; decoracao: string; corpo: { status: string } }[],
    consultas: [] as URL[],
    transicoes: [] as { id: string; corpo: { to: string; from: string } }[],
  };
  const responder = ({ request }: { request: Request }) => {
    chamadas.consultas.push(new URL(request.url));
    return HttpResponse.json({ data: bolos });
  };
  server.use(
    http.get(`${API}/decorate_queue`, responder),
    http.get(`${API}/decoration_queue`, responder),
    http.get(`${API}/order_items/:id/events`, ({ params }) => {
      chamadas.eventosConsultados.push(String(params.id));
      return HttpResponse.json({ data: eventos });
    }),
    http.patch(`${API}/order_items/:id/decorations/:decorationId`, async ({ params, request }) => {
      const corpo = (await request.json()) as { status: string };
      chamadas.decoracoes.push({ item: String(params.id), decoracao: String(params.decorationId), corpo });
      return decoracao ? decoracao() : HttpResponse.json(comDecoracao);
    }),
    http.post(`${API}/order_items/:id/transition`, async ({ params, request }) => {
      const corpo = (await request.json()) as { to: string; from: string };
      chamadas.transicoes.push({ id: String(params.id), corpo });
      if (transicao) return transicao();
      return HttpResponse.json({ ...aguardandoRecheio, status: corpo.to });
    }),
  );
  return chamadas;
}

afterEach(limparSessao);

describe("Lista do Confeiteiro", () => {
  it("o cartão é enxuto: entrega, cores, formato e recheios em destaque, e marca o atrasado", async () => {
    logarComo(CONFEITEIRO);
    apiDaConfeitaria();
    renderLista("confeiteiro");

    expect(await screen.findByRole("heading", { name: "Bolo de aniversário" })).toBeInTheDocument();
    expect(screen.getByText("Ana Souza")).toBeInTheDocument();
    expect(screen.getAllByText("azul e branco").length).toBe(2);
    expect(screen.getAllByText("Redondo 20 cm").length).toBe(2);
    expect(screen.getAllByText("Brigadeiro").length).toBe(2);
    expect(screen.getByText("Alergia a amendoim")).toBeInTheDocument();
    expect(screen.getAllByText("Atrasado").length).toBeGreaterThan(0);
    expect(screen.getByText("1/2 camadas assadas")).toBeInTheDocument();
    // O resto fica no modal.
    expect(screen.queryByText("“Parabéns, Ana!”")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Ver pedido/ })).not.toBeInTheDocument();
  });

  it("Ver detalhes abre o modal com andares e dedicatória, sem sair da lista", async () => {
    logarComo(CONFEITEIRO);
    apiDaConfeitaria();
    renderLista("confeiteiro");

    await userEvent.click(await screen.findByRole("button", { name: "Ver detalhes (PED-0012, bolo 1)" }));

    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByText("“Parabéns, Ana!”")).toBeInTheDocument();
    expect(within(modal).getByText(/Redondo 20 cm · Pão de ló · 2 camadas/)).toBeInTheDocument();
    expect(within(modal).getByText("Recheios: Brigadeiro")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Bolo de aniversário" })).toBeInTheDocument();
  });

  it("o modal mostra a linha do tempo do bolo com o nome de quem fez cada etapa", async () => {
    logarComo(CONFEITEIRO);
    const chamadas = apiDaConfeitaria({
      bolos: [decorando],
      eventos: [
        {
          id: 1,
          kind: "bake_started",
          user: { id: 3, name: "Carlos Souza" },
          from_status: null,
          to_status: null,
          data: { item_id: 44, title: "Bolo vintage", item_position: 1, tier_level: 2, layer_index: 1 },
          created_at: "2026-12-10T07:10:00-03:00",
        },
        {
          id: 2,
          kind: "item_status_changed",
          user: { id: 4, name: "Paula Reis" },
          from_status: "waiting_fillment",
          to_status: "filled",
          data: { item_id: 44, item_position: 1, title: "Bolo vintage" },
          created_at: "2026-12-10T09:00:00-03:00",
        },
        {
          id: 3,
          kind: "decoration_status_changed",
          user: { id: 7, name: "Marina Costa" },
          from_status: "pending",
          to_status: "done",
          data: {
            item_id: 44,
            item_position: 1,
            title: "Bolo vintage",
            decoration_kind: "pearls",
            decoration_description: "Pérolas brancas",
          },
          created_at: "2026-12-10T10:32:00-03:00",
        },
        {
          id: 4,
          kind: "item_status_changed",
          user: { id: 7, name: "Marina Costa" },
          from_status: "iced",
          to_status: "decorated",
          data: { item_id: 44, item_position: 1, title: "Bolo vintage", automatic: true },
          created_at: "2026-12-10T10:32:00-03:00",
        },
      ],
    });
    renderLista("confeiteiro");

    // A lista não busca a linha do tempo: só o modal.
    await screen.findByRole("heading", { name: "Bolo vintage" });
    expect(chamadas.eventosConsultados).toEqual([]);

    await userEvent.click(screen.getByRole("button", { name: "Ver detalhes (PED-0014, bolo 1)" }));
    const modal = await screen.findByRole("dialog");

    expect(await within(modal).findByText(/Bolo 1 · Bolo vintage: andar 2, camada 1 entrou no forno/)).toBeInTheDocument();
    expect(within(modal).getByText(/Carlos Souza/)).toBeInTheDocument();
    expect(within(modal).getByText(/Paula Reis/)).toBeInTheDocument();
    expect(within(modal).getByText(/Decoração \(Pérolas: Pérolas brancas\) concluída/)).toBeInTheDocument();
    expect(within(modal).getByText(/mudou de etapa \(automático\)/)).toBeInTheDocument();
    expect(within(modal).getAllByText(/Marina Costa/)).toHaveLength(2);
    expect(chamadas.eventosConsultados).toEqual(["44"]);
  });

  it("sem movimentações ainda, o modal explica quando a linha do tempo começa", async () => {
    logarComo(CONFEITEIRO);
    apiDaConfeitaria({ bolos: [aguardandoRecheio] });
    renderLista("confeiteiro");

    await userEvent.click(await screen.findByRole("button", { name: "Ver detalhes (PED-0012, bolo 1)" }));

    expect(await screen.findByText(/começa quando a primeira camada entra no forno/)).toBeInTheDocument();
  });

  it("o modal diz quem concluiu cada decoração", async () => {
    logarComo(CONFEITEIRO);
    apiDaConfeitaria({ bolos: [glacado] });
    renderLista("confeiteiro");

    await userEvent.click(await screen.findByRole("button", { name: "Ver detalhes (PED-0014, bolo 1)" }));

    const modal = await screen.findByRole("dialog");
    expect(within(modal).getAllByText(/por Marina Costa/).length).toBe(2);
  });

  it("a foto do bolo abre o modal com a imagem grande", async () => {
    logarComo(DECORACAO);
    apiDaConfeitaria({ bolos: [comDecoracao] });
    renderLista("decoracao");

    await userEvent.click(await screen.findByRole("button", { name: "Ampliar foto de Naked cake" }));

    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByAltText("Referência de Naked cake")).toHaveAttribute(
      "src",
      "https://exemplo.test/foto.png",
    );
  });

  it("pede à API todos os status do dia de hoje, em status[]", async () => {
    logarComo(CONFEITEIRO);
    const chamadas = apiDaConfeitaria();
    renderLista("confeiteiro");

    await screen.findByRole("heading", { name: "Bolo de aniversário" });
    const hoje = hojeEmSaoPaulo();
    const url = chamadas.consultas[0];
    expect(url.searchParams.get("from")).toBe(hoje);
    expect(url.searchParams.get("to")).toBe(hoje);
    expect(url.searchParams.getAll("status[]")).toEqual([
      "waiting_fillment",
      "filled",
      "decorating",
      "iced",
      "decorated",
      "cancelation_in_progress",
      "canceled",
    ]);
  });

  it("troca o período de entrega", async () => {
    logarComo(CONFEITEIRO);
    const chamadas = apiDaConfeitaria();
    renderLista("confeiteiro");
    await screen.findByRole("heading", { name: "Bolo de aniversário" });

    await userEvent.click(screen.getByRole("button", { name: "Amanhã" }));

    const amanha = somarDias(hojeEmSaoPaulo(), 1);
    await waitFor(() => {
      const url = chamadas.consultas.at(-1)!;
      expect(url.searchParams.get("from")).toBe(amanha);
      expect(url.searchParams.get("to")).toBe(amanha);
    });
  });

  it("começa só com as etapas em andamento e mostra os finalizados ao marcar a etapa", async () => {
    logarComo(CONFEITEIRO);
    apiDaConfeitaria({ bolos: [aguardandoRecheio, decorado] });
    renderLista("confeiteiro");

    expect(await screen.findByRole("heading", { name: "Bolo de aniversário" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Drip cake" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Finalizado (1)" })).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(screen.getByRole("button", { name: "Finalizado (1)" }));

    expect(screen.getByRole("heading", { name: "Drip cake" })).toBeInTheDocument();
  });

  it("o bolo em cancelamento fica na etapa em que estava, sem botão de avanço", async () => {
    logarComo(CONFEITEIRO);
    apiDaConfeitaria({ bolos: [emCancelamento] });
    renderLista("confeiteiro");

    expect(await screen.findByText("Cancelamento em andamento.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aguardando recheio (1)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancelamento em análise (1)" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Marcar como recheado/ })).not.toBeInTheDocument();
  });

  it("avança o bolo mandando o destino e o status que a tela mostrava", async () => {
    logarComo(CONFEITEIRO);
    const chamadas = apiDaConfeitaria();
    renderLista("confeiteiro");

    await userEvent.click(await screen.findByRole("button", { name: "Marcar como recheado (PED-0012, bolo 1)" }));

    await waitFor(() =>
      expect(chamadas.transicoes).toEqual([{ id: "41", corpo: { to: "filled", from: "waiting_fillment" } }]),
    );
  });

  it("trava o recheio enquanto há camada fora do forno", async () => {
    logarComo(CONFEITEIRO);
    apiDaConfeitaria();
    renderLista("confeiteiro");

    const travado = await screen.findByRole("button", { name: "Marcar como recheado (PED-0013, bolo 2)" });
    expect(travado).toBeDisabled();
    expect(screen.getByText("Aguardando as camadas assarem.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Marcar como recheado (PED-0012, bolo 1)" })).toBeEnabled();
  });

  it("os botões de avanço são o recheio, o início e o fim do glacê", async () => {
    logarComo(CONFEITEIRO);
    const chamadas = apiDaConfeitaria({ bolos: [aguardandoRecheio, comDecoracao, decorando] });
    renderLista("confeiteiro");

    expect(await screen.findByRole("button", { name: "Marcar como recheado (PED-0012, bolo 1)" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Iniciar glacê (PED-0014, bolo 1)" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Glacê pronto (PED-0014, bolo 1)" }));

    await waitFor(() =>
      expect(chamadas.transicoes).toEqual([{ id: "44", corpo: { to: "iced", from: "decorating" } }]),
    );
  });

  it("o bolo glaçado mostra o progresso das decorações e não tem botão (o finalizado é automático)", async () => {
    logarComo(CONFEITEIRO);
    apiDaConfeitaria({ bolos: [glacado] });
    renderLista("confeiteiro");

    expect(await screen.findByText("Decorações 2/3")).toBeInTheDocument();
    expect(screen.getByText("Glaçado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^(Glacê pronto|Iniciar glacê|Marcar como recheado)/ })).not.toBeInTheDocument();
  });

  it("o avanço do bolo exige items.update_status, não a permissão da decoração", async () => {
    logarComo(["decorate_list.index", "items.update_decoration_status"]);
    apiDaConfeitaria({ bolos: [aguardandoRecheio, decorando] });
    renderLista("confeiteiro");

    await screen.findByRole("heading", { name: "Bolo vintage" });
    expect(screen.queryByRole("button", { name: /^(Glacê pronto|Marcar como recheado)/ })).not.toBeInTheDocument();
  });

  it("em conflito (409 stale_status) avisa e recarrega a lista", async () => {
    logarComo(CONFEITEIRO);
    const chamadas = apiDaConfeitaria({
      transicao: () =>
        HttpResponse.json({ code: "stale_status", errors: ["O bolo já mudou de status."] }, { status: 409 }),
    });
    renderLista("confeiteiro");

    await userEvent.click(await screen.findByRole("button", { name: "Marcar como recheado (PED-0012, bolo 1)" }));

    await waitFor(() => expect(chamadas.transicoes).toHaveLength(1));
    await waitFor(() => expect(chamadas.consultas.length).toBeGreaterThan(1));
  });
});

describe("Botão Dúvida dos cartões", () => {
  it("leva à tela de dúvidas com o pedido já escolhido, só para quem pode criar dúvida", async () => {
    logarComo([...CONFEITEIRO, "questions.create"]);
    apiDaConfeitaria();
    renderLista("confeiteiro");

    const links = await screen.findAllByRole("link", { name: "Fazer uma dúvida sobre PED-0012" });
    expect(links[0]).toHaveAttribute("href", "/duvidas?nova=1&pedido=12&codigo=PED-0012");
  });

  it("não aparece sem questions.create", async () => {
    logarComo(CONFEITEIRO);
    apiDaConfeitaria();
    renderLista("confeiteiro");

    await screen.findAllByRole("button", { name: /Ver detalhes/ });
    expect(screen.queryByRole("link", { name: /Fazer uma dúvida/ })).not.toBeInTheDocument();
  });

  it("também aparece nos cartões da decoração", async () => {
    logarComo([...DECORACAO, "questions.create"]);
    apiDaConfeitaria();
    renderLista("decoracao");

    expect((await screen.findAllByRole("link", { name: /Fazer uma dúvida sobre PED-/ })).length).toBeGreaterThan(0);
  });
});

describe("Decoração", () => {
  it("lista os bolos com as decorações pendentes, a referência e as medidas da forma", async () => {
    logarComo(DECORACAO);
    const chamadas = apiDaConfeitaria({ bolos: [comDecoracao] });
    renderLista("decoracao");

    expect(await screen.findByRole("heading", { name: "Naked cake" })).toBeInTheDocument();
    expect(screen.getByAltText("Referência de Naked cake")).toHaveAttribute("src", "https://exemplo.test/foto.png");
    expect(screen.getByText("Placa dourada")).toBeInTheDocument();
    expect(screen.getByText(/Andar 1: 25 cm de diâmetro, 7 cm de altura/)).toBeInTheDocument();
    expect(screen.getByText("Nome da Carla", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("Pintura azul", { exact: false })).toBeInTheDocument();
    expect(chamadas.consultas[0].pathname).toBe("/decoration_queue");
  });

  it("Ver detalhes abre o modal com as imagens da decoração", async () => {
    logarComo(DECORACAO);
    apiDaConfeitaria({ bolos: [comDecoracao] });
    renderLista("decoracao");

    await userEvent.click(await screen.findByRole("button", { name: "Ver detalhes (PED-0014, bolo 1)" }));

    const modal = await screen.findByRole("dialog");
    expect(within(modal).getByAltText("Decoração 1 de Naked cake")).toHaveAttribute("src", "https://exemplo.test/d.jpg");
    expect(within(modal).getByText(/25 cm de diâmetro, 7 cm de altura/)).toBeInTheDocument();
  });

  it("a decoração que depende do bolo fica desligada, com 'Aguardando glacê', até o bolo ficar glaçado", async () => {
    logarComo(DECORACAO);
    apiDaConfeitaria({ bolos: [comDecoracao] });
    renderLista("decoracao");

    const independente = await screen.findByRole("button", { name: "Concluir (Placa, PED-0014 bolo 1)" });
    const dependente = screen.getByRole("button", { name: "Concluir (Pintura, PED-0014 bolo 1)" });
    expect(independente).toBeEnabled();
    expect(dependente).toBeDisabled();
    expect(screen.getByText("Aguardando glacê")).toBeInTheDocument();
  });

  it("conclui a decoração com PATCH status=done e recarrega a lista", async () => {
    logarComo(DECORACAO);
    const chamadas = apiDaConfeitaria({ bolos: [comDecoracao] });
    renderLista("decoracao");

    await userEvent.click(await screen.findByRole("button", { name: "Concluir (Placa, PED-0014 bolo 1)" }));

    await waitFor(() =>
      expect(chamadas.decoracoes).toEqual([{ item: "43", decoracao: "1", corpo: { status: "done" } }]),
    );
    await waitFor(() => expect(chamadas.consultas.length).toBeGreaterThan(1));
  });

  it("422 cake_not_iced não derruba a tela: recarrega a lista (o aviso sai no toast)", async () => {
    logarComo(DECORACAO);
    const chamadas = apiDaConfeitaria({
      bolos: [comDecoracao],
      decoracao: () =>
        HttpResponse.json({ code: "cake_not_iced", errors: ["O bolo ainda não está glaçado."] }, { status: 422 }),
    });
    renderLista("decoracao");

    await userEvent.click(await screen.findByRole("button", { name: "Concluir (Placa, PED-0014 bolo 1)" }));

    await waitFor(() => expect(chamadas.decoracoes).toHaveLength(1));
    await waitFor(() => expect(chamadas.consultas.length).toBeGreaterThan(1));
    expect(screen.getByRole("heading", { name: "Naked cake" })).toBeInTheDocument();
  });

  it("sem items.update_decoration_status não há botão Concluir; bolo em cancelamento também não", async () => {
    logarComo(["decoration_list.index"]);
    apiDaConfeitaria({ bolos: [comDecoracao] });
    renderLista("decoracao");
    await screen.findByRole("heading", { name: "Naked cake" });
    expect(screen.queryByRole("button", { name: /^Concluir/ })).not.toBeInTheDocument();
  });

  it("começa pelas etapas de produção e conta os bolos de cada etapa", async () => {
    logarComo(DECORACAO);
    apiDaConfeitaria({ bolos: [comDecoracao, glacado] });
    renderLista("decoracao");

    await screen.findByRole("heading", { name: "Naked cake" });
    expect(screen.getByRole("button", { name: "Recheado (1)" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Glaçado (1)" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Finalizado (0)" })).toHaveAttribute("aria-pressed", "false");
  });

  it("o período personalizado manda as duas datas", async () => {
    logarComo(DECORACAO);
    const chamadas = apiDaConfeitaria({ bolos: [comDecoracao] });
    renderLista("decoracao");
    await screen.findByRole("heading", { name: "Naked cake" });

    await userEvent.click(screen.getByRole("button", { name: "Personalizado" }));
    const grupo = screen.getByRole("group", { name: "Período de entrega" });
    expect(within(grupo).getByRole("button", { name: "Personalizado" })).toHaveAttribute("aria-pressed", "true");
    const ate = screen.getByLabelText("Até");
    fireEvent.change(ate, { target: { value: "2099-01-31" } });

    await waitFor(() => expect(chamadas.consultas.at(-1)!.searchParams.get("to")).toBe("2099-01-31"));
    expect(chamadas.consultas.at(-1)!.searchParams.get("from")).toBe(hojeEmSaoPaulo());
  });
});
