import TextRecognition from '@react-native-ml-kit/text-recognition';

export type OcrLine = { text: string; height: number; top: number };

// Adapter: the only place that knows the OCR library.
export async function readLines(uri: string): Promise<OcrLine[]> {
  const result = await TextRecognition.recognize(uri);
  const lines: OcrLine[] = [];
  for (const block of result.blocks) {
    for (const line of block.lines) {
      const text = line.text.trim();
      if (text.length >= 2) {
        lines.push({ text, height: line.frame?.height ?? 0, top: line.frame?.top ?? 0 });
      }
    }
  }
  return lines;
}

// Typical box clutter: player counts, ages, play time, web addresses.
const NOISE =
  /(\d+\s*[-–]\s*\d+|\d+\s*\+|\bab\s*\d+|\bages?\s*\d+|spieler|players?|jahre|years|minuten|minutes|\bmin\b|www\.|\.de\b|\.com\b)/i;

// Offer the larger lines in reading order and pre-select the likely title lines.
// Tune CHOICE_MIN and PRESELECT_MIN if the result is too crowded or too thin.
const CHOICE_MIN = 0.25; // lines at least this tall (relative to the tallest) become chips
const PRESELECT_MIN = 0.5; // lines at least this tall start selected

export function titleLines(lines: OcrLine[]): { choices: OcrLine[]; preselected: number[] } {
  const clean = lines.filter((l) => !NOISE.test(l.text));
  if (clean.length === 0) return { choices: [], preselected: [] };
  const maxH = Math.max(...clean.map((l) => l.height));
  const choices = clean
    .filter((l) => l.height >= maxH * CHOICE_MIN)
    .sort((a, b) => a.top - b.top)
    .slice(0, 14);
  const preselected = choices
    .map((l, i) => (l.height >= maxH * PRESELECT_MIN ? i : -1))
    .filter((i) => i >= 0);
  return { choices, preselected };
}