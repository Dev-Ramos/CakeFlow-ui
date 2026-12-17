import { useCallback, useRef, useState } from "react";
import { ArrowRight, Bell, BellOff, CheckCheck } from "lucide-react";
import { Link } from "react-router";
import { Alert } from "@/ui/components/Alert";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { Contador } from "@/ui/components/Contador";
import { Popover } from "@/ui/components/Popover";
import { useMarcarTodasComoLidas } from "../hooks/useMarcarTodasComoLidas";
import { useMarkNotificationRead, useNotifications, useUnreadCounts } from "../hooks/useNotifications";
import type { Notification } from "../types/notification";
import { ItemDeNotificacao } from "./ItemDeNotificacao";

/** Quantas notificações não lidas o dropdown carrega; o resto fica em "Ver todas as notificações". */
const LIMITE_DO_DROPDOWN = 20;

/**
 * Sino da barra superior: contador de não lidas e, ao clicar, um dropdown com as não vistas (da mais
 * recente para a mais antiga), "Marcar todas como lidas" no topo e o link para a tela completa no
 * rodapé fixo, fora da rolagem.
 */
export function SinoDeNotificacoes() {
  const [aberto, setAberto] = useState(false);
  // Com a confirmação aberta, clicar nela é "fora" do dropdown: não fecha o dropdown por baixo.
  const confirmando = useRef(false);
  const fechar = useCallback(() => setAberto(false), []);
  const fecharSeLivre = useCallback(() => {
    if (!confirmando.current) setAberto(false);
  }, []);

  const contadores = useUnreadCounts();
  const naoLidas = contadores.data?.notifications ?? 0;
  // Só busca a lista com o dropdown aberto (o contador já vem do polling leve).
  const lista = useNotifications({ unread: true, limit: LIMITE_DO_DROPDOWN }, aberto);
  const marcarLida = useMarkNotificationRead();
  const marcarTodas = useMarcarTodasComoLidas();

  function abrir(notificacao: Notification) {
    marcarLida.mutate(notificacao.id);
    fechar();
  }

  async function marcarTodasComoLidas() {
    confirmando.current = true;
    try {
      if (await marcarTodas(naoLidas)) fechar();
    } finally {
      confirmando.current = false;
    }
  }

  const itens = lista.data?.data ?? [];

  return (
    <Popover
      aberto={aberto}
      onFechar={fecharSeLivre}
      rotulo="Notificações"
      gatilho={
        <Button
          variant="ghost"
          size="icon"
          aria-label={naoLidas > 0 ? `Notificações, ${naoLidas} não lidas` : "Notificações"}
          aria-haspopup="dialog"
          aria-expanded={aberto}
          icon={<Bell size={20} />}
          onClick={() => setAberto((atual) => !atual)}
          className="relative"
        >
          <Contador valor={naoLidas} className="absolute -right-1 -top-1 border-2 border-surface-container-lowest" />
        </Button>
      }
    >
      <div className="border-b border-outline-variant/60 px-5 pb-3 pt-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-headline-sm text-on-surface">Notificações</h2>
          {naoLidas > 0 && <Badge tone="primary">{naoLidas === 1 ? "1 nova" : `${naoLidas} novas`}</Badge>}
        </div>
        <Button
          variant="ghost"
          size="sm"
          icon={<CheckCheck size={16} />}
          disabled={naoLidas === 0}
          className="w-full"
          onClick={() => void marcarTodasComoLidas()}
        >
          Marcar todas como lidas
        </Button>
      </div>

      <div className="max-h-[360px] overflow-y-auto">
        {lista.isError ? (
          <div className="p-4">
            <Alert tone="danger" title="Não foi possível carregar as notificações.">
              {lista.error.message}
            </Alert>
          </div>
        ) : lista.isPending ? (
          <p role="status" className="px-5 py-8 text-center text-body-md text-tertiary">
            Carregando…
          </p>
        ) : itens.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant">
              <BellOff size={28} aria-hidden="true" />
            </span>
            <p className="text-headline-sm text-on-surface">Você está em dia!</p>
            <p className="mt-1 text-body-md text-on-surface-variant">Nenhuma notificação nova</p>
          </div>
        ) : (
          <ul className="divide-y divide-outline-variant/40">
            {itens.map((notificacao) => (
              <li key={notificacao.id}>
                <ItemDeNotificacao notificacao={notificacao} onAbrir={abrir} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-outline-variant bg-surface-container-lowest p-2">
        <Link
          to="/notificacoes"
          onClick={fechar}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg text-label-lg text-primary transition-colors hover:bg-surface-container-low focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          Ver todas as notificações
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </Popover>
  );
}
