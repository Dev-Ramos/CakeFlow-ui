import { cn } from "../lib/cn";

export interface ContadorProps {
  valor: number;
  /** Texto para leitores de tela (ex.: "não lidas"); o número já aparece na tela. */
  rotulo?: string;
  className?: string;
}

/** Selo numérico redondo (não lidas). Some quando o valor é zero e mostra `99+` acima de 99. Presentacional. */
export function Contador({ valor, rotulo, className }: ContadorProps) {
  if (valor <= 0) return null;
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-label-sm text-on-primary",
        className,
      )}
    >
      {valor > 99 ? "99+" : valor}
      {rotulo && <span className="sr-only"> {rotulo}</span>}
    </span>
  );
}
