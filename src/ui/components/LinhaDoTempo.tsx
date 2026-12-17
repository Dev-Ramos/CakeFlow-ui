import type { ReactNode } from "react";

export interface ItemDaLinhaDoTempo {
  id: number | string;
  /** O que aconteceu. */
  titulo: ReactNode;
  /** Quando, já formatado. */
  quando: string;
  /** Quem fez; some se não houver. */
  autor?: string | null;
  /** Observação opcional abaixo do autor. */
  nota?: string;
}

/** Lista vertical de acontecimentos: o quê, quando e quem fez. Presentacional. */
export function LinhaDoTempo({ itens }: { itens: ItemDaLinhaDoTempo[] }) {
  return (
    <ol className="space-y-3">
      {itens.map((item) => (
        <li key={item.id} className="border-l-2 border-outline-variant pl-3">
          <p className="text-body-md text-on-surface">{item.titulo}</p>
          <p className="text-body-sm text-tertiary">
            {item.quando}
            {item.autor && <> · {item.autor}</>}
          </p>
          {item.nota && <p className="text-body-sm text-on-surface-variant">{item.nota}</p>}
        </li>
      ))}
    </ol>
  );
}
