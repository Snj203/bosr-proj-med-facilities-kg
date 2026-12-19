# Healthcare access in Kyrgyzstan

How long does it take to reach the nearest hospital in Kyrgyzstan, in summer and in winter, and where would
new hospitals help most? A travel-time model over roads and terrain on a 500 m grid, an analysis of every
oblast and district, and an interactive web map.

Nursultan Akbekov, Sanzhar Minbaev, Mekia Shigute Gaso (corresponding author). Ala-Too International
University, Bishkek, 2026. Paper: *Mapping Healthcare Accessibility in Kyrgyzstan: Travel Time to Hospitals by
Oblast and Recommended Sites for New Facilities* (prepared for the International Journal of Health Geographics).

- **Interactive map:** https://med-fac-interactive-map.minbsanj900.workers.dev/
- **Input data (Kaggle):** `sanjarmbv/med-fac-kg-ds` (open data layers) and `sanjarmbv/med-facilities-kg`
  (health facilities)

## Key results (500 m grid)

- 98.1% of the population lives within 60 minutes of a hospital in summer; 136,600 people live farther and
  23,200 more than 2 hours away, 64% of them in Jalal-Abad and Osh oblasts.
- Winter changes the one-hour share by at most 0.4 percentage points in any oblast, but raises the number of
  people beyond 2 hours by 47% (to 34,000), almost doubles the number beyond 3 hours (10,600 to 20,300) and
  adds an hour or more to the trip of 17,800 people, mostly in Alai, Chon-Alai and Kochkor.
- Only 70.1% of the population is within 60 minutes and 87.2% within 120 minutes of an oblast or republican
  referral hospital.
- Ten new hospitals would cut the number of people beyond one hour by 48% (136,600 to 70,900).
- The model agrees with the OSRM road router (100 stratified trips: correlation 0.95, median error 14%) and
  ranks the oblasts and the two cities much like the global map of Weiss et al. 2020 (Spearman 0.88).

Five district hospitals missing from OpenStreetMap (Kazarman, Kanysh-Kiya, Kyzyl-Suu, Bakai-Ata, Semetey) are
added from documented sources; the facility layer as published is kept as a sensitivity analysis. On that
layer the siting would report a 56% reduction and its first two "new" sites would be existing hospitals.

## Repository

| Path | Content |
|---|---|
| `med/kg_health_access.ipynb` | the whole analysis; runs offline in about 3 minutes |
| `med/make_validation_routes.py` | fetches the 100 OSRM reference trips (already saved in `med/data/validation_routes_100.csv`) |
| `med/compare_weiss.py` | comparison with the global travel-time map of Weiss et al. 2020 |
| `med/paper/` | the paper: LaTeX (Springer Nature `sn-jnl` template), `references.bib`, `figures/` |
| `med/outputs/` | figures and CSV tables produced by the notebook (`key_numbers.csv` = main numbers) |
| `med/webmap/` | the interactive map: static Leaflet page, ready for Cloudflare Pages (see `med/webmap/README.md`) |
| `med/data/README.md` | input data: files, sources, licences and required credits |
| `med/kaggle/` | Kaggle dataset metadata |
| `med/kyrgyzstan.geojson`, `.csv` | health facilities (OpenStreetMap / Healthsites) |
| `med/paper.md`, `paper_ru.md` | early drafts of the paper (superseded by `med/paper/main.tex`) |

## How to run

1. Download the Kaggle dataset `sanjarmbv/med-fac-kg-ds` into `med/data/` (the validation trips
   `validation_routes_100.csv` are already there).
2. `pip install -r med/requirements.txt jupyter`, then run `med/kg_health_access.ipynb` (Run All).
   Results go to `med/outputs/`, map data to `med/webmap/data/`.
3. Optional: download the Weiss et al. raster with the command at the top of `med/compare_weiss.py`, then run
   `python compare_weiss.py` in `med/`.

On Kaggle, attach both datasets; the notebook finds the files by name, and the map data are written to
`webmap_data.zip` in the output.

## Method in brief

Each 500 m cell gets a crossing speed from fixed rules (road class 15–90 km/h, unpaved ×0.6, above 3,000 m
×0.8, off-road walking by Tobler's function; winter: unpaved roads above 2,500 m closed, paved ×0.5).
Travel time is the least-cost path (Dijkstra). On top: coverage within 60/120 minutes, access to referral
hospitals, the E2SFCA access index, greedy maximal-coverage siting and the Gini coefficient. No machine
learning is used.

## Data and licences

Facilities, roads and settlements © OpenStreetMap contributors (ODbL 1.0); population WorldPop R2025A
(CC BY 4.0); boundaries UN OCHA COD-AB (CC BY-IGO); elevation USGS GMTED2010 and lakes Natural Earth (public
domain); global travel-time map Malaria Atlas Project (Weiss et al. 2020). Details: `med/data/README.md`.
