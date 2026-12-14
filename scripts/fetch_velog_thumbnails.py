
import json
from pathlib import Path
from urllib.request import Request, urlopen

USERNAME = "minosauce"
API_URL = "https://v2.velog.io/graphql"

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

thumbnails = {}
cursor = None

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

        if not posts:
            break

        for post in posts:

            slug = post.get("url_slug")
            thumbnail = post.get("thumbnail")

            if slug and thumbnail:
                thumbnails[slug] = thumbnail

        next_cursor = posts[-1]["id"]

        if next_cursor == cursor:
            raise RuntimeError("Pagination cursor did not advance")

        cursor = next_cursor

    output = Path("_data/velog_thumbnails.json")
    output.parent.mkdir(parents=True, exist_ok=True)

    output.write_text(
        json.dumps(
            thumbnails,
            ensure_ascii=False,
            indent=2
        ),
        encoding="utf-8"
    )

    print(f"Fetched {len(thumbnails)} Velog thumbnails.")

except Exception as error:
    print(f"Warning: Failed to fetch Velog thumbnails: {error}")
