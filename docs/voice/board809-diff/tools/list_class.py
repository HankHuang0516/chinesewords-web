"""全量分類清單與逐筆比對。
  list_class.py write <輸出檔>             照現版重算，每列 id＋class（24,230 列）
  list_class.py check <清單> <差異表…>     和 muse-14 的 diff-809-part-*.jsonl 逐筆比 id＋class；有不同就列出來、結束碼 1
write 要 TTS_DIR（舊清單所在）；check 什麼都不用。"""
import sys,json,collections
def rd(f): return {r['id']:r['class'] for r in map(json.loads,open(f,encoding='utf-8'))}
if sys.argv[1]=='write':
    import bind809; n=bind809.Now(); open(sys.argv[2],'w',encoding='utf-8').write(''.join(json.dumps({'id':i,'class':n.cls[i]},ensure_ascii=False)+'\n' for i in sorted(n.cls))); print('來源',n.commit,len(n.cls),dict(collections.Counter(n.cls.values())))
else:
    a=rd(sys.argv[2]); b={}; rows=0
    for f in sys.argv[3:]: q=rd(f); rows+=len(q); b.update(q)
    bad=sorted(i for i in set(a)|set(b) if a.get(i)!=b.get(i)); print('本清單',len(a),'差異表',rows,'唯一',len(b),'mismatch',len(bad)); [print(' ',i,a.get(i),b.get(i)) for i in bad[:50]]; sys.exit(1 if bad else 0)
