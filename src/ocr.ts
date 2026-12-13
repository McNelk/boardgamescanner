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

// Offer the larger lines in reading order; pre-select the largest ones.
export function titleLines(lines: OcrLine[]): { choices: OcrLine[]; preselected: number[] } {
  if (lines.length === 0) return { choices: [], preselected: [] };
  const maxH = Math.max(...lines.map((l) => l.height));
  const choices = lines
    .filter((l) => l.height >= maxH * 0.4)
    .sort((a, b) => a.top - b.top)
    .slice(0, 12);
  const preselected = choices
    .map((l, i) => (l.height >= maxH * 0.7 ? i : -1))
    .filter((i) => i >= 0);
  return { choices, preselected };
}