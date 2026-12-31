import { describe, expect, it } from 'vitest';
import { partForProgress } from '../src/story/pages';
describe('story finish', () => {
  it('換段跟錄音進度', () => { expect(partForProgress([0, 0.5], 0.49)).toBe(0); expect(partForProgress([0, 0.5], 0.5)).toBe(1); });
});
