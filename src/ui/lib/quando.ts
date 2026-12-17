/**
 * Textos de data e hora para conversas e notificações. As datas da API vêm com o fuso do
 * ateliê (`-03:00`) e o texto é lido como está; só "hoje" e "ontem" usam o relógio, no fuso
 * `America/Sao_Paulo`. Funções puras: o `agora` é injetável para os testes.
 */

const FUSO = "America/Sao_Paulo";
const DIA_EM_MS = 86_400_000;

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** `YYYY-MM-DD` de um instante, no fuso do ateliê. */
function diaNoFuso(instante: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(instante);
}

/** `2026-12-18T10:14:00-03:00` → `Hoje 10:14`, `Ontem 17:20` ou `13/11 16:30` (com o ano se for de outro ano). */
export function quandoCurto(iso: string, agora: Date = new Date()): string {
  const dia = iso.slice(0, 10);
  const hora = iso.slice(11, 16);
  const hoje = diaNoFuso(agora);
  if (dia === hoje) return `Hoje ${hora}`;
  if (dia === diaNoFuso(new Date(agora.getTime() - DIA_EM_MS))) return `Ontem ${hora}`;
  const [ano, mes, numero] = dia.split("-");
  return `${numero}/${mes}${ano === hoje.slice(0, 4) ? "" : `/${ano}`} ${hora}`;
}

/** Como `quandoCurto`, mas só a hora quando é de hoje (lista de conversas). */
export function quandoNaLista(iso: string, agora: Date = new Date()): string {
  return iso.slice(0, 10) === diaNoFuso(agora) ? iso.slice(11, 16) : quandoCurto(iso, agora);
}

/** `há 3 min`, `há 1 h`, `há 2 d`; passada uma semana, vira a data (`quandoCurto`). */
export function tempoRelativo(iso: string, agora: Date = new Date()): string {
  const minutos = Math.floor((agora.getTime() - new Date(iso).getTime()) / 60_000);
  if (minutos < 1) return "agora";
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias < 7) return `há ${dias} d`;
  return quandoCurto(iso, agora);
}

/** Divisor de dia do chat: `Hoje, 14 de novembro`, `Ontem, 13 de novembro` ou `5 de março de 2026`. */
export function rotuloDoDia(iso: string, agora: Date = new Date()): string {
  const dia = iso.slice(0, 10);
  const [ano, mes, numero] = dia.split("-");
  const data = `${Number(numero)} de ${MESES[Number(mes) - 1]}`;
  if (dia === diaNoFuso(agora)) return `Hoje, ${data}`;
  if (dia === diaNoFuso(new Date(agora.getTime() - DIA_EM_MS))) return `Ontem, ${data}`;
  return `${data} de ${ano}`;
}
