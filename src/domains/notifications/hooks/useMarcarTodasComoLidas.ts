import { useCallback } from "react";
import { useConfirm } from "@/ui/confirm/useConfirm";
import { toast } from "@/ui/toast/toast";
import { useMarkAllNotificationsRead } from "./useNotifications";

/**
 * Pede a confirmação e marca todas as notificações como lidas. Devolve `true` quando marcou.
 * Serve ao dropdown do sino e à tela de Notificações, que têm o mesmo fluxo.
 */
export function useMarcarTodasComoLidas() {
  const confirm = useConfirm();
  const { mutateAsync } = useMarkAllNotificationsRead();

  return useCallback(
    async (quantidade: number): Promise<boolean> => {
      const confirmado = await confirm({
        titulo: "Marcar todas como lidas?",
        descricao: `${
          quantidade === 1 ? "A notificação nova será marcada" : `As ${quantidade} notificações novas serão marcadas`
        } como vistas e o contador do sino será zerado. Você ainda poderá consultá-las em Todas as notificações.`,
        confirmar: "Marcar como lidas",
        tom: "primary",
      });
      if (!confirmado) return false;
      try {
        await mutateAsync();
        toast.success("Notificações marcadas como lidas.");
        return true;
      } catch {
        // O toast global já mostrou o motivo.
        return false;
      }
    },
    [confirm, mutateAsync],
  );
}
