import json, collections, sys, pathlib
p = pathlib.Path(sys.argv[1] if len(sys.argv)>1 else "~/workspace/review-809/diff-809.jsonl").expanduser()
rows = [json.loads(l) for l in open(p) if l.strip()]
cnt = collections.Counter(r["class"] for r in rows)
exp = {"一致":22650,"改文":601,"有檔無索引":3,"刪除":510,"共用":1,"新增":465}
if dict(cnt) != exp:
    print("FAIL COUNT_MISMATCH", dict(cnt), "expected", exp); sys.exit(1)
ids = [r["id"] for r in rows]
if len(ids) != len(set(ids)):
    print("FAIL DUPLICATE_ID"); sys.exit(1)
print("PASS", dict(cnt), "total", len(rows))
