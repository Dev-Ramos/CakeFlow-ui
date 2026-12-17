import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "../lib/cn";

export interface PopoverProps {
  aberto: boolean;
  /** Chamado ao clicar fora ou apertar Esc. */
  onFechar: () => void;
  /** Elemento que abre e fecha o painel (o chamador controla `aberto`). */
  gatilho: ReactNode;
  /** Nome acessível do painel. */
  rotulo: string;
  children: ReactNode;
  /** Classes do painel (largura, alinhamento). */
  className?: string;
}

/**
 * Painel flutuante simples sob um gatilho, alinhado à direita. Fecha ao clicar fora e com Esc.
 * Renderiza o painel junto do gatilho (sem portal), como o `Combobox`. Presentacional.
 */
export function Popover({ aberto, onFechar, gatilho, rotulo, children, className }: PopoverProps) {
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    function aoClicarFora(evento: PointerEvent) {
      if (raiz.current && !raiz.current.contains(evento.target as Node)) onFechar();
    }
    function aoApertarTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") onFechar();
    }
    document.addEventListener("pointerdown", aoClicarFora);
    document.addEventListener("keydown", aoApertarTecla);
    return () => {
      document.removeEventListener("pointerdown", aoClicarFora);
      document.removeEventListener("keydown", aoApertarTecla);
    };
  }, [aberto, onFechar]);

  return (
    <div ref={raiz} className="relative">
      {gatilho}
      {aberto && (
        <div
          role="dialog"
          aria-label={rotulo}
          className={cn(
            "absolute right-0 top-full z-50 mt-2 w-[400px] max-w-[calc(100vw-2rem)] overflow-hidden",
            "rounded-xl border border-outline-variant bg-surface-container-lowest shadow-modal",
            className,
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
}
