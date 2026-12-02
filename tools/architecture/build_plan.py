"""Build the interactive sheet from a matching single-sheet draw.io XML and vector PDF.

Python packages: lxml, playwright. System programs: pdftocairo, Chromium.
The installed Chromium from `playwright install chromium` works by default.
Supply the original mxGraph classic JavaScript bundle with --mxgraph. Pinned upstream:
https://raw.githubusercontent.com/jgraph/mxgraph/ff141aab158417bd866e2dfebd06c61d40773cd2/javascript/mxClient.min.js
SHA256 776997760826fa8352f3935ebe5a7be90337bc33972861530f160f47948ea43f

Example from the repository root:
  python tools/architecture/build_plan.py \
    --drawio registry/matrix/sources/cmpon-2026-11-11.drawio \
    --pdf registry/matrix/sources/cmpon-2026-11-11.pdf \
    --mxgraph /path/to/mxClient.min.js --output registry/matrix

For the next revision review cmpon-plan.json. Its keys are stable mxCell IDs.
Diagram geometry, labels and arrows come from the versioned documents. Explicit profile
and component assignments and verified free ends are maintained in the manifest.
"""

import argparse
import hashlib
import html
import json
import math
import re
import subprocess
import tempfile
from collections import Counter, defaultdict
from pathlib import Path

from lxml import etree as ET
from playwright.sync_api import sync_playwright
from compact_svg import SVG, compact, numbers, pairs, text_rects


def clean(value):
    return ' '.join(html.unescape(re.sub('<[^>]+>', ' ', value or '')).split())


def read_states(model, bundle, chromium):
    if hashlib.sha256(bundle.read_bytes()).hexdigest() != '776997760826fa8352f3935ebe5a7be90337bc33972861530f160f47948ea43f':
        raise ValueError('mxGraph bundle differs from the pinned version in the module documentation.')
    with sync_playwright() as runtime:
        browser = runtime.chromium.launch(executable_path=chromium)
        page = browser.new_page()
        page.set_content('<div id="canvas" style="width:2300px;height:1800px"></div>')
        page.evaluate('mxLoadResources=false;mxLoadStylesheets=false;mxBasePath="/"')
        page.add_script_tag(path=str(bundle))
        return page.evaluate('''model => {
          const graph = new mxGraph(document.querySelector('#canvas'));
          graph.setHtmlLabels(true);
          const xml = mxUtils.parseXml(model);
          new mxCodec(xml).decode(xml.documentElement, graph.getModel());
          graph.getView().validate();
          const result = {};
          function rectangle(rect) { return [rect.x, rect.y, rect.width, rect.height]; }
          for (const [id, cell] of Object.entries(graph.model.cells)) {
            const state = graph.view.getState(cell);
            if (state) result[id] = {
              rect: rectangle(state), text: state.text?.boundingBox ? rectangle(state.text.boundingBox) : null,
              points: state.absolutePoints?.map(point => [point.x, point.y])
            };
          }
          return result;
        }''', ET.tostring(model, encoding='unicode'))


def sheet_transform(drawing):
    matrices = Counter(path.get('transform') for path in drawing if path.tag == SVG + 'path' and path.get('transform'))
    matrix = numbers(matrices.most_common(1)[0][0])
    scale, shear_y, shear_x, scale_y, tx, ty = matrix
    if shear_x or shear_y or scale != scale_y or scale <= 0:
        raise ValueError(f'Unsupported draw.io sheet transform {matrix}.')
    return scale, tx, ty


def point_distance(point, start, end):
    dx, dy = end[0] - start[0], end[1] - start[1]
    t = ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / max(1e-8, dx * dx + dy * dy)
    t = max(0, min(1, t))
    return math.dist(point, (start[0] + t * dx, start[1] + t * dy))


def verified_paths(cells, states, drawing, transform):
    # The PDF paints each edge shaft followed immediately by its start/end arrow polygons.
    arrow_indices = [i for i, element in enumerate(drawing) if element.get('stroke') == 'rgb(0%, 0%, 0%)' and element.get('fill') == 'rgb(0%, 0%, 0%)' and ''.join(re.findall('[A-Z]', element.get('d', ''))) == 'MLLLZM']
    index = 0
    scale, tx, ty = transform
    result = {}
    for key, cell in cells.items():
        if not cell.get('edge'):
            continue
        style = dict(pair.split('=', 1) for pair in cell.get('style', '').split(';') if '=' in pair)
        start, end = style.get('startArrow', 'none'), style.get('endArrow', 'classic')
        positions = ([0] if start != 'none' else []) + ([-1] if end != 'none' else [])
        indices = arrow_indices[index:index + len(positions)]
        index += len(positions)
        points = list(states[key]['points'])
        if not positions:
            result[key] = (points, start, end)
            continue
        if len(indices) != len(positions) or indices != list(range(indices[0], indices[0] + len(indices))):
            raise ValueError(f'PDF arrow count or drawing order differs at {key}.')
        tips = [pairs(drawing[i].get('d'))[0] for i in indices]
        if any(math.dist(tip, points[pos]) > 3 for tip, pos in zip(tips, positions)):
            raise ValueError(f'Endpoint mismatch between PDF and draw.io at {key}.')
        shaft = drawing[indices[0] - 1]
        path = shaft.get('d', '')
        if shaft.get('transform') and 'Z' not in path:
            points = pairs(path)
        elif style.get('dashed') == '1':
            for dash in path.split('Z'):
                polygon = pairs(dash)
                if len(polygon) < 3:
                    continue
                xy = [(sum(values) / len(values) - offset) / scale for values, offset in zip(zip(*polygon), (tx, ty))]
                if min(point_distance(xy, a, b) for a, b in zip(points, points[1:])) > 2:
                    raise ValueError(f'Dashed geometry differs between PDF and draw.io at {key}.')
        else:
            raise ValueError(f'Unsupported PDF shaft at {key}.')
        for tip, pos in zip(tips, positions):
            points[pos] = tip
        result[key] = (points, start, end)
    if index != len(arrow_indices):
        raise ValueError('Some PDF arrowheads have no draw.io connector.')
    return result


def invert(groups):
    return {key: value for value, keys in groups.items() for key in keys}


def build_model(cells, states, manifest, drawing):
    transform = sheet_transform(drawing)
    scale, tx, ty = transform
    width, height = round(float(drawing.get('width')), 2), round(float(drawing.get('height')), 2)

    def to_page(x, y):
        return round(tx + scale * x, 2), round(ty + scale * y, 2)

    def bounds(rect):
        x, y, w, h = rect
        return [*to_page(x, y), round(scale * w, 2), round(scale * h, 2)]

    catalogue = invert(manifest['components'])
    kinds, edge_kinds = invert(manifest['nodeKinds']), invert(manifest['edgeKinds'])
    nodes, edges, labels = [], [], []
    by_edge = defaultdict(list)
    for key, cell in cells.items():
        if not cell.get('vertex'):
            continue
        state = states[key]
        parent = cell.get('parent')
        name = clean(cell.get('value')) or manifest['aliases'].get(key)
        if not name:
            raise ValueError(f'Name the unlabelled source cell {key} in the manifest.')
        if cells[parent].get('edge'):
            label = {'id': key, 'edge': parent, 'name': name, 'rect': bounds(state['text'])}
            labels.append(label)
            by_edge[parent].append(label)
            continue
        kind = kinds.get(key)
        if not kind:
            raise ValueError(f'Classify the new source vertex {name} ({key}) in nodeKinds.')
        rect = state['rect'] if all(state['rect'][2:]) else state['text']
        if kind == 'actor' and state['text']:
            x, y = min(rect[0], state['text'][0]), min(rect[1], state['text'][1])
            w = max(rect[0] + rect[2], state['text'][0] + state['text'][2]) - x
            h = max(rect[1] + rect[3], state['text'][1] + state['text'][3]) - y
            rect = [x, y, w, h]
        node = {'id': key, 'name': name, 'rect': bounds(rect), 'kind': kind}
        if key in catalogue:
            node['component'] = catalogue[key]
        if key in manifest['roles']:
            node['role'] = manifest['roles'][key]
        if parent != '1':
            node['parent'] = parent
        if key in manifest['labelIds']:
            node['labelId'] = manifest['labelIds'][key]
        nodes.append(node)

    for key, (points, start, end) in verified_paths(cells, states, drawing, transform).items():
        cell = cells[key]
        source, target = cell.get('source'), cell.get('target')
        anchored = manifest['coordinateTerminals'].get(key, {})
        kind = edge_kinds.get(key, 'technical' if 'dashed=1' in cell.get('style', '') else 'main')
        if start != 'none':
            direction = 'both' if end != 'none' else 'reverse'
        else:
            direction = 'forward' if end != 'none' else 'none'
        commands = [('M' if i == 0 else 'L') + str(x) + ' ' + str(y) for i, (x, y) in enumerate(to_page(*point) for point in points)]
        edge = {
            'id': key, 'from': source or anchored.get('from'), 'to': target or anchored.get('to'),
            'sourceCell': source, 'targetCell': target, 'label': ' · '.join(item['name'] for item in by_edge[key]),
            'path': ' '.join(commands), 'direction': direction, 'startArrow': start, 'endArrow': end, 'kind': kind,
        }
        note = anchored.get('note') or manifest['edgeNotes'].get(key)
        if note:
            edge['note'] = note
        if by_edge[key]:
            edge['labelIds'] = [item['id'] for item in by_edge[key]]
        edges.append(edge)

    areas = {'all': [0, 0, width, height], **manifest['focus']}
    return {'width': width, 'height': height, 'nodes': nodes, 'edges': edges, 'labels': labels, 'areas': areas, 'textRects': text_rects(drawing)}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for key in ('pdf', 'drawio', 'mxgraph', 'output'):
        parser.add_argument('--' + key, type=Path, required=True)
    parser.add_argument('--chromium', help='Use an existing Chromium executable')
    parser.add_argument('--manifest', type=Path, default=Path(__file__).with_name('cmpon-plan.json'))
    args = parser.parse_args()
    manifest = json.loads(args.manifest.read_text())
    document = ET.parse(str(args.drawio))
    models = document.findall('.//mxGraphModel')
    if len(models) != 1:
        raise ValueError('Please supply one uncompressed draw.io sheet with its matching PDF page.')
    cells = {cell.get('id'): cell for cell in models[0].iter('mxCell')}
    states = read_states(models[0], args.mxgraph, args.chromium)
    with tempfile.TemporaryDirectory() as work:
        temporary = Path(work) / 'page.svg'
        subprocess.run(['pdftocairo', '-svg', str(args.pdf), str(temporary)], check=True)
        drawing = ET.parse(str(temporary)).getroot()
    data = build_model(cells, states, manifest, drawing)
    description = manifest.get('description', 'Полный векторный лист. Пользователи, каналы доступа, компоненты, контуры и исходные направления потоков.')
    svg = compact(drawing, manifest['title'], description)
    source = '// ' + manifest['title'] + ' · лист ОЕ · ' + manifest['date'] + '\nconst sourcePlanModel = ' + json.dumps(data, ensure_ascii=False, indent=2) + ';\n'
    (args.output / 'sources').mkdir(parents=True, exist_ok=True)
    (args.output / 'sources/cmpon-plan.svg').write_bytes(svg)
    (args.output / 'source-plan-data.js').write_text(source)
    print(f"{len(data['nodes'])} objects, {len(data['labels'])} original connector labels, {len(data['edges'])} connectors.")


if __name__ == '__main__':
    main()
