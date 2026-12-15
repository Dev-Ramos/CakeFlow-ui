import { useState } from "react";
import { Ban, CircleCheck, Eye, Pencil, Send } from "lucide-react";
import { useNavigate } from "react-router";
import { useAuth } from "@/domains/auth/hooks/useAuth";
import { Dropdown } from "@/ui/components/dropdown/Dropdown";
import { useRegistrarEntrega } from "../hooks/useRegistrarEntrega";
import { acoesDoPedido } from "../lib/acoes";
import type { OrderListItem } from "../types/order";
import { CancelamentoDialog } from "./CancelamentoDialog";

/** Menu ⋮ da linha da lista de pedidos: cada ação leva à tela ou pede a confirmação na hora. */
export function AcoesDoPedido({ pedido }: { pedido: OrderListItem }) {
  const { can } = useAuth();
  const navigate = useNavigate();
  const { registrar } = useRegistrarEntrega();
  const [cancelando, setCancelando] = useState<"direto" | "solicitar">();

  const acoes = acoesDoPedido(pedido.status, can);
  const entrega = pedido.fulfillmentType === "delivery";
  const temCancelamento = acoes.solicitarCancelamento || acoes.cancelar;

  return (
    <>
      <Dropdown>
        <Dropdown.Trigger aria-label={`Ações do pedido ${pedido.code}`} />
        <Dropdown.Content>
          <Dropdown.Option icon={<Eye size={16} />} onClick={() => navigate(`/pedidos/${pedido.id}`)}>
            Ver pedido
          </Dropdown.Option>
          {acoes.registrarEntrega && (
            <Dropdown.Option icon={<CircleCheck size={16} />} onClick={() => void registrar(pedido)}>
              {entrega ? "Registrar entrega" : "Registrar retirada"}
            </Dropdown.Option>
          )}
          {acoes.editar && (
            <Dropdown.Option icon={<Pencil size={16} />} onClick={() => navigate(`/pedidos/${pedido.id}/editar`)}>
              Editar
            </Dropdown.Option>
          )}
          {temCancelamento && <Dropdown.Separator />}
          {acoes.solicitarCancelamento && (
            <Dropdown.Option icon={<Send size={16} />} onClick={() => setCancelando("solicitar")}>
              Solicitar cancelamento
            </Dropdown.Option>
          )}
          {acoes.cancelar && (
            <Dropdown.Option icon={<Ban size={16} />} variant="danger" onClick={() => setCancelando("direto")}>
              Cancelar pedido
            </Dropdown.Option>
          )}
        </Dropdown.Content>
      </Dropdown>

      {cancelando && (
        <CancelamentoDialog
          orderId={pedido.id}
          orderCode={pedido.code}
          modo={cancelando}
          onClose={() => setCancelando(undefined)}
        />
      )}
    </>
  );
}
