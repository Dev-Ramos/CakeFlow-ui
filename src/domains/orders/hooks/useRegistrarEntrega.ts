import { useConfirm } from "@/ui/confirm/useConfirm";
import { toast } from "@/ui/toast/toast";
import type { FulfillmentType } from "../types/order";
import { useHandoverOrder } from "./useOrders";

interface PedidoParaEntrega {
  id: number;
  code: string;
  fulfillmentType: FulfillmentType;
}

/** Pede a confirmação e registra a entrega ou a retirada do pedido. */
export function useRegistrarEntrega() {
  const confirm = useConfirm();
  const entregar = useHandoverOrder();

  async function registrar(pedido: PedidoParaEntrega) {
    const entrega = pedido.fulfillmentType === "delivery";
    const ok = await confirm({
      titulo: entrega ? "Registrar a entrega?" : "Registrar a retirada?",
      descricao: `O pedido ${pedido.code} passa a Concluído e deixa de poder ser alterado.`,
      confirmar: entrega ? "Registrar entrega" : "Registrar retirada",
      tom: "primary",
    });
    if (!ok) return;
    try {
      await entregar.mutateAsync(pedido.id);
      toast.success(entrega ? "Entrega registrada." : "Retirada registrada.");
    } catch {
      // O toast global já mostrou o motivo; o pedido foi recarregado.
    }
  }

  return { registrar, registrando: entregar.isPending };
}
