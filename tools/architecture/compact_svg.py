"""Compact the glyphs and clipped hatch strokes emitted by pdftocairo -svg."""

import math
import re
from collections import defaultdict
from lxml import etree as ET

SVG = '{http://www.w3.org/2000/svg}'
HREF = '{http://www.w3.org/1999/xlink}href'
NUMBER = r'-?(?:\d*\.\d+|\d+)(?:[eE][+-]?\d+)?'


def numbers(value):
    return [float(token) for token in re.findall(NUMBER, value)]


def pairs(value):
    coordinates = numbers(value)
    return list(zip(coordinates[::2], coordinates[1::2]))


def short(value):
    return f'{value:.3f}'.rstrip('0').rstrip('.') if abs(value) >= .0005 else '0'


def short_path(path):
    return re.sub(NUMBER, lambda match: short(float(match[0])), path)


def polygon_path(points):
    return 'M' + ' '.join(f'{short(x)},{short(y)}' for x, y in points) + 'Z'


def clip_polygon(points, clip):
    """Intersect the stroke outline with a convex PDF clipping polygon."""
    for i, end in enumerate(clip):
        if not points:
            break
        sx, sy = clip[i - 1]
        dx, dy = end[0] - sx, end[1] - sy
        incoming, points = points, []
        previous = incoming[-1]
        previous_side = dx * (previous[1] - sy) - dy * (previous[0] - sx)
        for current in incoming:
            side = dx * (current[1] - sy) - dy * (current[0] - sx)
            if (side >= 0) != (previous_side >= 0):
                fraction = previous_side / (previous_side - side)
                points.append(tuple(a + fraction * (b - a) for a, b in zip(previous, current)))
            if side >= 0:
                points.append(current)
            previous, previous_side = current, side
    return points


def hatch_outline(path):
    (x, y), (xx, yy) = pairs(path.get('d'))
    dx, dy = xx - x, yy - y
    half_width = float(path.get('stroke-width')) / (2 * math.hypot(dx, dy))
    nx, ny = -dy * half_width, dx * half_width
    a, b, c, d, tx, ty = numbers(path.get('transform'))
    corners = [(x + nx, y + ny), (xx + nx, yy + ny), (xx - nx, yy - ny), (x - nx, y - ny)]
    return [(a * u + c * v + tx, b * u + d * v + ty) for u, v in corners]


def text_rects(source):
    glyph_bounds = {}
    for glyph in source[0][0]:
        if len(glyph):
            x, y = zip(*pairs(glyph[0].get('d')))
            glyph_bounds['#' + glyph.get('id')] = min(x), min(y), max(x), max(y)
    rows = defaultdict(list)
    for group in source:
        for instance in group.findall(SVG + 'use'):
            bounds = glyph_bounds.get(instance.get(HREF))
            if bounds:
                x, y = float(instance.get('x')), float(instance.get('y'))
                rows[round(y, 1)].append((x + bounds[0], y + bounds[1], x + bounds[2], y + bounds[3]))
    rectangles = []
    for baseline in sorted(rows):
        line = None
        for glyph in sorted(rows[baseline]):
            if line and glyph[0] - line[2] > max(3, (line[3] - line[1]) * .66):
                rectangles.append(line)
                line = None
            if line is None:
                line = glyph
            else:
                line = min(line[0], glyph[0]), min(line[1], glyph[1]), max(line[2], glyph[2]), max(line[3], glyph[3])
        if line:
            rectangles.append(line)
    return [[round(x - .6, 2), round(y - .6, 2), round(xx - x + 1.2, 2), round(yy - y + 1.2, 2)] for x, y, xx, yy in rectangles]


def compact(source, title, description):
    root = ET.Element(SVG + 'svg', {key: source.get(key) for key in ['viewBox', 'width', 'height']}, nsmap=source.nsmap)
    ET.SubElement(root, SVG + 'title').text = title
    ET.SubElement(root, SVG + 'desc').text = description
    defs = ET.SubElement(root, SVG + 'defs')
    sheet = ET.SubElement(root, SVG + 'g', id='cmpon-sheet')
    stylesheet = ET.SubElement(defs, SVG + 'style')
    styles = {}
    clips = {clip.get('id'): pairs(clip[0].get('d'))[:4] for clip in source[0] if clip.tag == SVG + 'clipPath'}

    def apply_style(element, attributes):
        geometry = {'d', 'x', 'y', 'transform', HREF, 'id'}
        css = ';'.join(key + ':' + value for key, value in sorted(attributes.items()) if key not in geometry and not (key.endswith('-opacity') and value == '1'))
        if css:
            element.set('class', styles.setdefault(css, 's' + str(len(styles))))

    empty_glyphs = set()
    for glyph in source[0][0]:
        if len(glyph):
            ET.SubElement(defs, SVG + 'path', id=glyph.get('id'), d=short_path(glyph[0].get('d')))
        else:
            empty_glyphs.add('#' + glyph.get('id'))

    strokes = []
    color = None

    def flush():
        if strokes:
            ET.SubElement(sheet, SVG + 'path', fill=color, d=''.join(strokes))
            strokes.clear()

    for element in list(source)[1:]:
        if element.get('clip-path'):
            path = next(element.iterdescendants(SVG + 'path'))
            if path.get('stroke-width') == '1.5':
                points = hatch_outline(path)
                for group in [element, element[0]]:
                    points = clip_polygon(points, clips[group.get('clip-path')[5:-1]])
                if points:
                    next_color = path.get('stroke')
                    if next_color != color:
                        flush()
                        color = next_color
                    strokes.append(polygon_path(points))
                continue
            flush()
            if path.get('fill') != 'rgb(100%, 100%, 100%)':
                raise ValueError('Unsupported PDF clipping group: review this PDF exporter revision.')
            points = clip_polygon(pairs(path.get('d'))[:4], clips[element.get('clip-path')[5:-1]])
            ET.SubElement(sheet, SVG + 'path', fill='white', d=polygon_path(points))
            continue
        flush()
        if element.tag == SVG + 'path':
            path = ET.SubElement(sheet, SVG + 'path', d=short_path(element.get('d')))
            if element.get('transform'):
                path.set('transform', element.get('transform'))
            apply_style(path, element.attrib)
        elif element.tag == SVG + 'g':
            instances = [child for child in element if child.get(HREF) not in empty_glyphs]
            if instances:
                group = ET.SubElement(sheet, SVG + 'g')
                apply_style(group, element.attrib)
                for child in instances:
                    if child.tag != SVG + 'use':
                        raise ValueError('Unexpected element in PDF glyph group.')
                    ET.SubElement(group, SVG + 'use', {HREF: child.get(HREF), 'x': short(float(child.get('x'))), 'y': short(float(child.get('y')))})
        else:
            raise ValueError(f'Unsupported PDF vector element {element.tag}.')
    flush()
    stylesheet.text = ''.join('.' + name + '{' + rules + '}' for rules, name in styles.items())
    return ET.tostring(root, encoding='UTF-8')
