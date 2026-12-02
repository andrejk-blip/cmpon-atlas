"""Build the DT 2.7 catalogue exclusively from its clean source DOCX."""
import hashlib
import gzip
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
EXPLICIT = re.compile(r"^ФТ[-–‑](\d+(?:\.\d+)*)\.?\s+")
HERE = Path(__file__).resolve().parents[1] / "registry"

def content(element, preserve_breaks=False):
    pieces = []
    for node in element.iter():
        if node.tag == W + "t":
            pieces.append(node.text or "")
        elif node.tag in (W + "tab", W + "br", W + "cr"):
            pieces.append("\n" if preserve_breaks and node.tag != W + "tab" else " ")
    return "".join(pieces).strip()

def attr(element, path):
    node = element.find(path)
    return node.get(W + "val", "") if node is not None else ""

def extract(path):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if digest != "0259d41453f14ed9d037267b1fba83f7608ae93c23d2b6a29f92b081099d83c7":
        raise ValueError("The input differs from the clean DT 2.7 of 27 November 2026")
    with ZipFile(path) as doc:
        body = ET.fromstring(doc.read("word/document.xml")).find(W + "body")
        styles = ET.fromstring(doc.read("word/styles.xml"))
    requirement_style = styles.find(f"{W}style[@{W}styleId='a1']")
    if attr(requirement_style, f"{W}pPr/{W}numPr/{W}numId") != "11":
        raise ValueError("Check automatic requirement numbering for this edition")
    paragraphs = {p: i for i, p in enumerate(body.iter(W + "p"), start=1)}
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
        raw = content(element, preserve_breaks=True)
        parts = re.split(r"\n(?=\s*ФТ[-–‑]\d+(?:\.\d+)+\.?\s+)", raw)
        text = parts[0].replace("\n", " ").strip()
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
        clauses = [(code, text)]
        for part in parts[1:]:
            part = part.strip()
            label = EXPLICIT.match(part)
            if not label:
                raise ValueError(f"Unrecognised inline clause in {code}")
            clauses.append((label.group(1), part[label.end():].replace("\n", " ")))
        for offset, (number, wording) in enumerate(clauses):
            if number in ids:
                raise ValueError(f"Duplicate requirement {number}")
            ids.add(number)
            current["blocks"].append({
                "kind": "requirement", "code": number, "text": wording, "paragraph": paragraphs[element],
                "paraId": element.get("{http://schemas.microsoft.com/office/word/2010/wordml}paraId"),
                "part": offset + 1,
            })
    if main_no != 410 or len(ids) != 518 or len(sections) != 19:
        raise ValueError("Unexpected coverage for DT 2.7")
    return {"edition": "2.7", "date": "2026-11-27", "sourceSha256": digest,
            "total": len(ids), "sections": sections}

if __name__ == "__main__":
    data = extract(HERE / "sources/cmpon-dt-2.7.docx")
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()
    (HERE / "data/cmpon-dt-2.7-source.gz").write_bytes(gzip.compress(raw, mtime=0))
