import { ListaDeProducao } from "../components/ListaDeProducao";
import { useDecorationQueue } from "../hooks/usePastry";

/** Decoração (S-19): os bolos com decoração pendente; cada decoração é concluída à parte. */
export function DecoracaoPage() {
  return (
    <ListaDeProducao
      variante="decoracao"
      titulo="Decoração"
      descricao="Decorações pendentes por horário de entrega. As que dependem do bolo esperam o glacê."
      useFila={useDecorationQueue}
    />
  );
}
