import { useState } from "react";
import { MessageSquarePlus, MessagesSquare, Search } from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { useAuth } from "@/domains/auth/hooks/useAuth";
import { Alert } from "@/ui/components/Alert";
import { Button } from "@/ui/components/Button";
import { EmptyState } from "@/ui/components/EmptyState";
import { Input } from "@/ui/components/Input";
import { LoadingState } from "@/ui/components/LoadingState";
import { PageHeader } from "@/ui/components/PageHeader";
import { PageShell } from "@/ui/components/PageShell";
import { Pagination } from "@/ui/components/Pagination";
import { cn } from "@/ui/lib/cn";
import { useDebounce } from "@/ui/lib/useDebounce";
import { CartaoDaConversa } from "../components/CartaoDaConversa";
import { FiltrosDeSupervisao } from "../components/FiltrosDeSupervisao";
import { NovaDuvidaDialog } from "../components/NovaDuvidaDialog";
import { PainelDoChat } from "../components/PainelDoChat";
import { useChats } from "../hooks/useDoubts";
import { FILTROS_VAZIOS, paraParametros, temFiltroAtivo, type FiltrosDeConversa } from "../lib/filtros";

const LIMITE = 20;

/**
 * Dúvidas (S-22): lista das conversas do usuário à esquerda e o chat selecionado à direita. O Super Admin
 * (`questions.read_all`) vê todas as conversas e ganha a barra de filtros. A conversa aberta vem da URL
 * (`/duvidas/:chatId`); `?nova=1` abre o modal, com `pedido` e `codigo` quando vem do botão "Dúvida" dos cartões.
 */
export function DuvidasPage() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const { chatId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const supervisor = can("questions.read_all");
  const selecionada = chatId ? Number(chatId) : undefined;

  const [filtros, setFiltros] = useState<FiltrosDeConversa>(FILTROS_VAZIOS);
  const [page, setPage] = useState(1);
  const busca = useDebounce(filtros.busca);
  const conversas = useChats(paraParametros({ ...filtros, busca }, supervisor, page, LIMITE));
  const meta = conversas.data?.meta;

  /** Qualquer filtro volta para a primeira página. */
  function filtrar(patch: Partial<FiltrosDeConversa>) {
    setFiltros((atual) => ({ ...atual, ...patch }));
    setPage(1);
  }

  const idDoPedido = Number(searchParams.get("pedido"));
  const codigoDoPedido = searchParams.get("codigo");
  const pedidoPreescolhido = idDoPedido > 0 && codigoDoPedido ? { id: idDoPedido, code: codigoDoPedido } : undefined;

  function fecharNova() {
    const proximos = new URLSearchParams(searchParams);
    ["nova", "pedido", "codigo"].forEach((chave) => proximos.delete(chave));
    setSearchParams(proximos, { replace: true });
  }

  return (
    <PageShell className="space-y-5">
      <PageHeader
        title="Dúvidas"
        description={
          supervisor
            ? "Todas as conversas da equipe sobre os pedidos."
            : "Conversas sobre pedidos em que você perguntou ou foi chamado para responder."
        }
        actions={
          can("questions.create") && (
            <Button
              icon={<MessageSquarePlus size={18} />}
              onClick={() => setSearchParams({ nova: "1" }, { replace: true })}
            >
              Nova dúvida
            </Button>
          )
        }
      />

      {supervisor && <FiltrosDeSupervisao filtros={filtros} onChange={filtrar} />}

      <div className="grid min-h-[620px] grid-cols-1 gap-6 lg:h-[calc(100vh-17rem)] lg:grid-cols-[420px_1fr]">
        <section
          aria-label="Conversas"
          className={cn(
            "flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-warm",
            selecionada ? "hidden lg:flex" : "flex",
          )}
        >
          <div className="space-y-2 border-b border-outline-variant p-4">
            {!supervisor && (
              <div role="search" className="relative">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tertiary"
                />
                <Input
                  type="search"
                  aria-label="Buscar conversas"
                  placeholder="Buscar por pedido, cliente ou mensagem..."
                  value={filtros.busca}
                  onChange={(evento) => filtrar({ busca: evento.target.value })}
                  className="pl-9"
                />
              </div>
            )}
            <p className="text-headline-sm text-on-surface">
              {meta ? `${meta.count} ${meta.count === 1 ? "conversa" : "conversas"}` : "Conversas"}
            </p>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
            {conversas.isError && (
              <Alert tone="danger" title="Não foi possível carregar as conversas.">
                {conversas.error.message}{" "}
                <button type="button" className="underline" onClick={() => void conversas.refetch()}>
                  Tentar novamente
                </button>
              </Alert>
            )}
            {conversas.isLoading && <LoadingState title="Carregando as conversas" />}
            {conversas.data?.data.length === 0 && (
              <EmptyState
                icon={<MessagesSquare size={24} />}
                title={temFiltroAtivo(filtros) ? "Nenhuma conversa com esses filtros." : "Nenhuma conversa por aqui."}
                description={
                  temFiltroAtivo(filtros) ? undefined : "Quando você abrir uma dúvida ou alguém escrever para você, ela aparece aqui."
                }
              />
            )}
            {conversas.data?.data.map((conversa) => (
              <CartaoDaConversa
                key={conversa.id}
                conversa={conversa}
                ativa={conversa.id === selecionada}
                comCargos={supervisor}
              />
            ))}
          </div>

          {meta && meta.pages > 1 && (
            <Pagination
              page={page}
              limit={meta.limit}
              count={meta.count}
              pages={meta.pages}
              rotulo="conversas"
              onPageChange={setPage}
            />
          )}
        </section>

        <section
          aria-label="Chat"
          className={cn(
            "min-h-0 flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-warm",
            selecionada ? "flex" : "hidden lg:flex",
          )}
        >
          {selecionada ? (
            <PainelDoChat key={selecionada} chatId={selecionada} />
          ) : (
            <EmptyState
              className="m-auto"
              icon={<MessagesSquare size={24} />}
              title="Selecione uma conversa"
              description="Escolha uma conversa da lista para ler e responder."
            />
          )}
        </section>
      </div>

      {searchParams.has("nova") && can("questions.create") && (
        <NovaDuvidaDialog
          pedido={pedidoPreescolhido}
          onClose={fecharNova}
          onCriada={(id) => navigate(`/duvidas/${id}`)}
        />
      )}
    </PageShell>
  );
}
