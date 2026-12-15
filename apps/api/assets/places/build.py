"""Build the offline city index from GeoNames cities500.zip and admin1CodesASCII.txt."""

import gzip
import json
from pathlib import Path
import re
import sys
import zipfile


# Additional widely used spellings, keyed by stable GeoNames ID.
EXTRA_NAMES = {
    "1252948": ["వరంగల్", "ఓరుగల్లు"],
    "1253102": ["వైజాగ్", "విశాఖపట్టణం"],
    "1253744": ["Uppal", "ఉప్పల్"],
    "1254360": ["Tirupathi", "తిరుపతి"],
    "1254757": ["Tenali", "తెనాలి"],
    "1255254": ["Tadipatri", "తాడిపత్రి"],
    "1255264": ["తాడేపల్లిగూడెం"],
    "1255344": ["Suryapet", "సూర్యాపేట"],
    "1258932": ["రాజమండ్రి", "రాజమహేంద్రవరం"],
    "1262067": ["నల్లగొండ"],
    "1263012": ["మిర్యాలగూడ"],
    "1264407": ["Mahabubnagar", "మహబూబ్‌నగర్", "పాలమూరు"],
    "1265767": ["కూకట్‌పల్లి"],
    "1265938": ["Kothagudem", "కొత్తగూడెం"],
    "1267394": ["కావలి"],
    "1269843": ["హైదరాబాద్"],
    "1270079": ["హిందూపురం"],
    "1270801": ["గుడివాడ"],
    "1272842": ["ధర్మవరం"],
    "1274106": ["చీరాల"],
    "1274213": ["చిలకలూరిపేట"],
    "1275947": ["భీమవరం"],
    "1276328": ["భద్రాచలం"],
    "1277183": ["బాపట్ల"],
    "1277333": ["బెంగళూరు", "बेंगलुरु"],
    "1278935": ["అమలాపురం"],
    "1279335": ["ఆదోని"],
    "2867714": ["München", "Muenchen"],
    "5128581": ["NYC", "New York"],
    "7302826": ["LB Nagar", "ఎల్బీ నగర్"],
    "7302856": ["Serilingampally", "శేరిలింగంపల్లి"],
    "12165955": ["ములుగు"],
    "12261477": ["Amaravathi", "అమరావతి"],
    "12465603": ["Amaravathi", "అమరావతి"],
}


def build(cities_zip, regions_txt):
    regions = {}
    for line in Path(regions_txt).read_text(encoding="utf-8").splitlines():
        code, name, *_ = line.split("\t")
        regions[code] = name

    rows = []
    with zipfile.ZipFile(cities_zip) as archive, archive.open("cities500.txt") as source:
        for line in source:
            fields = line.decode("utf-8").rstrip("\r\n").split("\t")
            geo_id, name, ascii_name, alternatives = fields[:4]
            lat, lon = map(float, fields[4:6])
            feature, country, state = fields[7], fields[8], fields[10]
            population, zone = int(fields[14]), fields[17]
            if country != "IN" and population < 5000 and feature not in {"PPLC", "PPLA"}:
                continue
            if not zone or not country or not (-90 <= lat <= 90 and -180 <= lon <= 180):
                continue
            region = regions.get(f"{country}.{state}", "")
            # Use familiar Indian English spellings, e.g. Kavali rather than Kāvali.
            display = ascii_name if country == "IN" and ascii_name else name
            aliases = set(EXTRA_NAMES.get(geo_id, ()))
            if ascii_name:
                aliases.add(ascii_name)
            if country == "IN":
                for alias in alternatives.split(","):
                    if re.fullmatch(r"[A-Z][A-Za-z '’-]{3,39}|[\u0900-\u0dff ]{2,40}", alias):
                        aliases.add(alias)
            aliases.discard(display)
            rows.append((population, [display, region, country, state if country == "US" else "",
                                      lat, lon, zone, sorted(aliases)]))

    # Search can take the first few matches in each category without re-sorting.
    rows.sort(key=lambda entry: -entry[0])
    data = json.dumps([row for _, row in rows], ensure_ascii=False, separators=(",", ":"))
    destination = Path(__file__).with_name("cities.json.gz")
    destination.write_bytes(gzip.compress(data.encode("utf-8"), compresslevel=9, mtime=0))
    print(f"{len(rows):,} cities, {sum(row[2] == 'IN' for _, row in rows):,} in India")


if __name__ == "__main__":
    build(*sys.argv[1:])
