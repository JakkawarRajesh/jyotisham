# Offline city index

The city and region data are adapted from [GeoNames](https://www.geonames.org/),
licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
GeoNames provides this data without warranty. Coordinates describe populated
places and may differ from a particular birth address.

The 2026-12-15 extract includes every Indian entry in GeoNames cities500, plus
places worldwide with at least 5,000 inhabitants, national capitals and
first-level administrative seats. The index keeps city names, selected alternate
spellings, regional and country identifiers, coordinates and IANA time zones.
It sorts by population and adds several common spellings for search.

To refresh it, download [cities500.zip](https://download.geonames.org/export/dump/cities500.zip)
and [admin1CodesASCII.txt](https://download.geonames.org/export/dump/admin1CodesASCII.txt)
from the [GeoNames dump](https://download.geonames.org/export/dump/readme.txt).
Run `python apps/api/assets/places/build.py cities500.zip admin1CodesASCII.txt`
from the project root. The API reads only the resulting `cities.json.gz`.

## Wider searches

Only an explicit wider search contacts a geocoder. The existing public
[Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/)
requires attribution, no autocomplete and at most one request per second for
the entire application. The server enforces that limit within one process.
For deployments with multiple workers, configure `NOMINATIM_SEARCH_URL` to
use your own Nominatim instance or a shared throttling proxy. Set it to an
empty string to disable the Nominatim fallback. Do not submit personal details.
