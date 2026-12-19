"""Fetch reference travel times from the public OSRM router for 100 settlement -> hospital trips.

Run ONCE, with internet, after the notebook has written outputs/hospitals_clean.csv:
    python make_validation_routes.py
It writes data/validation_routes_100.csv, which the notebook (section 4.1) reads offline.

Design (answers the reviewer's comment on validation):
  * 100 settlements (villages, towns, cities), stratified by oblast and by the elevation of the settlement
    (< 1000 m, 1000-2000 m, > 2000 m); at most 5 per stratum first, then the remainder is filled at random;
  * the hospital of each trip is the one OSRM itself finds fastest among the 12 straight-line-nearest
    hospitals (OSRM table service), so the pair is not chosen by the model being validated;
  * trips whose settlement is closer than 2 km (straight line) to a hospital are excluded (trivial trips).
OSRM uses OpenStreetMap roads, so this check does not test errors in the road data.
"""
import os, sys, time, glob
import numpy as np
import pandas as pd
import geopandas as gpd
import rasterio
import requests

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(ROOT, 'data')
OSRM = 'https://router.project-osrm.org'
SEED, N_TOTAL, PER_STRATUM, K_NEAR = 42, 100, 5, 12
HEADERS = {'User-Agent': 'health-access-validation-script/1.0'}
BANDS = [(-1e9, 1000, '< 1000 m'), (1000, 2000, '1000-2000 m'), (2000, 1e9, '> 2000 m')]

H = pd.read_csv(os.path.join(ROOT, 'outputs', 'hospitals_clean.csv'))
H['name'] = H['name'].fillna('').astype(str)

places = gpd.read_file(glob.glob(os.path.join(DATA, '**', 'populated_places.gpkg'), recursive=True)[0])
places = places[places['place'].isin(['city', 'town', 'village'])].copy()
places['geometry'] = places.geometry.representative_point()
places = places.to_crs('EPSG:4326')
nm = places['name_en'].fillna(places['name_latin']).fillna(places['name']).astype(str)
places['label'] = nm.str.replace(r'\s+City$', '', regex=True).str.strip(' /')
places = places[places['label'].str.len() > 0].drop_duplicates(['label', 'place'])

adm1 = gpd.read_file(glob.glob(os.path.join(DATA, '**', 'kgz_admin1.geojson'), recursive=True)[0]).to_crs('EPSG:4326')
cols = [c for c in adm1.columns if c.startswith('adm1_name')]
adm1['oblast'] = adm1[cols].bfill(axis=1).iloc[:, 0].fillna(adm1['adm1_pcode'])
places = gpd.sjoin(places, adm1[['oblast', 'geometry']], how='inner', predicate='within')
places = places[~places['oblast'].str.contains('city', case=False)]        # cities have few mountain trips; oblasts only

with rasterio.open(glob.glob(os.path.join(DATA, '*gmted*.tif'))[0]) as src:
    places['elev_m'] = [v[0] for v in src.sample(zip(places.geometry.x, places.geometry.y))]
places = places[places['elev_m'] > -100].copy()
places['band'] = pd.cut(places['elev_m'], [b[0] for b in BANDS] + [BANDS[-1][1]], labels=[b[2] for b in BANDS]).astype(str)


def km_xy(lon, lat, lon0, lat0):
    return (np.asarray(lon) - lon0) * np.cos(np.radians(lat0)) * 111.32, (np.asarray(lat) - lat0) * 110.57


def nearest_hospitals(lon, lat, k=K_NEAR):
    dx, dy = km_xy(H['lon'].values, H['lat'].values, lon, lat)
    d = np.hypot(dx, dy)
    idx = np.argsort(d)[:k]
    return idx, d[idx]


rows = []
for i, r in places.iterrows():
    idx, d = nearest_hospitals(r.geometry.x, r.geometry.y)
    if d[0] >= 2.0:
        rows.append(i)
places = places.loc[rows]
print(f'{len(places)} candidate settlements at least 2 km from a hospital')

rng = np.random.default_rng(SEED)
order = []
for (_, _), g in places.groupby(['oblast', 'band']):
    order.append(list(rng.permutation(g.index.values)))
# round 1: up to PER_STRATUM per stratum; later rounds: remainder in random order
first = [i for lst in order for i in lst[:PER_STRATUM]]
rest = [i for lst in order for i in lst[PER_STRATUM:]]
rng.shuffle(first); rng.shuffle(rest)
queue = first + rest
print(f'strata: {len(order)}; first-round candidates: {len(first)}')


def get(url, tries=3):
    for t in range(tries):
        try:
            r = requests.get(url, headers=HEADERS, timeout=60)
            if r.status_code == 200:
                return r.json()
            if r.status_code == 429:
                time.sleep(10)
        except requests.RequestException:
            pass
        time.sleep(2 + 3 * t)
    return None


results = []
for i in queue:
    if len(results) >= N_TOTAL:
        break
    r = places.loc[i]
    lon, lat = r.geometry.x, r.geometry.y
    idx, d = nearest_hospitals(lon, lat)
    coords = [f'{lon:.5f},{lat:.5f}'] + [f'{H.at[j, "lon"]:.5f},{H.at[j, "lat"]:.5f}' for j in idx]
    dest = ';'.join(str(n) for n in range(1, len(coords)))
    t = get(f'{OSRM}/table/v1/driving/{";".join(coords)}?sources=0&destinations={dest}&annotations=duration')
    time.sleep(1.1)
    if not t or t.get('code') != 'Ok':
        continue
    dur = [x if x is not None else np.inf for x in t['durations'][0]]
    if not np.isfinite(min(dur)):
        continue
    j = int(np.argmin(dur)); h = int(idx[j])
    rt = get(f'{OSRM}/route/v1/driving/{coords[0]};{coords[1 + j]}?overview=false')
    time.sleep(1.1)
    if not rt or rt.get('code') != 'Ok':
        continue
    rr = rt['routes'][0]
    results.append({'id': len(results) + 1, 'settlement': r['label'], 'oblast': r['oblast'], 'elev_m': round(float(r['elev_m'])),
                    'band': r['band'], 'hospital': H.at[h, 'name'] or '(unnamed hospital)', 'hospital_level': H.at[h, 'level'],
                    'from_lon': round(lon, 5), 'from_lat': round(lat, 5), 'to_lon': H.at[h, 'lon'], 'to_lat': H.at[h, 'lat'],
                    'straight_km': round(float(np.hypot(*km_xy(H.at[h, 'lon'], H.at[h, 'lat'], lon, lat))), 2),
                    'osrm_km': round(rr['distance'] / 1000, 2), 'osrm_min': round(rr['duration'] / 60, 2)})
    if len(results) % 10 == 0:
        print(len(results), 'trips done', flush=True)

out = pd.DataFrame(results)
path = os.path.join(DATA, 'validation_routes_100.csv')
out.to_csv(path, index=False)
print(f'wrote {len(out)} trips to {path}')
print(out.groupby(['oblast', 'band']).size().unstack(fill_value=0))
