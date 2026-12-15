import type { ReactNode } from "react";

/** Rótulo e valor de um dado do bolo; sem valor, não aparece. */
export function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  if (!children) return null;
  return (
    <div>
      <dt className="text-label-md text-tertiary">{rotulo}</dt>
      <dd className="text-body-md text-on-surface">{children}</dd>
    </div>
  );
}
