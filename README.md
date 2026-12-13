# Healthcare access in Kyrgyzstan

How long does it take to reach the nearest hospital in Kyrgyzstan, in summer and in winter, and where would
new hospitals help most? A travel-time model over roads and terrain on a 500 m grid, an analysis of every
oblast, and an interactive web map.

Nursultan Akbekov, Sanzhar Minbaev, Mekia Shigute Gaso (supervisor). Ala-Too International University,
Basics of Scientific Research, 2026.

- **Interactive map:** https://med-fac-interactive-map.minbsanj900.workers.dev/
- **Input data (Kaggle):** `sanjarmbv/med-fac-kg-ds` (open data layers) and `sanjarmbv/med-facilities-kg`
  (health facilities)

## Key results (500 m grid)

- 97.4% of the population lives within 60 minutes of a hospital; 185,262 people are farther and 40,819 are
  more than 2 hours away, mostly in a few valleys of Jalal-Abad oblast (Chatkal, Toguz-Toro, Toktogul).
- Winter barely changes the one-hour share but multiplies the number of people beyond 3 hours about fivefold.
- The model agrees with the OSRM road router: correlation 0.98, median error 11% (30 trips).
- Ten well-placed hospitals would cut the number of people beyond one hour by 56%.

## Repository

| Path | Content |
|---|---|
| `med/kg_health_access.ipynb` | the whole analysis, sections 0–12; runs offline in about 7 minutes |
| `med/paper/` | the paper (`main.tex`, `references.bib`, `figures/`), LaTeX, compiled in Overleaf |
| `med/outputs/` | figures and CSV tables produced by the notebook (`key_numbers.csv` = main numbers) |
| `med/webmap/` | the interactive map: static Leaflet page, works from disk (open `index.html`) |
| `med/data/README.md` | input data: files, sources, licences and required credits |
| `med/kaggle/` | Kaggle dataset metadata |
| `med/kyrgyzstan.geojson`, `.csv` | health facilities (OpenStreetMap / Healthsites) |
| `med/plan.txt`, `planru.txt` | research plan (EN / RU) |
| `med/cur.txt` | project status and log (RU) |
| `med/paper.md`, `paper_ru.md` | early drafts of the paper (superseded by `med/paper/main.tex`) |
| `paper_defence_guide.md` | project and defence guide (RU, with English phrases) |

## How to run

1. Download the Kaggle dataset `sanjarmbv/med-fac-kg-ds` into `med/data/`.
2. Run `med/kg_health_access.ipynb` (Python 3; geopandas, rasterio, scipy, scikit-image, pyproj, matplotlib).
   Results go to `med/outputs/`, map data to `med/webmap/data/`.

On Kaggle, attach both datasets; the notebook finds the files by name.

## Method in brief

Each 500 m cell gets a crossing speed from fixed rules (road class 15–90 km/h, unpaved ×0.6, above 3,000 m
×0.8, off-road walking by Tobler's function; winter: unpaved roads above 2,500 m closed, paved ×0.5).
Travel time is the least-cost path (Dijkstra). On top: coverage within 60/120 minutes, the E2SFCA access
index, greedy maximal-coverage siting and the Gini coefficient. No machine learning is used.

## Data and licences

Facilities, roads and settlements © OpenStreetMap contributors (ODbL 1.0); population WorldPop R2025A
(CC BY 4.0); boundaries UN OCHA COD-AB (CC BY-IGO); elevation USGS GMTED2010 and lakes Natural Earth (public
domain). Details: `med/data/README.md`.
