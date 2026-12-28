
import json
import time
from pathlib import Path
from urllib.parse import unquote
from urllib.request import Request, urlopen

USERNAME = "minosauce"
API_URL = "https://v3.velog.io/graphql"
OUTPUT = Path("_data/velog_thumbnails.json")

QUERY = """
query Posts($input: GetPostsInput!) {
    posts(input: $input) {
        id
        url_slug
        thumbnail
    }
}
"""


def valid_url(value):
    return (
        isinstance(value, str)
        and value.startswith(("https://", "http://"))
    )


def load_cache():
    try:
        data = json.loads(
            OUTPUT.read_text(encoding="utf-8")
        )

        if not isinstance(data, dict):
            return {}

        return {
            unquote(key): value
            for key, value in data.items()
            if valid_url(value)
        }

    except (OSError, ValueError):
        return {}



def fetch_page(cursor):
    variables = {
        "input": {
            "username": USERNAME,
            "limit": 20,
        }
    }

    if cursor is not None:
        variables["input"]["cursor"] = cursor

    payload = {
        "query": QUERY,
        "variables": variables,
    }

    request = Request(
        API_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "Mozilla/5.0",
        },
        method="POST",
    )

    for attempt in range(3):
        try:
            with urlopen(request, timeout=30) as response:
                result = json.load(response)

            if result.get("errors"):
                raise RuntimeError(result["errors"])

            posts = result["data"]["posts"]

            if not isinstance(posts, list):
                raise RuntimeError("Invalid Velog response")

            return posts

        except Exception:
            if attempt == 2:
                raise

            time.sleep(2 ** attempt)


def fetch_thumbnails():
    thumbnails = {}
    cursor = None
    visited = set()
    post_count = 0

    while True:
        posts = fetch_page(cursor)

        if not posts:
            if post_count == 0:
                raise RuntimeError("Empty Velog response")
            break

        post_count += len(posts)

        for post in posts:
            slug = post.get("url_slug")
            thumbnail = post.get("thumbnail")

            if slug and valid_url(thumbnail):
                thumbnails[unquote(slug)] = thumbnail

        cursor = posts[-1]["id"]

        if cursor in visited:
            raise RuntimeError("Repeated pagination cursor")

        visited.add(cursor)

    if not thumbnails:
        raise RuntimeError("No valid thumbnails fetched")

    return thumbnails


def save_thumbnails(data):
    if not data:
        raise RuntimeError("Cannot save empty thumbnail data")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)

    temporary = OUTPUT.with_suffix(".tmp")

    temporary.write_text(
        json.dumps(
            data,
            ensure_ascii=False,
            indent=2,
            sort_keys=True,
        ),
        encoding="utf-8",
    )

    temporary.replace(OUTPUT)


def main():
    cached = load_cache()

    try:
        fetched = fetch_thumbnails()

        merged = {
            **cached,
            **fetched,
        }

        save_thumbnails(merged)

        print(f"Fetched: {len(fetched)}")
        print(f"Preserved total: {len(merged)}")

    except Exception as error:
        print(f"Warning: {error}")

        if not cached:
            raise SystemExit(
                "No valid thumbnails available. "
                "Deployment stopped."
            )

        save_thumbnails(cached)

        print(f"Preserved {len(cached)} thumbnails")


if __name__ == "__main__":
    main()
