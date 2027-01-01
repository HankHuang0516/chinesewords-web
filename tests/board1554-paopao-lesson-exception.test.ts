import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

// 看板1554值班裁示B：泡泡簡編本首列ㄆㄠㄆㄠ只改康軒六上l05例句/測驗，
// 不進全站覆寫；他冊泡泡維持ㄆㄠˋㄆㄠˋ（字卡泡ㄆㄠˋ、例詞泡泡一致），不外溢。
function paopaoReadings(file: string): string[] {
  const out: string[] = []
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) return o.forEach(walk)
    if (!o || typeof o !== 'object') return
    const obj = o as Record<string, unknown>
    const ruby = obj.ruby as { c: string; z: string | null }[] | undefined
    if (Array.isArray(ruby) && ruby[0] && typeof ruby[0] === 'object' && 'c' in ruby[0]) {
      const text = ruby.map((r) => r.c).join('')
      for (let i = 0; i + 1 < text.length; i++)
        if (text.slice(i, i + 2) === '泡泡') out.push(`${ruby[i].z}.${ruby[i + 1].z}`)
    }
    Object.values(obj).forEach(walk)
  }
  walk(JSON.parse(fs.readFileSync(file, 'utf8')))
  return out
}

describe('board1554 泡泡課別例外（裁示B）', () => {
  it('全站覆寫與詞表泡泡維持ㄆㄠˋ.ㄆㄠˋ，例外只限l05一條', () => {
    const ov = JSON.parse(fs.readFileSync('data/ruby-word-overrides.json', 'utf8'))
    const wd = JSON.parse(fs.readFileSync('data/zhuyin-dict.json', 'utf8')).WD
    expect(ov['泡泡']).toBe('ㄆㄠˋ.ㄆㄠˋ')
    expect(wd['泡泡']).toBe('ㄆㄠˋ.ㄆㄠˋ')
    const exc = JSON.parse(fs.readFileSync('data/ruby-lesson-exceptions.json', 'utf8')).exceptions
    expect(exc).toEqual([
      expect.objectContaining({ file: 'kangxuan-g6-a-l05.json', word: '泡泡', reading: 'ㄆㄠ.ㄆㄠ' }),
    ])
  })

  it('l05泡泡全ㄆㄠ.ㄆㄠ，他冊泡泡全ㄆㄠˋ.ㄆㄠˋ不外溢', () => {
    expect(paopaoReadings('public/content/kangxuan-g6-a-l05.json')).toEqual([
      'ㄆㄠ.ㄆㄠ',
      'ㄆㄠ.ㄆㄠ',
      'ㄆㄠ.ㄆㄠ',
    ])
    for (const f of fs.readdirSync('public/content')) {
      if (!f.endsWith('.json') || f === 'kangxuan-g6-a-l05.json') continue
      for (const r of paopaoReadings(path.join('public/content', f)))
        expect(r, f).toBe('ㄆㄠˋ.ㄆㄠˋ')
    }
  })
})
