import { ListaDeProducao } from "../components/ListaDeProducao";
import { useConfectionerQueue } from "../hooks/usePastry";

/** Lista do Confeiteiro (S-17): recheio e confeitagem por horário de entrega. */
export function ListaDoConfeiteiroPage() {
  return (
    <ListaDeProducao
      variante="confeiteiro"
      titulo="Lista do Confeiteiro"
      descricao="Montagem, recheio e finalização dos bolos por horário de entrega."
      useFila={useConfectionerQueue}
    />
  );
}
