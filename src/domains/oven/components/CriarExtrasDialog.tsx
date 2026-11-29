import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useBatterTypeOptions } from "@/domains/catalog/batter-types/hooks/useBatterTypes";
import { usePanSpecOptions } from "@/domains/catalog/pan-specs/hooks/usePanSpecs";
import { Alert } from "@/ui/components/Alert";
import { FormDialog } from "@/ui/components/form-dialog/FormDialog";
import { Formulario } from "@/ui/components/formulario/Formulario";
import { useDebounce } from "@/ui/lib/useDebounce";
import { toast } from "@/ui/toast/toast";
import { useCreateExtras } from "../hooks/useOven";

const idObrigatorio = (mensagem: string) =>
  z.union([z.number(), z.literal("")]).refine((valor): boolean => valor !== "", { message: mensagem });

const schema = z.object({
  panSpecId: idObrigatorio("Selecione a forma."),
  batterTypeId: idObrigatorio("Selecione a massa."),
  quantity: z
    .string()
    .refine((t) => /^\d+$/.test(t.trim()) && Number(t) >= 1 && Number(t) <= 50, "De 1 a 50 unidades."),
  notes: z.string(),
});
type Dados = z.infer<typeof schema>;

/** Cria N camadas extras já assando (RN-34). Só abre com o forno ativo. */
export function CriarExtrasDialog({ onClose }: { onClose: () => void }) {
  const criar = useCreateExtras();
  const [buscaForma, setBuscaForma] = useState("");
  const [buscaMassa, setBuscaMassa] = useState("");
  const formas = usePanSpecOptions(useDebounce(buscaForma.trim()));
  const massas = useBatterTypeOptions(useDebounce(buscaMassa.trim()));
  const form = useForm<Dados>({
    resolver: zodResolver(schema),
    defaultValues: { panSpecId: "", batterTypeId: "", quantity: "1", notes: "" },
  });

  async function enviar(dados: Dados) {
    try {
      const criadas = await criar.mutateAsync({
        panSpecId: dados.panSpecId as number,
        batterTypeId: dados.batterTypeId as number,
        quantity: Number(dados.quantity),
        notes: dados.notes,
      });
      toast.success(criadas.length === 1 ? "Bolo extra no forno." : `${criadas.length} bolos extras no forno.`);
      onClose();
    } catch {
      // O toast global já mostrou o motivo (ex.: sem ficha técnica para a forma e a massa).
    }
  }

  return (
    <FormDialog
      open
      onOpenChange={(aberto) => {
        if (!aberto) onClose();
      }}
      titulo="Criar bolo extra"
      descricaoModal="Bolos extras ficam disponíveis para vincular a pedidos depois, sem reacender o forno."
      confirmacaoDescarte={{ titulo: "Descartar o bolo extra?", descricao: "Os dados preenchidos serão perdidos." }}
      isDirty={form.formState.isDirty}
      isSubmitting={form.formState.isSubmitting}
    >
      <Formulario form={form} label="Criar bolo extra" className="mt-4" onSubmit={enviar}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Formulario.Combobox
            name="panSpecId"
            label="Forma"
            required
            options={formas.data ?? []}
            onSearch={setBuscaForma}
            loading={formas.isLoading}
            placeholder="Selecione a forma"
            searchPlaceholder="Buscar forma…"
          />
          <Formulario.Combobox
            name="batterTypeId"
            label="Massa"
            required
            options={massas.data ?? []}
            onSearch={setBuscaMassa}
            loading={massas.isLoading}
            placeholder="Selecione a massa"
            searchPlaceholder="Buscar massa…"
          />
        </div>
        <Formulario.Input
          name="quantity"
          label="Quantidade"
          type="number"
          min={1}
          max={50}
          inputMode="numeric"
          required
          descricao="Unidades extras para assar juntas (até 50)."
        />
        <Formulario.Textarea
          name="notes"
          label="Observações"
          rows={3}
          placeholder="Ex.: vitrine, pronta-entrega do fim de semana…"
        />
        <Alert tone="info">Os extras nascem como “Assando” e viram “Assado” quando saem do forno.</Alert>
        <FormDialog.Actions submitLabel="Criar extras" />
      </Formulario>
    </FormDialog>
  );
}
