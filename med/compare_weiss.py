"""Compare the model with the global motorised travel-time map of Weiss et al. (2020).
1) Download the Kyrgyzstan window from the Malaria Atlas Project WCS to data/weiss_kg.tif (command in README below).
2) python compare_weiss.py  -> outputs/weiss_comparison.csv
curl -G "https://data.malariaatlas.org/geoserver/Accessibility/ows" --data-urlencode service=WCS --data-urlencode version=2.0.1 \
  --data-urlencode request=GetCoverage --data-urlencode coverageId=Accessibility__202001_Global_Motorized_Travel_Time_to_Healthcare \
  --data-urlencode format=image/tiff --data-urlencode "subset=Lat(39,44)" --data-urlencode "subset=Long(69,81)" -o data/weiss_kg.tif
Needs outputs/oblast_any_facility_500m.csv and outputs/oblast_tables_500m.csv from the notebook."""
import rasterio, numpy as np, geopandas as gpd, pandas as pd
from rasterio.warp import reproject, Resampling
from rasterio.features import rasterize
w = rasterio.open('data/weiss_kg.tif'); T = w.read(1).astype('float64'); T[T < 0] = np.nan
wp = rasterio.open('data/kgz_pop_2025_CN_100m_R2025A_v1.tif')
pop = np.zeros(T.shape)
reproject(rasterio.band(wp, 1), pop, src_transform=wp.transform, src_crs=wp.crs, dst_transform=w.transform, dst_crs=w.crs,
          resampling=Resampling.sum, src_nodata=wp.nodata, dst_nodata=0)
pop = np.where(pop > 0, pop, 0)
a1 = gpd.read_file('data/kgz_admin_boundaries.geojson/kgz_admin1.geojson').to_crs(4326)
def wmed(t, p):
    o = np.argsort(t); c = np.cumsum(p[o]); return t[o][np.searchsorted(c, c[-1] / 2)]
rows = []
for nm, g in list(zip(a1.adm1_name, a1.geometry)) + [('Kyrgyzstan', None)]:
    if g is None:
        m = np.zeros(T.shape, bool)
        for gg in a1.geometry: m |= rasterize([(gg, 1)], out_shape=T.shape, transform=w.transform, fill=0).astype(bool)
    else:
        m = rasterize([(g, 1)], out_shape=T.shape, transform=w.transform, fill=0).astype(bool)
    ok = m & (pop > 0) & ~np.isnan(T); p = pop[ok]; t = T[ok]; P = p.sum()
    rows.append({'unit': nm, 'weiss_pop': P, 'w<=60': p[t <= 60].sum() / P * 100, 'w<=120': p[t <= 120].sum() / P * 100,
                 'w>120': p[t > 120].sum(), 'w_median': wmed(t, p)})
A = pd.read_csv('outputs/oblast_any_facility_500m.csv').rename(columns={'<=60 %': 'm<=60', '<=120 %': 'm<=120', '>120 people': 'm>120', 'median min': 'm_median'})
H = pd.read_csv('outputs/oblast_tables_500m.csv')[['unit', '<=60 summer %', 'median min summer']]
pd.DataFrame(rows).merge(A, on='unit').merge(H, on='unit').to_csv('outputs/weiss_comparison.csv', index=False)
