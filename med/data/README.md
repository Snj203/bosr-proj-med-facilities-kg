License: Open Database License (ODbL) v1.0.
Data derived from OpenStreetMap contributors (© OpenStreetMap contributors). Full license text: opendatacommons.org

# Kyrgyzstan healthcare access: open input data

Input data for the notebook `kg_health_access.ipynb` and the paper *Mapping Healthcare Accessibility in
Kyrgyzstan: Travel Time to Hospitals by Oblast and Recommended Sites for New Facilities* (Akbekov, Minbaev,
Gaso; Ala-Too International University, 2026). The notebook builds a travel-time model over roads and terrain
and measures how long people need to reach a hospital, in summer and in winter.

Interactive map: https://med-fac-interactive-map.minbsanj900.workers.dev/

All files are open data published by third parties. We did not create them, except the validation trips
(`validation_routes_100.csv` and the older `validation_routes.csv`).
Each file keeps its original licence (table below). Please credit the original sources when you use them.

## Files

| File | Content | Source | Licence | Version / date | Changes made by us |
|---|---|---|---|---|---|
| `kyrgyzstan.geojson` | 1,526 health facility points (hospitals, clinics, doctors, pharmacies, ...) | Kyrgyzstan Healthsites, Open Healthsite Consulting, via HDX: https://data.humdata.org/dataset/kyrgyzstan-healthsites; data © OpenStreetMap contributors | ODbL 1.0 | updated 29 Sep 2026, downloaded 23 Nov 2026 | none |
| `hotosm_kgz_roads_osm_gpkg/` | 153,221 road segments (GeoPackage) with the export's own README and metadata | Humanitarian OpenStreetMap Team export via HDX: https://data.humdata.org/dataset/hotosm_kgz_roads; data © OpenStreetMap contributors | ODbL 1.0 | OSM snapshot 3 Nov 2026 | none |
| `hotosm_kgz_populated_places_osm_gpkg/` | 8,200 settlements (GeoPackage) with README and metadata | HOT export via HDX: https://data.humdata.org/dataset/hotosm_kgz_populated_places; data © OpenStreetMap contributors | ODbL 1.0 | OSM snapshot 3 Nov 2026 | none |
| `kgz_admin_boundaries.geojson/` | national, oblast, district and aiyl aimak boundaries (`kgz_admin0`–`kgz_admin3`, lines, points) | UN OCHA COD-AB, source: Ministry of Emergency Situations of the Kyrgyz Republic, via HDX: https://data.humdata.org/dataset/693aca77-1252-4404-9045-785e43bb6846 | CC BY-IGO | downloaded 29 Nov 2026 | none |
| `kgz_pop_2025_CN_100m_R2025A_v1.tif` | population 2025, constrained, 100 m | WorldPop, R2025A v1: https://data.worldpop.org/GIS/Population/Global_2015_2030/R2025A/2025/KGZ/v1/100m/constrained/ (also on HDX: https://data.humdata.org/dataset/worldpop-population-counts-2015-2030-kgz) | CC BY 4.0 | R2025A v1, downloaded 29 Nov 2026 | none |
| `kgz_gmted2010_mea075_clip.tif` | elevation, 7.5 arc-seconds (about 225 m), mean | USGS GMTED2010, tile 30N060E: https://edcintl.cr.usgs.gov/downloads/sciweb1/shared/topo/downloads/GMTED/Global_tiles_GMTED/075darcsec/mea/E060/30N060E_20101117_gmted_mea075.tif | public domain (U.S. Government work) | GMTED2010 | cropped to 67.90–81.60° E, 37.90–44.60° N (6,576 × 3,216 cells); values and resolution unchanged |
| `ne_10m_lakes/` | lakes, 1:10m (shapefile) | Natural Earth: https://www.naturalearthdata.com | public domain | version 5.0.0 | none |
| `validation_routes.csv` | 30 settlement → hospital trips with distance and driving time from a road router, used to check the model | created by the authors with the public OSRM demo server (https://project-osrm.org), which routes on OpenStreetMap data | ODbL 1.0 (derived from OpenStreetMap) | queried Nov 2026 | our own file, first version of the check (superseded by `validation_routes_100.csv`); column `model_min_at_creation` is our model's time when the file was made |
| `validation_routes_100.csv` | 100 settlement → hospital trips, stratified by oblast and settlement elevation; for each settlement the hospital is the one OSRM finds fastest among the 12 straight-line-nearest; used to validate the model (paper, Section "Validation and sensitivity") | created by the authors with `make_validation_routes.py` and the public OSRM demo server (https://project-osrm.org), which routes on OpenStreetMap data | ODbL 1.0 (derived from OpenStreetMap) | queried Dec 2026 | our own file |
| `weiss_kg.tif` (not in the Kaggle dataset) | global motorised travel time to the nearest healthcare facility, 2020, about 1 km, Kyrgyzstan window | Malaria Atlas Project, Weiss et al. 2020 (https://doi.org/10.1038/s41591-020-1059-1), downloaded from the MAP geoserver with the command at the top of `compare_weiss.py` | see the Malaria Atlas Project terms of use | 2020 release | cropped to 69–81° E, 39–44° N; used only by `compare_weiss.py` |

## Licence of the dataset as a whole

The dataset contains databases derived from OpenStreetMap, so it is shared under the
**Open Database License (ODbL) 1.0**: https://opendatacommons.org/licenses/odbl/1-0/. You may copy, share and
adapt it, if you credit the sources and share adapted databases under the same licence. The other files keep
their own licences, which allow this: CC BY 4.0 (WorldPop) and CC BY-IGO (OCHA COD-AB) need credit; GMTED2010
and Natural Earth are public domain.

## Required credits

When you publish results, maps or derived data, include:

- © OpenStreetMap contributors, available under the Open Database License (https://www.openstreetmap.org/copyright).
  Facility data: Kyrgyzstan Healthsites, Open Healthsite Consulting / HDX. Roads and settlements: Humanitarian
  OpenStreetMap Team / HDX.
- Population: WorldPop (www.worldpop.org), Global2 R2025A, CC BY 4.0.
- Administrative boundaries: UN OCHA, Kyrgyzstan COD-AB (Ministry of Emergency Situations of the Kyrgyz
  Republic), via HDX, CC BY-IGO.
- Elevation: U.S. Geological Survey, GMTED2010 (Danielson & Gesch 2011, https://doi.org/10.3133/ofr20111073).
- Lakes: Made with Natural Earth.
- Validation routes: OSRM (Luxen & Vetter 2011, https://doi.org/10.1145/2093973.2094062) on OpenStreetMap data.
- Global travel-time map (comparison only): Malaria Atlas Project; Weiss et al. 2020, Nature Medicine 26:1835–1838.

## Notes and disclaimers

- These are open, crowd-sourced and modelled data, not official statistics. OpenStreetMap is incomplete:
  the hospitals of five district centres (Kazarman, Kanysh-Kiya, Kyzyl-Suu, Bakai-Ata, Semetey) and many small
  rural posts are missing. The notebook adds the five hospitals from documented sources (see the paper) and
  keeps the layer as published as a sensitivity analysis; the files here are unchanged.
- The facility layer has no capacity data: beds, doctors and nurses are empty for every facility.
- The boundaries and names shown do not imply official endorsement or acceptance by the United Nations or by
  the authors.
- No personal data: all layers are public, and population is aggregated to 100 m cells.

## How the notebook uses the files

The notebook finds each file by its name pattern anywhere below the dataset folder, so the folder layout does
not matter. Runs offline (internet off) in about 3 minutes. The validation trips `validation_routes_100.csv` must
be in the dataset (or in `data/`), otherwise the validation section is skipped.
