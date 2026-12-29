import json, glob, collections, re, subprocess, pathlib
base = pathlib.Path.home()/"workspace/review-809"
old = {}
for fn in sorted(glob.glob(str(base/"old/*.jsonl"))):
    for line in open(fn):
        if line.strip():
            r = json.loads(line); old[r['id']] = r
# current tree (188955d72) file ids + blob sha
tree = {}
for line in open(base/"voice-tree-sha.txt"):
    meta, path = line.rstrip("\n").split("\t")
    sha = meta.split()[2]
    if path.endswith((".mp3", ".mp3.b64")):
        i = path.split("/")[-1].replace(".mp3.b64","").replace(".mp3","")
        tree.setdefault(i, []).append({"path": path, "blob": sha})
cur_hn = {i:v for i,v in tree.items() if i.startswith(("hanlin-","nani-"))}
# current index texts
idx = json.load(open(base/"all-indexes.json"))
cur_text = collections.defaultdict(list)
text_to_ids = collections.defaultdict(set)
for d, v in idx.items():
    for text, f in (v.get("files") or {}).items():
        i = f.split("/")[-1].replace(".mp3.b64","").replace(".mp3","")
        cur_text[i].append({"lesson": d, "text": text, "file": "voice/"+f})
        text_to_ids[text].add(i)

rows = []
for i, r in sorted(old.items()):
    if i in cur_hn:
        texts = sorted({e["text"] for e in cur_text.get(i, [])})
        if r["text"] in texts:
            cls = "一致"
        elif texts:
            cls = "改文"
        else:
            cls = "有檔無索引"
        rows.append({"id": i, "class": cls, "oldText": r["text"], "newTexts": texts,
                     "oldFile": r.get("file"), "newFiles": [e["path"] for e in cur_hn[i]]})
    else:
        shared = sorted(text_to_ids.get(r["text"], set()) - {i})
        cls = "共用" if shared else "刪除"
        rows.append({"id": i, "class": cls, "oldText": r["text"], "newTexts": [],
                     "oldFile": r.get("file"), "sharedBy": shared})
for i in sorted(set(cur_hn) - set(old)):
    rows.append({"id": i, "class": "新增", "oldText": None,
                 "newTexts": sorted({e["text"] for e in cur_text.get(i, [])}),
                 "newFiles": [e["path"] for e in cur_hn[i]]})
with open(base/"diff-809.jsonl", "w") as f:
    for r in rows: f.write(json.dumps(r, ensure_ascii=False)+"\n")
cnt = collections.Counter(r["class"] for r in rows)
# excluded latest: all tree ids not hanlin/nani, by dir
excl = collections.Counter()
for i, v in tree.items():
    if not i.startswith(("hanlin-","nani-")):
        d = v[0]["path"].split("/")[2]
        key = "康軒k1" if d.startswith("k1") else d
        excl[key] += 1
# README 6724
def typ(i):
    m = re.search(r'-(char|wordx|word|sent|story|quiz|done)-\d+$', i)
    return m.group(1) if m else "other"
types = collections.Counter(typ(i) for i in old)
summary = {
  "old": len(old), "current_hn": len(cur_hn), "classes": dict(cnt),
  "overlap": len(set(old)&set(cur_hn)),
  "excluded_latest_tree": dict(excl), "excluded_latest_total": sum(excl.values()),
  "tree_total_unique_ids": len(tree),
  "types_old": dict(types), "story_sent": types["story"]+types["sent"],
  "readme": {"total": 6724, "ready": 5285, "waiting_written": 1427,
             "waiting_actual": 6724-5285, "diff": (6724-5285)-1427},
}
json.dump(summary, open(base/"summary-809.json","w"), ensure_ascii=False, indent=1)
print(json.dumps(summary, ensure_ascii=False, indent=1))
# checks
assert len(old) == 23765 and len(cur_hn) == 23719
assert cnt["刪除"]+cnt["共用"] == 511 and cnt["新增"] == 465
assert cnt["一致"]+cnt["改文"]+cnt["有檔無索引"] == 23254
print("CHECK PASS", dict(cnt))
