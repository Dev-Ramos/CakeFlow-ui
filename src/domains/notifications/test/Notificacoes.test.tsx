import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Route, Routes, useLocation } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { API, renderAuth } from "@/domains/auth/test/renderAuth";
import { limparSessao, logarComo } from "@/domains/user-management/test/sessao";
import { server } from "@/test/server";
import { ConfirmProvider } from "@/ui/confirm/ConfirmProvider";
import { SinoDeNotificacoes } from "../components/SinoDeNotificacoes";
import { NotificacoesPage } from "../pages/NotificacoesPage";
import type { NotificationPayload } from "../types/notification";

const julia = { id: 4, name: "Júlia", roles: ["Confeiteiro"], image_url: null };
const lucia = { id: 1, name: "Dona Lúcia", roles: ["superadmin"], image_url: null };

const nova: NotificationPayload = {
  id: 90,
  kind: "question_chat_created",
  read_at: null,
  created_at: "2026-11-14T10:14:00-03:00",
  actor: julia,
  question_chat_id: 7,
  question_message_id: 30,
  order: { id: 12, code: "PED-0012", customer_name: "Ana Souza" },
  tags: ["decoration"],
  excerpt: "Pode manter rosa claro no detalhe dos babados?",
};
const resposta: NotificationPayload = {
  ...nova,
  id: 91,
  kind: "question_message_created",
  actor: lucia,
  question_chat_id: 8,
  order: { id: 15, code: "PED-0015", customer_name: "Carlos Eduardo" },
  tags: ["delivery_time"],
  excerpt: "Cliente pediu para antecipar a entrega.",
};
const lida: NotificationPayload = {
  ...nova,
  id: 92,
  read_at: "2026-11-14T11:00:00-03:00",
  question_chat_id: null,
  order: { id: 13, code: "PED-0013", customer_name: "Bruno Lima" },
  excerpt: "Andar reaproveitado.",
};

function Destino() {
  return <p>Destino: {useLocation().pathname}</p>;
}

interface Opcoes {
  notificacoes?: NotificationPayload[];
  naoLidas?: number;
}

function apiDeNotificacoes({ notificacoes = [nova, resposta], naoLidas = notificacoes.filter((n) => !n.read_at).length }: Opcoes = {}) {
  const chamadas = {
    consultas: [] as URL[],
    lidas: [] as string[],
    todasLidas: 0,
  };
  server.use(
    http.get(`${API}/notifications/unread_count`, () =>
      HttpResponse.json({ unread_notifications: naoLidas, unread_chats: 1 }),
    ),
    http.get(`${API}/notifications/actors`, () =>
      HttpResponse.json({ data: [{ value: 4, label: "Júlia", hint: "Confeiteiro" }] }),
    ),
    http.get(`${API}/notifications`, ({ request }) => {
      const url = new URL(request.url);
      chamadas.consultas.push(url);
      const lista = url.searchParams.get("unread") === "true" ? notificacoes.filter((n) => !n.read_at) : notificacoes;
      return HttpResponse.json({
        data: lista,
        meta: { page: 1, limit: 10, count: lista.length, pages: 1, unread_count: naoLidas },
      });
    }),
    http.patch(`${API}/notifications/:id/read`, ({ params }) => {
      chamadas.lidas.push(String(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${API}/notifications/read_all`, () => {
      chamadas.todasLidas += 1;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return chamadas;
}

function renderSino() {
  return renderAuth(
    <ConfirmProvider>
      <SinoDeNotificacoes />
      <Routes>
        <Route path="*" element={<Destino />} />
      </Routes>
    </ConfirmProvider>,
  );
}

function renderPagina() {
  return renderAuth(
    <ConfirmProvider>
      <Routes>
        <Route path="/notificacoes" element={<NotificacoesPage />} />
        <Route path="*" element={<Destino />} />
      </Routes>
    </ConfirmProvider>,
    "/notificacoes",
  );
}

afterEach(limparSessao);

describe("Sino de notificações", () => {
  it("mostra o contador de não lidas no sino", async () => {
    logarComo([]);
    apiDeNotificacoes({ naoLidas: 4 });
    renderSino();

    expect(await screen.findByRole("button", { name: "Notificações, 4 não lidas" })).toBeInTheDocument();
  });

  it("sem notificações novas, o sino fica sem contador e o dropdown mostra que está em dia", async () => {
    logarComo([]);
    apiDeNotificacoes({ notificacoes: [lida], naoLidas: 0 });
    renderSino();

    const sino = await screen.findByRole("button", { name: "Notificações" });
    await userEvent.click(sino);

    const dropdown = await screen.findByRole("dialog", { name: "Notificações" });
    expect(await within(dropdown).findByText("Você está em dia!")).toBeInTheDocument();
    expect(within(dropdown).getByRole("button", { name: /Marcar todas como lidas/ })).toBeDisabled();
    expect(within(dropdown).getByRole("link", { name: /Ver todas as notificações/ })).toHaveAttribute(
      "href",
      "/notificacoes",
    );
  });

  it("abre o dropdown só com as não lidas, da mais recente para a mais antiga", async () => {
    logarComo([]);
    const chamadas = apiDeNotificacoes({ notificacoes: [nova, resposta, lida] });
    renderSino();

    await userEvent.click(await screen.findByRole("button", { name: /Notificações, 2 não lidas/ }));
    const dropdown = await screen.findByRole("dialog", { name: "Notificações" });

    expect(await within(dropdown).findByText("Nova dúvida de Júlia sobre PED-0012")).toBeInTheDocument();
    expect(within(dropdown).getByText("Dona Lúcia enviou uma mensagem no PED-0015")).toBeInTheDocument();
    expect(within(dropdown).queryByText(/PED-0013/)).not.toBeInTheDocument();
    expect(within(dropdown).getByText("2 novas")).toBeInTheDocument();
    expect(within(dropdown).getByText("Decoração")).toBeInTheDocument();
    expect(chamadas.consultas.at(-1)?.searchParams.get("unread")).toBe("true");
  });

  it("clicar numa notificação marca como lida, fecha o dropdown e abre o chat", async () => {
    logarComo([]);
    const chamadas = apiDeNotificacoes();
    renderSino();

    await userEvent.click(await screen.findByRole("button", { name: /Notificações, 2 não lidas/ }));
    await userEvent.click(await screen.findByRole("link", { name: /Nova dúvida de Júlia sobre PED-0012/ }));

    await waitFor(() => expect(chamadas.lidas).toEqual(["90"]));
    expect(screen.queryByRole("dialog", { name: "Notificações" })).not.toBeInTheDocument();
    expect(screen.getByText("Destino: /duvidas/7")).toBeInTheDocument();
  });

  it("marcar todas como lidas pede confirmação e só então marca", async () => {
    logarComo([]);
    const chamadas = apiDeNotificacoes();
    renderSino();

    await userEvent.click(await screen.findByRole("button", { name: /Notificações, 2 não lidas/ }));
    const dropdown = await screen.findByRole("dialog", { name: "Notificações" });
    await userEvent.click(await within(dropdown).findByRole("button", { name: /Marcar todas como lidas/ }));

    const confirmacao = await screen.findByRole("alertdialog");
    expect(within(confirmacao).getByText("Marcar todas como lidas?")).toBeInTheDocument();
    expect(within(confirmacao).getByText(/As 2 notificações novas serão marcadas como vistas/)).toBeInTheDocument();

    // Cancelar não marca nada.
    await userEvent.click(within(confirmacao).getByRole("button", { name: "Cancelar" }));
    expect(chamadas.todasLidas).toBe(0);

    await userEvent.click(await within(await screen.findByRole("dialog", { name: "Notificações" })).findByRole("button", { name: /Marcar todas como lidas/ }));
    await userEvent.click(await within(await screen.findByRole("alertdialog")).findByRole("button", { name: "Marcar como lidas" }));
    await waitFor(() => expect(chamadas.todasLidas).toBe(1));
  });
});

describe("Tela de Notificações", () => {
  it("lista todas, lidas e não lidas, e abre o chat da notificação", async () => {
    logarComo([]);
    const chamadas = apiDeNotificacoes({ notificacoes: [nova, resposta, lida] });
    renderPagina();

    const lista = await screen.findByRole("list", { name: "Lista de notificações" });
    expect(await within(lista).findByText("Nova dúvida de Júlia sobre PED-0012")).toBeInTheDocument();
    expect(within(lista).getByText("Dona Lúcia enviou uma mensagem no PED-0015")).toBeInTheDocument();
    expect(within(lista).getByText("Nova dúvida de Júlia sobre PED-0013")).toBeInTheDocument();
    expect(within(lista).getAllByRole("img", { name: "Não lida" }).length).toBe(2);
    expect(chamadas.consultas[0].searchParams.has("unread")).toBe(false);

    await userEvent.click(within(lista).getByRole("button", { name: "Abrir chat do PED-0012" }));
    await waitFor(() => expect(chamadas.lidas).toEqual(["90"]));
    expect(await screen.findByText("Destino: /duvidas/7")).toBeInTheDocument();
  });

  it("envia os filtros ao servidor e limpa", async () => {
    logarComo([]);
    const chamadas = apiDeNotificacoes();
    renderPagina();

    await screen.findByRole("list", { name: "Lista de notificações" });
    await userEvent.selectOptions(screen.getByLabelText("Situação"), "nao-lidas");
    await userEvent.selectOptions(screen.getByLabelText("Tag"), "decoration");
    await userEvent.type(screen.getByLabelText("Pedido"), "PED-0012");
    await userEvent.type(screen.getByLabelText("Data inicial"), "2026-11-01");
    await userEvent.type(screen.getByLabelText("Data final"), "2026-11-30");
    await userEvent.click(screen.getByRole("combobox", { name: "Remetente" }));
    await userEvent.click(await screen.findByRole("option", { name: /Júlia/ }));

    await waitFor(() => {
      const url = chamadas.consultas.at(-1)!;
      expect(url.searchParams.get("unread")).toBe("true");
      expect(url.searchParams.getAll("tags[]")).toEqual(["decoration"]);
      expect(url.searchParams.get("order_search")).toBe("PED-0012");
      expect(url.searchParams.get("from")).toBe("2026-11-01");
      expect(url.searchParams.get("to")).toBe("2026-11-30");
      expect(url.searchParams.get("actor_id")).toBe("4");
    });

    await userEvent.click(screen.getByRole("button", { name: /Limpar filtros/ }));
    await waitFor(() => {
      const url = chamadas.consultas.at(-1)!;
      expect(url.searchParams.has("unread")).toBe(false);
      expect(url.searchParams.has("actor_id")).toBe(false);
    });
  });

  it("marcar todas como lidas fica desligado quando não há novas", async () => {
    logarComo([]);
    apiDeNotificacoes({ notificacoes: [lida], naoLidas: 0 });
    renderPagina();

    await screen.findByRole("list", { name: "Lista de notificações" });
    expect(screen.getByRole("button", { name: /Marcar todas como lidas/ })).toBeDisabled();
  });
});
