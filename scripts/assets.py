"""Offline optional packs. Trust the checkout's manifest, never a supplied index."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import stat
import tempfile
import time
import zipfile
from urllib.request import Request, urlopen

started = time.perf_counter()
root = Path(__file__).resolve().parents[1]
index = json.loads((root / "packs.json").read_bytes())
items, packs = index["items"], index["packs"]
base = root / "local" / "packs" / index["version"]
facets = ["pack", "kind", "format", "author", "use", "license", "tags"]


def require(value, reason):
    if not value:
        raise ValueError(reason)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def member(item):
    return item["id"] + "." + item["format"]


def location(item):
    return base / item["pack"] / member(item)


def state(item):
    path = location(item)
    if path.is_symlink() or path.resolve() != path:
        return "unsafe"
    if not path.is_file():
        return "not installed"
    if path.stat().st_size != item["bytes"]:
        return "changed"
    return "installed" if digest(path.read_bytes()) == item["sha256"] else "changed"


def install(file):
    spec = next(((k, v) for k, v in packs.items() if v["file"] == file.name), None)
    require(spec, "Use the original versioned ZIP filename")
    key, info = spec
    target = base / key
    require(target.resolve() == target and not os.path.lexists(target), "Unsafe or existing pack path")
    require(file.is_file() and not file.is_symlink() and file.stat().st_size == info["bytes"] <= 32000000, "Invalid archive size or type")
    with file.open("rb") as f:
        raw = f.read(info["bytes"] + 1)
    require(digest(raw) == info["sha256"], "Archive checksum mismatch")
    expected = {member(x): x for x in items if x["pack"] == key}
    require(len(expected) == info["count"], "Catalog mismatch")
    payload = {}
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        names = set(expected) | {"NOTICE.txt"}
        require(len(z.infolist()) == len(names) and set(z.namelist()) == names, "Unexpected or duplicate member")
        require(sum(e.file_size for e in z.infolist()) < 100000000, "Expanded size limit")
        for e in z.infolist():
            name = e.filename
            require(name == e.orig_filename and not any(c in name for c in ('\\', ':', '..')) and not name.startswith('/'), "Unsafe name")
            require(stat.S_IFMT(e.external_attr >> 16) in (0, stat.S_IFREG) and not e.is_dir(), "Regular files only")
            require(not e.flag_bits & 1 and e.file_size <= 8000000, "Unsupported member")
            with z.open(e) as stream:
                data = stream.read(e.file_size + 1)
            require(len(data) == e.file_size, "Truncated member")
            if name != "NOTICE.txt":
                x = expected[name]
                require(len(data) == x["bytes"] and digest(data) == x["sha256"], "Member checksum mismatch")
            payload[name] = data
    # All content is verified before any directory or file is created.
    base.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=base) as tmp:
        stage = Path(tmp) / key
        for name, data in payload.items():
            path = stage / name
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open("xb") as out:
                out.write(data)
        require(not os.path.lexists(target), "Pack already present")
        stage.rename(target)
    print(key, len(expected), target)


def browse():
    html = (root / "src/assets.html").read_text(encoding="utf8")
    rows = [dict(id=x["id"], path=str(location(x).relative_to(root)), status=state(x),
                 **{k:x[k] for k in facets}) for x in items]
    dest = root / "dist" / "assets.html"
    require(dest.resolve() == dest, "Unsafe output")
    dest.parent.mkdir(exist_ok=True)
    dest.write_text(html.replace("/*ROWS*/", json.dumps(rows).replace("<", "\\u003c")), encoding="utf8")
    print(dest)



RELEASES_URL = "https://api.github.com/repos/masterkimvn/guflix/releases?per_page=100"


def check_release(releases):
    """Return the published release with the most manifest-compatible assets."""
    best, matched = None, {}
    for release in releases:
        if release["draft"]:
            continue
        names = {}
        for asset in release["assets"]:
            if asset["state"] == "uploaded":
                names.setdefault(asset["name"], []).append(asset)
        current = {}
        for key, spec in packs.items():
            candidates = names.get(spec["file"], [])
            if len(candidates) != 1:
                continue
            asset = candidates[0]
            provided = asset.get("digest")
            if asset["size"] == spec["bytes"] and (
                not provided or provided.lower() == "sha256:" + spec["sha256"]
            ):
                current[key] = "sha256 metadata matched" if provided else "size matched only"
        if len(current) > len(matched):
            best, matched = release["tag_name"], current
    return best, matched


def release_status():
    # Explicit public read only. No credentials, automatic downloads or writes.
    req = Request(RELEASES_URL, headers={
        "Accept": "application/vnd.github+json",
        "User-Agent": "GUFLIX-asset-check",
    })
    with urlopen(req, timeout=15) as response:
        raw = response.read(16_000_001)
        truncated = 'rel="next"' in response.headers.get("Link", "")
    require(len(raw) <= 16_000_000, "Release response exceeded the read limit")
    release_list = json.loads(raw)
    require(isinstance(release_list, list), "Unexpected GitHub releases response")
    tag, found = check_release(release_list)
    print("Public ZIPs compatible with manifest: {}/{}".format(len(found), len(packs)))
    if tag is None:
        print("No matching published release in the checked results. Drafts are not visible.")
    else:
        print("Best matching release:", tag)
    if truncated:
        print("Only the latest 100 releases were checked.")
    for key, spec in packs.items():
        print(spec["file"], "|", found.get(key, "missing or mismatched"))
    print("GitHub metadata checked; run verify-zips to check actual downloaded bytes.")
    return 0 if len(found) == len(packs) else 1


def verify_zips(directory, pack=None):
    require(directory.is_dir(), "Choose an existing archive directory")
    expected = {pack: packs[pack]} if pack else packs
    count = 0
    for spec in expected.values():
        path = directory / spec["file"]
        verified = False
        if path.is_symlink():
            status = "symlink refused"
        elif not path.is_file():
            status = "missing"
        elif path.stat().st_size != spec["bytes"]:
            status = "size mismatch"
        else:
            with path.open("rb") as f:
                verified = hashlib.file_digest(f, "sha256").hexdigest() == spec["sha256"]
            status = "verified" if verified else "sha256 mismatch"
        count += verified
        print(spec["file"], "|", status)
    print("Verified archive bytes: {}/{}".format(count, len(expected)))
    return 0 if count == len(expected) else 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="op", required=True)
    sub.add_parser("browse")
    sub.add_parser("packs")
    sub.add_parser("release-status")
    zips = sub.add_parser("verify-zips")
    zips.add_argument("directory", type=Path)
    zips.add_argument("--pack", choices=packs)
    sub.add_parser("install").add_argument("file", type=Path)
    sub.add_parser("path").add_argument("id")
    search = sub.add_parser("search")
    search.add_argument("term", nargs="?", default="")
    search.add_argument("--page", type=int, default=1)
    for k in facets:
        search.add_argument("--" + k)
    bench = sub.add_parser("bench")
    bench.add_argument("term")
    a = parser.parse_args()
    if a.op == "release-status":
        return release_status()
    if a.op == "verify-zips":
        return verify_zips(a.directory, a.pack)
    if a.op == "install":
        return install(a.file)
    if a.op == "browse":
        return browse()
    if a.op == "packs":
        for k, v in packs.items():
            print(k, v["count"], v["file"], v["bytes"], v["sha256"])
        return
    if a.op == "path":
        row = next((x for x in items if x["id"] == a.id), None)
        require(row, "Unknown ID")
        require(state(row) == "installed", state(row) + " • required file " + packs[row["pack"]]["file"])
        print(location(row))
        return
    texts = [" ".join([x["id"]] + [str(x[k]) for k in facets]).casefold() for x in items]
    terms = a.term.casefold().split()

    def match():
        return [x for x, s in zip(items, texts) if all(t in s for t in terms)]

    found = match()
    if a.op == "bench":
        first = time.perf_counter()
        for _ in range(100):
            match()
        print(len(found), "matches | load + first search ms", round(1000*(first-started), 2),
              "| warm mean ms", round(10*(time.perf_counter()-first), 3))
        return
    require(a.page >= 1, "Pages start at 1")
    for k in facets:
        v = getattr(a, k)
        if v:
            found = [x for x in found if (v in x[k] if k == "tags" else x[k] == v)]
    print(len(found), "matches • page", a.page)
    for x in found[(a.page-1)*20:a.page*20]:
        print(x["id"], x["pack"], x["kind"], x["use"], x["license"], state(x), location(x).relative_to(root))


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (ValueError, OSError, zipfile.BadZipFile) as error:
        raise SystemExit(str(error))
