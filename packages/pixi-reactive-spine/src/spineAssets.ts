import { AtlasAttachmentLoader, SkeletonBinary, SkeletonData, SkeletonJson, TextureAtlas } from '@esotericsoftware/spine-core';
import { Assets } from 'pixi.js';

/** Reads the current Pixi cache entry, falling back to an asset supplied through the canvas context. */
export function resolveSpineAsset(alias: string | undefined, resources: Record<string, unknown>) {
  if (alias === undefined) return undefined;
  return Assets.cache.has(alias) ? Assets.get<unknown>(alias) : resources[alias];
}

/** Parses the actual loaded assets so replacing an alias cannot reuse Spine's old alias-keyed parse. */
export function readSpineData(asset: unknown, atlas: unknown, scale: number, allowMissingRegions: boolean) {
  if (asset instanceof SkeletonData) return asset;
  if (!(atlas instanceof TextureAtlas) || !asset || typeof asset !== 'object') return undefined;

  const loader = new AtlasAttachmentLoader(atlas, allowMissingRegions);
  if (asset instanceof Uint8Array) {
    const parser = new SkeletonBinary(loader);
    parser.scale = scale;
    return parser.readSkeletonData(asset);
  }
  const parser = new SkeletonJson(loader);
  parser.scale = scale;
  return parser.readSkeletonData(asset);
}
