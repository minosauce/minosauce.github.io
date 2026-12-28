
import hashlib
import json
import os
import xml.etree.ElementTree as ET
from pathlib import Path

snapshot = Path.home() / ".cache/velog-site-sync"

feed_path = snapshot / "feed.xml"
hash_path = snapshot / "deployed.sha256"


def normalize(element):
    return {
        "tag": element.tag,
        "attributes": sorted(element.attrib.items()),
        "text": (element.text or "").strip(),
        "children": [
            normalize(child)
            for child in element
        ],
    }


root = ET.parse(feed_path).getroot()
items = root.findall("./channel/item")

if not items:
    raise RuntimeError("Invalid or empty Velog RSS")

posts = [normalize(item) for item in items]

payload = json.dumps(
    posts,
    ensure_ascii=False,
    sort_keys=True,
    separators=(",", ":"),
)

current_hash = hashlib.sha256(
    payload.encode("utf-8")
).hexdigest()

previous_hash = (
    hash_path.read_text().strip()
    if hash_path.exists()
    else ""
)

changed = current_hash != previous_hash

print(f"Previous hash: {previous_hash}")
print(f"Current hash:  {current_hash}")
print(f"Changed: {changed}")

with open(
    os.environ["GITHUB_OUTPUT"],
    "a",
    encoding="utf-8",
) as output:
    output.write(f"changed={str(changed).lower()}\n")
    output.write(f"hash={current_hash}\n")
