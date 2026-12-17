import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { API, renderAuth } from "@/domains/auth/test/renderAuth";
import { limparSessao, logarComo } from "@/domains/user-management/test/sessao";
import { server } from "@/test/server";
import { ConfirmProvider } from "@/ui/confirm/ConfirmProvider";
import { DuvidasPage } from "../pages/DuvidasPage";
import type { ChatPayload, MessagePayload } from "../types/doubt";
import {
  chatDePedidoCancelado,
  chatObservado,
  chatParaMim,
  chatQueFiz,
  detalheDoChat,
  mensagensDoChat,
  paginado,
} from "./fixtures";

const USUARIO = ["questions.index", "questions.create"];
const SUPERVISOR = [...USUARIO, "questions.read_all", "orders.read"];

function renderDuvidas(rota = "/duvidas") {
  return renderAuth(
    <ConfirmProvider>
      <Routes>
        <Route path="/duvidas" element={<DuvidasPage />} />
        <Route path="/duvidas/:chatId" element={<DuvidasPage />} />
      </Routes>
    </ConfirmProvider>,
    rota,
  );
}

interface Opcoes {
  chats?: ChatPayload[];
  mensagens?: MessagePayload[];
  podeResponder?: boolean;
}

function apiDeDuvidas({ chats = [chatQueFiz, chatParaMim], mensagens = mensagensDoChat, podeResponder = true }: Opcoes = {}) {
  const chamadas = {
    consultas: [] as URL[],
    criacoes: [] as unknown[],
    envios: [] as { chat: string; corpo: unknown }[],
    leituras: [] as string[],
  };
  server.use(
    http.get(`${API}/question_chats`, ({ request }) => {
      const url = new URL(request.url);
      chamadas.consultas.push(url);
      return HttpResponse.json(paginado(chats, { unread_chats: 1 }));
    }),
    http.get(`${API}/question_chats/recipients`, () =>
      HttpResponse.json({ data: [{ value: 4, label: "Júlia", hint: "Confeiteiro" }] }),
    ),
    http.get(`${API}/question_chats/orders`, () =>
      HttpResponse.json({ data: [{ value: 12, label: "PED-0012 · Ana Souza", hint: "Hoje 11:30" }] }),
    ),
    http.get(`${API}/question_chats/participants`, () =>
      HttpResponse.json({ data: [{ value: 4, label: "Júlia", hint: "Confeiteiro" }] }),
    ),
    http.get(`${API}/question_chats/:id/messages`, () => HttpResponse.json({ data: mensagens })),
    http.post(`${API}/question_chats/:id/messages`, async ({ params, request }) => {
      const corpo = (await request.json()) as { message: { body: string } };
      chamadas.envios.push({ chat: String(params.id), corpo });
      return HttpResponse.json(
        { id: 99, body: corpo.message.body, created_at: "2026-11-14T11:00:00-03:00", author: mensagensDoChat[1].author },
        { status: 201 },
      );
    }),
    http.post(`${API}/question_chats/:id/read`, ({ params }) => {
      chamadas.leituras.push(String(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${API}/question_chats/:id`, ({ params }) => {
      const chat = chats.find((c) => String(c.id) === params.id) ?? chats[0];
      return HttpResponse.json(detalheDoChat(chat, podeResponder));
    }),
    http.post(`${API}/question_chats`, async ({ request }) => {
      chamadas.criacoes.push(await request.json());
      return HttpResponse.json(detalheDoChat(chatQueFiz), { status: 201 });
    }),
  );
  return chamadas;
}

afterEach(limparSessao);

describe("Dúvidas: lista de conversas", () => {
  it("mostra as conversas com de quem para quem, tags, papel, não lidas e pedido cancelado", async () => {
    logarComo(USUARIO);
    apiDeDuvidas({ chats: [chatQueFiz, chatParaMim, chatDePedidoCancelado] });
    renderDuvidas();

    const lista = await screen.findByRole("region", { name: "Conversas" });
    expect(await within(lista).findByText("PED-0012 • Ana Souza")).toBeInTheDocument();
    // Duas conversas minhas (a do pedido cancelado repete a de-para).
    expect(within(lista).getAllByText("Super Admin → Júlia").length).toBe(2);
    expect(within(lista).getByText("Júlia → Super Admin")).toBeInTheDocument();
    expect(within(lista).getAllByText("Você perguntou").length).toBe(2);
    expect(within(lista).getByText("Para você")).toBeInTheDocument();
    expect(within(lista).getAllByText("Decoração").length).toBe(2);
    expect(within(lista).getByText("Horário de entrega")).toBeInTheDocument();
    // Selo de mensagens não vistas e pedido cancelado.
    expect(within(lista).getByText(/^2/)).toBeInTheDocument();
    expect(within(lista).getByText("Cancelado")).toBeInTheDocument();
    expect(within(lista).getByText("Entrega cancelada")).toBeInTheDocument();
    expect(within(lista).getByText("3 conversas")).toBeInTheDocument();
  });

  it("quem não é supervisor não vê os filtros e a API não recebe os filtros de supervisão", async () => {
    logarComo(USUARIO);
    const chamadas = apiDeDuvidas();
    renderDuvidas();

    await screen.findByText("PED-0012 • Ana Souza");
    expect(screen.queryByRole("search", { name: /Filtros/ })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Usuário")).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Buscar conversas"), "rosa");
    await waitFor(() => expect(chamadas.consultas.at(-1)?.searchParams.get("search")).toBe("rosa"));
    const ultima = chamadas.consultas.at(-1)!;
    expect(ultima.searchParams.has("user_id")).toBe(false);
    expect(ultima.searchParams.has("tags[]")).toBe(false);
    expect(ultima.searchParams.has("order_status[]")).toBe(false);
  });

  it("o Super Admin filtra por usuário, período, situação do pedido e tag, e vê as conversas de outros", async () => {
    logarComo(SUPERVISOR);
    const chamadas = apiDeDuvidas({ chats: [chatQueFiz, chatObservado] });
    renderDuvidas();

    expect(await screen.findByText("Somente leitura de supervisão")).toBeInTheDocument();
    // Com cargos ao lado dos nomes.
    expect(screen.getByText("Júlia (Confeiteiro) → Paula (Designer)")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("combobox", { name: "Usuário" }));
    await userEvent.click(await screen.findByRole("option", { name: /Júlia/ }));
    await userEvent.selectOptions(screen.getByLabelText("Situação do pedido"), "booked");
    await userEvent.click(screen.getByRole("button", { name: "Decoração" }));
    await userEvent.click(screen.getByRole("button", { name: "Horário de entrega" }));
    await userEvent.type(screen.getByLabelText("Data inicial"), "2026-11-01");
    await userEvent.type(screen.getByLabelText("Data final"), "2026-11-30");

    await waitFor(() => {
      const url = chamadas.consultas.at(-1)!;
      expect(url.searchParams.get("user_id")).toBe("4");
      expect(url.searchParams.getAll("order_status[]")).toEqual(["booked"]);
      expect(url.searchParams.getAll("tags[]")).toEqual(["decoration", "delivery_time"]);
      expect(url.searchParams.get("from")).toBe("2026-11-01");
      expect(url.searchParams.get("to")).toBe("2026-11-30");
    });

    await userEvent.click(screen.getByRole("button", { name: /Limpar filtros/ }));
    await waitFor(() => expect(chamadas.consultas.at(-1)!.searchParams.has("tags[]")).toBe(false));
    expect(chamadas.consultas.at(-1)!.searchParams.has("user_id")).toBe(false);
  });
});

describe("Dúvidas: chat", () => {
  it("abre a conversa com participantes, tags e mensagens, e o link do pedido só com orders.read", async () => {
    logarComo(SUPERVISOR);
    apiDeDuvidas();
    renderDuvidas("/duvidas/7");

    expect(await screen.findByRole("heading", { name: "PED-0012 • Ana Souza" })).toBeInTheDocument();
    expect(screen.getByText("Bolo Frozen Encantado (2 andares)")).toBeInTheDocument();
    const mensagens = await screen.findByRole("log", { name: "Mensagens" });
    expect(within(mensagens).getByText("A cliente quer mudar a cor do glacê?")).toBeInTheDocument();
    expect(within(mensagens).getByText("Pode manter rosa claro no detalhe.")).toBeInTheDocument();
    expect(within(mensagens).getAllByText("• Confeiteiro").length).toBe(1);
    expect(within(mensagens).getByText("• Super Admin")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver pedido completo/ })).toHaveAttribute("href", "/pedidos/12");
  });

  it("sem orders.read não mostra o link do pedido", async () => {
    logarComo(USUARIO);
    apiDeDuvidas();
    renderDuvidas("/duvidas/7");

    await screen.findByRole("log", { name: "Mensagens" });
    expect(screen.queryByRole("link", { name: /Ver pedido completo/ })).not.toBeInTheDocument();
  });

  it("marca o chat como lido ao abrir uma conversa com mensagens não vistas", async () => {
    logarComo(USUARIO);
    const chamadas = apiDeDuvidas({ chats: [chatParaMim] });
    renderDuvidas("/duvidas/8");

    await screen.findByRole("log", { name: "Mensagens" });
    await waitFor(() => expect(chamadas.leituras).toEqual(["8"]));
  });

  it("não marca como lido quando não há mensagem nova", async () => {
    logarComo(USUARIO);
    const chamadas = apiDeDuvidas({ chats: [chatQueFiz] });
    renderDuvidas("/duvidas/7");

    await screen.findByRole("log", { name: "Mensagens" });
    expect(chamadas.leituras).toEqual([]);
  });

  it("envia a mensagem e limpa a caixa", async () => {
    logarComo(USUARIO);
    const chamadas = apiDeDuvidas();
    renderDuvidas("/duvidas/7");

    const caixa = await screen.findByLabelText("Mensagem sobre PED-0012");
    expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();
    await userEvent.type(caixa, "Perfeito, obrigada!");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(chamadas.envios).toEqual([{ chat: "7", corpo: { message: { body: "Perfeito, obrigada!" } } }]));
    await waitFor(() => expect(caixa).toHaveValue(""));
  });

  it("o Super Admin observando responde como ele mesmo", async () => {
    logarComo(SUPERVISOR);
    apiDeDuvidas({ chats: [chatObservado] });
    renderDuvidas("/duvidas/9");

    expect(await screen.findByText(/Respondendo como/)).toHaveTextContent("Super Admin (Super Admin)");
  });

  it("sem permissão para responder, só lê", async () => {
    logarComo(["questions.index"]);
    apiDeDuvidas({ podeResponder: false });
    renderDuvidas("/duvidas/7");

    expect(await screen.findByText(/não tem permissão para responder/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Mensagem sobre PED-0012")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nova dúvida" })).not.toBeInTheDocument();
  });
});

describe("Dúvidas: nova dúvida", () => {
  it("escolhe o destinatário, o pedido e as tags e abre o chat criado", async () => {
    logarComo(USUARIO);
    const chamadas = apiDeDuvidas({ chats: [chatQueFiz] });
    renderDuvidas();

    await userEvent.click(await screen.findByRole("button", { name: "Nova dúvida" }));
    const dialogo = await screen.findByRole("dialog", { name: "Nova dúvida" });

    await userEvent.click(within(dialogo).getByRole("combobox", { name: /Para quem é a dúvida/ }));
    await userEvent.click(await within(dialogo).findByRole("option", { name: /Júlia/ }));
    await userEvent.click(within(dialogo).getByRole("combobox", { name: /Pedido/ }));
    await userEvent.click(await within(dialogo).findByRole("option", { name: /PED-0012/ }));
    await userEvent.click(within(dialogo).getByRole("button", { name: "Dúvida de decoração" }));
    await userEvent.type(within(dialogo).getByLabelText(/Mensagem/), "Qual a cor da fita?");
    expect(within(dialogo).getByText("19 / 600 caracteres")).toBeInTheDocument();
    await userEvent.click(within(dialogo).getByRole("button", { name: "Enviar dúvida" }));

    await waitFor(() =>
      expect(chamadas.criacoes).toEqual([
        { question_chat: { order_id: 12, recipient_id: 4, tags: ["decoration"], body: "Qual a cor da fita?" } },
      ]),
    );
    // Vai para o chat criado (id 7) e o modal fecha.
    expect(await screen.findByRole("heading", { name: "PED-0012 • Ana Souza" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Nova dúvida" })).not.toBeInTheDocument();
  });

  it("exige destinatário, pedido, ao menos uma tag e a mensagem", async () => {
    logarComo(USUARIO);
    const chamadas = apiDeDuvidas();
    renderDuvidas("/duvidas?nova=1");

    const dialogo = await screen.findByRole("dialog", { name: "Nova dúvida" });
    await userEvent.click(within(dialogo).getByRole("button", { name: "Enviar dúvida" }));

    expect(await within(dialogo).findByText("Escolha para quem é a dúvida.")).toBeInTheDocument();
    expect(within(dialogo).getByText("Escolha o pedido.")).toBeInTheDocument();
    expect(within(dialogo).getByText("Marque ao menos uma tag.")).toBeInTheDocument();
    expect(within(dialogo).getByText("Escreva a dúvida.")).toBeInTheDocument();
    expect(chamadas.criacoes).toEqual([]);
  });

  it("vindo do botão Dúvida de um cartão, o pedido já vem escolhido", async () => {
    logarComo(USUARIO);
    apiDeDuvidas();
    renderDuvidas("/duvidas?nova=1&pedido=12&codigo=PED-0012");

    const dialogo = await screen.findByRole("dialog", { name: "Nova dúvida" });
    expect(within(dialogo).getByRole("combobox", { name: /Pedido/ })).toHaveTextContent("PED-0012");
  });

  it("sem questions.create não abre o modal nem mostra o botão", async () => {
    logarComo(["questions.index"]);
    apiDeDuvidas();
    renderDuvidas("/duvidas?nova=1");

    await screen.findByText("PED-0012 • Ana Souza");
    expect(screen.queryByRole("dialog", { name: "Nova dúvida" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nova dúvida" })).not.toBeInTheDocument();
  });
});
