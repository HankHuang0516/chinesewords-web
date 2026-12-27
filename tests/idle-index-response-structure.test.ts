import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const index = JSON.parse(readFileSync('public/content/index.json','utf8'));
afterEach(() => vi.unstubAllGlobals());

async function loader(first: unknown) {
  vi.resetModules();
  const fetcher=vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(first),{status:200}))
    .mockResolvedValueOnce(new Response(JSON.stringify(index),{status:200}));
  vi.stubGlobal('fetch',fetcher);
  return { ...(await import('../src/data/load')), fetcher };
}

test('正常索引可載入及共用同一份快取',async()=>{
  const {loadIndex,fetcher}=await loader(index);
  expect(await loadIndex()).toEqual(index);
  expect(await loadIndex()).toEqual(index);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test.each([
  ['null',null],
  ['缺versions',{grades:index.grades}],
  ['缺grades',{versions:index.versions}],
  ['缺terms',{...index,grades:[{...index.grades[0],terms:null}]}],
  ['缺lessons',{...index,grades:[{...index.grades[0],terms:[{term:'上',lessons:null}]}]}],
  ['空版本列',{...index,versions:[null]}],
  ['空課程列',{...index,grades:[{...index.grades[0],terms:[{term:'上',lessons:[null]}]}]}],
])('HTTP200索引%s必須拒絕並在下次載入時恢復',async(_name,bad)=>{
  const {loadIndex,fetcher}=await loader(bad);
  await expect(loadIndex()).rejects.toThrow();
  expect(await loadIndex()).toEqual(index);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
