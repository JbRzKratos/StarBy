import * as THREE from 'three';

/** Bake pigment wear from rest-pose positions, so it stays continuous across UV seams
 * and follows the cloth during animation. No additional image asset is required. */
export function bakeAcidWash(renderer: THREE.WebGLRenderer, geometry: THREE.BufferGeometry, size: number): HTMLCanvasElement {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const extent = box.getSize(new THREE.Vector3());
  const material = new THREE.ShaderMaterial({
    uniforms: { origin: { value: box.min }, extent: { value: Math.max(extent.x, extent.y, extent.z) } },
    vertexShader: `
      uniform vec3 origin;
      uniform float extent;
      varying vec3 cloth;
      void main() {
        cloth = (position - origin) / extent;
        // CanvasTexture.flipY=false: the first readback row corresponds to v=0.
        gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
      }`,
    fragmentShader: `
      varying vec3 cloth;
      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.17, 0.31, 0.53));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x),
                       mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x),
                       mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
      }
      float fbm(vec3 p) {
        float n = 0.0, a = 0.5;
        for (int i=0; i<5; i++) {
          n += a * noise(p);
          p = p * 2.03 + vec3(11.7, 5.3, 8.1);
          a *= 0.5;
        }
        return n;
      }
      void main() {
        vec3 p = cloth * 46.0;
        vec3 warp = vec3(fbm(p*0.43), fbm(p*0.43+17.0), fbm(p*0.43+39.0));
        float clouds = fbm(p + warp * 4.5);
        float bloom = smoothstep(0.22, 0.80, clouds);
        float grain = noise(cloth*850.0);
        float wear = clamp(0.10 + 0.65*bloom + 0.08*(grain-0.5), 0.0, 1.0);
        gl_FragColor = vec4(vec3(wear), 1.0);
      }`,
    side: THREE.DoubleSide, depthTest: false, depthWrite: false,
  });
  const target = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false });
  const scene = new THREE.Scene();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const previous = renderer.getRenderTarget();
  const clear = renderer.getClearColor(new THREE.Color());
  const alpha = renderer.getClearAlpha();
  const pixels = new Uint8Array(size * size * 4);
  try {
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x666666, 1);
    renderer.clear();
    renderer.render(scene, new THREE.Camera());
    renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels);
  } finally {
    renderer.setRenderTarget(previous);
    renderer.setClearColor(clear, alpha);
    target.dispose();
    material.dispose();
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(size, size);
  image.data.set(pixels);
  ctx.putImageData(image, 0, 0);
  return canvas;
}
