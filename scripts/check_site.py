"""Check a local Jekyll build with the Python standard library."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

root = Path(__file__).resolve().parents[1] / "_site"
errors = []


def check_link(page, attrs):
    href = attrs["href"]
    url = urlsplit(href)
    target = attrs.get("target", "_self")
    if url.netloc and url.scheme in ("", "http", "https"):
        if url.hostname in lab_hosts:
            errors.append(f"{page} should use a relative path for {href}")
        elif target != "_blank" or "noopener" not in attrs.get("rel", "").split():
            errors.append(f"{page} should open {href} in a new tab with noopener")
    elif target != "_self":
        errors.append(f"{page} should keep {href} in the current tab")


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.ids = set()
        self.links = []
        self.headings = 0
        self.redirect = False
        self.feed(path.read_text(encoding="utf-8"))
        self.close()
        if not self.redirect and self.headings != 1:
            errors.append(f"{path.relative_to(root)} has {self.headings} h1 headings")

    def handle_starttag(self, tag, attrs):
        if tag == "a" and sum(key == "target" for key, _ in attrs) > 1:
            errors.append(f"{self.path.relative_to(root)} has a link with duplicate targets")
        attrs = dict(attrs)
        if tag == "a" and "href" in attrs:
            check_link(self.path.relative_to(root), attrs)
        if "id" in attrs:
            if attrs["id"] in self.ids:
                errors.append(f"{self.path.relative_to(root)} repeats #{attrs['id']}")
            self.ids.add(attrs["id"])
        if tag == "h1":
            self.headings += 1
        if tag == "meta" and attrs.get("http-equiv") == "refresh":
            self.redirect = True
        for key in ("href", "src", "poster"):
            if key in attrs:
                self.links.append(attrs[key])


if not (root / "index.html").is_file():
    raise SystemExit("Build the site with Jekyll first.")

domain = (root / "CNAME").read_text().strip().lower()
lab_hosts = {domain, "www." + domain, "localhost", "127.0.0.1"}
pages = {path: Page(path) for path in root.rglob("*.html")}
count = 0
for source, page in pages.items():
    name = source.relative_to(root)
    for link in page.links:
        url = urlsplit(urljoin("/" + name.as_posix(), link))
        if url.scheme or url.netloc:
            continue
        count += 1
        target = root / unquote(url.path).lstrip("/")
        if target.is_dir():
            target /= "index.html"
        if not link or link.endswith("#") or not target.is_file():
            errors.append(f"{name} has an empty or missing target {link!r}")
        elif url.fragment and target in pages and unquote(url.fragment) not in pages[target].ids:
            errors.append(f"{name} links to missing anchor {link}")

if errors:
    raise SystemExit("\n".join(errors))
print(f"Checked {len(pages)} pages and {count} local references.")
