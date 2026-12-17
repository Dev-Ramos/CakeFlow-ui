import { CalendarDays } from "lucide-react";
import { statusInfo } from "@/domains/orders/lib/status";
import { Chip } from "@/ui/components/Chip";
import { Input } from "@/ui/components/Input";
import { Label } from "@/ui/components/Label";
import { casaComEtapa, ETAPAS, type PeriodoPredefinido } from "../lib/pastry";
import type { CakeStatus, QueueCake } from "../types/pastry";

const PERIODOS: { valor: PeriodoPredefinido; rotulo: string }[] = [
  { valor: "ontem", rotulo: "Ontem" },
  { valor: "hoje", rotulo: "Hoje" },
  { valor: "amanha", rotulo: "Amanhã" },
  { valor: "personalizado", rotulo: "Personalizado" },
];

interface Props {
  periodo: PeriodoPredefinido;
  onPeriodo: (periodo: PeriodoPredefinido) => void;
  personalizado: { from: string; to: string };
  onPersonalizado: (datas: { from: string; to: string }) => void;
  etapas: Set<CakeStatus>;
  onEtapa: (etapa: CakeStatus) => void;
  /** Todos os bolos do período, para a contagem de cada etapa. */
  bolos: QueueCake[];
}

/** Período de entrega e etapas do bolo, como na tela do design. */
export function FiltrosDaLista({
  periodo,
  onPeriodo,
  personalizado,
  onPersonalizado,
  etapas,
  onEtapa,
  bolos,
}: Props) {
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Período de entrega" className="flex flex-wrap items-center gap-1.5">
        <CalendarDays size={16} aria-hidden="true" className="text-tertiary" />
        <span className="mr-1 text-label-md text-tertiary">Período:</span>
        {PERIODOS.map((p) => (
          <Chip key={p.valor} selected={periodo === p.valor} onClick={() => onPeriodo(p.valor)}>
            {p.rotulo}
          </Chip>
        ))}
      </div>

      {periodo === "personalizado" && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="pastry-de">De</Label>
            <Input
              id="pastry-de"
              type="date"
              value={personalizado.from}
              onChange={(e) => {
                const from = e.target.value;
                if (from) onPersonalizado({ from, to: from > personalizado.to ? from : personalizado.to });
              }}
              className="w-44"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pastry-ate">Até</Label>
            <Input
              id="pastry-ate"
              type="date"
              min={personalizado.from}
              value={personalizado.to}
              onChange={(e) => {
                if (e.target.value) onPersonalizado({ ...personalizado, to: e.target.value });
              }}
              className="w-44"
            />
          </div>
        </div>
      )}

      <div role="group" aria-label="Etapas do bolo" className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-label-md text-tertiary">Etapas:</span>
        {ETAPAS.map((etapa) => (
          <Chip key={etapa} selected={etapas.has(etapa)} onClick={() => onEtapa(etapa)}>
            {statusInfo(etapa).rotulo} ({bolos.filter((b) => casaComEtapa(b, etapa)).length})
          </Chip>
        ))}
      </div>
    </div>
  );
}
