import { useState } from "react";
import { FilterX, Search } from "lucide-react";
import { STATUS_DO_PEDIDO, statusInfo } from "@/domains/orders/lib/status";
import { Button } from "@/ui/components/Button";
import { Card } from "@/ui/components/Card";
import { Chip } from "@/ui/components/Chip";
import { Combobox } from "@/ui/components/Combobox";
import { Input } from "@/ui/components/Input";
import { Label } from "@/ui/components/Label";
import { SelectNativo } from "@/ui/components/SelectNativo";
import { useDebounce } from "@/ui/lib/useDebounce";
import { useParticipantOptions } from "../hooks/useDoubts";
import { rotuloDaTag, TAGS } from "../lib/doubts";
import { FILTROS_VAZIOS, temFiltroAtivo, type FiltrosDeConversa } from "../lib/filtros";
import type { DoubtTag } from "../types/doubt";

interface Props {
  filtros: FiltrosDeConversa;
  onChange: (patch: Partial<FiltrosDeConversa>) => void;
}

/**
 * Filtros do Super Admin (`questions.read_all`): usuário (remetente ou destinatário), pedido, período,
 * situação do pedido e tags. Cada mudança volta a lista para a primeira página (quem usa trata no `onChange`).
 */
export function FiltrosDeSupervisao({ filtros, onChange }: Props) {
  const [buscaUsuario, setBuscaUsuario] = useState("");
  const usuarios = useParticipantOptions(useDebounce(buscaUsuario.trim()));

  function alternarTag(tag: DoubtTag) {
    onChange({
      tags: filtros.tags.includes(tag) ? filtros.tags.filter((t) => t !== tag) : [...filtros.tags, tag],
    });
  }

  return (
    <Card aria-label="Filtros de conversas">
      <div role="search" className="flex flex-wrap items-end gap-3">
        <div className="min-w-[180px] flex-1 space-y-1">
          <Label htmlFor="filtro-usuario">Usuário</Label>
          <Combobox
            id="filtro-usuario"
            options={usuarios.data ?? []}
            value={filtros.usuarioId}
            onChange={(valor) => onChange({ usuarioId: valor })}
            onSearch={setBuscaUsuario}
            loading={usuarios.isLoading}
            allowEmpty
            placeholder="Todos (remetente ou destinatário)"
            searchPlaceholder="Buscar usuário…"
          />
        </div>
        <div className="min-w-[180px] flex-1 space-y-1">
          <Label htmlFor="filtro-pedido">Pedido</Label>
          <div className="relative">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tertiary"
            />
            <Input
              id="filtro-pedido"
              type="search"
              placeholder="Código, cliente ou mensagem…"
              value={filtros.busca}
              onChange={(evento) => onChange({ busca: evento.target.value })}
              className="pl-9"
            />
          </div>
        </div>
        <div className="min-w-[260px] space-y-1">
          <Label>Período</Label>
          <div className="flex items-center gap-1.5">
            <Input
              type="date"
              aria-label="Data inicial"
              value={filtros.de}
              onChange={(evento) => onChange({ de: evento.target.value })}
            />
            <span className="text-body-sm text-on-surface-variant">até</span>
            <Input
              type="date"
              aria-label="Data final"
              value={filtros.ate}
              onChange={(evento) => onChange({ ate: evento.target.value })}
            />
          </div>
        </div>
        <div className="min-w-[165px] space-y-1">
          <Label htmlFor="filtro-situacao">Situação do pedido</Label>
          <SelectNativo
            id="filtro-situacao"
            value={filtros.situacao}
            onChange={(evento) => onChange({ situacao: evento.target.value })}
          >
            <option value="">Todas as situações</option>
            {STATUS_DO_PEDIDO.map((status) => (
              <option key={status} value={status}>
                {statusInfo(status).rotulo}
              </option>
            ))}
          </SelectNativo>
        </div>
        <div className="min-w-[230px] flex-1 space-y-1">
          <Label id="filtro-tags">Tag</Label>
          <div
            role="group"
            aria-labelledby="filtro-tags"
            className="flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 py-1.5"
          >
            {TAGS.map((tag) => (
              <Chip
                key={tag.value}
                selected={filtros.tags.includes(tag.value)}
                onClick={() => alternarTag(tag.value)}
                className="px-2.5 py-1 text-label-sm"
              >
                {rotuloDaTag(tag.value)}
              </Chip>
            ))}
          </div>
        </div>
        <Button
          variant="ghost"
          icon={<FilterX size={18} />}
          disabled={!temFiltroAtivo(filtros)}
          onClick={() => onChange(FILTROS_VAZIOS)}
          className="h-[42px]"
        >
          Limpar filtros
        </Button>
      </div>
    </Card>
  );
}
