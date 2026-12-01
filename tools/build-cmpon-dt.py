"""Extract the published DT 2.7 clauses and their text matches in FTT 5.9."""
import argparse
import collections
import gzip
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
EXPLICIT = re.compile(r"^ФТ[-–‑](\d+(?:\.\d+)*)\.?\s+")
HERE = Path(__file__).resolve().parents[1] / "registry"

def words(text):
    return tuple(re.findall(r"[^\W_]+", text.casefold()))

def content(element):
    pieces = []
    for node in element.iter():
        if node.tag == W + "t":
            pieces.append(node.text or "")
        elif node.tag in (W + "tab", W + "br", W + "cr"):
            pieces.append(" ")
    return "".join(pieces).strip()

def attr(element, path):
    node = element.find(path)
    return node.get(W + "val", "") if node is not None else ""

def extract(path, registry):
    matches = collections.defaultdict(list)
    for row in registry["requirements"]:
        if row["section"] in ("7.15", "8.10"):
            matches[words(row["text"])].append([row["code"], row["uid"]])
    with ZipFile(path) as doc:
        body = ET.fromstring(doc.read("word/document.xml")).find(W + "body")
        styles = ET.fromstring(doc.read("word/styles.xml"))
    requirement_style = styles.find(f"{W}style[@{W}styleId='a1']")
    if attr(requirement_style, f"{W}pPr/{W}numPr/{W}numId") != "11":
        raise ValueError("Check automatic requirement numbering for this edition")
    sections, ids = [], set()
    main_no = 0
    inside = False
    current = None
    for element in body:
        if element.tag == W + "tbl":
            if inside and current:
                rows = [[content(c) for c in r.findall(W + "tc")] for r in element.findall(W + "tr")]
                current["blocks"].append({"kind": "table", "rows": rows})
            continue
        if element.tag != W + "p":
            continue
        text = content(element)
        style = attr(element, f"{W}pPr/{W}pStyle")
        if style == "1":
            inside = bool(re.match(r"^[67]\s", text))
            current = None
            continue
        if not inside:
            continue
        if style == "21":
            number, title = text.split(" ", 1)
            current = {"number": number, "title": title, "blocks": []}
            sections.append(current)
            continue
        if current is None:  # Chapter introduction; the full document is also published.
            continue
        numbering = attr(element, f"{W}pPr/{W}numPr/{W}numId")
        if not text and not (style == "a1" and numbering in ("", "11")):
            continue
        label = EXPLICIT.match(text)
        if label:
            code = label.group(1)
            text = text[label.end():]
        elif style == "a1" and numbering in ("", "11"):
            main_no += 1
            code = str(main_no)
            for bookmark in element.findall(W + "bookmarkStart"):
                match = re.fullmatch(r"CMPON_FT_(\d+)", bookmark.get(W + "name", ""))
                if match and int(match.group(1)) != main_no:
                    raise ValueError(f"Numbering differs at {code}")
        else:
            kind = "heading" if style == "31" else "note"
            current["blocks"].append({"kind": kind, "text": text})
            continue
        if code in ids:
            raise ValueError(f"Duplicate requirement {code}")
        ids.add(code)
        block = {"kind": "requirement", "code": code, "text": text}
        if text and words(text) in matches:
            block["matches"] = matches[words(text)]
        current["blocks"].append(block)
    if main_no != 410 or len(ids) != 512 or len(sections) != 19:
        raise ValueError("Unexpected coverage for DT 2.7")
    return {"edition": "2.7", "ftt": registry["version"], "total": len(ids), "sections": sections}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--registry", type=Path, default=HERE / "data/requirements-8556e77f8a38.gz")
    args = parser.parse_args()
    with gzip.open(args.registry, "rt", encoding="utf-8") as file:
        registry = json.load(file)
    data = extract(HERE / "sources/cmpon-dt-2.7.docx", registry)
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()
    (HERE / "data/cmpon-dt-2.7.gz").write_bytes(gzip.compress(raw, mtime=0))
