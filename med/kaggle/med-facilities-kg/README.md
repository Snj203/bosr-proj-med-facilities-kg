# Kyrgyzstan health facilities (OpenStreetMap / Healthsites)

1,526 health facilities in Kyrgyzstan (hospitals, clinics, doctors and laboratories, dentists, pharmacies)
with name, type, coordinates and OpenStreetMap tags. Base dataset for the notebook `kg_health_access.ipynb`
(travel time to hospitals in Kyrgyzstan); the other input layers are in the dataset `sanjarmbv/med-fac-kg-ds`.

## Files

| File | Content |
|---|---|
| `kyrgyzstan.geojson` | facility points and outlines with all attributes |
| `kyrgyzstan.csv` | the same table with X, Y coordinates |

## Source and licence

- Source: **Kyrgyzstan Healthsites**, Open Healthsite Consulting (healthsites.io), published on the Humanitarian
  Data Exchange: https://data.humdata.org/dataset/kyrgyzstan-healthsites (updated 29 Sep 2026, downloaded
  23 Nov 2026). Not modified.
- The data come from OpenStreetMap: **© OpenStreetMap contributors**, available under the
  **Open Database License (ODbL) 1.0** (https://www.openstreetmap.org/copyright). This dataset is shared under
  the same licence; credit the sources above when you use it, and share adapted databases under ODbL.

## Notes

- Crowd-sourced, not an official registry. Some hospitals are missing (for example in Kazarman and
  Kanysh-Kiya), some objects tagged "hospital" are departments, polyclinics or a morgue, and small rural posts
  are under-mapped.
- Capacity fields (beds, staff_doctors, staff_nurses) are empty for every facility.
