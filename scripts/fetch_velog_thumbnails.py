
import json
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import unquote

USERNAME = "minosauce"
API_URL = "https://v2.velog.io/graphql"
OUTPUT = Path("_data/velog_thumbnails.json")

QUERY = """
query Posts($username: String!, $cursor: ID, $limit: Int) {
    posts(username: $username, cursor: $cursor, limit: $limit) {
        id
        title
        url_slug
        thumbnail
    }
}
"""

# Load previously saved thumbnails.
existing_thumbnails = {}

if OUTPUT.exists():
    try:
        data = json.loads(OUTPUT.read_text(encoding="utf-8"))

        if isinstance(data, dict):
            existing_thumbnails = {
                unquote(k): v
                for k, v in data.items()
                if isinstance(v, str)
                and v.startswith(("https://", "http://"))
            }

    except (OSError, ValueError) as error:
        print(f"Warning: Invalid thumbnail cache: {error}")

thumbnails = {}
cursor = None
visited_cursors = set()
post_count = 0

try:
    while True:

        payload = {
            "query": QUERY,
            "variables": {
                "username": USERNAME,
                "cursor": cursor,
                "limit": 50
            }
        }

        request = Request(
            API_URL,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "User-Agent": "Mozilla/5.0"
            },
            method="POST"
        )

        with urlopen(request, timeout=30) as response:
            result = json.load(response)

        if result.get("errors"):
            raise RuntimeError(result["errors"])

        posts = result["data"]["posts"]

        if not isinstance(posts, list):
            raise RuntimeError("Invalid Velog response")

        if not posts:
            if post_count == 0:
                raise RuntimeError("Empty Velog response")
            break

        post_count += len(posts)

        for post in posts:

            slug = post.get("url_slug")
            thumbnail = post.get("thumbnail")

            if (
                slug
                and isinstance(thumbnail, str)
                and thumbnail.startswith(("https://", "http://"))
            ):
                thumbnails[unquote(slug)] = thumbnail

        next_cursor = posts[-1]["id"]

        if next_cursor in visited_cursors:
            raise RuntimeError("Pagination cursor did not advance")

        visited_cursors.add(next_cursor)
        cursor = next_cursor

    if not thumbnails:
        raise RuntimeError("No valid thumbnails fetched")

    # Preserve previously collected thumbnails.
    merged_thumbnails = {
        **existing_thumbnails,
        **thumbnails
    }

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)

    # Atomic write to prevent incomplete JSON files.
    temporary_output = OUTPUT.with_suffix(".tmp")

    temporary_output.write_text(
        json.dumps(
            merged_thumbnails,
            ensure_ascii=False,
            indent=2
        ),
        encoding="utf-8"
    )

    temporary_output.replace(OUTPUT)

    print(f"Fetched: {len(thumbnails)} thumbnails")
    print(f"Total saved: {len(merged_thumbnails)} thumbnails")

except Exception as error:

    print(f"Warning: Failed to fetch Velog thumbnails: {error}")

    if existing_thumbnails:
        print(
            f"Preserving {len(existing_thumbnails)} "
            "previously saved thumbnails."
        )
    else:
        raise SystemExit(
            "No valid thumbnail cache available. "
            "Stopping deployment."
        )
