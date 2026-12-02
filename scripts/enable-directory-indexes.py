"""Enable directory index.html lookup without replacing the site's routing or error rules."""

import sys
from pathlib import Path
from xml.etree import ElementTree as ET


source, destination = map(Path, sys.argv[1:])
tree = ET.parse(source)
namespace = tree.getroot().tag.rpartition('}')[0].lstrip('{')
tag_prefix = '{' + namespace + '}' if namespace else ''
if namespace:
    ET.register_namespace('', namespace)
index = tree.find(tag_prefix + 'IndexDocument')
if index is None or index.findtext(tag_prefix + 'Suffix') != 'index.html':
    raise SystemExit('Expected an existing index.html website configuration.')

setting = index.find(tag_prefix + 'SupportSubDir')
if setting is None:
    setting = ET.SubElement(index, tag_prefix + 'SupportSubDir')
if setting.text != 'true':
    setting.text = 'true'
    tree.write(destination, encoding='utf-8', xml_declaration=True)
