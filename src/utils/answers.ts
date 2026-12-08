export function normalizeAnswer(value: string): string {
  return value.normalize('NFKC').normalize('NFC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('ko-KR');
}
export function isAccepted(value: string, accepted: readonly string[]): boolean {
  return accepted.some(answer => normalizeAnswer(answer) === normalizeAnswer(value));
}
export const containsKorean = (value: string): boolean => /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/u.test(value);
