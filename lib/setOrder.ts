// One order for the marker set lists on Color by Number and Mystery Decoder.
// Guangna: brush 488 down to 168, High Gloss 288, High Gloss 168, then the rest.
// Languo: the big sets per line (Paint, Gel Pens, PLUS, x Qimiart), then the rest.

const LINES = ["paint", "gel", "plus", "qimiart"];
const BIG = 100; // same limit as the swatch card tiles

const numberIn = (text: string) => Number(/\((\d+)\s*colou?rs?\)/i.exec(text)?.[1] ?? 0);

function guangnaRank(key: string): [number, number] {
  const brush = /^GN\.8101-(\d+)/.exec(key);
  if (brush && Number(brush[1]) >= 168) return [0, Number(brush[1])];
  if (/^GN\.586-(288|168)/.test(key)) return [1, numberIn(key)];
  if (brush) return [2, Number(brush[1])];
  if (key.startsWith("GN.586")) return [3, numberIn(key)];
  return [4, numberIn(key)];
}

export function sortGuangna<T extends { key: string }>(options: T[]): T[] {
  return [...options].sort((a, b) => {
    const [ga, sa] = guangnaRank(a.key);
    const [gb, sb] = guangnaRank(b.key);
    return ga - gb || sb - sa;
  });
}

// "Paint 432 Set" -> 432; Qimiart names have no size, so count the pens.
function languoSize(label: string, line: string, count: number) {
  const m = line === "qimiart" ? null : /\d+/.exec(label);
  return m ? Number(m[0]) : count;
}

export function languoGroup(label: string, line: string, count: number): string {
  return languoSize(label, line, count) >= BIG ? line : "other";
}

type Languo = { label: string; line: string; count: number };

export function compareLanguo(a: Languo, b: Languo): number {
  const rank = (x: Languo) => (languoGroup(x.label, x.line, x.count) === "other" ? 1 : 0);
  return (
    rank(a) - rank(b) ||
    LINES.indexOf(a.line) - LINES.indexOf(b.line) ||
    languoSize(b.label, b.line, b.count) - languoSize(a.label, a.line, a.count)
  );
}

export function otherSetsLabel(locale: string): string {
  const text: Record<string, string> = { en: "Other sets", nl: "Overige sets", de: "Weitere Sets", fr: "Autres sets", it: "Altri set", es: "Otros sets" };
  return text[locale] ?? text.en;
}
