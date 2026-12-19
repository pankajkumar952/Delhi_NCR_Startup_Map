"""
Adds exact "latitude" and "longitude" to data/companies.json using the free
Nominatim (OpenStreetMap) API.  Limit: 1 request per second.

Run from the project root:
    pip install requests
    python scripts/geocode.py

Before running, change the email in USER_AGENT (required by Nominatim policy).
Check the results on the map afterwards, some matches may be wrong.
A backup is saved as data/companies.backup.json.
"""
import json, os, shutil, time
import requests

DATA = os.path.join("data", "companies.json")
BACKUP = os.path.join("data", "companies.backup.json")
URL = "https://nominatim.openstreetmap.org/search"
USER_AGENT = "DelhiNCRCompanyMap/1.0 (your-email@example.com)"  # <-- CHANGE THIS


def query_for(c):
    parts = [c["name"]]
    if c.get("area") and c["area"].lower() != "verify":
        parts.append(c["area"])
    parts += [c["city"], "India"]
    return ", ".join(parts)


def geocode(q):
    r = requests.get(URL, params={"q": q, "format": "json", "limit": 1, "countrycodes": "in"},
                     headers={"User-Agent": USER_AGENT}, timeout=15)
    r.raise_for_status()
    data = r.json()
    return (float(data[0]["lat"]), float(data[0]["lon"])) if data else None


def main():
    shutil.copyfile(DATA, BACKUP)
    with open(DATA, encoding="utf-8") as f:
        companies = json.load(f)
    for i, c in enumerate(companies, 1):
        if "latitude" in c:
            continue  # already done
        try:
            res = geocode(query_for(c))
        except requests.RequestException as e:
            print(f"[{i}/{len(companies)}] ERROR {c['name']}: {e}")
            res = None
        if res:
            c["latitude"], c["longitude"] = res
            print(f"[{i}/{len(companies)}] OK   {c['name']} -> {res}")
        else:
            print(f"[{i}/{len(companies)}] MISS {c['name']} (add manually)")
        time.sleep(1.1)  # respect the 1 request/second rule
    with open(DATA, "w", encoding="utf-8") as f:
        json.dump(companies, f, indent=2, ensure_ascii=False)
    print("Saved", DATA)


if __name__ == "__main__":
    main()
