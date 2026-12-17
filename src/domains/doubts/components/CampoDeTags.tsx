import { useController, useFormContext } from "react-hook-form";
import { Chip } from "@/ui/components/Chip";
import { Field } from "@/ui/components/Field";
import { TAGS } from "../lib/doubts";
import type { NovaDuvidaDados } from "../schemas/novaDuvidaSchema";

/** Tags do assunto como chips de múltipla escolha, ligadas ao campo `tags` do formulário da nova dúvida. */
export function CampoDeTags() {
  const { control } = useFormContext<NovaDuvidaDados>();
  const { field, fieldState } = useController({ control, name: "tags" });

  function alternar(valor: NovaDuvidaDados["tags"][number]) {
    field.onChange(field.value.includes(valor) ? field.value.filter((t) => t !== valor) : [...field.value, valor]);
  }

  return (
    <Field id="nova-duvida-tags" label="Tags" required error={fieldState.error?.message}>
      <div id="nova-duvida-tags" role="group" aria-label="Tags" className="flex flex-wrap gap-2">
        {TAGS.map((tag) => (
          <Chip key={tag.value} selected={field.value.includes(tag.value)} onClick={() => alternar(tag.value)}>
            {tag.label}
          </Chip>
        ))}
      </div>
    </Field>
  );
}
