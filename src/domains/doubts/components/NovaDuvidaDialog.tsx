import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Alert } from "@/ui/components/Alert";
import { FormDialog } from "@/ui/components/form-dialog/FormDialog";
import { Formulario } from "@/ui/components/formulario/Formulario";
import { useDebounce } from "@/ui/lib/useDebounce";
import { toast } from "@/ui/toast/toast";
import { useCreateChat, useOrderOptions, useRecipientOptions } from "../hooks/useDoubts";
import { LIMITE_DA_MENSAGEM } from "../lib/doubts";
import { novaDuvidaSchema, type NovaDuvidaDados } from "../schemas/novaDuvidaSchema";
import { CampoDeTags } from "./CampoDeTags";

interface Props {
  /** Pedido já escolhido (vem do botão "Dúvida" dos cartões). */
  pedido?: { id: number; code: string };
  onClose: () => void;
  /** Chamado com o chat criado; quem usa leva o usuário até ele (o diálogo fecha junto). */
  onCriada: (chatId: number) => void;
}

/**
 * Nova dúvida: o usuário escolhe quem deve responder, o pedido, as tags e escreve a mensagem. Isso abre
 * um chat só entre os dois (o Super Admin também acompanha) e notifica o destinatário.
 */
export function NovaDuvidaDialog({ pedido, onClose, onCriada }: Props) {
  const criar = useCreateChat();
  const [buscaDestinatario, setBuscaDestinatario] = useState("");
  const [buscaPedido, setBuscaPedido] = useState("");
  const destinatarios = useRecipientOptions(useDebounce(buscaDestinatario.trim()));
  const pedidos = useOrderOptions(useDebounce(buscaPedido.trim()));

  const form = useForm<NovaDuvidaDados>({
    resolver: zodResolver(novaDuvidaSchema),
    defaultValues: { recipientId: "", orderId: pedido?.id ?? "", tags: [], body: "" },
  });
  const texto = useWatch({ control: form.control, name: "body" });

  async function enviar(dados: NovaDuvidaDados) {
    try {
      const { chat, reaproveitado } = await criar.mutateAsync({
        orderId: dados.orderId as number,
        recipientId: dados.recipientId as number,
        tags: dados.tags,
        body: dados.body,
      });
      toast.success(reaproveitado ? "Mensagem enviada no chat que já existia." : "Dúvida enviada.");
      onCriada(chat.id);
    } catch {
      // O toast global já mostrou o motivo (ex.: o destinatário não pode responder).
    }
  }

  return (
    <FormDialog
      open
      onOpenChange={(aberto) => {
        if (!aberto) onClose();
      }}
      titulo="Nova dúvida"
      descricaoModal="Escolha quem deve responder, o pedido e o assunto. A pessoa recebe a notificação e responde no chat."
      confirmacaoDescarte={{ titulo: "Descartar a dúvida?", descricao: "O que você escreveu será perdido." }}
      isDirty={form.formState.isDirty}
      isSubmitting={form.formState.isSubmitting}
    >
      <Formulario form={form} label="Nova dúvida" className="mt-4" onSubmit={enviar}>
        <Formulario.Combobox
          name="recipientId"
          label="Para quem é a dúvida"
          required
          options={destinatarios.data ?? []}
          loading={destinatarios.isLoading}
          onSearch={setBuscaDestinatario}
          placeholder="Escolha uma pessoa"
          searchPlaceholder="Buscar pessoa…"
          descricao="A pessoa escolhida recebe a notificação e responde dentro do chat. Não é preciso mandar e-mail."
        />
        <Formulario.Combobox
          name="orderId"
          label="Pedido"
          required
          options={pedidos.data ?? []}
          loading={pedidos.isLoading}
          onSearch={setBuscaPedido}
          selectedOption={pedido ? { value: pedido.id, label: pedido.code } : undefined}
          placeholder="Escolha o pedido"
          searchPlaceholder="Buscar por código ou cliente…"
        />
        <CampoDeTags />
        <Formulario.Textarea
          name="body"
          label="Mensagem"
          required
          rows={5}
          maxLength={LIMITE_DA_MENSAGEM}
          placeholder="Descreva a dúvida com detalhes (ex.: cor pedida pelo cliente, confirmação de horário, disponibilidade de frutas)…"
          descricao={`${texto.length} / ${LIMITE_DA_MENSAGEM} caracteres`}
        />
        <Alert tone="info">
          Será criado um chat entre você e a pessoa escolhida para este pedido. O Super Admin também consegue
          acompanhar a conversa.
        </Alert>
        <FormDialog.Actions submitLabel="Enviar dúvida" submitIcon={<Send size={16} />} />
      </Formulario>
    </FormDialog>
  );
}
