import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Clock, Receipt, Send, ShieldCheck } from "lucide-react";
import { Link } from "react-router";
import { useAuth } from "@/domains/auth/hooks/useAuth";
import { hojeEmSaoPaulo } from "@/domains/orders/lib/datas";
import { Alert } from "@/ui/components/Alert";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { Input } from "@/ui/components/Input";
import { LoadingState } from "@/ui/components/LoadingState";
import { buttonVariants } from "@/ui/design-system/variants";
import { cn } from "@/ui/lib/cn";
import { rotuloDoDia } from "@/ui/lib/quando";
import { useChat, useMarkChatRead, useMessages, useSendMessage } from "../hooks/useDoubts";
import { entregaDaConversa, LIMITE_DA_MENSAGEM, nomeDoCargo, rotuloDaTag, tituloDoPedido } from "../lib/doubts";
import type { Pessoa } from "../types/doubt";
import { MensagemDoChat } from "./MensagemDoChat";

function Participante({ pessoa }: { pessoa: Pessoa | null }) {
  if (!pessoa) return <span className="text-label-md text-on-surface-variant">Usuário removido</span>;
  return (
    <span className="flex items-center gap-2">
      <Avatar nome={pessoa.name} src={pessoa.imageUrl} decorativo className="h-7 w-7 text-label-sm" />
      <span className="text-label-md text-on-surface">
        {pessoa.name}
        {pessoa.roles.length > 0 && (
          <span className="font-normal text-on-surface-variant"> · {nomeDoCargo(pessoa.roles)}</span>
        )}
      </span>
    </span>
  );
}

/** O chat de uma conversa: cabeçalho do pedido, participantes, mensagens em ordem e a caixa de resposta. */
export function PainelDoChat({ chatId }: { chatId: number }) {
  const { usuario, can } = useAuth();
  const chat = useChat(chatId);
  const mensagens = useMessages(chatId);
  const enviar = useSendMessage(chatId);
  const { mutate: marcarComoLido } = useMarkChatRead();

  const [texto, setTexto] = useState("");
  const areaDasMensagens = useRef<HTMLDivElement>(null);
  const total = mensagens.data?.length ?? 0;
  const naoLidas = chat.data?.unreadCount ?? 0;

  // Abrir o chat (e cada mensagem que chega com ele aberto) marca como lido.
  useEffect(() => {
    if (naoLidas > 0) marcarComoLido(chatId);
  }, [naoLidas, chatId, marcarComoLido]);

  // Mantém a conversa rolada até a última mensagem.
  useEffect(() => {
    const area = areaDasMensagens.current;
    if (area) area.scrollTop = area.scrollHeight;
  }, [total, chatId]);

  if (chat.isPending) return <LoadingState title="Carregando a conversa" className="m-auto" />;
  if (chat.isError) {
    return (
      <div className="p-5">
        <Alert tone="danger" title="Não foi possível abrir a conversa.">
          {chat.error.message}
        </Alert>
      </div>
    );
  }

  const conversa = chat.data;
  const { order } = conversa;
  const cancelado = order.status === "canceled";
  const meuNome = usuario ? `${usuario.name} ${usuario.lastName}`.trim() : "";
  const meuCargo = usuario ? nomeDoCargo(usuario.roles) : "";
  const titulo = tituloDoPedido(order);

  async function enviarMensagem(evento: FormEvent) {
    evento.preventDefault();
    const corpo = texto.trim();
    if (!corpo) return;
    try {
      await enviar.mutateAsync(corpo);
      setTexto("");
    } catch {
      // O toast global já mostrou o motivo; o texto continua na caixa para tentar de novo.
    }
  }

  let diaAnterior = "";

  return (
    <>
      <div className="border-b border-outline-variant p-5">
        <Link
          to="/duvidas"
          className="mb-3 inline-flex items-center gap-1.5 text-label-md text-primary hover:underline lg:hidden"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Voltar às conversas
        </Link>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2.5">
              <h2 className="text-headline-md text-on-surface">
                {order.code} • {order.customerName}
              </h2>
              {cancelado ? (
                <Badge tone="danger">Pedido cancelado</Badge>
              ) : (
                <Badge tone="warning" icon={<Clock size={14} />}>
                  {entregaDaConversa(order.deliveryAt, hojeEmSaoPaulo())}
                </Badge>
              )}
            </div>
            {titulo && <p className="mb-2.5 text-body-lg font-bold text-on-surface-variant">{titulo}</p>}
            <ul aria-label="Tags da dúvida" className="flex flex-wrap gap-2">
              {conversa.tags.map((tag) => (
                <li key={tag}>
                  <Badge tone="neutral" size="sm">
                    {rotuloDaTag(tag)}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
          {can("orders.read") && (
            <Link to={`/pedidos/${order.id}`} className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "shrink-0")}>
              <Receipt size={16} aria-hidden="true" />
              Ver pedido completo
            </Link>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-outline-variant/60 pt-3.5">
          <Participante pessoa={conversa.asker} />
          <span aria-hidden="true" className="text-outline">
            ↔
          </span>
          <Participante pessoa={conversa.recipient} />
        </div>
      </div>

      <div
        ref={areaDasMensagens}
        role="log"
        aria-label="Mensagens"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-background/50 p-5"
      >
        {mensagens.isError && (
          <Alert tone="danger" title="Não foi possível carregar as mensagens.">
            {mensagens.error.message}
          </Alert>
        )}
        {mensagens.data?.map((mensagem) => {
          const dia = mensagem.createdAt.slice(0, 10);
          const novoDia = dia !== diaAnterior;
          diaAnterior = dia;
          return (
            <Fragment key={mensagem.id}>
              {novoDia && (
                <div className="flex justify-center">
                  <span className="rounded-full bg-surface-container px-3 py-1 text-label-sm text-on-surface-variant">
                    {rotuloDoDia(mensagem.createdAt)}
                  </span>
                </div>
              )}
              <MensagemDoChat mensagem={mensagem} minha={mensagem.author?.id === usuario?.id} />
            </Fragment>
          );
        })}
      </div>

      {conversa.canReply ? (
        <form onSubmit={(evento) => void enviarMensagem(evento)} className="border-t border-outline-variant p-4">
          {conversa.myRole === null && (
            <p className="mb-2 flex items-center gap-1.5 text-label-md text-on-surface-variant">
              <ShieldCheck size={16} aria-hidden="true" className="text-primary" />
              Respondendo como{" "}
              <strong className="text-on-surface">
                {meuNome}
                {meuCargo && ` (${meuCargo})`}
              </strong>
            </p>
          )}
          <div className="flex items-center gap-3">
            <Input
              aria-label={`Mensagem sobre ${order.code}`}
              placeholder={`Escrever mensagem sobre ${order.code}...`}
              value={texto}
              maxLength={LIMITE_DA_MENSAGEM}
              onChange={(evento) => setTexto(evento.target.value)}
              className="flex-1"
            />
            <Button type="submit" icon={<Send size={18} />} loading={enviar.isPending} disabled={!texto.trim()}>
              Enviar
            </Button>
          </div>
        </form>
      ) : (
        <p className="border-t border-outline-variant p-4 text-body-sm text-tertiary">
          Você pode ler esta conversa, mas não tem permissão para responder.
        </p>
      )}
    </>
  );
}
