import * as THREE from 'three';

const loader = new THREE.TextureLoader();

export async function loadMapTexture(url: string): Promise<THREE.Texture> {
  const texture = await loader.loadAsync(url);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Dibujo apoyado en el borde inferior de la casilla (x, y) del mapa de 100 x 100. */
export function createSprite(texture: THREE.Texture, x: number, y: number, size: number): THREE.Sprite {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, alphaTest: 0.05 }));
  sprite.center.set(0.5, 0);
  sprite.position.set(x - 50 + 0.5, 0, y - 50 + 1);
  sprite.scale.set(size, size, 1);
  return sprite;
}
