import { useState } from "react";
import { CheckCheck, FilterX, Search } from "lucide-react";
import { useNavigate } from "react-router";
import { rotuloDaTag, TAGS } from "@/domains/doubts/lib/doubts";
import { Alert } from "@/ui/components/Alert";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { Combobox } from "@/ui/components/Combobox";
import { EmptyState } from "@/ui/components/EmptyState";
import { Input } from "@/ui/components/Input";
import { Label } from "@/ui/components/Label";
import { LoadingState } from "@/ui/components/LoadingState";
import { PageHeader } from "@/ui/components/PageHeader";
import { PageShell } from "@/ui/components/PageShell";
import { Pagination } from "@/ui/components/Pagination";
import { SelectNativo } from "@/ui/components/SelectNativo";
import { cn } from "@/ui/lib/cn";
import { quandoCurto } from "@/ui/lib/quando";
import { useDebounce } from "@/ui/lib/useDebounce";
import { useMarcarTodasComoLidas } from "../hooks/useMarcarTodasComoLidas";
import { useMarkNotificationRead, useNotificationActors, useNotifications } from "../hooks/useNotifications";
import { destinoDaNotificacao, tituloDaNotificacao } from "../lib/notificacoes";
import type { Notification, NotificationParams } from "../types/notification";

interface Filtros {
  busca: string;
  remetenteId: number | null;
  pedido: string;
  de: string;
  ate: string;
  tag: string;
  situacao: "todas" | "nao-lidas";
}

const SEM_FILTROS: Filtros = { busca: "", remetenteId: null, pedido: "", de: "", ate: "", tag: "", situacao: "todas" };

/** Tela com todas as notificações do usuário (lidas e não lidas), com filtros pelos dados da listagem. */
export function NotificacoesPage() {
  const navigate = useNavigate();
  const marcarLida = useMarkNotificationRead();
  const marcarTodas = useMarcarTodasComoLidas();

  const [filtros, setFiltros] = useState<Filtros>(SEM_FILTROS);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [buscaRemetente, setBuscaRemetente] = useState("");
  const busca = useDebounce(filtros.busca.trim());
  const pedido = useDebounce(filtros.pedido.trim());
  const remetentes = useNotificationActors(useDebounce(buscaRemetente.trim()));

  const params: NotificationParams = {
    page,
    limit,
    unread: filtros.situacao === "nao-lidas" || undefined,
    search: busca || undefined,
    orderSearch: pedido || undefined,
    actorId: filtros.remetenteId ?? undefined,
    tags: filtros.tag ? [filtros.tag] : undefined,
    from: filtros.de || undefined,
    to: filtros.ate || undefined,
  };
  const notificacoes = useNotifications(params);
  const meta = notificacoes.data?.meta;
  const naoLidas = meta?.unreadCount ?? 0;
  const comFiltro = JSON.stringify(filtros) !== JSON.stringify(SEM_FILTROS);

  /** Qualquer filtro volta para a primeira página. */
  function filtrar(patch: Partial<Filtros>) {
    setFiltros((atual) => ({ ...atual, ...patch }));
    setPage(1);
  }

  function abrir(notificacao: Notification) {
    if (notificacao.readAt === null) marcarLida.mutate(notificacao.id);
    navigate(destinoDaNotificacao(notificacao));
  }

  return (
    <PageShell>
      <PageHeader
        title="Notificações"
        description="Tudo o que foi enviado para você, das mais recentes para as mais antigas."
        actions={
          <Button
            variant="ghost"
            icon={<CheckCheck size={18} />}
            disabled={naoLidas === 0}
            onClick={() => void marcarTodas(naoLidas)}
          >
            Marcar todas como lidas
          </Button>
        }
      />

      <Card aria-label="Filtros de notificações">
        <div role="search" className="grid grid-cols-1 items-end gap-4 md:grid-cols-2 lg:grid-cols-6">
          <div className="space-y-1 lg:col-span-2">
            <Label htmlFor="filtro-busca">Busca</Label>
            <div className="relative">
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tertiary"
              />
              <Input
                id="filtro-busca"
                type="search"
                placeholder="Buscar nas notificações…"
                value={filtros.busca}
                onChange={(evento) => filtrar({ busca: evento.target.value })}
                className="pl-9"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="filtro-remetente">Remetente</Label>
            <Combobox
              id="filtro-remetente"
              options={remetentes.data ?? []}
              value={filtros.remetenteId}
              onChange={(valor) => filtrar({ remetenteId: valor })}
              onSearch={setBuscaRemetente}
              loading={remetentes.isLoading}
              allowEmpty
              placeholder="Todos os usuários"
              searchPlaceholder="Buscar usuário…"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="filtro-pedido">Pedido</Label>
            <Input
              id="filtro-pedido"
              placeholder="Código ou cliente…"
              value={filtros.pedido}
              onChange={(evento) => filtrar({ pedido: evento.target.value })}
            />
          </div>
          <div className="space-y-1 lg:col-span-2">
            <Label>Período</Label>
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="date"
                aria-label="Data inicial"
                value={filtros.de}
                onChange={(evento) => filtrar({ de: evento.target.value })}
              />
              <Input
                type="date"
                aria-label="Data final"
                value={filtros.ate}
                onChange={(evento) => filtrar({ ate: evento.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1 lg:col-span-2">
            <Label htmlFor="filtro-tag">Tag</Label>
            <SelectNativo id="filtro-tag" value={filtros.tag} onChange={(evento) => filtrar({ tag: evento.target.value })}>
              <option value="">Todas</option>
              {TAGS.map((tag) => (
                <option key={tag.value} value={tag.value}>
                  {rotuloDaTag(tag.value)}
                </option>
              ))}
            </SelectNativo>
          </div>
          <div className="space-y-1 lg:col-span-2">
            <Label htmlFor="filtro-situacao">Situação</Label>
            <SelectNativo
              id="filtro-situacao"
              value={filtros.situacao}
              onChange={(evento) => filtrar({ situacao: evento.target.value as Filtros["situacao"] })}
            >
              <option value="todas">Todas</option>
              <option value="nao-lidas">Não lidas</option>
            </SelectNativo>
          </div>
          <div className="flex justify-end lg:col-span-2">
            <Button
              variant="ghost"
              icon={<FilterX size={18} />}
              disabled={!comFiltro}
              onClick={() => {
                setFiltros(SEM_FILTROS);
                setPage(1);
              }}
            >
              Limpar filtros
            </Button>
          </div>
        </div>
      </Card>

      {notificacoes.isError && (
        <Alert tone="danger" title="Não foi possível carregar as notificações.">
          {notificacoes.error.message}{" "}
          <button type="button" className="underline" onClick={() => void notificacoes.refetch()}>
            Tentar novamente
          </button>
        </Alert>
      )}

      <Card padded={false} className="overflow-hidden">
        {notificacoes.isLoading ? (
          <LoadingState title="Carregando as notificações" />
        ) : notificacoes.data?.data.length === 0 ? (
          <EmptyState
            title={comFiltro ? "Nenhuma notificação com esses filtros." : "Você ainda não tem notificações."}
            description={comFiltro ? undefined : "Elas aparecem quando alguém abre uma dúvida ou escreve para você."}
          />
        ) : (
          <ul aria-label="Lista de notificações" className="divide-y divide-outline-variant/60">
            {notificacoes.data?.data.map((notificacao) => {
              const naoLida = notificacao.readAt === null;
              return (
                <li
                  key={notificacao.id}
                  className={cn(
                    "flex min-h-16 items-center justify-between gap-4 px-5 py-3 transition-colors",
                    naoLida ? "bg-surface-container-low hover:bg-surface-container/60" : "hover:bg-surface-container-low/50",
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    {naoLida ? (
                      <span role="img" aria-label="Não lida" className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
                    ) : (
                      <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0" />
                    )}
                    <Avatar nome={notificacao.actor?.name ?? "?"} src={notificacao.actor?.imageUrl} decorativo />
                    <div className="min-w-0 flex-1">
                      <p className={cn("truncate text-body-md text-on-surface", naoLida && "font-bold")}>
                        {tituloDaNotificacao(notificacao)}
                      </p>
                      <p className="truncate text-body-sm text-on-surface-variant">{notificacao.excerpt}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <div className="hidden items-center gap-1.5 xl:flex">
                      {notificacao.tags.map((tag) => (
                        <Badge key={tag} tone="primary" size="sm">
                          {rotuloDaTag(tag)}
                        </Badge>
                      ))}
                      <Badge tone="neutral" size="sm">
                        {notificacao.order.code}
                      </Badge>
                      <Badge tone="neutral" size="sm">
                        {notificacao.order.customerName}
                      </Badge>
                    </div>
                    <span className="w-24 whitespace-nowrap text-right text-body-sm text-on-surface-variant">
                      {quandoCurto(notificacao.createdAt)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Abrir chat do ${notificacao.order.code}`}
                      className={cn(naoLida ? "text-primary" : "text-tertiary")}
                      onClick={() => abrir(notificacao)}
                    >
                      Abrir chat
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {meta && meta.count > 0 && (
          <Pagination
            page={page}
            limit={meta.limit}
            count={meta.count}
            pages={meta.pages}
            rotulo="notificações"
            onPageChange={setPage}
            onLimitChange={(novo) => {
              setLimit(novo);
              setPage(1);
            }}
          />
        )}
      </Card>
    </PageShell>
  );
}
