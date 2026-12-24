/** The one place that knows where map tiles come from. Swap it by setting environment variables; nothing else changes.
 *
 *  Overture says its public PMTiles are for inspection, not production, and deletes each release after about 60 days.
 *  That suits an owner making prints to order with the extract saved beside each order. It does not suit a public tool.
 *  For that, host your own extract with the same layers and point HACHURE_TILES at it. */
export interface TileSource {
  /** vector archives; {release} and {theme} are filled in. http(s) or file URL */ tiles: string;
  /** set to skip looking up the newest release */ release?: string;
  /** S3-style listing of releases */ list?: string;
  /** elevation as terrarium PNG tiles */ dem: string;
}
export const OVERTURE: TileSource = {
  tiles: 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/{release}/{theme}.pmtiles',
  list: 'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/?list-type=2&delimiter=/&prefix=tiles/',
  dem: 'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png',
};
export function sourceFromEnv(env: Record<string, string | undefined> = process.env): TileSource {
  const tiles = env.HACHURE_TILES; return { tiles: tiles ?? OVERTURE.tiles, release: env.HACHURE_RELEASE ?? (tiles ? 'own' : undefined), list: tiles ? undefined : OVERTURE.list, dem: env.HACHURE_DEM ?? OVERTURE.dem };
}
export const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
