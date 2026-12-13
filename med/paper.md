# Access to Medical Care in Kyrgyzstan: Travel Time over Roads and Terrain

*Study report · draft of 30 November 2026 · analysis notebook: `kg_health_access.ipynb` · interactive map: https://med-fac-interactive-map.minbsanj900.workers.dev/*

---

## Summary

Kyrgyzstan is 94% mountains, so the distance to a hospital on a map says little about how long it takes to
get there. This study measures access to 1,471 medical facilities as **travel time over real roads and
terrain**, for the whole population (7.2 million people, WorldPop 2025), and asks where access fails.

**Main findings**

* **Most people are close to care.** Half the population lives within **5 minutes' drive** of a hospital;
  **97.4%** within one hour and **99.4%** within two hours — well above the Lancet Commission target of
  80% within two hours of surgical care.
* **The problem is concentrated in a few remote valleys.** About **185,000 people** live more than one hour
  from a hospital and **41,000** more than two hours. Most of them are in Toguz-Toro, Toktogul, Chatkal,
  Bazar-Korgon and Aksy (Jalal-Abad oblast), Kara-Buura (Talas) and Chon-Alai / Alai (Osh). About
  **1 million people** are more than 30 minutes from primary care.
* **Terrain, not distance, decides access.** Below 1,000 m only 0.2% of people are more than one hour from a
  hospital; at 2,000–3,000 m, 15% are, and above 3,000 m 80%. For **429 settlements (1.2 million
  people)** the hospital that looks nearest on a map is not the fastest to reach — a pass or a border can
  turn 20 km into three hours.
* **Size and crowding matter.** Weighting facilities by type and sharing them among the people who can reach
  them, **19% of people** get less than half the national average share of care — mainly densely populated
  rural areas of the Fergana valley and remote highland valleys.
* **Winter makes fragile places more fragile.** In the winter scenario about **35,000 people** — half of them
  in Chatkal — need an extra hour or more to reach a hospital.
* **A few well-placed facilities would help most.** Ten new hospitals at the best locations would cut the
  number of people more than one hour from a hospital from about 185,000 to **81,000** (−56%); ten new
  primary-care sites would cut those more than 30 minutes away from 1.0 million to **595,000**.
* **Part of the "gap" is a data gap.** OpenStreetMap misses some facilities; the top suggested hospital site
  (Kazarman, a district centre) very likely already has a hospital that is not mapped.

---

## 1. Background and questions

Health-access studies often use straight-line distance to the nearest facility. In a country where most
settlements lie in narrow valleys separated by ridges of 3,000–5,000 m, and where many high passes close in
winter, that measure is misleading. This study therefore models travel time over the road network and the
terrain, and answers nine questions:

| | Question |
|---|---|
| Q1 | Where are the facilities, and how do they match where people live? |
| Q2 | How long does it take to drive to the nearest hospital, primary care or any facility? |
| Q3 | How many people live beyond 30 / 60 / 120 minutes, and where? |
| Q4 | Which districts have the best and worst access, considering population and facility type? |
| Q5 | How much does terrain matter (straight line vs travel time; plains vs mountains)? |
| Q6 | Where is the straight-line-nearest facility *not* the fastest one? |
| Q7 | Winter: who loses access when high passes close or slow down? |
| Q8 | Where would new facilities help most? |
| Q9 | What changes if a new facility is placed at a given point? (interactive map) |

---

## 2. Data

| Layer | Source | Licence | Content |
|---|---|---|---|
| Medical facilities | OpenStreetMap (base dataset) | ODbL | 1,526 objects; 1,471 after cleaning |
| Admin borders, levels 0–3 | OCHA COD-AB (KR Ministry of Emergency Situations) | CC BY-IGO | 9 oblasts / cities, 53 districts, 737 aiyl aimaks |
| Roads | OpenStreetMap, HOT export (HDX) | ODbL | 153,000 segments; 83,000 km drivable |
| Settlements | OpenStreetMap, HOT export (HDX) | ODbL | 2,171 cities, towns, villages, hamlets |
| Population 2025 | WorldPop R2025A, 100 m | CC BY 4.0 | 7.24 million |
| Elevation | USGS GMTED2010, 7.5″ (~225 m) | public domain | 394–7,000 m inside the country |
| Lakes | Natural Earth 1:10m | public domain | water mask |
| Reference road times | OSRM public router | — | 30 trips, for validation only |

**Gaps in the base dataset.** Beds, doctors and nurses are empty for every facility, so facility size enters
only through a fixed weight per type (hospital 10, clinic 4, doctor/lab 2, dentist and pharmacy 1).

**Cleaning.** Building outlines were reduced to points; one facility outside the border and 17 duplicates
were removed. Many OpenStreetMap objects tagged "hospital" are not separate hospitals: departments of one
hospital campus, polyclinics, family-medicine centres and even a morgue. By name, 52 were re-classified as
primary care, one as a dentist, one as other, one was dropped, and 36 hospital departments within 300 m of
their hospital were merged into it — **277 "hospitals" became 185**, close to official counts. The official
borders leave holes (Bishkek and Osh have no districts; many towns have no aiyl aimaks); uncovered parts
were added as units of their own.

---

## 3. Method

**Travel-time model.** The country is covered by a 500 m equal-area grid. Each cell gets a crossing speed:
the speed of the fastest road in it (motorway 90, trunk 70, primary 60, secondary 50, tertiary 40,
unclassified 30, residential 20, track 15 km/h; unpaved ×0.6), or — without a road — walking speed from
slope (Tobler's hiking function, about 5 km/h on flat land). Above 3,000 m speeds are reduced by 20%. Lakes
and neighbouring countries are impassable. Travel time from every facility is the cheapest path over these
speeds (8 neighbours per cell), the approach of the global healthcare-access maps of Weiss et al. (2020).

**Validation.** Model times for 30 settlement → hospital trips were compared with the OSRM road router.
The median error is **11%**, the correlation **0.98**, and 85% of trips longer than 20 minutes agree within
±25% (Figure 2). Two early outliers revealed real model problems (roads along the border were cut by the
grid; a route window was too small) and were fixed.

**Measures.**
* *Travel time* to the nearest hospital, primary care (clinic or doctor) and any facility.
* *Coverage*: the share of people within 30 / 60 / 120 minutes.
* *Weighted access* — enhanced two-step floating catchment (E2SFCA; Luo & Qi 2009): each facility's type
  weight is shared among the people within a 60-minute drive, closer people counting more (Gaussian decay);
  each place then sums the shares it can reach. The result is "weighted service units per 10,000 people",
  shown relative to the national average (5.9).
* *Terrain penalty*: minutes of driving per kilometre of straight-line distance.
* *Inequality*: Gini coefficient and Lorenz curve of travel time across the population.

**Scenarios.** *Winter*: unpaved roads above 2,500 m are closed, paved roads above it run at half speed and
off-road movement in snow is slowed to 30%. *Straight line*: for comparison only.

**New sites.** Greedy maximal coverage (Church & ReVelle 1974): from towns and villages without a facility
of that type within 30 minutes, repeatedly pick the site that brings the most still-uncovered people within
the standard (hospital 60 min, primary care 30 min).

**Robustness.** All speeds ±20% change the share within one hour of a hospital only between 96% and 98%.
Alternative type weights (5/3/2/1/0.5) and catchments of 30 or 120 minutes keep the district ranking
(rank correlation 0.81–0.98). The winter snow line was varied between 2,000 and 3,000 m.

---

## 4. Results

### Q1 — Facilities and people

Facilities follow the valleys and the road network. **Bishkek and Chui hold 56% of all facilities but 32%
of the population.** Measured by weighted service units, Bishkek has 30% of the national supply for 14% of
the people, while Osh oblast has the largest shortfall (12% of units for 24% of the people). The high
plateaus of Naryn, the Alay valleys and south-east Issyk-Kul have almost no facilities.

![Figure 1. Medical facilities by type and weight](outputs/03_1_facilities_map.png)

### Q2 — Travel time to care

Half of the population reaches a hospital within 5 minutes, 88% within 30 minutes, 97.4% within one hour
and 99.4% within two hours. Primary care is closer in the valleys (median 4 minutes), but 14% of people need
more than 30 minutes — partly because small rural posts are missing from OpenStreetMap.

![Figure 2. Model vs OSRM road router](outputs/04_2_validation.png)

![Figure 3. Driving time to the nearest hospital (summer)](outputs/05_1_time_to_hospital.png)

### Q3 — Who is far from care

About **185,000 people (2.6%)** live more than one hour from a hospital and **41,000** more than two hours.

| District | Oblast | Population | More than 1 h from a hospital | Share |
|---|---|---:|---:|---:|
| Toguz-Toro | Jalal-Abad | 28,800 | 28,800 | 100% |
| Toktogul | Jalal-Abad | 137,800 | 26,400 | 19% |
| Chatkal | Jalal-Abad | 30,700 | 17,600 | 57% |
| Bazar-Korgon | Jalal-Abad | 197,900 | 10,200 | 5% |
| Aksy | Jalal-Abad | 144,500 | 10,000 | 7% |
| Kara-Buura | Talas | 73,400 | 7,600 | 10% |
| Jaiyl | Chui | 119,400 | 7,200 | 6% |
| Chon-Alai | Osh | 38,000 | 7,200 | 19% |
| Batken | Batken | 112,000 | 6,400 | 6% |
| Kara-Kulja | Osh | 104,100 | 6,400 | 6% |

By oblast, Jalal-Abad has the weakest hospital access (92.7% within one hour), followed by Naryn (95.4%) and
Talas (96.1%); for primary care, only half of the people of Naryn and Talas are within 30 minutes.

![Figure 4. Where the people more than one hour from a hospital live](outputs/05_4_people_far_from_hospital.png)

### Q4 — Weighted access and districts

Once facility size and crowding count, **19% of people** get less than half the national average share of
care, and **106,000** have no facility at all within 60 minutes. Small oblast centres with many facilities
score highest (Naryn city, Bishkek, Tokmok, Batken city, Osh city); the five weakest districts are
**Aksy, Chon-Alai, Chatkal, Kara-Buura and Toguz-Toro** — on average 39% of their people are more than an
hour from a hospital and their weighted access is 38% of the national average. Of 732 populated aiyl aimaks
and towns, 320 get less than half the average share, so district averages hide much local variation.
The full report card of all 54 ranked districts is in Appendix B.

![Figure 5. Weighted access](outputs/07_1_weighted_access_map.png)

![Figure 6. District report cards](outputs/07_3_district_report_cards.png)

### Q5 — The effect of terrain

| Home elevation | Share of people | Driving minutes per straight-line km | More than 1 h from a hospital |
|---|---:|---:|---:|
| below 1,000 m | 57% | 1.4 | 0.2% |
| 1,000–2,000 m | 39% | 1.5 | 4.5% |
| 2,000–3,000 m | 4% | 1.7 | 15% |
| above 3,000 m | 0.1% (~10,600 people) | 2.3 | 80% |

Two homes at the same straight-line distance from a hospital can differ by more than an hour. The trip is
stretched most in Toktogul, Ak-Tala, At-Bashy, Chatkal and Naryn districts.

![Figure 7. Same distance, very different trips](outputs/06_1_terrain_effect.png)

---

## 5. Case studies (Q6, Q7)

Cases were selected by fixed rules (notebook section 8), not by hand.

| Kind | Settlement (district) | People | Situation |
|---|---|---:|---|
| Good | Baetov (Ak-Tala) | 6,200 | district hospital 1 min away; weighted access 352% of average |
| Good | Keŋeş (Ysyk-Ata) | 4,300 | hospital 13 min away along a valley road |
| Bad | Aigyr-Zhal (Chatkal) | 4,300 | 145 min to the nearest hospital, over a 2,850 m pass |
| Bad | Nura (Alai) | 800 | 122 min, route up to 3,740 m |
| Terrain | Kara-Kabak (Chon-Alai) | 800 | straight-line-nearest hospital 66 km but **237 min** over a 3,800 m pass; a hospital 82 km away along the valley takes **79 min** |
| Terrain | Kyzyl-Ungkur (Bazar-Korgon) | 900 | nearest 40 km but **181 min** over 3,000 m; a farther one 70 min |
| Border | Kichi-Aydarken (Kadamjai) | 2,500 | nearest hospital 22 km in a straight line, but the line crosses another country; the domestic road takes **178 min**, a hospital 31 km away **36 min**. The same holds for 17 villages (~21,000 people) |
| Winter | Achyk Suu (Chon-Alai), village at 3,035 m | 900 | 98 min in summer, ~574 min in the winter scenario |
| Winter | Lakol (Kochkor), village at 2,666 m | 500 | 100 min in summer, ~657 min in the winter scenario |

![Figure 8. Terrain cases with elevation profiles](outputs/08_2_terrain_cases.png)

![Figure 9. Border case in Batken](outputs/08_3_border_case.png)

### Winter (Q7)

10,300 km of unpaved road lie above the 2,500 m snow line, and 1,500 km of paved road. In the winter
scenario about **49,000 people** need at least 15 minutes more to reach a hospital and **35,000** at least an
hour more — Chatkal (~17,600), Alai (~4,500), Chon-Alai (~3,500) and Kochkor (~2,000). The number of people
more than one hour from a hospital rises from 185,000 to 191,000 (187,000–248,000 for a snow line of
3,000–2,000 m). For villages that lie above the snow line themselves the rule is an upper bound: such roads
are often kept open with difficulty.

![Figure 10. Extra driving time to a hospital in winter](outputs/09_2_winter_extra_time.png)

---

## 6. Where new facilities would help most (Q8)

| | Now | +5 sites | +10 sites |
|---|---:|---:|---:|
| People more than 1 h from a hospital | 185,300 | 107,100 | 81,300 |
| People more than 2 h from a hospital | 40,800 | 21,600 | 19,400 |
| Gini of hospital travel time | 0.643 | 0.623 | 0.617 |
| People more than 30 min from primary care | 999,500 | 738,500 | 594,800 |

The first three hospital sites — **Kazarman (Toguz-Toro), Kanysh-Kiya (Chatkal) and Zhar-Tash (Toktogul)** —
bring about 61,000 people within one hour; the first site alone about 28,000, the tenth only 3,700. The best
primary-care sites are Kyzyl-Adyr (Kara-Buura), Internatsional (Leilek) and Kok-Dzhar (Kochkor), together
about 184,000 people within 30 minutes. Travel time stays unequal: the 10% of people farthest from a
hospital bear 47% of all hospital travel time. **Kazarman is a district centre and very likely already has a
hospital that OpenStreetMap does not show** — the method points to data gaps as well as service gaps, and the
top sites should be checked against the Ministry of Health registry first.

![Figure 11. Suggested hospital sites](outputs/10_1_new_hospital_sites.png)

---

## 7. Interactive map (Q9)

**Online: https://med-fac-interactive-map.minbsanj900.workers.dev/**

The folder `webmap/` contains a static web page (no server needed) that shows travel time, weighted access,
population, district scores, the case studies and the suggested sites in three modes (summer, winter,
straight line). A user can place a hospital, clinic or other facility anywhere; the page recomputes travel
times, weighted access and the statistics in the browser in about 20 ms and lists the districts that gain
most. It uses a ~1 km grid and agrees with the 500 m analysis within 2 percentage points (slightly more
optimistic). Placing a hospital at Kazarman brings ~29,000 people within one hour, matching the notebook.

---

## 8. Recommendations

1. **Check the data first.** Compare the worst districts and the top suggested sites with the Ministry of
   Health facility registry; add small rural posts (FAP, GSV) to OpenStreetMap.
2. **Target the remote valleys**: Toguz-Toro, Chatkal, Toktogul, Aksy, Bazar-Korgon, Alai / Chon-Alai and
   Kara-Buura — hospital-level care where the optimisation points, and primary care in Kara-Buura, Leilek,
   Kochkor and At-Bashy.
3. **Plan for winter**: clear the roads to high villages and to Chatkal and Alai first; provide emergency
   transport, maternity waiting homes and outreach before the snow.
4. **Use travel time, not distance**, when assigning villages to facilities; treat the Batken enclaves as a
   special case where the nearest facility may be across a border.

---

## 9. Limitations

* OpenStreetMap is incomplete for small rural posts, and hospital objects were re-classified by name rules;
  village access is probably better than shown, and some district rankings (Toguz-Toro) reflect missing data.
* Type weights are not real capacity; there are no beds, staff, opening hours, quality or costs.
* Travel is modelled: no traffic, public transport, road condition, ferries or border crossings. The model
  agrees with a real router to about ±11% on typical trips, on a sample of 30.
* Elevation at ~225 m smooths slopes; WorldPop population is itself a model.
* The winter scenario is a rule, not observed closures.

---

## 10. Record of findings

| # | Finding | Value | Notebook section |
|---|---|---|---|
| 1 | Facilities used (hospitals) | 1,471 (185) | 2.2 |
| 2 | Model error vs OSRM | median 11%, r = 0.98 | 4.1 |
| 3 | Bishkek + Chui: facilities vs people | 56% vs 32% | 3 |
| 4 | Median drive to a hospital | 5 min | 5 |
| 5 | Within 1 h / 2 h of a hospital | 97.4% / 99.4% | 5 |
| 6 | More than 1 h / 2 h from a hospital | 185,262 / 40,818 | 5 |
| 7 | More than 30 min from primary care | 999,528 | 5 |
| 8 | > 1 h from a hospital: below 1,000 m vs 2,000–3,000 m | 0.2% vs 15% | 6 |
| 9 | Less than half the average weighted access | 1,395,118 (19%) | 7 |
| 10 | Worst five districts | Aksy, Chon-Alai, Chatkal, Kara-Buura, Toguz-Toro | 7.1 |
| 11 | Straight-line-nearest hospital not the fastest | 429 settlements (~1.22 million people) | 8 |
| 12 | Winter: +1 h or more to a hospital | 35,295 people | 9 |
| 13 | 10 new hospitals: people > 1 h | 185,300 → 81,300 | 10 |
| 14 | 10 new primary-care sites: people > 30 min | 999,500 → 594,800 | 10 |

---

## References

* Church, R., ReVelle, C. (1974). The maximal covering location problem. *Papers of the Regional Science
  Association* 32, 101–118.
* Danielson, J.J., Gesch, D.B. (2011). *Global multi-resolution terrain elevation data 2010 (GMTED2010)*.
  U.S. Geological Survey Open-File Report 2011–1073.
* Luo, W., Qi, Y. (2009). An enhanced two-step floating catchment area (E2SFCA) method for measuring spatial
  accessibility to primary care physicians. *Health & Place* 15(4), 1100–1107.
* Luxen, D., Vetter, C. (2011). Real-time routing with OpenStreetMap data. *Proceedings of the 19th ACM
  SIGSPATIAL International Conference on Advances in Geographic Information Systems*.
* Meara, J.G. et al. (2015). Global Surgery 2030: evidence and solutions for achieving health, welfare, and
  economic development. *The Lancet* 386, 569–624.
* Tobler, W. (1993). *Three presentations on geographical analysis and modeling*. NCGIA Technical Report 93-1.
* Weiss, D.J. et al. (2020). Global maps of travel time to healthcare facilities. *Nature Medicine* 26,
  1835–1838.
* Data: OpenStreetMap contributors; Humanitarian OpenStreetMap Team exports (HDX); OCHA COD-AB Kyrgyzstan;
  WorldPop R2025A; Natural Earth.

---

## Appendix A. Model parameters

| Parameter | Value |
|---|---|
| Analysis grid | 500 m, Lambert azimuthal equal-area centred on 41.5°N 74.5°E |
| Road speeds, km/h | motorway 90, trunk 70, primary 60, secondary 50, tertiary 40, unclassified 30, residential / living street 20, service 15, track 15 |
| Unpaved factor | ×0.6 (surface missing: unclassified and track count as unpaved) |
| Off-road | Tobler: 6·exp(−3.5·\|tan(slope) + 0.05\|) km/h |
| High altitude | above 3,000 m ×0.8 |
| Winter | above 2,500 m: unpaved closed, paved ×0.5, off-road ×0.3 |
| Type weights | hospital 10, clinic 4, doctor/lab 2, dentist 1, pharmacy 1, other 1 |
| Weighted access | E2SFCA, 60-min catchment, Gaussian decay |
| Thresholds | hospital 60 / 120 min, primary care 30 / 60 min |
| New sites | greedy maximal coverage, candidates = towns / villages without that type within 30 min, K = 10 |

## Appendix B. District report cards

Ranked from best to worst; the rank averages three percentile ranks (weighted access, share within one hour
of a hospital, share within 30 minutes of primary care). Kara-Kul city (530 people inside its official
boundary) and the Issyk-Kul shore strip outside all districts are not ranked.

| Rank | District | Oblast | Population | Hospitals | Primary care | Weighted access, % of avg | Median min to hospital | ≤1 h to hospital | ≤30 min to primary care | ≤1 h in winter | Terrain penalty, min/km |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | Naryn (city) | Naryn | 40,133 | 6 | 9 | 346% | 1 | 100.0% | 100.0% | 100.0% | 1.3 |
| 2 | Bishkek (city) | Bishkek (city) | 1,022,707 | 20 | 239 | 163% | 2 | 100.0% | 100.0% | 100.0% | 1.3 |
| 3 | Tokmok (city) | Chui | 71,152 | 7 | 19 | 154% | 1 | 100.0% | 100.0% | 100.0% | 1.4 |
| 4 | Batken (city) | Batken | 17,440 | 4 | 5 | 154% | 1 | 100.0% | 100.0% | 100.0% | 1.7 |
| 5 | Osh (city) | Osh (city) | 168,145 | 19 | 28 | 110% | 1 | 100.0% | 100.0% | 100.0% | 1.2 |
| 6 | Karakol (city) | Issyk-Kul | 85,548 | 1 | 18 | 108% | 3 | 100.0% | 100.0% | 100.0% | 1.3 |
| 7 | Tash-Kumir (city) | Jalal-Abad | 25,640 | 3 | 2 | 105% | 2 | 100.0% | 100.0% | 100.0% | 1.3 |
| 8 | Talas (city) | Talas | 39,465 | 3 | 4 | 101% | 1 | 100.0% | 100.0% | 100.0% | 1.6 |
| 9 | Alamudun | Chui | 269,708 | 7 | 14 | 146% | 5 | 100.0% | 99.8% | 100.0% | 1.6 |
| 10 | Ysyk-Ata | Chui | 168,522 | 1 | 6 | 154% | 14 | 99.9% | 97.9% | 99.9% | 1.4 |
| 11 | Mailuu-Suu (city) | Jalal-Abad | 27,474 | 3 | 1 | 86% | 2 | 100.0% | 99.9% | 100.0% | 1.2 |
| 11 | Jalal-Abad (city) | Jalal-Abad | 115,412 | 5 | 16 | 77% | 1 | 100.0% | 100.0% | 100.0% | 1.2 |
| 13 | Balykchy (city) | Issyk-Kul | 52,247 | 1 | 2 | 83% | 2 | 100.0% | 100.0% | 100.0% | 1.2 |
| 14 | Sokuluk | Chui | 344,087 | 3 | 12 | 137% | 6 | 99.9% | 98.0% | 99.9% | 1.7 |
| 15 | Moscow | Chui | 105,550 | 4 | 5 | 107% | 5 | 99.7% | 98.3% | 99.7% | 1.5 |
| 16 | Chui | Chui | 67,238 | 2 | 5 | 138% | 6 | 99.4% | 97.1% | 99.4% | 1.8 |
| 17 | Kyzyl-Kia (city) | Batken | 41,875 | 3 | 3 | 48% | 1 | 100.0% | 100.0% | 100.0% | 1.4 |
| 18 | Kok-Zhangak (city) | Jalal-Abad | 10,221 | 0 | 0 | 39% | 18 | 100.0% | 100.0% | 100.0% | 1.3 |
| 19 | Nooken | Jalal-Abad | 159,208 | 3 | 9 | 84% | 7 | 99.4% | 97.4% | 99.4% | 1.7 |
| 20 | Kara-Suu | Osh | 687,888 | 14 | 15 | 95% | 5 | 99.2% | 96.4% | 99.2% | 1.6 |
| 21 | Issyk-Kul | Issyk-Kul | 98,016 | 1 | 11 | 100% | 23 | 99.0% | 93.3% | 99.0% | 1.2 |
| 22 | Sulukta (city) | Batken | 15,868 | 0 | 1 | 37% | 18 | 100.0% | 100.0% | 100.0% | 1.6 |
| 23 | Suzak | Jalal-Abad | 338,726 | 2 | 14 | 64% | 7 | 99.5% | 93.9% | 99.5% | 1.5 |
| 24 | Ton | Issyk-Kul | 64,029 | 3 | 3 | 106% | 13 | 97.5% | 89.4% | 97.3% | 2.1 |
| 25 | Naryn | Naryn | 56,989 | 4 | 5 | 223% | 21 | 94.7% | 73.8% | 94.1% | 2.3 |
| 26 | Aravan | Osh | 146,866 | 3 | 1 | 56% | 5 | 99.9% | 92.6% | 99.9% | 1.6 |
| 27 | Nookat | Osh | 350,829 | 6 | 8 | 61% | 6 | 99.3% | 96.7% | 99.3% | 1.8 |
| 28 | Ak-Bashy | Naryn | 63,648 | 5 | 2 | 207% | 6 | 97.7% | 13.0% | 96.5% | 2.8 |
| 29 | Talas | Talas | 76,144 | 2 | 3 | 95% | 13 | 97.8% | 77.3% | 97.8% | 1.5 |
| 30 | Uzgen | Osh | 299,489 | 6 | 11 | 66% | 6 | 99.0% | 90.8% | 99.0% | 1.8 |
| 31 | Jeti-Oguz | Issyk-Kul | 103,256 | 0 | 5 | 71% | 38 | 96.0% | 97.1% | 96.0% | 1.1 |
| 32 | Ala-Buka | Jalal-Abad | 118,256 | 3 | 2 | 76% | 10 | 99.0% | 77.0% | 99.0% | 1.9 |
| 33 | Batken | Batken | 111,992 | 2 | 4 | 116% | 12 | 94.3% | 72.6% | 94.3% | 1.6 |
| 34 | Panfilov | Chui | 50,846 | 2 | 1 | 53% | 9 | 99.1% | 90.9% | 98.9% | 1.8 |
| 35 | Ak-Tala | Naryn | 36,822 | 3 | 3 | 204% | 39 | 84.9% | 65.6% | 84.8% | 2.8 |
| 35 | Jumgal | Naryn | 50,720 | 1 | 2 | 71% | 16 | 98.0% | 88.9% | 97.9% | 1.4 |
| 37 | Kadamjai | Batken | 199,964 | 4 | 10 | 72% | 10 | 98.8% | 76.8% | 98.8% | 1.6 |
| 37 | Ak-Suu | Issyk-Kul | 75,050 | 1 | 4 | 77% | 16 | 97.5% | 88.7% | 97.4% | 1.6 |
| 39 | Bakai-Ata | Talas | 56,764 | 0 | 1 | 78% | 22 | 98.8% | 69.9% | 98.8% | 1.4 |
| 39 | Kemin | Chui | 53,235 | 2 | 1 | 82% | 14 | 98.6% | 70.2% | 98.6% | 1.6 |
| 41 | Tup | Issyk-Kul | 73,854 | 2 | 1 | 60% | 16 | 99.3% | 67.2% | 99.3% | 1.7 |
| 41 | Alai | Osh | 95,722 | 2 | 9 | 84% | 12 | 93.9% | 76.8% | 91.2% | 2.0 |
| 43 | Jaiyl | Chui | 119,435 | 3 | 8 | 66% | 4 | 94.0% | 89.6% | 93.9% | 1.7 |
| 44 | Bazar-Korgon | Jalal-Abad | 197,903 | 2 | 5 | 55% | 8 | 94.8% | 76.3% | 94.8% | 1.6 |
| 45 | Toktogul | Jalal-Abad | 137,847 | 4 | 5 | 83% | 6 | 80.9% | 38.4% | 80.9% | 3.0 |
| 46 | Kochokor | Naryn | 71,739 | 2 | 0 | 66% | 13 | 94.9% | 0.0% | 94.8% | 1.9 |
| 47 | Kara-Kulja | Osh | 104,091 | 3 | 3 | 33% | 9 | 93.8% | 84.1% | 93.8% | 2.0 |
| 48 | Leilek | Batken | 161,298 | 2 | 3 | 29% | 17 | 97.9% | 52.5% | 97.9% | 1.6 |
| 49 | Manas | Talas | 36,924 | 0 | 1 | 34% | 27 | 97.2% | 8.5% | 97.2% | 1.9 |
| 50 | Aksy | Jalal-Abad | 144,479 | 1 | 1 | 37% | 19 | 93.1% | 64.9% | 93.1% | 1.9 |
| 51 | Chon-Alai | Osh | 37,998 | 1 | 0 | 62% | 34 | 81.2% | 0.0% | 76.0% | 1.5 |
| 52 | Chatkal | Jalal-Abad | 30,721 | 3 | 0 | 57% | 128 | 42.8% | 0.0% | 42.8% | 2.7 |
| 53 | Kara-Buura | Talas | 73,359 | 1 | 0 | 21% | 19 | 89.6% | 0.0% | 89.6% | 1.7 |
| 54 | Toguz-Toro | Jalal-Abad | 28,817 | 0 | 0 | 12% | 94 | 0.0% | 0.0% | 0.0% | 1.6 |

## Appendix C. Data sources and links

The open-data files are bundled in the Kaggle dataset `sanjarmbv/med-fac-kg-ds` (folder `data/`); the base dataset is `sanjarmbv/med-facilities-kg`.

| Layer | Dataset page | File used |
|---|---|---|
| Medical facilities (base dataset) | https://data.humdata.org/dataset/kyrgyzstan-healthsites | kyrgyzstan.csv / kyrgyzstan.geojson (healthsites.io, OpenStreetMap, ODbL) |
| Admin borders, levels 0–3 | https://data.humdata.org/dataset/cod-ab-kgz | kgz_admin_boundaries.geojson.zip (OCHA COD-AB, CC BY-IGO) |
| Roads | https://data.humdata.org/dataset/hotosm_kgz_roads | https://production-raw-data-api.s3.amazonaws.com/ISO3/KGZ/roads/hotosm_kgz_roads_osm_gpkg.zip (ODbL) |
| Settlements | https://data.humdata.org/dataset/hotosm_kgz_populated_places | https://production-raw-data-api.s3.amazonaws.com/ISO3/KGZ/populated_places/hotosm_kgz_populated_places_osm_gpkg.zip (ODbL) |
| Population 2025 | https://hub.worldpop.org | https://data.worldpop.org/GIS/Population/Global_2015_2030/R2025A/2025/KGZ/v1/100m/constrained/kgz_pop_2025_CN_100m_R2025A_v1.tif (CC BY 4.0) |
| Elevation | https://www.usgs.gov/coastal-changes-and-impacts/gmted2010 | https://edcintl.cr.usgs.gov/downloads/sciweb1/shared/topo/downloads/GMTED/Global_tiles_GMTED/075darcsec/mea/E060/30N060E_20101117_gmted_mea075.tif (public domain; clipped to Kyrgyzstan for the dataset) |
| Lakes | https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-lakes/ | https://naciscdn.org/naturalearth/10m/physical/ne_10m_lakes.zip (public domain) |
| Validation road times | https://project-osrm.org | public demo router router.project-osrm.org, 30 trips -> validation_routes.csv |
| Online map backgrounds | https://www.esri.com | Esri World Topo / Light Gray tiles (interactive map only) |
| Map library | https://leafletjs.com | Leaflet 1.9.4 (BSD-2-Clause) |
