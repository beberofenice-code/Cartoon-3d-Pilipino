"""Place ledger: every new video must be set in places no earlier video used.

  python scripts/ledger.py list
  python scripts/ledger.py free                                  # catalogue places nobody has used yet
  python scripts/ledger.py check --places sari_sari palengke ... --region "Cebu coast" --occasion Piyesta
  python scripts/ledger.py add --title "..." --places ... --region "..." --occasion "..."

The ledger is LEDGER.json in the skill folder (default ~/.claude/skills/cartoon-3d-short/LEDGER.json, or
$CARTOON_LEDGER, or --ledger). The catalogue ids are read from locations.ts (default: the skill's
templates/ninong/locations.ts, or --locations). `check` exits 1 if any place was already used.
"""
import argparse, datetime, json, os, re, sys

SKILL = os.environ.get("CARTOON_SKILL", os.path.expanduser("~/.claude/skills/cartoon-3d-short"))


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def catalogue(path):
    src = open(path, encoding="utf-8").read()
    m = re.search(r"export type LocId =(.*?);", src, re.S)
    return re.findall(r'"([a-z_]+)"', m.group(1)) if m else []


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["list", "free", "check", "add"])
    ap.add_argument("--ledger", default=os.environ.get("CARTOON_LEDGER", os.path.join(SKILL, "LEDGER.json")))
    ap.add_argument("--locations", default=os.path.join(SKILL, "templates", "ninong", "locations.ts"))
    ap.add_argument("--places", nargs="*", default=[])
    ap.add_argument("--region", default="")
    ap.add_argument("--occasion", default="")
    ap.add_argument("--title", default="")
    a = ap.parse_args()
    led = load(a.ledger)
    vids = led["videos"]
    used = {p: v["title"] for v in vids for p in v["places"]}

    if a.cmd == "list":
        for v in vids:
            print(f'{v["date"]}  {v["title"]}  [{v["region"]} / {v["occasion"]}]\n    ' + ", ".join(v["places"]))
        return 0
    if a.cmd == "free":
        free = [p for p in catalogue(a.locations) if p not in used]
        print(f"{len(free)} unused places:\n  " + "\n  ".join(free))
        return 0

    errors = [f'{p}: already used in "{used[p]}"' for p in dict.fromkeys(a.places) if p in used]
    cat = set(catalogue(a.locations))
    unknown = [p for p in a.places if cat and p not in cat]
    warns = [f'same region + occasion as "{v["title"]}"' for v in vids
             if a.region and v["region"].lower() == a.region.lower() and v["occasion"].lower() == a.occasion.lower()]
    if unknown:
        warns.append("not in locations.ts (add a preset first): " + ", ".join(unknown))
    for w in warns:
        print("WARNING", w)
    if a.cmd == "check" or errors:
        for e in errors:
            print("ERROR", e)
        if not errors:
            print("OK: every place is new")
        return 1 if errors else 0
    if not (a.title and a.places and a.region and a.occasion):
        print("add needs --title, --places, --region and --occasion")
        return 2
    vids.append({"title": a.title, "date": datetime.date.today().isoformat(), "kind": "ours",
                 "places": list(dict.fromkeys(a.places)), "region": a.region, "occasion": a.occasion})
    with open(a.ledger, "w", encoding="utf-8") as f:
        json.dump(led, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f'added "{a.title}" ({len(a.places)} places)')
    return 0


if __name__ == "__main__":
    sys.exit(main())
