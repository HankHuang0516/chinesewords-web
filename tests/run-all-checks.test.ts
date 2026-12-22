import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript module without type declarations
import { runAll, splitChain } from '../scripts/run-all-checks.mjs';

describe('run-all-checks', () => {
  it('reads every step of npm test, in order', () => {
    const chain = JSON.parse(readFileSync('package.json', 'utf8')).scripts.test as string;
    const steps = splitChain(chain) as string[];
    expect(steps.join(' && ')).toBe(chain);
    expect(steps.length).toBeGreaterThan(5);
    expect(splitChain(`node a.mjs --q "x && y" && vitest run`)).toEqual(['node a.mjs --q "x && y"', 'vitest run']);
  });

  it('refuses a chain it does not understand', () => {
    for (const s of ['a || b', 'a; b', 'a | b', 'a & b', 'a && && b']) expect(() => splitChain(s)).toThrow();
  });

  it('keeps going after a failure, names every failed step, and still fails', () => {
    const ran: string[] = [], out: string[] = [];
    const run = (codes: Record<string, number>) => runAll(['one', 'two', 'three'], (s: string) => { ran.push(s); return codes[s] ?? 0; }, (l: string) => out.push(l));
    expect(run({ one: 1, three: 2 })).toBe(1);
    expect(ran).toEqual(['one', 'two', 'three']);
    expect(out.filter(l => l.startsWith('::error')).map(l => l.split('::')[2])).toEqual(['Step failed with exit 1: one', 'Step failed with exit 2: three']);
    expect(run({})).toBe(0);
  });
});
