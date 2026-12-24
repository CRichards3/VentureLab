import json,sys
from shapely.geometry import shape,mapping,box
from shapely.ops import transform,unary_union
from pyproj import Transformer
D=sys.argv[1]; out=sys.argv[2]
L=lambda n:json.load(open(f'{D}/{n}.geojson'))['features']
# Albers equal-area so that "4% of the land" is visually true on the map
crs='+proj=aea +lat_1=50 +lat_2=70 +lat_0=60 +lon_0=-96 +datum=WGS84 +units=km'
T=Transformer.from_crs('EPSG:4326',crs,always_xy=True).transform
P=lambda g:transform(T,g).buffer(0)
c={f['properties']['ADM0_A3']:shape(f['geometry']) for f in L('ne_50m_admin_0_countries')}
can=P(c['CAN']); usa=P(c['USA'].intersection(box(-172,15,-50,72)))
lakes=[P(shape(f['geometry'])) for f in L('ne_50m_lakes') if f['properties'].get('scalerank',9)<=2 and shape(f['geometry']).centroid.x<-55 and shape(f['geometry']).centroid.y>40]
lk=unary_union(lakes)
lower=P(c['USA'].intersection(box(-130,24,-60,49.5)))
# the southern border: Canadian land within 100 km of the contiguous US (land or shared lake boundary)
# distance to the contiguous-US polygon, whose edge follows the boundary through the Great Lakes
south=can.buffer(6).boundary.intersection(lower.buffer(6))
print('border km',south.length)
near=lower.buffer(100); band=near.intersection(can)
print('band share of area incl. lakes',band.area/can.area,'land only',band.difference(lk).area/can.difference(lk).area)
prov=[P(shape(f['geometry'])) for f in L('ne_50m_admin_1_states_provinces_lakes') if f['properties']['adm0_a3']=='CAN']
cities=[];
for f in L('ne_10m_populated_places_simple'):
    p=f['properties']
    if p['adm0_a3']!='CAN' or not p['pop_max'] or p['pop_max']<4000: continue
    pt=transform(T,shape(f['geometry'])); cities.append([p['name'],round(pt.x),round(pt.y),int(p['pop_max']),bool(near.contains(pt))])
cities.sort(key=lambda r:-r[3]); print(len(cities),sum(r[3] for r in cities)/1e6,sum(r[3] for r in cities if r[4])/sum(r[3] for r in cities)); print(cities[:14])
def rings(g,tol,mina):
    g=g.simplify(tol); ps=g.geoms if hasattr(g,'geoms') else [g]
    return [[[round(x),round(y)] for x,y in r.coords] for p in ps if p.geom_type=='Polygon' and p.area>mina for r in [p.exterior,*[i for i in p.interiors]]]
line=lambda g:[[[round(x),round(y)] for x,y in l.coords] for l in (g.geoms if hasattr(g,'geoms') else [g]) if l.geom_type=='LineString']
json.dump(dict(source='Natural Earth 1:50m / 1:10m, public domain',projection=crs,canada=rings(can,3,150),usa=rings(usa.intersection(box(-4500,-3800,4500,3200)),5,600),lakes=rings(lk,3,300),provinces=[r for p in prov for r in rings(p,4,900)],band=rings(band,2,20),border=line(south.simplify(2)),cities=cities),open(out,'w'),separators=(',',':'))
