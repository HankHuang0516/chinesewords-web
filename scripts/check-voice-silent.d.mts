export function mp3Frames(b: Buffer): { frames: number; avg: number };
export const MIN_AVG_BITS: number;
export function isSilent(b: Buffer): boolean;
export function findSilent(root: string): { n: number; silent: string[] };
export function againstKnown(silent: string[], known: string[]): { fresh: string[]; stale: string[] };
