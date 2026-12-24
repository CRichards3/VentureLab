"""Places baked into the build. core = blocks + every street class; ring = main roads only (used for the horizon)."""
RELEASE = "2026-12-16.0"
# id: name, region, centre lon/lat, core half-extent (km, x / y), ring half-extent (km)
PLACES = {
    "san-francisco": dict(name="San Francisco", region="California", lon=-122.4400, lat=37.7680, hx=6.4, hy=6.6, ring=13),
    "paris":         dict(name="Paris", region="France",             lon=2.3440,   lat=48.8600, hx=4.2, hy=5.2, ring=12),
    "barcelona":     dict(name="Barcelona", region="Catalonia",      lon=2.1700,   lat=41.3950, hx=3.9, hy=4.9, ring=12),
    "new-york":      dict(name="New York", region="New York",        lon=-73.9800, lat=40.7300, hx=4.4, hy=5.8, ring=13),
    "amsterdam":     dict(name="Amsterdam", region="Netherlands",    lon=4.8950,   lat=52.3680, hx=3.8, hy=4.8, ring=12),
    "savannah":      dict(name="Savannah", region="Georgia",         lon=-81.0930, lat=32.0650, hx=3.6, hy=4.6, ring=12),
}
