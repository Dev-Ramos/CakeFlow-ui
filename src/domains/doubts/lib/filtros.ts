import type { ChatListParams, DoubtTag } from "../types/doubt";

/** Filtros da tela de Dúvidas. Busca vale para todos; o resto, só para o Super Admin (`questions.read_all`). */
export interface FiltrosDeConversa {
  busca: string;
  usuarioId: number | null;
  de: string;
  ate: string;
  /** Situação do pedido (`order_status`); vazio = todas. */
  situacao: string;
  tags: DoubtTag[];
}

export const FILTROS_VAZIOS: FiltrosDeConversa = {
  busca: "",
  usuarioId: null,
  de: "",
  ate: "",
  situacao: "",
  tags: [],
};

/** Há algum filtro de supervisão ativo? (habilita "Limpar filtros") */
export function temFiltroAtivo(filtros: FiltrosDeConversa): boolean {
  return (
    filtros.busca !== "" ||
    filtros.usuarioId !== null ||
    filtros.de !== "" ||
    filtros.ate !== "" ||
    filtros.situacao !== "" ||
    filtros.tags.length > 0
  );
}

/**
 * Converte os filtros da tela nos parâmetros da API. Quem não é supervisor nunca manda os filtros
 * de usuário, data, situação e tag: a API responde `403 forbidden_filter` a eles.
 */
export function paraParametros(
  filtros: FiltrosDeConversa,
  supervisor: boolean,
  page: number,
  limit: number,
): ChatListParams {
  const params: ChatListParams = { page, limit, search: filtros.busca.trim() || undefined };
  if (!supervisor) return params;
  return {
    ...params,
    userId: filtros.usuarioId ?? undefined,
    from: filtros.de || undefined,
    to: filtros.ate || undefined,
    orderStatus: filtros.situacao ? [filtros.situacao] : undefined,
    tags: filtros.tags.length > 0 ? filtros.tags : undefined,
  };
}
