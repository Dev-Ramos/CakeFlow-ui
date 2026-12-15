import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { Formulario } from "@/ui/components/formulario/Formulario";
import { MAX_DECORACOES, TIPOS_DE_DECORACAO, type OrderFormData } from "../schemas/orderSchema";
import type { Bloqueios } from "../lib/status";

const OPCOES = TIPOS_DE_DECORACAO.map((t) => ({ value: t.value, label: t.label }));

interface Props {
  /** `items.0`, `items.1`… */
  prefixo: `items.${number}`;
  /** Número do bolo (1, 2…), só para os rótulos acessíveis. */
  bolo: number;
  bloqueio: Bloqueios;
}

/**
 * Lista de decorações do bolo: tipo e descrição obrigatória de cada uma, adicionar e remover. A decoração
 * já concluída não muda nem sai, e depois do glacê (`decorating`) as salvas também travam, mas ainda dá
 * para incluir novas até o bolo ficar confeitado.
 */
export function EditorDeDecoracoes({ prefixo, bolo, bloqueio }: Props) {
  const { watch, formState } = useFormContext<OrderFormData>();
  const decoracoes = useFieldArray<OrderFormData>({ name: `${prefixo}.decorations` });
  const indice = Number(prefixo.split(".")[1]);
  const erroDaLista = formState.errors.items?.[indice]?.decorations?.message;

  return (
    <div className="space-y-3">
      <div>
        <h4 className="text-label-lg text-on-surface">Decorações</h4>
        <p className="text-body-sm text-tertiary">
          Cada decoração é concluída à parte. Pintura, glitter, pérolas e outro dependem do bolo: só ficam
          prontos depois do glacê.
        </p>
      </div>

      {decoracoes.fields.map((campo, i) => {
        const tipo = watch(`${prefixo}.decorations.${i}.kind`);
        const concluida = watch(`${prefixo}.decorations.${i}.status`) === "done";
        const salva = watch(`${prefixo}.decorations.${i}.decorationId`) !== undefined;
        const travada = concluida || (salva && bloqueio.decoracoes);
        const dependeDoBolo = TIPOS_DE_DECORACAO.find((t) => t.value === tipo)?.dependeDoBolo ?? false;
        return (
          <div key={campo.id} className="space-y-2 rounded-lg border border-outline-variant p-3">
            <div className="grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-start">
              <Formulario.Select
                name={`${prefixo}.decorations.${i}.kind`}
                label={`Tipo da decoração ${i + 1}`}
                options={OPCOES}
                disabled={travada}
              />
              <Formulario.Input
                name={`${prefixo}.decorations.${i}.description`}
                label={`Descrição da decoração ${i + 1}`}
                required
                disabled={travada}
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remover decoração ${i + 1} do bolo ${bolo}`}
                icon={<Trash2 size={16} />}
                disabled={travada}
                onClick={() => decoracoes.remove(i)}
                className="sm:mt-6"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {dependeDoBolo && <Badge tone="info">Depende do bolo</Badge>}
              {concluida && <Badge tone="success">Concluída</Badge>}
            </div>
          </div>
        );
      })}

      {erroDaLista && (
        <p role="alert" className="text-body-sm text-error">
          {erroDaLista}
        </p>
      )}

      <Button
        variant="secondary"
        icon={<Plus size={16} />}
        disabled={bloqueio.semNovasDecoracoes || decoracoes.fields.length >= MAX_DECORACOES}
        onClick={() => decoracoes.append({ kind: "plaque", description: "", status: "pending" })}
      >
        Adicionar decoração
      </Button>
    </div>
  );
}
