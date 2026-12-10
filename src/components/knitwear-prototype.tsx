import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DecalGeometry } from "three/addons/geometries/DecalGeometry.js";
import {
  hex,
  isDecorationWithinSweaterOutline,
  pixels,
  type Decoration,
  type Design,
  type Motif,
  type Yarn,
} from "@/lib/sweater";

type PixelMotif = Exclude<Motif, "text">;
type PrototypeProps = { baseColor: Yarn; motif: PixelMotif; motifColor: Yarn };
type SceneMaterials = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  baseMaterials: THREE.MeshStandardMaterial[];
  bodyMaterial: THREE.MeshStandardMaterial;
  bodyTexture: THREE.CanvasTexture;
  bodyBump: THREE.CanvasTexture;
  cleanup: () => void;
};

const BODY_BOUNDS = { minX: -1.72, maxX: 1.72, minY: -2.25, maxY: 2.25 };

function applyPlanarUV(geometry: THREE.BufferGeometry) {
  const positions = geometry.getAttribute("position");
  const uv = new Float32Array(positions.count * 2);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    uv[i * 2] = (x - BODY_BOUNDS.minX) / (BODY_BOUNDS.maxX - BODY_BOUNDS.minX);
    uv[i * 2 + 1] = (y - BODY_BOUNDS.minY) / (BODY_BOUNDS.maxY - BODY_BOUNDS.minY);
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

function knitStitch(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scaleX = 1,
  scaleY = 1,
  relief = false,
) {
  context.save();
  context.translate(x, y);
  context.scale(scaleX, scaleY);
  context.lineCap = "round";
  context.lineJoin = "round";

  context.beginPath();
  context.moveTo(-4.7, -3.4);
  context.quadraticCurveTo(-4.1, 0.5, 0, 4.5);
  context.quadraticCurveTo(4.1, 0.5, 4.7, -3.4);
  context.strokeStyle = relief ? "rgba(25, 22, 18, .34)" : "rgba(49, 39, 27, .23)";
  context.lineWidth = 3.5;
  context.stroke();

  context.beginPath();
  context.moveTo(-4.6, -4.1);
  context.quadraticCurveTo(-3.9, -0.1, 0, 3.5);
  context.quadraticCurveTo(3.9, -0.1, 4.6, -4.1);
  context.strokeStyle = relief ? "rgba(246, 244, 238, .6)" : "rgba(255, 252, 245, .67)";
  context.lineWidth = 1.35;
  context.stroke();
  context.restore();
}

function drawStitchField(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  relief = false,
) {
  for (let row = -1; row < height / 12 + 1; row++) {
    const offset = row % 2 ? 0 : 6;
    for (let column = -1; column < width / 12 + 1; column++) {
      knitStitch(context, column * 12 + offset, row * 12 + 6, 1, 1, relief);
    }
  }
}

function drawCables(context: CanvasRenderingContext2D, height: number, relief = false) {
  const centers = [76, 166, 256, 346, 436];
  for (const center of centers) {
    for (let start = -100; start < height + 100; start += 176) {
      for (const direction of [-1, 1]) {
        const path = new Path2D();
        path.moveTo(center + direction * 11, start);
        path.bezierCurveTo(
          center + direction * 13,
          start + 35,
          center - direction * 13,
          start + 53,
          center - direction * 11,
          start + 88,
        );
        path.bezierCurveTo(
          center - direction * 9,
          start + 123,
          center + direction * 9,
          start + 141,
          center + direction * 11,
          start + 176,
        );
        context.strokeStyle = relief ? "rgba(25, 22, 18, .30)" : "rgba(67, 53, 35, .22)";
        context.lineWidth = 15;
        context.lineCap = "round";
        context.stroke(path);
        context.strokeStyle = relief ? "rgba(250, 248, 242, .52)" : "rgba(255, 252, 245, .75)";
        context.lineWidth = 7;
        context.stroke(path);
        context.strokeStyle = relief ? "rgba(255, 255, 255, .48)" : "rgba(255, 255, 255, .9)";
        context.lineWidth = 1.5;
        context.stroke(path);
      }
    }
  }
}

function drawJacquard(
  context: CanvasRenderingContext2D,
  motif: PixelMotif,
  color: string,
  relief = false,
) {
  const matrix = pixels[motif];
  const cellWidth = 13;
  const cellHeight = 13;
  const width = Math.max(...matrix.map((row) => row.length)) * cellWidth;
  const xStart = (512 - width) / 2 + cellWidth / 2;
  const yStart = 278;
  for (let row = 0; row < matrix.length; row++) {
    const patternRow = matrix[row] ?? "";
    for (let column = 0; column < patternRow.length; column++) {
      if (patternRow[column] !== "1") continue;
      const x = xStart + column * cellWidth;
      const y = yStart + row * cellHeight;
      context.beginPath();
      context.moveTo(x - 4.5, y - 3.5);
      context.quadraticCurveTo(x - 4, y + 1, x, y + 4.2);
      context.quadraticCurveTo(x + 4, y + 1, x + 4.5, y - 3.5);
      context.strokeStyle = relief ? "rgba(26, 22, 18, .42)" : color;
      context.lineWidth = 4;
      context.lineCap = "round";
      context.stroke();
      context.beginPath();
      context.moveTo(x - 4.3, y - 4);
      context.quadraticCurveTo(x, y + 1.8, x + 4.3, y - 4);
      context.strokeStyle = relief ? "rgba(255, 255, 255, .65)" : "rgba(255, 255, 255, .43)";
      context.lineWidth = 1.35;
      context.stroke();
    }
  }
}

function paintBodyTextures(
  colorCanvas: HTMLCanvasElement,
  bumpCanvas: HTMLCanvasElement,
  baseColor: string,
  motif: PixelMotif,
  motifColor: string,
) {
  const colorContext = colorCanvas.getContext("2d");
  const bumpContext = bumpCanvas.getContext("2d");
  if (!colorContext || !bumpContext) throw new Error("Could not create the knit texture canvases.");

  colorContext.clearRect(0, 0, colorCanvas.width, colorCanvas.height);
  colorContext.fillStyle = baseColor;
  colorContext.fillRect(0, 0, colorCanvas.width, colorCanvas.height);
  drawStitchField(colorContext, colorCanvas.width, colorCanvas.height);
  drawCables(colorContext, colorCanvas.height);
  drawJacquard(colorContext, motif, motifColor);

  bumpContext.clearRect(0, 0, bumpCanvas.width, bumpCanvas.height);
  bumpContext.fillStyle = "#808080";
  bumpContext.fillRect(0, 0, bumpCanvas.width, bumpCanvas.height);
  drawStitchField(bumpContext, bumpCanvas.width, bumpCanvas.height, true);
  drawCables(bumpContext, bumpCanvas.height, true);
  drawJacquard(bumpContext, motif, "#ffffff", true);
}

function makeBodyTextures(baseColor: string, motif: PixelMotif, motifColor: string) {
  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  colorCanvas.width = bumpCanvas.width = 512;
  colorCanvas.height = bumpCanvas.height = 768;
  paintBodyTextures(colorCanvas, bumpCanvas, baseColor, motif, motifColor);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.anisotropy = 8;
  return { map, bump };
}

function makeKnitTile(ribbed = false) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create the wool texture.");
  context.fillStyle = "#f2eee5";
  context.fillRect(0, 0, 256, 256);
  if (ribbed) {
    for (let x = 0; x < 256; x += 9) {
      context.fillStyle = "rgba(45, 37, 27, .28)";
      context.fillRect(x, 0, 2, 256);
      context.fillStyle = "rgba(255, 255, 255, .9)";
      context.fillRect(x + 2, 0, 2, 256);
      for (let y = 0; y < 256; y += 12) knitStitch(context, x + 5.5, y + 6, 0.35, 0.75);
    }
  } else {
    drawStitchField(context, 256, 256);
    for (const center of [70, 190]) {
      for (const phase of [0, Math.PI]) {
        const path = new Path2D();
        for (let y = 0; y <= 256; y += 8) {
          const x = center + Math.sin((y / 256) * Math.PI * 2 + phase) * 11;
          if (y === 0) path.moveTo(x, y);
          else path.lineTo(x, y);
        }
        context.strokeStyle = "rgba(49, 39, 27, .29)";
        context.lineWidth = 12;
        context.lineCap = "round";
        context.stroke(path);
        context.strokeStyle = "rgba(255, 252, 245, .83)";
        context.lineWidth = 5;
        context.stroke(path);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(ribbed ? 1 : 3.5, 6);
  texture.anisotropy = 8;
  return texture;
}

function makeBodyShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-1.42, -2.05);
  shape.lineTo(1.42, -2.05);
  shape.quadraticCurveTo(1.56, -2.03, 1.55, -1.82);
  shape.quadraticCurveTo(1.48, -0.5, 1.52, 0.98);
  shape.quadraticCurveTo(1.52, 1.48, 1.08, 1.74);
  shape.lineTo(0.49, 1.95);
  shape.quadraticCurveTo(0.34, 1.99, 0.28, 1.78);
  shape.quadraticCurveTo(0, 1.48, -0.28, 1.78);
  shape.quadraticCurveTo(-0.34, 1.99, -0.49, 1.95);
  shape.lineTo(-1.08, 1.74);
  shape.quadraticCurveTo(-1.52, 1.48, -1.52, 0.98);
  shape.quadraticCurveTo(-1.48, -0.5, -1.55, -1.82);
  shape.quadraticCurveTo(-1.56, -2.03, -1.42, -2.05);
  return shape;
}

function makeTubeGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  start: number,
  end: number,
  radiusAt: (t: number) => number,
  radialSegments = 32,
  tubularSegments = 48,
) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= tubularSegments; row++) {
    const fraction = row / tubularSegments;
    const t = start + (end - start) * fraction;
    const center = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const across = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
    const radius = radiusAt(t);
    for (let segment = 0; segment <= radialSegments; segment++) {
      const angle = (segment / radialSegments) * Math.PI * 2;
      const point = center
        .clone()
        .addScaledVector(across, Math.cos(angle) * radius)
        .add(new THREE.Vector3(0, 0, Math.sin(angle) * radius * 0.72));
      positions.push(point.x, point.y, point.z);
      uvs.push(segment / radialSegments, fraction);
      if (row < tubularSegments && segment < radialSegments) {
        const current = row * (radialSegments + 1) + segment;
        const next = current + radialSegments + 1;
        indices.push(current, current + 1, next, next, current + 1, next + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function addTube(
  group: THREE.Group,
  curve: THREE.Curve<THREE.Vector3>,
  start: number,
  end: number,
  radiusAt: (t: number) => number,
  material: THREE.MeshStandardMaterial,
  radialSegments = 32,
) {
  const mesh = new THREE.Mesh(
    makeTubeGeometry(curve, start, end, radiusAt, radialSegments),
    material,
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function makeSleeveCurve(side: -1 | 1) {
  const points = [
    [-1.2, 1.56, -0.08],
    [-1.58, 1.36, -0.08],
    [-1.86, 0.77, -0.03],
    [-2.08, 0.06, 0.04],
    [-2.14, -0.62, 0.1],
    [-2.14, -1.04, 0.1],
  ].map(([x, y, z]) => new THREE.Vector3((x ?? 0) * side, y ?? 0, z ?? 0));
  return new THREE.CatmullRomCurve3(points);
}

function makeScene(host: HTMLDivElement, initialColor: string): SceneMaterials {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute("aria-label", "Front-facing 3D render of a knitted sweater");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#FFFFFF");
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 60);
  camera.position.set(0, 0.04, 9.1);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight("#fffaf0", "#85796b", 1.25));
  const keyLight = new THREE.DirectionalLight("#fff6e8", 2.35);
  keyLight.position.set(-4.5, 6, 7);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -4;
  keyLight.shadow.camera.right = 4;
  keyLight.shadow.camera.top = 5;
  keyLight.shadow.camera.bottom = -4;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight("#d9e3f0", 0.55);
  fillLight.position.set(4, 1, 5);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight("#fff4df", 0.95);
  rimLight.position.set(0, 4, -4);
  scene.add(rimLight);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2000, 2000),
    new THREE.ShadowMaterial({ opacity: 0.14 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -2.1, 0);
  ground.receiveShadow = true;
  scene.add(ground);

  const knitTile = makeKnitTile();
  const ribTile = makeKnitTile(true);
  const knitMaterial = new THREE.MeshStandardMaterial({
    color: initialColor,
    map: knitTile,
    bumpMap: knitTile,
    bumpScale: 0.055,
    roughness: 0.91,
  });
  const ribMaterial = new THREE.MeshStandardMaterial({
    color: initialColor,
    map: ribTile,
    bumpMap: ribTile,
    bumpScale: 0.045,
    roughness: 0.94,
  });
  const bodyTextures = makeBodyTextures(initialColor, "snowflake", hex("berry"));
  const bodyMaterial = new THREE.MeshStandardMaterial({
    map: bodyTextures.map,
    bumpMap: bodyTextures.bump,
    bumpScale: 0.045,
    roughness: 0.94,
  });

  const garment = new THREE.Group();
  const bodyGeometry = new THREE.ExtrudeGeometry(makeBodyShape(), {
    depth: 0.2,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.055,
    bevelThickness: 0.065,
    curveSegments: 12,
  });
  const bodyPositions = bodyGeometry.getAttribute("position");
  for (let index = 0; index < bodyPositions.count; index++) {
    const x = bodyPositions.getX(index);
    const y = bodyPositions.getY(index);
    const frontBulge = Math.max(0, 1 - (x / 1.55) ** 2) * 0.105;
    const drape = Math.cos((y / 4.1) * Math.PI) * 0.018;
    bodyPositions.setZ(index, bodyPositions.getZ(index) + frontBulge + drape);
  }
  bodyGeometry.computeVertexNormals();
  applyPlanarUV(bodyGeometry);
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.position.z = -0.1;
  body.castShadow = true;
  body.receiveShadow = true;
  garment.add(body);

  for (const side of [-1, 1] as const) {
    const curve = makeSleeveCurve(side);
    addTube(
      garment,
      curve,
      0,
      1,
      (t) => 0.41 - 0.13 * t + 0.025 * Math.sin(t * Math.PI),
      knitMaterial,
    );
    addTube(garment, curve, 0.84, 1, (t) => 0.34 - 0.035 * ((t - 0.84) / 0.16), ribMaterial, 36);
  }

  const hemShape = new THREE.Shape();
  hemShape.moveTo(-1.43, -2.03);
  hemShape.lineTo(1.43, -2.03);
  hemShape.lineTo(1.46, -1.73);
  hemShape.quadraticCurveTo(0, -1.8, -1.46, -1.73);
  hemShape.closePath();
  const hemGeometry = new THREE.ExtrudeGeometry(hemShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    curveSegments: 8,
  });
  applyPlanarUV(hemGeometry);
  const hem = new THREE.Mesh(hemGeometry, ribMaterial);
  hem.position.z = 0.12;
  hem.castShadow = true;
  hem.receiveShadow = true;
  garment.add(hem);

  const neckOpening = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 48),
    new THREE.MeshStandardMaterial({ color: "#7c7468", roughness: 1 }),
  );
  neckOpening.scale.set(1.35, 0.42, 1);
  neckOpening.position.set(0, 1.83, 0.105);
  garment.add(neckOpening);

  const collarPoints = Array.from({ length: 64 }, (_, index) => {
    const angle = (index / 64) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angle) * 0.46, 1.8 + Math.sin(angle) * 0.2, 0.12);
  });
  const collarCurve = new THREE.CatmullRomCurve3(collarPoints, true);
  const collar = new THREE.Mesh(
    new THREE.TubeGeometry(collarCurve, 96, 0.085, 16, true),
    ribMaterial,
  );
  collar.castShadow = true;
  collar.receiveShadow = true;
  garment.add(collar);

  garment.position.y = 0.03;
  scene.add(garment);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.rotateSpeed = 0.65;
  controls.minDistance = 5.5;
  controls.maxDistance = 15;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI - 0.25;

  const resize = () => {
    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    camera.aspect = width / height;
    const distanceToFitWidth =
      5.65 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    camera.position.z = Math.max(9.1, distanceToFitWidth);
    camera.updateProjectionMatrix();
    controls.update();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });

  const cleanup = () => {
    observer.disconnect();
    renderer.setAnimationLoop(null);
    controls.dispose();
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) object.geometry.dispose();
    });
    knitMaterial.dispose();
    ribMaterial.dispose();
    bodyMaterial.dispose();
    bodyTextures.map.dispose();
    bodyTextures.bump.dispose();
    knitTile.dispose();
    ribTile.dispose();
    (ground.material as THREE.Material).dispose();
    (neckOpening.material as THREE.Material).dispose();
    (collar.material as THREE.Material).dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };

  return {
    renderer,
    scene,
    camera,
    baseMaterials: [knitMaterial, ribMaterial],
    bodyMaterial,
    bodyTexture: bodyTextures.map,
    bodyBump: bodyTextures.bump,
    cleanup,
  };
}

export function KnitwearPrototype({ baseColor, motif, motifColor }: PrototypeProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneMaterials | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let sceneMaterials: SceneMaterials;
    try {
      sceneMaterials = makeScene(host, hex("cream"));
    } catch (sceneError) {
      setError(
        sceneError instanceof Error ? sceneError.message : "The 3D preview could not be started.",
      );
      return;
    }
    sceneRef.current = sceneMaterials;
    return () => {
      sceneMaterials.cleanup();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const current = sceneRef.current;
    if (!current) return;
    paintBodyTextures(
      current.bodyTexture.image as HTMLCanvasElement,
      current.bodyBump.image as HTMLCanvasElement,
      hex(baseColor),
      motif,
      hex(motifColor),
    );
    current.bodyTexture.needsUpdate = true;
    current.bodyBump.needsUpdate = true;
    current.bodyMaterial.needsUpdate = true;
    for (const material of current.baseMaterials) material.color.set(hex(baseColor));
    current.renderer.render(current.scene, current.camera);
  }, [baseColor, motif, motifColor]);

  return (
    <div className="knit-preview-wrap">
      <div className="knit-preview-canvas" ref={hostRef} />
      {error && (
        <p className="knit-preview-error" role="alert">
          3D preview unavailable: {error}
        </p>
      )}
    </div>
  );
}

export type MintTextureMode = "current" | "subtle";
type MintPrototypeProps = {
  baseColor: Yarn;
  textureMode: MintTextureMode;
  design?: Design;
  selectedDecorationId?: string | undefined;
  onSelectDecoration?: (id: string | undefined) => void;
  onDecorationTransform?: (id: string, transform: Pick<Decoration, "x" | "y">) => void;
  fallbackMessage?: string;
};
type CachedDecorationTextures = {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  refCount: number;
};
type DecorationEntry = {
  mesh: THREE.Mesh;
  geomKey: string;
  texKey: string;
};
type MintSceneMaterials = {
  materials: THREE.MeshPhysicalMaterial[];
  normalScaleDefaults: Map<THREE.MeshPhysicalMaterial, THREE.Vector2>;
  modelMeshes: THREE.Mesh[];
  modelBounds: THREE.Box3;
  decorations: THREE.Group;
  decorationEntries: Map<string, DecorationEntry>;
  textureCache: Map<string, CachedDecorationTextures>;
};

const MIN_DECAL_COVERAGE = 0.72;
const MIN_INITIAL_DECAL_COVERAGE = 0.72;

function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function computeWoolSheenColor(yarnHex: string) {
  const base = new THREE.Color(yarnHex);
  // THREE.Color stores linear RGB; compute relative luminance directly.
  const luminance = 0.2126 * base.r + 0.7152 * base.g + 0.0722 * base.b;
  const warmHighlight = new THREE.Color("#fff8eb");
  const coolHighlight = new THREE.Color("#ebe8e0");
  return luminance > 0.5
    ? base.clone().lerp(coolHighlight, 0.35)
    : base.clone().lerp(warmHighlight, 0.45);
}

function createWoolMicroFiberMaps(): {
  bumpMap: THREE.CanvasTexture;
  sheenRoughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const bumpCanvas = document.createElement("canvas");
  const sheenCanvas = document.createElement("canvas");
  const normalCanvas = document.createElement("canvas");
  bumpCanvas.width = sheenCanvas.width = normalCanvas.width = size;
  bumpCanvas.height = sheenCanvas.height = normalCanvas.height = size;
  const bumpContext = bumpCanvas.getContext("2d");
  const sheenContext = sheenCanvas.getContext("2d");
  const normalContext = normalCanvas.getContext("2d");
  if (!bumpContext || !sheenContext || !normalContext) {
    throw new Error("The knitted wool fiber maps could not be created.");
  }

  bumpContext.fillStyle = "rgb(128, 128, 128)";
  bumpContext.fillRect(0, 0, size, size);
  sheenContext.clearRect(0, 0, size, size);
  sheenContext.fillStyle = "rgba(255, 255, 255, 0.92)";
  sheenContext.fillRect(0, 0, size, size);
  normalContext.fillStyle = "rgb(128, 128, 255)";
  normalContext.fillRect(0, 0, size, size);

  const rand = createSeededRandom(20261209);
  const fiberCount = 8500;
  bumpContext.lineCap = "round";
  sheenContext.lineCap = "round";
  normalContext.lineCap = "round";

  for (let i = 0; i < fiberCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const length = 2 + rand() * 14;
    const angle = rand() * Math.PI * 2;
    const bend = (rand() - 0.5) * 6;
    const ex = x + Math.cos(angle) * length;
    const ey = y + Math.sin(angle) * length;
    const cx = (x + ex) / 2 - Math.sin(angle) * bend;
    const cy = (y + ey) / 2 + Math.cos(angle) * bend;
    const shade = Math.round(96 + rand() * 64);
    const width = 0.45 + rand() * 0.85;
    const sheenAlpha = (0.68 + rand() * 0.32).toFixed(3);

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox < -24 || x + ox > size + 24 || y + oy < -24 || y + oy > size + 24) continue;
        bumpContext.beginPath();
        bumpContext.moveTo(x + ox, y + oy);
        bumpContext.quadraticCurveTo(cx + ox, cy + oy, ex + ox, ey + oy);
        bumpContext.strokeStyle = `rgba(${shade}, ${shade}, ${shade}, 0.48)`;
        bumpContext.lineWidth = width;
        bumpContext.stroke();

        sheenContext.beginPath();
        sheenContext.moveTo(x + ox, y + oy);
        sheenContext.quadraticCurveTo(cx + ox, cy + oy, ex + ox, ey + oy);
        sheenContext.strokeStyle = `rgba(255, 255, 255, ${sheenAlpha})`;
        sheenContext.lineWidth = width * 1.25;
        sheenContext.stroke();

        const nx = Math.cos(angle) * 0.5 + 0.5;
        const ny = Math.sin(angle) * 0.5 + 0.5;
        normalContext.beginPath();
        normalContext.moveTo(x + ox, y + oy);
        normalContext.quadraticCurveTo(cx + ox, cy + oy, ex + ox, ey + oy);
        normalContext.strokeStyle = `rgba(${Math.round(nx * 255)}, ${Math.round(ny * 255)}, 255, 0.35)`;
        normalContext.lineWidth = width * 0.7;
        normalContext.stroke();
      }
    }
  }

  const baseBumpMap = new THREE.CanvasTexture(bumpCanvas);
  baseBumpMap.colorSpace = THREE.NoColorSpace;
  baseBumpMap.wrapS = baseBumpMap.wrapT = THREE.RepeatWrapping;
  baseBumpMap.repeat.set(20, 20);
  baseBumpMap.anisotropy = 16;
  baseBumpMap.needsUpdate = true;

  const sheenRoughnessMap = new THREE.CanvasTexture(sheenCanvas);
  sheenRoughnessMap.colorSpace = THREE.NoColorSpace;
  sheenRoughnessMap.wrapS = sheenRoughnessMap.wrapT = THREE.RepeatWrapping;
  sheenRoughnessMap.repeat.set(18, 18);
  sheenRoughnessMap.anisotropy = 16;
  sheenRoughnessMap.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(20, 20);
  normalMap.anisotropy = 16;
  normalMap.needsUpdate = true;

  return { bumpMap: baseBumpMap, sheenRoughnessMap, normalMap };
}

function readTexturePixels(texture: THREE.Texture, width: number, height: number) {
  const image = texture.image as (CanvasImageSource & { width: number; height: number }) | null;
  if (!image || !image.width || !image.height) return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(image, 0, 0, width, height);
  return { canvas, context, imageData: context.getImageData(0, 0, width, height) };
}

function enhanceGlbWoolMaps(
  colorTexture: THREE.Texture,
  normalTexture: THREE.Texture | null,
  ormTexture: THREE.Texture | null,
  anisotropy: number,
): {
  aoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  disposableTextures: THREE.Texture[];
} {
  const image = colorTexture.image as
    (CanvasImageSource & { width: number; height: number }) | null;
  if (!image || !image.width || !image.height) {
    throw new Error("The sweater colour texture is unavailable.");
  }

  const width = image.width;
  const height = image.height;
  const colorTarget = readTexturePixels(colorTexture, width, height);
  if (!colorTarget) throw new Error("The knitted stitch detail could not be prepared.");

  const normalData = normalTexture
    ? readTexturePixels(normalTexture, width, height)?.imageData.data
    : null;
  const ormData = ormTexture ? readTexturePixels(ormTexture, width, height)?.imageData.data : null;

  const colorData = colorTarget.imageData.data;
  const lumBuffer = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    lumBuffer[i] =
      ((colorData[o] ?? 0) * 0.299 +
        (colorData[o + 1] ?? 0) * 0.587 +
        (colorData[o + 2] ?? 0) * 0.114) /
      255;
  }

  const aoCanvas = document.createElement("canvas");
  aoCanvas.width = width;
  aoCanvas.height = height;
  const aoContext = aoCanvas.getContext("2d");
  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = width;
  roughCanvas.height = height;
  const roughContext = roughCanvas.getContext("2d");
  if (!aoContext || !roughContext) {
    throw new Error("Could not create wool occlusion and roughness maps.");
  }

  const aoImage = aoContext.createImageData(width, height);
  const roughImage = roughContext.createImageData(width, height);
  const aoData = aoImage.data;
  const roughData = roughImage.data;

  for (let y = 0; y < height; y++) {
    const yPrev = y > 0 ? y - 1 : 0;
    const yNext = y < height - 1 ? y + 1 : height - 1;
    const rowOffset = y * width;
    for (let x = 0; x < width; x++) {
      const xPrev = x > 0 ? x - 1 : 0;
      const xNext = x < width - 1 ? x + 1 : width - 1;
      const idx = rowOffset + x;
      const o = idx * 4;

      // Compare each pixel's luminance with its 3x3 neighborhood to isolate individual knit valleys.
      const centerLum = lumBuffer[idx] ?? 0.85;
      const localMean =
        ((lumBuffer[yPrev * width + xPrev] ?? centerLum) +
          (lumBuffer[yPrev * width + x] ?? centerLum) +
          (lumBuffer[yPrev * width + xNext] ?? centerLum) +
          (lumBuffer[rowOffset + xPrev] ?? centerLum) +
          centerLum +
          (lumBuffer[rowOffset + xNext] ?? centerLum) +
          (lumBuffer[yNext * width + xPrev] ?? centerLum) +
          (lumBuffer[yNext * width + x] ?? centerLum) +
          (lumBuffer[yNext * width + xNext] ?? centerLum)) /
        9;
      const cavity = THREE.MathUtils.clamp((localMean - centerLum) * 7.5, -0.35, 0.45);

      let normalSlope = 0;
      if (normalData) {
        const nx = ((normalData[o] ?? 128) / 255) * 2 - 1;
        const ny = ((normalData[o + 1] ?? 128) / 255) * 2 - 1;
        normalSlope = Math.min(1, Math.hypot(nx, ny));
      }

      // Deterministic high-frequency spun-yarn fiber grain.
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const grain = (hash - Math.floor(hash) - 0.5) * 0.065;

      // Subtle valley deepening and yarn-crown lift while keeping dyed wool bright and true.
      const shadeFactor = 1.035 - Math.max(0, cavity) * 0.36 + Math.max(0, -cavity) * 0.08 + grain;
      colorData[o] = THREE.MathUtils.clamp(Math.round((colorData[o] ?? 0) * shadeFactor), 0, 255);
      colorData[o + 1] = THREE.MathUtils.clamp(
        Math.round((colorData[o + 1] ?? 0) * shadeFactor),
        0,
        255,
      );
      colorData[o + 2] = THREE.MathUtils.clamp(
        Math.round((colorData[o + 2] ?? 0) * shadeFactor),
        0,
        255,
      );

      // R channel carries baked fold AO (from ORM) combined with stitch-valley cavity AO.
      const macroAo = ormData ? (ormData[o] ?? 255) / 255 : 1;
      const stitchAo = THREE.MathUtils.clamp(
        macroAo * (1 - Math.max(0, cavity) * 0.72 - normalSlope * 0.14),
        0.4,
        1,
      );
      const aoByte = Math.round(stitchAo * 255);
      aoData[o] = aoByte;
      aoData[o + 1] = aoByte;
      aoData[o + 2] = aoByte;
      aoData[o + 3] = 255;

      // G channel carries wool roughness: softer/duller in valleys, slightly less matte on yarn crowns.
      const baseRough = ormData ? (ormData[o + 1] ?? 242) / 255 : 0.95;
      const woolRough = THREE.MathUtils.clamp(
        baseRough + Math.max(0, cavity) * 0.08 - Math.max(0, -cavity) * 0.04 + grain * 0.35,
        0.86,
        1,
      );
      const roughByte = Math.round(woolRough * 255);
      roughData[o] = roughByte;
      roughData[o + 1] = roughByte;
      roughData[o + 2] = 0;
      roughData[o + 3] = 255;
    }
  }

  colorTarget.context.putImageData(colorTarget.imageData, 0, 0);
  colorTexture.image = colorTarget.canvas;
  colorTexture.colorSpace = THREE.SRGBColorSpace;
  colorTexture.anisotropy = anisotropy;
  colorTexture.needsUpdate = true;

  aoContext.putImageData(aoImage, 0, 0);
  const aoMap = new THREE.CanvasTexture(aoCanvas);
  aoMap.colorSpace = THREE.NoColorSpace;
  aoMap.flipY = colorTexture.flipY;
  aoMap.anisotropy = anisotropy;
  aoMap.needsUpdate = true;

  roughContext.putImageData(roughImage, 0, 0);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.flipY = colorTexture.flipY;
  roughnessMap.anisotropy = anisotropy;
  roughnessMap.needsUpdate = true;

  return { aoMap, roughnessMap, disposableTextures: [aoMap, roughnessMap] };
}

function createContactShadowTexture() {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create studio shadow texture.");

  context.clearRect(0, 0, size, size);
  const drawSoftEllipse = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    alpha: number,
    falloff = 1,
  ) => {
    context.save();
    context.translate(cx, cy);
    context.scale(1, ry / rx);
    const gradient = context.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
    gradient.addColorStop(0, `rgba(14, 12, 10, ${alpha})`);
    gradient.addColorStop(0.3, `rgba(14, 12, 10, ${alpha * 0.6})`);
    gradient.addColorStop(0.65, `rgba(14, 12, 10, ${alpha * 0.25})`);
    gradient.addColorStop(1, "rgba(14, 12, 10, 0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(0, 0, rx, 0, Math.PI * 2);
    context.fill();
    context.restore();
  };

  drawSoftEllipse(512, 512, 460, 260, 0.09);
  drawSoftEllipse(512, 512, 320, 180, 0.13);
  drawSoftEllipse(512, 512, 200, 110, 0.19);
  drawSoftEllipse(512, 512, 110, 60, 0.26);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}

function disposeModel(root: THREE.Object3D) {
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const meshMaterials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of meshMaterials) {
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) textures.add(value);
      }
    }
  });

  for (const texture of textures) texture.dispose();
  for (const material of materials) material.dispose();
}

function shadeColor(value: string, amount: number) {
  const channels = value.match(/[a-f\d]{2}/gi)?.map((channel) => Number.parseInt(channel, 16));
  if (!channels || channels.length !== 3) throw new Error(`Invalid motif colour: ${value}`);
  const adjusted = channels.map((channel) =>
    Math.round(amount < 0 ? channel * (1 + amount) : channel + (255 - channel) * amount),
  );
  return `#${adjusted.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

function drawKnitCell(
  colorContext: CanvasRenderingContext2D,
  bumpContext: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
) {
  const dark = shadeColor(color, -0.22);
  const light = shadeColor(color, 0.24);
  colorContext.fillStyle = color;
  colorContext.fillRect(x, y, width, height);
  bumpContext.fillStyle = "rgb(135,135,135)";
  bumpContext.fillRect(x, y, width, height);

  colorContext.lineCap = "round";
  colorContext.lineJoin = "round";
  colorContext.beginPath();
  colorContext.moveTo(x + width * 0.12, y + height * 0.14);
  colorContext.quadraticCurveTo(
    x + width * 0.18,
    y + height * 0.48,
    x + width * 0.5,
    y + height * 0.84,
  );
  colorContext.quadraticCurveTo(
    x + width * 0.82,
    y + height * 0.48,
    x + width * 0.88,
    y + height * 0.14,
  );
  colorContext.strokeStyle = dark;
  colorContext.lineWidth = Math.max(1.5, width * 0.22);
  colorContext.stroke();
  colorContext.beginPath();
  colorContext.moveTo(x + width * 0.13, y + height * 0.1);
  colorContext.quadraticCurveTo(
    x + width * 0.2,
    y + height * 0.46,
    x + width * 0.5,
    y + height * 0.8,
  );
  colorContext.quadraticCurveTo(
    x + width * 0.8,
    y + height * 0.46,
    x + width * 0.87,
    y + height * 0.1,
  );
  colorContext.strokeStyle = color;
  colorContext.lineWidth = Math.max(1.25, width * 0.14);
  colorContext.stroke();
  colorContext.beginPath();
  colorContext.moveTo(x + width * 0.17, y + height * 0.12);
  colorContext.quadraticCurveTo(
    x + width * 0.24,
    y + height * 0.44,
    x + width * 0.48,
    y + height * 0.7,
  );
  colorContext.strokeStyle = light;
  colorContext.lineWidth = Math.max(1, width * 0.07);
  colorContext.stroke();

  bumpContext.lineCap = "round";
  bumpContext.lineJoin = "round";
  bumpContext.beginPath();
  bumpContext.moveTo(x + width * 0.12, y + height * 0.14);
  bumpContext.quadraticCurveTo(
    x + width * 0.18,
    y + height * 0.48,
    x + width * 0.5,
    y + height * 0.84,
  );
  bumpContext.quadraticCurveTo(
    x + width * 0.82,
    y + height * 0.48,
    x + width * 0.88,
    y + height * 0.14,
  );
  bumpContext.strokeStyle = "rgb(119,119,119)";
  bumpContext.lineWidth = Math.max(1.5, width * 0.22);
  bumpContext.stroke();
  bumpContext.beginPath();
  bumpContext.moveTo(x + width * 0.17, y + height * 0.12);
  bumpContext.quadraticCurveTo(
    x + width * 0.24,
    y + height * 0.44,
    x + width * 0.48,
    y + height * 0.7,
  );
  bumpContext.strokeStyle = "rgb(158,158,158)";
  bumpContext.lineWidth = Math.max(1, width * 0.07);
  bumpContext.stroke();
}

function decorationTextures(
  decoration: Decoration,
  selected: boolean,
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const canvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  canvas.width = bumpCanvas.width = 512;
  canvas.height = bumpCanvas.height = 512;
  const context = canvas.getContext("2d");
  const bumpContext = bumpCanvas.getContext("2d");
  if (!context || !bumpContext) throw new Error("Could not create a sweater decoration texture.");

  const color = hex(decoration.color);
  bumpContext.fillStyle = "rgb(128,128,128)";
  bumpContext.fillRect(0, 0, bumpCanvas.width, bumpCanvas.height);
  if (decoration.kind === "text") {
    const phrase = decoration.text ?? "HO HO HO";
    let fontSize = 220;
    context.font = `800 ${fontSize}px Manrope, sans-serif`;
    bumpContext.font = context.font;
    const measuredWidth = context.measureText(phrase).width;
    if (measuredWidth > 448) fontSize *= 448 / measuredWidth;
    context.font = bumpContext.font = `800 ${fontSize}px Manrope, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    bumpContext.textAlign = "center";
    bumpContext.textBaseline = "middle";
    context.lineJoin = "round";
    if (selected) {
      context.lineWidth = 18;
      context.strokeStyle = "#00A0E1";
      context.strokeText(phrase, 256, 256, 444);
    }
    context.lineWidth = 6;
    context.strokeStyle = shadeColor(color, -0.22);
    context.strokeText(phrase, 256, 256, 444);
    context.fillStyle = color;
    context.fillText(phrase, 256, 256, 444);
    bumpContext.lineJoin = "round";
    bumpContext.lineWidth = 6;
    bumpContext.strokeStyle = "rgb(174,174,174)";
    bumpContext.strokeText(phrase, 256, 256, 464);
    bumpContext.fillStyle = "rgb(185,185,185)";
    bumpContext.fillText(phrase, 256, 256, 464);
  } else {
    const matrix = pixels[decoration.kind];
    const columns = matrix[0]?.length ?? 1;
    const rows = matrix.length;
    const unit = 448 / Math.max(columns, rows);
    const left = (canvas.width - columns * unit) / 2;
    const top = (canvas.height - rows * unit) / 2;
    if (selected) {
      matrix.forEach((row, y) => {
        [...row].forEach((value, x) => {
          if (value === "1") {
            context.fillStyle = "#00A0E1";
            context.fillRect(left + x * unit - 5, top + y * unit - 5, unit + 10, unit + 10);
          }
        });
      });
      context.globalCompositeOperation = "destination-out";
      matrix.forEach((row, y) => {
        [...row].forEach((value, x) => {
          if (value === "1") context.fillRect(left + x * unit, top + y * unit, unit, unit);
        });
      });
      context.globalCompositeOperation = "source-over";
    }
    matrix.forEach((row, y) => {
      [...row].forEach((value, x) => {
        if (value === "1") {
          drawKnitCell(context, bumpContext, left + x * unit, top + y * unit, unit, unit, color);
        }
      });
    });
  }

  // Soften vector edges with subtle yarn-fiber stipple so motifs and lettering feel stitched.
  context.save();
  context.globalCompositeOperation = "source-atop";
  const rand = createSeededRandom(decoration.kind.length * 997 + decoration.color.length * 131);
  for (let i = 0; i < 650; i++) {
    const x = rand() * canvas.width;
    const y = rand() * canvas.height;
    const len = 4 + rand() * 8;
    const angle = (rand() - 0.5) * 0.9;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    context.strokeStyle = rand() > 0.5 ? "rgba(255, 252, 245, 0.14)" : "rgba(24, 18, 12, 0.14)";
    context.lineWidth = 1.2 + rand() * 1.1;
    context.stroke();
  }
  context.restore();

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 8;
  return { map, bumpMap };
}

function decorationGeomKey(decoration: Decoration) {
  return [
    decoration.kind,
    decoration.x.toFixed(2),
    decoration.y.toFixed(2),
    decoration.size,
    decoration.rotation,
    decoration.text ?? "",
  ].join("|");
}

function decorationTexKey(decoration: Decoration, selected: boolean) {
  return [decoration.kind, decoration.color, decoration.text ?? "", selected ? "1" : "0"].join("|");
}

function acquireDecorationTextures(
  state: MintSceneMaterials,
  decoration: Decoration,
  selected: boolean,
): CachedDecorationTextures {
  const key = decorationTexKey(decoration, selected);
  const existing = state.textureCache.get(key);
  if (existing) {
    existing.refCount++;
    return existing;
  }
  const textures = decorationTextures(decoration, selected);
  const entry: CachedDecorationTextures = { ...textures, refCount: 1 };
  state.textureCache.set(key, entry);
  return entry;
}

function releaseDecorationTextures(state: MintSceneMaterials, key: string) {
  const entry = state.textureCache.get(key);
  if (!entry) return;
  entry.refCount--;
  if (entry.refCount <= 0) {
    entry.map.dispose();
    entry.bumpMap.dispose();
    state.textureCache.delete(key);
  }
}

function decorationSize(decoration: Decoration, bounds: THREE.Box3) {
  const modelSize = bounds.getSize(new THREE.Vector3());
  const scaleX = modelSize.x / 600;
  const scaleY = modelSize.y / 560;
  if (decoration.kind === "text") {
    const phraseWidth = Math.min(
      560,
      Math.max(decoration.size, (decoration.text?.length ?? 8) * decoration.size * 0.56),
    );
    return {
      width: phraseWidth * scaleX,
      height: decoration.size * 1.35 * scaleY,
    };
  }

  const matrix = pixels[decoration.kind];
  const columns = matrix[0]?.length ?? 1;
  const rows = matrix.length;
  const longestSide = Math.max(columns, rows);
  return {
    width: (decoration.size * columns * scaleX) / longestSide,
    height: (decoration.size * rows * scaleY) / longestSide,
  };
}

function clearDecorations(state: MintSceneMaterials) {
  for (const [id, entry] of state.decorationEntries) {
    state.decorations.remove(entry.mesh);
    entry.mesh.geometry.dispose();
    const materials = Array.isArray(entry.mesh.material)
      ? entry.mesh.material
      : [entry.mesh.material];
    for (const material of materials) material.dispose();
    releaseDecorationTextures(state, entry.texKey);
    state.decorationEntries.delete(id);
  }
  for (const cached of state.textureCache.values()) {
    cached.map.dispose();
    cached.bumpMap.dispose();
  }
  state.textureCache.clear();
}

function projectDecorationGeometry(
  state: MintSceneMaterials,
  decoration: Decoration,
): { geometry: THREE.BufferGeometry; coverage: number } | undefined {
  const raycaster = new THREE.Raycaster();
  const direction = new THREE.Vector3(0, 0, -1);
  const frontNormal = new THREE.Vector3(0, 0, 1);
  const rotationAxis = new THREE.Vector3(0, 0, 1);
  const modelSize = state.modelBounds.getSize(new THREE.Vector3());
  const x = state.modelBounds.min.x + (decoration.x / 600) * modelSize.x;
  const y = state.modelBounds.max.y - (decoration.y / 560) * modelSize.y;
  const size = decorationSize(decoration, state.modelBounds);
  const origin = new THREE.Vector3(x, y, state.modelBounds.max.z + 1);
  raycaster.set(origin, direction);
  const intersection = raycaster.intersectObjects(state.modelMeshes, false)[0];
  if (!intersection?.face || !(intersection.object instanceof THREE.Mesh)) return undefined;

  const normal =
    intersection.normal?.clone().normalize() ??
    intersection.face.normal
      .clone()
      .transformDirection(intersection.object.matrixWorld)
      .normalize();
  if (normal.z < 0) normal.negate();

  const angle = THREE.MathUtils.degToRad(decoration.rotation);
  const orientation = new THREE.Quaternion()
    .setFromUnitVectors(frontNormal, normal)
    .multiply(new THREE.Quaternion().setFromAxisAngle(rotationAxis, angle));
  const projectorSize = new THREE.Vector3(
    size.width * (512 / 448),
    size.height * (512 / 448),
    Math.max(size.width, size.height) * 0.38,
  );
  const geometry = new DecalGeometry(
    intersection.object,
    intersection.point.clone().addScaledVector(normal, 0.003),
    new THREE.Euler().setFromQuaternion(orientation),
    projectorSize,
  );
  const uv = geometry.getAttribute("uv");
  let coverage = 0;
  for (let i = 0; i + 2 < uv.count; i += 3) {
    const ax = uv.getX(i);
    const ay = uv.getY(i);
    const bx = uv.getX(i + 1);
    const by = uv.getY(i + 1);
    const cx = uv.getX(i + 2);
    const cy = uv.getY(i + 2);
    coverage += Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
  }
  return { geometry, coverage };
}

function createDecorationMesh(
  state: MintSceneMaterials,
  decoration: Decoration,
  selected: boolean,
): DecorationEntry | undefined {
  if (!isDecorationWithinSweaterOutline(decoration)) return undefined;
  const projection = projectDecorationGeometry(state, decoration);
  if (
    !projection ||
    projection.coverage < MIN_INITIAL_DECAL_COVERAGE ||
    projection.geometry.getAttribute("position").count === 0
  ) {
    projection?.geometry.dispose();
    return undefined;
  }
  const texKey = decorationTexKey(decoration, selected);
  const textures = acquireDecorationTextures(state, decoration, selected);
  const size = decorationSize(decoration, state.modelBounds);
  const plane = new THREE.Mesh(
    projection.geometry,
    new THREE.MeshPhysicalMaterial({
      map: textures.map,
      bumpMap: textures.bumpMap,
      bumpScale: Math.min(size.width, size.height) * 0.018,
      color: "#FFFFFF",
      roughness: 0.95,
      metalness: 0,
      specularIntensity: 0.12,
      sheen: 0.62,
      sheenRoughness: 0.88,
      sheenColor: computeWoolSheenColor(hex(decoration.color)),
      envMapIntensity: 0.45,
      transparent: true,
      alphaTest: 0.02,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      side: THREE.DoubleSide,
    }),
  );
  plane.name = `sweater-decoration-${decoration.id}`;
  plane.userData["decorationId"] = decoration.id;
  plane.renderOrder = 1;
  return { mesh: plane, geomKey: decorationGeomKey(decoration), texKey };
}

function disposeDecorationEntry(state: MintSceneMaterials, id: string, entry: DecorationEntry) {
  state.decorations.remove(entry.mesh);
  entry.mesh.geometry.dispose();
  const materials = Array.isArray(entry.mesh.material)
    ? entry.mesh.material
    : [entry.mesh.material];
  for (const material of materials) material.dispose();
  releaseDecorationTextures(state, entry.texKey);
  state.decorationEntries.delete(id);
}

function updateDecorationMeshes(
  state: MintSceneMaterials,
  decorations: Decoration[] | undefined,
  selectedDecorationId?: string,
): string[] {
  if (!decorations || decorations.length === 0) {
    clearDecorations(state);
    return [];
  }

  const nextIds = new Set(decorations.map((decoration) => decoration.id));
  for (const [id, entry] of [...state.decorationEntries]) {
    if (!nextIds.has(id)) disposeDecorationEntry(state, id, entry);
  }

  const unplaced: string[] = [];
  for (const decoration of decorations) {
    const selected = decoration.id === selectedDecorationId;
    const nextGeomKey = decorationGeomKey(decoration);
    const nextTexKey = decorationTexKey(decoration, selected);
    const existing = state.decorationEntries.get(decoration.id);

    if (!existing) {
      const created = createDecorationMesh(state, decoration, selected);
      if (!created) {
        unplaced.push(decoration.id);
        continue;
      }
      state.decorations.add(created.mesh);
      state.decorationEntries.set(decoration.id, created);
      continue;
    }

    if (existing.geomKey !== nextGeomKey) {
      if (!isDecorationWithinSweaterOutline(decoration)) {
        disposeDecorationEntry(state, decoration.id, existing);
        unplaced.push(decoration.id);
        continue;
      }
      const projection = projectDecorationGeometry(state, decoration);
      if (
        !projection ||
        projection.coverage < MIN_INITIAL_DECAL_COVERAGE ||
        projection.geometry.getAttribute("position").count === 0
      ) {
        projection?.geometry.dispose();
        disposeDecorationEntry(state, decoration.id, existing);
        unplaced.push(decoration.id);
        continue;
      }
      existing.mesh.geometry.dispose();
      existing.mesh.geometry = projection.geometry;
      existing.geomKey = nextGeomKey;
      const size = decorationSize(decoration, state.modelBounds);
      if (existing.mesh.material instanceof THREE.MeshPhysicalMaterial) {
        existing.mesh.material.bumpScale = Math.min(size.width, size.height) * 0.018;
      }
    }

    if (existing.texKey !== nextTexKey) {
      const oldKey = existing.texKey;
      const textures = acquireDecorationTextures(state, decoration, selected);
      if (existing.mesh.material instanceof THREE.MeshPhysicalMaterial) {
        existing.mesh.material.map = textures.map;
        existing.mesh.material.bumpMap = textures.bumpMap;
        existing.mesh.material.sheenColor.copy(computeWoolSheenColor(hex(decoration.color)));
        existing.mesh.material.needsUpdate = true;
      }
      existing.texKey = nextTexKey;
      releaseDecorationTextures(state, oldKey);
    }
  }
  return unplaced;
}

function updateDecorationMeshPosition(state: MintSceneMaterials, decoration: Decoration): boolean {
  const entry = state.decorationEntries.get(decoration.id);
  if (!entry || !isDecorationWithinSweaterOutline(decoration)) return false;
  const projection = projectDecorationGeometry(state, decoration);
  if (!projection) return false;
  if (
    projection.coverage < MIN_DECAL_COVERAGE ||
    projection.geometry.getAttribute("position").count === 0
  ) {
    projection.geometry.dispose();
    return false;
  }
  entry.mesh.geometry.dispose();
  entry.mesh.geometry = projection.geometry;
  entry.geomKey = decorationGeomKey(decoration);
  return true;
}

function decorationPositionFromPointer(
  state: MintSceneMaterials,
  camera: THREE.Camera,
  canvas: HTMLCanvasElement,
  event: PointerEvent,
): { x: number; y: number } | undefined {
  const rect = canvas.getBoundingClientRect();
  const pointer = new THREE.Vector2(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(pointer, camera);
  const intersection = raycaster.intersectObjects(state.modelMeshes, false)[0];
  if (!intersection) return undefined;

  const normal =
    intersection.normal?.clone().normalize() ??
    intersection.face?.normal
      .clone()
      .transformDirection(intersection.object.matrixWorld)
      .normalize();
  if (!normal || normal.z < 0.08) return undefined;

  const size = state.modelBounds.getSize(new THREE.Vector3());
  return {
    x: THREE.MathUtils.clamp(
      ((intersection.point.x - state.modelBounds.min.x) / size.x) * 600,
      0,
      600,
    ),
    y: THREE.MathUtils.clamp(
      ((state.modelBounds.max.y - intersection.point.y) / size.y) * 560,
      0,
      560,
    ),
  };
}

function updateSweaterColor(
  state: MintSceneMaterials,
  design: Design | undefined,
  baseColor: Yarn,
) {
  const color = hex(design?.sweaterColor ?? baseColor);
  const sheenColor = computeWoolSheenColor(color);
  for (const material of state.materials) {
    material.color.set(color);
    material.sheenColor.copy(sheenColor);
    material.clearcoatRoughness = 0.35;
  }
}

function applyWoolTextureMode(state: MintSceneMaterials, mode: MintTextureMode) {
  const normalStrength = mode === "subtle" ? 0.95 : 1.25;
  const aoIntensity = mode === "subtle" ? 0.72 : 0.92;
  const bumpScale = mode === "subtle" ? 0.0035 : 0.0065;
  for (const material of state.materials) {
    const originalScale = state.normalScaleDefaults.get(material);
    if (originalScale) material.normalScale.copy(originalScale).multiplyScalar(normalStrength);
    material.aoMapIntensity = aoIntensity;
    if (material.bumpMap) material.bumpScale = bumpScale;
  }
}

function reportUnplacedMotifs(ids: string[]) {
  if (ids.length === 0) return undefined;
  return `Could not place ${ids.length} motif${ids.length === 1 ? "" : "s"} on the sweater surface. Try removing or replacing them.`;
}

function computeFitDistance(radius: number, camera: THREE.PerspectiveCamera, host: HTMLDivElement) {
  const verticalFov = THREE.MathUtils.degToRad(camera.fov);
  const aspect = Math.max(host.clientWidth / Math.max(host.clientHeight, 1), 0.1);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect);
  return Math.max(radius / Math.sin(verticalFov / 2), radius / Math.sin(horizontalFov / 2)) * 1.12;
}

function frameSweater(
  model: THREE.Object3D,
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  host: HTMLDivElement,
  ground: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>,
  contactShadow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>,
) {
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const longestSide = Math.max(size.x, size.y, size.z);
  if (!Number.isFinite(longestSide) || longestSide <= 0) {
    throw new Error("The sweater model has no measurable geometry.");
  }

  model.position.sub(center);
  model.scale.setScalar(3 / longestSide);

  const fittedBounds = new THREE.Box3().setFromObject(model);
  const fittedSize = fittedBounds.getSize(new THREE.Vector3());
  const radius = fittedSize.length() / 2;
  ground.position.y = fittedBounds.min.y - 0.022;
  contactShadow.position.y = fittedBounds.min.y - 0.014;
  contactShadow.scale.set(fittedSize.x * 1.15, fittedSize.z * 1.85, 1);

  const distance = computeFitDistance(radius, camera, host);
  camera.position.set(0, 0.08, distance);
  camera.near = Math.max(distance / 1000, 0.01);
  camera.far = distance * 30;
  camera.updateProjectionMatrix();
  controls.target.set(0, 0, 0);
  controls.minDistance = distance * 0.65;
  controls.maxDistance = distance * 2.5;
  controls.update();
  return radius;
}

export function MintKnitwearPrototype({
  baseColor,
  textureMode,
  design,
  selectedDecorationId,
  onSelectDecoration,
  onDecorationTransform,
  fallbackMessage = "Select “Procedural fallback” to view the original study.",
}: MintPrototypeProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<MintSceneMaterials | null>(null);
  const baseColorRef = useRef(baseColor);
  const textureModeRef = useRef(textureMode);
  const designRef = useRef(design);
  const selectedDecorationIdRef = useRef(selectedDecorationId);
  const onSelectDecorationRef = useRef(onSelectDecoration);
  const onDecorationTransformRef = useRef(onDecorationTransform);
  const [error, setError] = useState<string>();
  baseColorRef.current = baseColor;
  textureModeRef.current = textureMode;
  designRef.current = design;
  selectedDecorationIdRef.current = selectedDecorationId;
  onSelectDecorationRef.current = onSelectDecoration;
  onDecorationTransformRef.current = onDecorationTransform;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch (sceneError) {
      setError(
        sceneError instanceof Error ? sceneError.message : "The 3D preview could not be started.",
      );
      return;
    }

    let disposed = false;
    let modelRoot: THREE.Object3D | null = null;
    let sceneMaterials: MintSceneMaterials | null = null;
    let observer: ResizeObserver | null = null;
    let fittedRadius: number | null = null;
    const materials: THREE.MeshPhysicalMaterial[] = [];
    const normalScaleDefaults = new Map<THREE.MeshPhysicalMaterial, THREE.Vector2>();
    const extraTextures: THREE.Texture[] = [];

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-label", "Rotatable 3D knit wool sweater preview");
    renderer.domElement.style.cursor = "grab";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#FFFFFF");
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnvironment = new RoomEnvironment();
    const envRenderTarget = pmremGenerator.fromScene(roomEnvironment, 0.035);
    roomEnvironment.dispose();
    pmremGenerator.dispose();
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = 0.38;

    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    controls.rotateSpeed = 0.65;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI - 0.2;

    scene.add(new THREE.HemisphereLight("#fffef8", "#9a9082", 0.65));

    const keyLight = new THREE.DirectionalLight("#fffaf0", 2.4);
    keyLight.position.set(-4.2, 6.5, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(4096, 4096);
    keyLight.shadow.camera.left = -2.8;
    keyLight.shadow.camera.right = 2.8;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -3.2;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.bias = -0.00015;
    keyLight.shadow.normalBias = 0.012;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight("#e8f0fa", 0.55);
    fillLight.position.set(4.8, 1.2, 5.2);
    scene.add(fillLight);

    const bottomFill = new THREE.DirectionalLight("#f5efe6", 0.22);
    bottomFill.position.set(0, -3.5, 0);
    scene.add(bottomFill);

    const rimLight = new THREE.DirectionalLight("#fff3e0", 0.85);
    rimLight.position.set(0.6, 4.2, -5);
    scene.add(rimLight);

    const rimLight2 = new THREE.DirectionalLight("#f0ece4", 0.35);
    rimLight2.position.set(-0.8, 2.8, -3.5);
    scene.add(rimLight2);

    const groundMaterial = new THREE.ShadowMaterial({ opacity: 0.11 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const contactShadowTexture = createContactShadowTexture();
    const contactShadowMaterial = new THREE.MeshBasicMaterial({
      map: contactShadowTexture,
      transparent: true,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), contactShadowMaterial);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.renderOrder = -1;
    scene.add(contactShadow);

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      camera.aspect = width / height;
      if (fittedRadius !== null) {
        const minFit = computeFitDistance(fittedRadius, camera, host);
        const currentDist = camera.position.distanceTo(controls.target);
        if (currentDist > 0 && currentDist < minFit) {
          const offset = camera.position
            .clone()
            .sub(controls.target)
            .normalize()
            .multiplyScalar(minFit);
          camera.position.copy(controls.target).add(offset);
        }
        controls.minDistance = minFit * 0.65;
        controls.maxDistance = minFit * 2.5;
      }
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    let activeDrag: {
      pointerId: number;
      decoration: Decoration;
      startX: number;
      startY: number;
      moved: boolean;
    } | null = null;
    const pointerFromEvent = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(pointer, camera);
      return raycaster;
    };
    const consumePointer = (event: PointerEvent) => {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const current = sceneRef.current;
      if (!current) return;
      const raycaster = pointerFromEvent(event);
      const hit = raycaster.intersectObjects([...current.decorations.children], false)[0];
      const decorationId = hit?.object.userData["decorationId"];
      const decoration =
        typeof decorationId === "string"
          ? designRef.current?.decorations.find((item) => item.id === decorationId)
          : undefined;
      if (!decoration) {
        onSelectDecorationRef.current?.(undefined);
        renderer.domElement.style.cursor = "grabbing";
        return;
      }

      consumePointer(event);
      activeDrag = {
        pointerId: event.pointerId,
        decoration: { ...decoration },
        startX: event.clientX,
        startY: event.clientY,
        moved: false,
      };
      renderer.domElement.style.cursor = "grabbing";
      onSelectDecorationRef.current?.(decoration.id);
      renderer.domElement.setPointerCapture(event.pointerId);
    };
    const handlePointerMove = (event: PointerEvent) => {
      const current = sceneRef.current;
      if (!activeDrag || activeDrag.pointerId !== event.pointerId) {
        if (current && onSelectDecorationRef.current && event.buttons === 0) {
          const hit = pointerFromEvent(event).intersectObjects(
            [...current.decorations.children],
            false,
          )[0];
          renderer.domElement.style.cursor = hit ? "pointer" : "grab";
        }
        return;
      }
      consumePointer(event);
      if (
        !activeDrag.moved &&
        Math.hypot(event.clientX - activeDrag.startX, event.clientY - activeDrag.startY) < 3
      ) {
        return;
      }
      if (!current) return;
      const position = decorationPositionFromPointer(current, camera, renderer.domElement, event);
      if (!position) return;
      const decoration = { ...activeDrag.decoration, ...position };
      if (!updateDecorationMeshPosition(current, decoration)) return;
      activeDrag.decoration = decoration;
      activeDrag.moved = true;
    };
    const finishPointerDrag = (event: PointerEvent) => {
      if (!activeDrag || activeDrag.pointerId !== event.pointerId) {
        renderer.domElement.style.cursor = "grab";
        return;
      }
      consumePointer(event);
      const drag = activeDrag;
      activeDrag = null;
      renderer.domElement.style.cursor = "grab";
      if (drag.moved) {
        onDecorationTransformRef.current?.(drag.decoration.id, {
          x: drag.decoration.x,
          y: drag.decoration.y,
        });
      }
    };
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      renderer.setAnimationLoop(null);
      setError("The 3D graphics context was interrupted by your browser.");
    };
    const handleContextRestored = () => {
      setError(undefined);
      renderer.setAnimationLoop(() => {
        controls.update();
        renderer.render(scene, camera);
      });
    };
    const canvas = renderer.domElement;
    canvas.addEventListener("pointerdown", handlePointerDown, true);
    canvas.addEventListener("pointermove", handlePointerMove, true);
    canvas.addEventListener("pointerup", finishPointerDrag, true);
    canvas.addEventListener("pointercancel", finishPointerDrag, true);
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);

    const cleanup = () => {
      observer?.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      if (sceneMaterials) {
        clearDecorations(sceneMaterials);
        scene.remove(sceneMaterials.decorations);
      }
      canvas.removeEventListener("pointerdown", handlePointerDown, true);
      canvas.removeEventListener("pointermove", handlePointerMove, true);
      canvas.removeEventListener("pointerup", finishPointerDrag, true);
      canvas.removeEventListener("pointercancel", finishPointerDrag, true);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      for (const texture of extraTextures) texture.dispose();
      if (modelRoot) disposeModel(modelRoot);
      envRenderTarget.dispose();
      ground.geometry.dispose();
      groundMaterial.dispose();
      contactShadow.geometry.dispose();
      contactShadowMaterial.dispose();
      contactShadowTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      sceneRef.current = null;
    };

    const modelUrl = `${import.meta.env.BASE_URL}assets/prototype-3d/knit-wool-sweater.glb`;
    new GLTFLoader().load(
      modelUrl,
      (gltf) => {
        if (disposed) {
          disposeModel(gltf.scene);
          return;
        }

        try {
          modelRoot = gltf.scene;
          const modelMeshes: THREE.Mesh[] = [];
          const anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 16);
          const fiberMaps = createWoolMicroFiberMaps();
          fiberMaps.bumpMap.anisotropy = anisotropy;
          fiberMaps.sheenRoughnessMap.anisotropy = anisotropy;
          fiberMaps.normalMap.anisotropy = anisotropy;
          extraTextures.push(fiberMaps.bumpMap, fiberMaps.sheenRoughnessMap, fiberMaps.normalMap);
          const processedWoolMaps = new Map<THREE.Texture, ReturnType<typeof enhanceGlbWoolMaps>>();

          modelRoot.traverse((object) => {
            if (!(object instanceof THREE.Mesh)) return;
            object.castShadow = true;
            object.receiveShadow = true;
            const originalMaterials = Array.isArray(object.material)
              ? object.material
              : [object.material];
            if (
              originalMaterials.length !== 1 ||
              !(originalMaterials[0] instanceof THREE.MeshStandardMaterial)
            ) {
              throw new Error("The Mint sweater must use one standard knit material per mesh.");
            }

            const originalMaterial = originalMaterials[0];
            const yarnHex = hex(designRef.current?.sweaterColor ?? baseColorRef.current);
            const material = new THREE.MeshPhysicalMaterial({
              name: originalMaterial.name,
              color: yarnHex,
              map: originalMaterial.map,
              normalMap: fiberMaps.normalMap,
              normalScale: new THREE.Vector2(1.15, 1.15),
              roughnessMap: originalMaterial.roughnessMap,
              metalnessMap: null,
              aoMap: originalMaterial.aoMap,
              bumpMap: originalMaterial.bumpMap,
              bumpScale: originalMaterial.bumpScale,
              roughness: Math.max(originalMaterial.roughness, 0.95),
              metalness: 0,
              specularIntensity: 0.08,
              specularColor: new THREE.Color("#f8f4eb"),
              clearcoat: 0.03,
              clearcoatRoughness: 0.35,
              sheen: 0.82,
              sheenRoughness: 0.82,
              sheenRoughnessMap: fiberMaps.sheenRoughnessMap,
              sheenColor: computeWoolSheenColor(yarnHex),
              envMapIntensity: 0.48,
              side: originalMaterial.side,
            });

            if (material.map) {
              let derived = processedWoolMaps.get(material.map);
              if (!derived) {
                derived = enhanceGlbWoolMaps(
                  material.map,
                  material.normalMap,
                  material.roughnessMap,
                  anisotropy,
                );
                processedWoolMaps.set(material.map, derived);
                extraTextures.push(...derived.disposableTextures);
              }
              material.aoMap = derived.aoMap;
              material.roughnessMap = derived.roughnessMap;
            }
            if (!material.bumpMap) {
              material.bumpMap = fiberMaps.bumpMap;
            }
            material.needsUpdate = true;

            for (const texture of [
              material.map,
              material.normalMap,
              material.roughnessMap,
              material.aoMap,
              material.bumpMap,
              material.sheenRoughnessMap,
            ]) {
              if (texture) texture.anisotropy = anisotropy;
            }
            if (material.normalMap) {
              normalScaleDefaults.set(material, new THREE.Vector2(1.15, 1.15));
            }
            materials.push(material);
            object.material = material;
            originalMaterial.dispose();
            modelMeshes.push(object);
          });

          fittedRadius = frameSweater(modelRoot, camera, controls, host, ground, contactShadow);
          scene.add(modelRoot);
          const modelBounds = new THREE.Box3().setFromObject(modelRoot);
          const decorations = new THREE.Group();
          decorations.name = "sweater-design-decorations";
          scene.add(decorations);
          sceneMaterials = {
            materials,
            normalScaleDefaults,
            modelMeshes,
            modelBounds,
            decorations,
            decorationEntries: new Map(),
            textureCache: new Map(),
          };
          sceneRef.current = sceneMaterials;
          applyWoolTextureMode(sceneMaterials, textureModeRef.current);
          updateSweaterColor(sceneMaterials, designRef.current, baseColorRef.current);
          setError(
            reportUnplacedMotifs(
              updateDecorationMeshes(
                sceneMaterials,
                designRef.current?.decorations,
                selectedDecorationIdRef.current,
              ),
            ),
          );
        } catch (frameError) {
          scene.remove(gltf.scene);
          disposeModel(gltf.scene);
          modelRoot = null;
          sceneMaterials = null;
          sceneRef.current = null;
          setError(
            frameError instanceof Error
              ? `Could not prepare the Mint sweater: ${frameError.message}`
              : "Could not prepare the Mint sweater.",
          );
        }
      },
      undefined,
      (loadError) => {
        if (!disposed) {
          setError(
            loadError instanceof Error
              ? `Could not load the Mint sweater: ${loadError.message}`
              : "Could not load the Mint sweater.",
          );
        }
      },
    );

    renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  useEffect(() => {
    const current = sceneRef.current;
    if (current) updateSweaterColor(current, design, baseColor);
  }, [baseColor, design]);

  useEffect(() => {
    const current = sceneRef.current;
    if (!current) return;
    try {
      setError(
        reportUnplacedMotifs(
          updateDecorationMeshes(current, design?.decorations, selectedDecorationId),
        ),
      );
    } catch (decorationError) {
      setError(
        decorationError instanceof Error
          ? `Could not update sweater decorations: ${decorationError.message}`
          : "Could not update sweater decorations.",
      );
    }
  }, [design?.decorations, selectedDecorationId]);

  useEffect(() => {
    const current = sceneRef.current;
    if (!current) return;
    applyWoolTextureMode(current, textureMode);
  }, [textureMode]);

  return (
    <div className="knit-preview-wrap">
      <div className="knit-preview-canvas" ref={hostRef} />
      {error && (
        <p className="knit-preview-error" role="alert">
          3D preview unavailable: {error} {fallbackMessage}
        </p>
      )}
    </div>
  );
}
