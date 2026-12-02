"""Trace DT 2.7 clauses to numbered FTT 5.9 requirements without changing either catalogue."""
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from pathlib import Path
import gzip
import json
import math
import re
import unicodedata

DATA = Path(__file__).resolve().parents[1] / "registry/data"
STOP = set("и или с в к по на от для из при по о об также как должен должна должны должно обеспечивать обеспечить возможность сервис система компонент цмпон гис цап".split())

def normalized(text):
    text = unicodedata.normalize("NFC", text).casefold().replace("\xa0", " ")
    text = text.translate(str.maketrans({"«": '"', "»": '"', "„": '"', "“": '"', "‑": "-", "–": "-", "—": "-"}))
    return " ".join(text.split()).rstrip(". ")

def terms(text):
    return [t for t in re.findall(r"[\w]+", normalized(text)) if t not in STOP]

def sentences(text):
    # Split on sentence boundaries, not decimal section references such as ФТ-34.1.
    parts = re.split(r"(?<=[.!?;])\s+(?=[А-ЯЁA-Z])", text)
    return {normalized(p).rstrip(";") for p in parts if len(terms(p)) >= 6 and len(p) >= 45}

def crosswalk(dt, ftt):
    rows = ftt["requirements"]
    exact, documented, postings = defaultdict(list), defaultdict(list), defaultdict(set)
    fragments = defaultdict(list)
    features = {}
    published = next(s["file"] for s in ftt["sources"] if s.get("sha256") == dt["sourceSha256"])
    for i, row in enumerate(rows):
        exact[normalized(row["text"])].append(i)
        for source in row.get("source", {}).get("files", []):
            if source.get("name") == published and source.get("paragraph"):
                documented[source["paragraph"]].append((i, source.get("paraId")))
        for part in sentences(row["text"]):
            fragments[part].append(i)
        features[i] = terms(row["text"])
        for token in set(features[i]):
            postings[token].add(i)
    weights = {t: math.log((1 + len(rows)) / (1 + len(ids))) + 1 for t, ids in postings.items()}
    def suggestions(text):
        tokens = terms(text)
        source = set(tokens)
        if len(source) < 6:
            return []
        pool = Counter()
        for token in source:
            for i in postings.get(token, ()):
                pool[i] += weights[token]
        result = []
        for i, overlap in pool.most_common(35):
            target = set(features[i])
            union = sum(weights.get(t, 5) for t in source | target)
            jaccard = overlap / union
            if jaccard < .35:
                continue
            matcher = SequenceMatcher(None,tokens,features[i],autojunk=False)
            longest = max(block.size for block in matcher.get_matching_blocks())
            similarity = matcher.ratio()
            if longest >= 5 and (similarity >= .67 or (longest >= 9 and jaccard >= .42)):
                result.append((.5 * jaccard + .5 * similarity, i))
        result.sort(key=lambda pair: (-pair[0], pair[1]))
        return [i for score,i in result[:4] if score >= result[0][0] - .09]

    links, targets = {}, {}
    for section in dt["sections"]:
        for block in section["blocks"]:
            if block["kind"] != "requirement":
                continue
            selected = {}
            if block["text"]:
                for i in exact.get(normalized(block["text"]), []):
                    selected[i] = "exact"
                for i, pid in documented[block["paragraph"]]:
                    if block["part"] == 1 and (not pid or pid == block.get("paraId")):
                        selected.setdefault(i, "source")
                if not any(value == "exact" for value in selected.values()):
                    for part in sorted(sentences(block["text"])):
                        for i in fragments[part]:
                            selected.setdefault(i, "fragment")
                if not selected:
                    for i in suggestions(block["text"]):
                        selected[i] = "candidate"
            found = []
            order = {"exact": 0, "source": 1, "fragment": 2, "candidate": 3}
            for i, how in sorted(selected.items(), key=lambda pair: (order[pair[1]], pair[0])):
                row = rows[i]
                targets[row["uid"]] = {"code":row["code"], "text":row["text"], "section":row["section"]}
                if row.get("context"):
                    targets[row["uid"]]["context"] = [c["text"] for c in row["context"] if c.get("text")]
                found.append([row["uid"],how])
            links[block["code"]] = found
    return {"sourceSha256":dt["sourceSha256"], "targetEdition":ftt["version"],
            "targetSha256":ftt["source"]["sha256"], "targetCount":len(rows), "links":links,"targets":targets}

if __name__ == "__main__":
    with gzip.open(DATA / "cmpon-dt-2.7-source.gz", "rt") as file:
        dt = json.load(file)
    with gzip.open(DATA / "requirements-8556e77f8a38.gz", "rt") as file:
        ftt = json.load(file)
    data = json.dumps(crosswalk(dt,ftt),ensure_ascii=False,separators=(",",":")).encode()
    (DATA / "cmpon-2.7-to-ftt-5.9.gz").write_bytes(gzip.compress(data,mtime=0))
