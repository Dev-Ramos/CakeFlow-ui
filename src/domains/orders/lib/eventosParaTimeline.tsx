import type { ItemDaLinhaDoTempo } from "@/ui/components/LinhaDoTempo";
import { formatarDataHora } from "./datas";
import { rotuloDoEvento } from "./eventos";
import { statusInfo } from "./status";
import type { OrderEvent } from "../types/order";

/** Evento da API → item da linha do tempo, com o texto, a data e o nome de quem fez. */
export function eventosParaTimeline(eventos: OrderEvent[]): ItemDaLinhaDoTempo[] {
  return eventos.map((evento) => ({
    id: evento.id,
    titulo: (
      <>
        {rotuloDoEvento(evento)}
        {/* A decoração diz concluída ou reaberta no texto; o status "Pendente" ali só confundiria. */}
        {evento.toStatus && evento.kind !== "decoration_status_changed" && (
          <> — {statusInfo(evento.toStatus).rotulo}</>
        )}
      </>
    ),
    quando: formatarDataHora(evento.createdAt),
    autor: evento.userName,
    nota: evento.note || undefined,
  }));
}
