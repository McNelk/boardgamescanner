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

// Guess the title: on a box front it is usually the tallest text.
export function guessTitles(lines: OcrLine[]): string[] {
  if (lines.length === 0) return [];
  const maxH = Math.max(...lines.map((l) => l.height));
  const big = lines
    .filter((l) => l.height >= maxH * 0.7)
    .sort((a, b) => a.top - b.top);
  const joined = big.map((l) => l.text).join(' ');
  const tallest = [...lines].sort((a, b) => b.height - a.height)[0].text;
  const byHeight = [...lines].sort((a, b) => b.height - a.height).slice(0, 4).map((l) => l.text);
  return [...new Set([joined, tallest, ...byHeight])].filter((s) => s.trim().length > 0);
}