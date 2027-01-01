import { describe, it, expect } from 'vitest'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { loadSharedJson } from '../scripts/shared-data.mjs';

// 看板 #829：標音擋下檢查。舊錯（音樂ㄌㄜˋ、睡覺ㄐㄩㄝˊ、互相ㄒㄧㄤˋ、
// 長大ㄔㄤˊ、荷花ㄏㄜˋ、得/地/著/子/個輕聲、和連詞、排句切斷詞）
// 必須被 tools/fix_ruby.py --check 擋下；現行課文檔必須 PASS。
describe('board829 ruby check', () => {
  it('現行課文檔 PASS', () => {
    const out = execFileSync('python3', ['tools/fix_ruby.py', '.', '--check'], { encoding: 'utf8' })
    expect(out).toContain('PASS')
  }, 60000)

  it('荷：荷花ㄏㄜˊ、薄荷ㄅㄛˋㄏㄜˊ（2026-12-23 改照簡編本）；quiz-01 待ㄉㄞ', () => {
    const ov = loadSharedJson('data/ruby-word-overrides.json')
    expect(ov['荷花']).toBe('ㄏㄜˊ.ㄏㄨㄚ')
    expect(ov['薄荷']).toBe('ㄅㄛˋ.ㄏㄜˊ')
    const l01 = fs.readFileSync('public/content/hanlin-g3-a-l01.json', 'utf8')
    expect(l01).toContain('選出讀ㄉㄞ的字')
    expect(l01).not.toContain('選出讀ㄉㄞˋ的字')
  })

  it('排句照詞切：筷子題不切斷筷子/竹子', () => {
    const l09 = fs.readFileSync('public/content/hanlin-g3-b-l09.json', 'utf8')
    expect(l09).not.toContain('這雙筷／子是竹')
    expect(l09).toContain('這雙筷子是')
  })
})
