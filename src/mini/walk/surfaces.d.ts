import type { Material, Texture, BufferGeometry } from 'three';
export function masonry<M extends Material>(material: M, options?: { brick?: boolean }): M;
export function worldTexture<M extends Material>(material: M, size: number): M;
export function windowTexture(): Texture;
export function leafTexture(): Texture;
export function crown(count: number): BufferGeometry;
