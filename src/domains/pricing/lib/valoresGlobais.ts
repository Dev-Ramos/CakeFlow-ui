import { centavosParaMoeda } from "@/ui/lib/formatadores";
import type { PricingSettings } from "../types/pricing";

/** Os três valores globais, em texto mascarado (reais) enquanto o usuário digita. */
export interface ValoresGlobaisTexto {
  tierComplexity: string;
  reinforcement: string;
  deliveryFee: string;
}

export function textoDosValores(s: PricingSettings): ValoresGlobaisTexto {
  return {
    tierComplexity: centavosParaMoeda(s.tierComplexityCents),
    reinforcement: centavosParaMoeda(s.reinforcementCents),
    deliveryFee: centavosParaMoeda(s.deliveryFeeCents),
  };
}
