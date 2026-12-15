import { podeCancelar, STATUS_NAO_EDITAVEIS } from "./status";

/** Pedido pronto para o cliente receber: a entrega ou a retirada pode ser registrada. */
const AGUARDANDO_ENTREGA = ["waiting_delivery", "waiting_pickup"];

export interface AcoesDoPedidoPermitidas {
  /** `orders.handover`: registrar a entrega ou a retirada (conclui o pedido). */
  registrarEntrega: boolean;
  /** `orders.update`: pedido que ainda aceita edição. */
  editar: boolean;
  /** `orders.request_cancel`: pede a decisão da administração. */
  solicitarCancelamento: boolean;
  /** `orders.cancel`: cancela na hora. */
  cancelar: boolean;
}

/**
 * O que o usuário pode fazer com o pedido, pelo status e pelas permissões. Usada pelo detalhe e pelo
 * menu da linha da lista, para as duas telas mostrarem sempre as mesmas ações.
 */
export function acoesDoPedido(status: string, can: (permissao: string) => boolean): AcoesDoPedidoPermitidas {
  const cancelavel = podeCancelar(status);
  return {
    registrarEntrega: AGUARDANDO_ENTREGA.includes(status) && can("orders.handover"),
    editar: !STATUS_NAO_EDITAVEIS.includes(status) && can("orders.update"),
    solicitarCancelamento: cancelavel && can("orders.request_cancel"),
    cancelar: cancelavel && can("orders.cancel"),
  };
}
