"""Reproduce the architecture checks directly from the supplied source documents.

Use --projection to check the JSON exported in «Редакции и исходники» →
«Инженерная проверка основного листа». Requires Python 3 and PyMuPDF.
"""
import argparse
import hashlib
import html
import json
import re
import xml.etree.ElementTree as ET
from functools import lru_cache
from pathlib import Path
from urllib.parse import unquote

import fitz

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1] / "registry" / "architecture"
SHEET = "URK8NZP98JunaqSbsnvq"

# The Draw.io uses vertex parent 1 even for visibly nested boxes on this sheet.
# Match the actual named border to its separate caption in both PDFs.
FRAME = "PB3Rh_WVXNg74qPb1PyF-19"
CHANNEL = "MjGOwNdFPr1vsU2m5obp-28"
GATE = "PB3Rh_WVXNg74qPb1PyF-16"
SECURE = "rTouS9m5IaMMF5CkkM4Y-133"
OPEN = "vn9TyxaR26JtDpLWQcsS-5"
RESP_ACCESS = "aW_HHuF0CIKw40iSz9X1-7"
STAFF_ACCESS = "aW_HHuF0CIKw40iSz9X1-21"
FRAMES = [FRAME, CHANNEL, GATE, SECURE, OPEN, RESP_ACCESS, STAFF_ACCESS]
LEGEND_LINES = {"OSBQni71pX3sBvMBmFkZ-1", "TZLa1VwMtRhD4TXfVJar-1"}
ANNOTATION = "TZLa1VwMtRhD4TXfVJar-27"
SAMPLES = {
    # title, source cell, all frame IDs containing the whole rectangle.
    "ЛК респондента": ("7UkIgnyMLrrANwNXhlg--1", [FRAME, CHANNEL]),
    "Сбор": ("rTouS9m5IaMMF5CkkM4Y-82", [FRAME, CHANNEL]),
    "ЛК сотрудника": ("7UkIgnyMLrrANwNXhlg--8", [FRAME]),
    "OCR": ("GfrNw7WEvPl33hWfU13t-1", [FRAME]),
    "СДР (обработка)": ("CAIO3MGMVF1TOeM3-t5Q-1", [FRAME, GATE]),
    "Контур обработки": ("rTouS9m5IaMMF5CkkM4Y-130", [FRAME, SECURE]),
    "ХД СДР": ("aaBTQh9b62-51BmfhF7l-1", [FRAME, SECURE]),
    "Респондент внутри СДР": ("rTouS9m5IaMMF5CkkM4Y-75", [FRAME, SECURE]),
    "Домохозяйство": ("rTouS9m5IaMMF5CkkM4Y-122", [FRAME, OPEN]),
    "Семейная ячейка": ("MjGOwNdFPr1vsU2m5obp-8", [FRAME, OPEN]),
    "Картоснова": ("lQNlCDyUNvxN0_5wOm4k-1", [FRAME, OPEN]),
    "Портал ОСИ": ("iZusRV3zyakltChMqHB6-5", [FRAME]),
    "Витрина НСУД": ("iZusRV3zyakltChMqHB6-6", [FRAME]),
    "АД и БД": ("FjnwFizy7mNktYbQy4i--2", [FRAME]),
    "ХД": ("HVFeYzdVxzm8WvUPpK7o-10", [FRAME]),
    "Управление временным персоналом": ("PB3Rh_WVXNg74qPb1PyF-20", [FRAME]),
    "ЕРН": ("rTouS9m5IaMMF5CkkM4Y-92", []),
    "Региональные порталы": ("TZLa1VwMtRhD4TXfVJar-98", [RESP_ACCESS]),
    "ЕСИА у респондента": ("aW_HHuF0CIKw40iSz9X1-9", [RESP_ACCESS]),
    "ЕСИА у сотрудника": ("aW_HHuF0CIKw40iSz9X1-22", [STAFF_ACCESS]),
    "IAM у респондента": ("aW_HHuF0CIKw40iSz9X1-11", []),
    "IAM у сотрудника": ("aW_HHuF0CIKw40iSz9X1-19", []),
    "ЛК на ЕПГУ сверху": ("aW_HHuF0CIKw40iSz9X1-15", []),
    "ЛК на ЕПГУ справа": ("TZLa1VwMtRhD4TXfVJar-54", []),
    "СУР": ("TZLa1VwMtRhD4TXfVJar-99", []),
    "ФИАС": ("TZLa1VwMtRhD4TXfVJar-51", []),
    "ЕГИСЗ": ("mYZQaiVq5WH_if2QpDTy-1", []),
    "Системы ФОИВ": ("TZLa1VwMtRhD4TXfVJar-57", []),
    "Сайт ТОГС": ("TZLa1VwMtRhD4TXfVJar-105", []),
}

# Endpoints follow drawn arrowheads. The XML's source and target can be reversed.
CASES = {
    "rTouS9m5IaMMF5CkkM4Y-131": ("rTouS9m5IaMMF5CkkM4Y-92", "rTouS9m5IaMMF5CkkM4Y-130", False),
    "mSq8nM16Zi0HfZogZoU2-3": ("CAIO3MGMVF1TOeM3-t5Q-1", "mSq8nM16Zi0HfZogZoU2-1", False),
    "5J4Zf4iX-ueeIAxL3xo--4": ("CAIO3MGMVF1TOeM3-t5Q-1", OPEN, False),
    "MjGOwNdFPr1vsU2m5obp-21": ("TZLa1VwMtRhD4TXfVJar-57", "PB3Rh_WVXNg74qPb1PyF-10", False),
    "TZLa1VwMtRhD4TXfVJar-122": ("TZLa1VwMtRhD4TXfVJar-105", "TZLa1VwMtRhD4TXfVJar-120", False),
    "TZLa1VwMtRhD4TXfVJar-100": ("TZLa1VwMtRhD4TXfVJar-99", "PB3Rh_WVXNg74qPb1PyF-20", False),
    "KN3z0h4ec5h9agDNKDWo-5": ("CAIO3MGMVF1TOeM3-t5Q-1", "rTouS9m5IaMMF5CkkM4Y-73", True),
    "Wd6GogHLh0ohzcB92d3v-4": ("d18SSjL6e1AbpBjwYEWA-21", "Wd6GogHLh0ohzcB92d3v-2", True),
    "TZLa1VwMtRhD4TXfVJar-59": ("iZusRV3zyakltChMqHB6-6", "TZLa1VwMtRhD4TXfVJar-54", False),
    "7UkIgnyMLrrANwNXhlg--4": ("aW_HHuF0CIKw40iSz9X1-15", "7UkIgnyMLrrANwNXhlg--1", False),
    "GfrNw7WEvPl33hWfU13t-2": ("GfrNw7WEvPl33hWfU13t-1", "rTouS9m5IaMMF5CkkM4Y-82", False),
}

def caption(cell):
    value = cell.get("value", "").replace(r"\(", "(").replace(r"\)", ")")
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", value)).split())

def cells_of(diagram):
    return {cell.get("id"): cell for cell in diagram.iter("mxCell")}

def style(cell):
    return dict(token.split("=", 1) for token in cell.get("style", "").split(";") if "=" in token)

def geometry_index(cells):
    @lru_cache(maxsize=None)
    def rect(index):
        cell = cells[index]
        geo = cell.find("mxGeometry")
        if geo is None:
            return (0, 0, 0, 0)
        x, y, w, h = (float(geo.get(key, 0)) for key in ["x", "y", "width", "height"])
        parent = cells.get(cell.get("parent"))
        if parent is not None and parent.get("vertex") == "1":
            px, py, pw, ph = rect(parent.get("id"))
            if geo.get("relative") == "1":
                x, y = x * pw, y * ph
            x, y = x + px, y + py
        offset = geo.find("mxPoint[@as='offset']")
        if offset is not None:
            x += float(offset.get("x", 0))
            y += float(offset.get("y", 0))
        return (round(x, 4), round(y, 4), w, h)
    return rect

def contains(outer, inner):
    x, y, w, h = outer
    a, b, c, d = inner
    return x - .05 <= a and y - .05 <= b and a + c <= x + w + .05 and b + d <= y + h + .05

def edge_record(cell, cells):
    props = style(cell)
    head = props.get("endArrow", "classic") != "none"
    tail = props.get("startArrow", "none") != "none"
    a, b = cell.get("source"), cell.get("target")
    labels = [caption(c) for c in cells.values() if c.get("parent") == cell.get("id") and caption(c)]
    if caption(cell):
        labels.insert(0, caption(cell))
    return {
        "xmlSource": a, "xmlTarget": b, "startHead": tail, "endHead": head,
        "from": b if tail and not head else a, "to": a if tail and not head else b,
        "both": tail and head, "dashed": props.get("dashed") == "1",
        "labels": labels,
    }

def embedded(pdf):
    with fitz.open(pdf) as doc:
        return ET.fromstring(unquote(doc.metadata["subject"])).find("diagram")

def normalized_vertex(cell):
    # The PDF metadata escapes literal parentheses in labels.
    return (caption(cell), cell.get("parent"), cell.get("source"), cell.get("target"),
            cell.get("style", "").replace(r"\(", "(").replace(r"\)", ")"), tuple((g.tag, tuple(sorted(g.attrib.items())))
                                  for g in cell.iter() if g is not cell))

def build():
    book = ROOT / "architecture-2026-11-11.drawio"
    doc = ET.parse(book).getroot()
    diagram = doc.find(f"diagram[@id='{SHEET}']")
    cells = cells_of(diagram)
    assert len(list(doc)) == 10 and len(cells) == 220
    pdf = cells_of(embedded(ROOT / "architecture-2026-11-11.pdf"))
    assert set(pdf) == set(cells)
    for key in cells:
        assert normalized_vertex(cells[key]) == normalized_vertex(pdf[key]), key
    previous = cells_of(embedded(ROOT / "architecture-2026-10-09.pdf"))
    assert len(previous) == 191
    assert any("Мессенджер МАКС" in caption(c) for c in previous.values())
    assert not any("Мессенджер МАКС" in caption(c) for c in cells.values())
    assert "TZLa1VwMtRhD4TXfVJar-98" in cells and "TZLa1VwMtRhD4TXfVJar-98" not in previous
    rect = geometry_index(cells)
    placements = {}
    for display, (key, containers) in SAMPLES.items():
        actual = [f for f in FRAMES if contains(rect(f), rect(key))]
        assert actual == containers, (key, display, actual, containers)
        placements[key] = {"display": display, "frameIds": actual, "rectangle": rect(key),
                           "sourceCaption": caption(cells[key])}
    for f in [CHANNEL, GATE, SECURE, OPEN]:
        assert contains(rect(FRAME), rect(f))
        for g in [CHANNEL, GATE, SECURE, OPEN]:
            if f != g:
                assert not contains(rect(f), rect(g))
    edges = {k: edge_record(c, cells) for k, c in cells.items() if c.get("edge") == "1"}
    assert len(edges) == 76
    net = {k: e for k, e in edges.items() if k not in LEGEND_LINES | {ANNOTATION}}
    assert len(net) == 73
    for edge in net.values():
        a, b = edge["xmlSource"], edge["xmlTarget"]
        edge["crosses"] = bool(a and b and
                               contains(rect(FRAME), rect(a)) != contains(rect(FRAME), rect(b)))
    assert sum(e["crosses"] for e in net.values()) == 21
    assert all(not e["startHead"] and not e["endHead"] for k, e in edges.items() if k == ANNOTATION)
    assert sum(e["dashed"] for e in net.values()) == 8
    assert sum(e["both"] for e in net.values()) == 15
    assert sum(e["startHead"] and not e["endHead"] for e in net.values()) == 3
    assert sum(not e["xmlSource"] or not e["xmlTarget"] for e in net.values()) == 4
    for key, case in CASES.items():
        item = net[key]
        assert (item["from"], item["to"], item["both"]) == case, key
    assert not net["9tUJvPg9M6cwUbrv_9P--2"]["labels"]
    assert net["mSq8nM16Zi0HfZogZoU2-2"]["labels"] == ["микроданные, итоговые таблицы"]
    return {
        "originalSha256": hashlib.sha256(book.read_bytes()).hexdigest(),
        "sheetId": SHEET, "sheetTitle": diagram.get("name"),
        "sheets": [{"id": d.get("id"), "title": d.get("name"), "cells": len(cells_of(d))}
                   for d in doc], "frameRectangles": {k: rect(k) for k in FRAMES},
        "placements": placements, "flows": net,
        "legendEdges": sorted(LEGEND_LINES), "annotationEdge": ANNOTATION,
    }

def compare(scene, source):
    results = []
    def require(ok, message):
        if not ok:
            results.append(message)
    require(scene.get("key") == source["sheetId"], "Not the November component sheet")
    nodes = {n["id"]: n for n in scene["nodes"]}
    edges = {e["id"]: e for e in scene["edges"]}
    require(not set(source["legendEdges"]) & edges.keys(), "Legend included as engineering flows")
    allowed_extra = {ANNOTATION}
    require(not (edges.keys() - source["flows"].keys() - allowed_extra),
            "Derived edges leak into the source layer")
    if ANNOTATION in edges:
        e = edges[ANNOTATION]
        require(e.get("annotation") or e.get("kind") in {"annotation", "leader"},
                "An arrowless note leader is exposed as data flow")
    for key, rect in source["frameRectangles"].items():
        expect = nodes.get(key)
        require(expect is not None, f"Frame missing: {key}")
        if expect:
            require(all(abs(a - expect[k]) < .02 for a, k in zip(rect, "xywh")), f"Misplaced frame: {key}")
    for key, expected in source["placements"].items():
        node = nodes.get(key)
        require(node is not None, f"Missing node: {expected['display']}")
        if not node:
            continue
        frames = {f.get("id") if isinstance(f, dict) else f for f in node["frames"]}
        require(frames.intersection(FRAMES) == set(expected["frameIds"]), f"Containment mismatch: {key}")
        require(node["inside"] == (FRAME in expected["frameIds"]), f"Inside/outside mismatch: {key}")
        require(all(abs(a - node[k]) < .02 for a, k in zip(expected["rectangle"], "xywh")),
                f"Moved or resized: {key}")
    for key, ref in source["flows"].items():
        edge = edges.get(key)
        require(edge is not None, f"Source edge missing: {key}")
        if not edge:
            continue
        require((ref["xmlSource"] or "") == (edge["source"] or "") and
                (ref["xmlTarget"] or "") == (edge["target"] or ""), f"Endpoint changed: {key}")
        require((edge["start"], edge["end"], edge["dashed"]) ==
                (ref["startHead"], ref["endHead"], ref["dashed"]), f"Arrowheads or dashes changed: {key}")
        require(bool(edge.get("crosses")) == ref["crosses"], f"Wrong boundary-crossing status: {key}")
        if "pts" in edge:
            require(len(edge["pts"]) >= 2, f"Degenerate line: {key}")
    return results



if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--projection", type=Path, help="JSON file exported from the running prototype")
    args = parser.parse_args()
    reference = build()
    if args.projection:
        errors = compare(json.loads(args.projection.read_text(encoding="utf-8")), reference)
        if errors:
            raise SystemExit("\n".join(errors))
    print("Проверены 10 листов, 29 контрольных размещений и 73 связи ноябрьской схемы.")
