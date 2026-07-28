"use client";

import { Environment, Lightformer, useGLTF, useTexture } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import {
  Suspense,
  type MutableRefObject,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import {
  AgXToneMapping,
  Box3,
  ClampToEdgeWrapping,
  DataTexture,
  Euler,
  Group,
  MathUtils,
  LinearFilter,
  Mesh,
  Object3D,
  PerspectiveCamera,
  Quaternion,
  RGBAFormat,
  SRGBColorSpace,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
} from "three";

import {
  createCalibratedBracelet,
  MATERIAL_INTERACTION_EXIT_PROGRESS,
  resolveMaterialId,
  type LithosMaterialId,
} from "@/components/material-reveal/lithosBraceletRuntime";
import { WebGLContextGuard } from "@/components/experience/WebGLContextGuard";
import { assetPath } from "@/lib/assetPath";

const MODEL_PATH = assetPath("/models/v06_material_human_bridge.glb");
const LITHOS_MODEL_PATH = assetPath(
  "/models/lithos_interactive_bracelet.glb",
);
const DRACO_PATH = assetPath("/draco-gltf/");
const V11_FAR_PATH = assetPath(
  "/media/narrative/v11-epilogue-lightfield-far.png",
);
const V07_RIDGE_PATH = assetPath(
  "/media/narrative/v07-epilogue-mineral-ridge.png",
);
const HORIZONTAL_DRAG_SPEED = 0.006;
const VERTICAL_DRAG_SPEED = 0.0048;
const MAX_VERTICAL_ROTATION = 0.48;
const INERTIA_FRICTION = 6.4;

const REFRACTION_FIELD_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const REFRACTION_FIELD_FRAGMENT = /* glsl */ `
  uniform float uBridge;
  uniform float uEpilogue;
  uniform float uIntro;
  uniform vec2 uResolution;
  uniform sampler2D uV07Far;
  uniform sampler2D uV07Ridge;
  uniform vec2 uV07AssetResolution;
  uniform float uV07Blend;
  varying vec2 vUv;

  float hash21(vec2 value) {
    value = fract(value * vec2(123.34, 456.21));
    value += dot(value, value + 45.32);
    return fract(value.x * value.y);
  }

  vec2 coverUv(vec2 screenUv, vec2 canvasResolution, vec2 assetResolution) {
    float canvasAspect = canvasResolution.x / max(canvasResolution.y, 1.0);
    float assetAspect = assetResolution.x / max(assetResolution.y, 1.0);
    vec2 scale = vec2(1.0);
    if (canvasAspect > assetAspect) {
      scale.y = assetAspect / canvasAspect;
    } else {
      scale.x = canvasAspect / assetAspect;
    }
    return (screenUv - 0.5) * scale + 0.5;
  }

  void main() {
    vec2 screenUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
    vec2 centered = vUv - vec2(0.68, 0.52);
    float coolHalo = 1.0 - smoothstep(0.0, 0.48, length(centered));
    float warmHalo = 1.0 - smoothstep(
      0.0,
      0.26,
      length(vUv - vec2(0.73, 0.69))
    );
    float coldBeam = exp(-abs(centered.x + centered.y * 0.13) * 28.0);
    float warmBeam = exp(-abs(centered.x - 0.085 - centered.y * 0.06) * 42.0);
    float horizon = smoothstep(0.08, 0.92, vUv.y);
    vec3 base = mix(vec3(0.900, 0.937, 0.947), vec3(0.978, 0.987, 0.989), horizon);
    base -= vec3(0.064, 0.040, 0.024) * coolHalo;
    base += vec3(0.055, 0.027, 0.012) * warmHalo;
    base -= vec3(0.04, 0.012, 0.0) * coldBeam;
    base += vec3(0.04, 0.018, 0.0) * warmBeam;

    float epilogue = smoothstep(0.0, 1.0, uEpilogue);
    vec2 orbitPoint = (screenUv - vec2(0.26, 0.52)) * vec2(1.0, 1.18);
    float orbitRadius = length(orbitPoint);
    float orbitArc = exp(-abs(orbitRadius - 0.31) * 82.0);
    orbitArc *= smoothstep(-0.12, 0.26, orbitPoint.x);

    vec2 mineralPoint = (screenUv - vec2(0.82, 0.08)) * vec2(0.76, 1.42);
    float mineralDistance = length(mineralPoint);
    float mineralMass = 1.0 - smoothstep(0.08, 0.43, mineralDistance);
    float mineralStrata = sin(
      mineralPoint.x * 54.0 + mineralPoint.y * 31.0 +
      sin(mineralPoint.y * 17.0) * 2.4
    ) * 0.5 + 0.5;
    float mineralFacet = smoothstep(0.58, 0.96, mineralStrata) * mineralMass;
    float ridgeWindow = smoothstep(0.46, 0.7, screenUv.x);
    float ridgeHeight = 0.045 + 0.23 * smoothstep(0.46, 1.0, screenUv.x);
    ridgeHeight += sin(screenUv.x * 25.0) * 0.018 + sin(screenUv.x * 51.0) * 0.008;
    float mineralRidge = (1.0 - smoothstep(ridgeHeight, ridgeHeight + 0.022, screenUv.y));
    mineralRidge *= ridgeWindow;
    float ridgeLight = exp(-abs(screenUv.y - ridgeHeight) * 92.0) * ridgeWindow;
    vec2 dustGrid = screenUv * vec2(148.0, 96.0);
    float dust = step(0.992, hash21(floor(dustGrid)));
    dust *= 1.0 - smoothstep(0.025, 0.13, length(fract(dustGrid) - 0.5));
    dust *= smoothstep(0.18, 0.72, screenUv.x) * (1.0 - mineralMass * 0.82);

    float proceduralWeight = 1.0 - smoothstep(0.24, 0.90, uV07Blend);
    base += epilogue * proceduralWeight * orbitArc * vec3(0.085, 0.120, 0.132);
    base -= epilogue * proceduralWeight * mineralMass * vec3(0.096, 0.082, 0.070);
    base += epilogue * proceduralWeight * mineralFacet * vec3(0.038, 0.030, 0.023);
    base -= epilogue * proceduralWeight * mineralRidge * vec3(0.122, 0.106, 0.092);
    base += epilogue * proceduralWeight * ridgeLight * vec3(0.050, 0.042, 0.034);
    base += epilogue * proceduralWeight * dust * vec3(0.10, 0.13, 0.14);

    vec2 plateUv = coverUv(screenUv, uResolution, uV07AssetResolution);
    vec3 farColor = texture2D(uV07Far, plateUv).rgb;
    vec4 ridgeColor = texture2D(uV07Ridge, plateUv);
    float farMix = smoothstep(0.18, 0.84, uV07Blend);
    float ridgeMix = smoothstep(0.46, 0.96, uV07Blend);
    base = sRGBTransferEOTF(vec4(clamp(base, 0.0, 1.0), 1.0)).rgb;
    base = mix(base, farColor, farMix);

    // 05A -> 06: a soft orbital shadow gathers as the bracelet settles.
    float aspect = clamp(
      uResolution.x / max(uResolution.y, 1.0),
      1.45,
      1.90
    );
    vec2 aspectScale = vec2(aspect, 1.0);
    float bridgeExit = 1.0 - smoothstep(0.02, 0.18, uEpilogue);
    float bridgeCopySafe = smoothstep(0.52, 0.62, screenUv.x);

    vec2 bridgePenumbraPoint =
      (screenUv - vec2(0.755, 0.115)) * aspectScale;
    bridgePenumbraPoint.x += bridgePenumbraPoint.y * 0.25;
    bridgePenumbraPoint /= vec2(0.340, 0.052);
    float bridgePenumbra =
      exp(-1.25 * dot(bridgePenumbraPoint, bridgePenumbraPoint));

    vec2 bridgeCorePoint =
      (screenUv - vec2(0.760, 0.095)) * aspectScale;
    bridgeCorePoint.x += bridgeCorePoint.y * 0.25;
    bridgeCorePoint /= vec2(0.190, 0.020);
    float bridgeCore =
      exp(-1.35 * dot(bridgeCorePoint, bridgeCorePoint));

    float bridgeShadow =
      0.032 * smoothstep(0.32, 0.86, uBridge) * bridgePenumbra +
      0.018 * smoothstep(0.64, 0.96, uBridge) * bridgeCore;
    base *= 1.0 - bridgeExit * bridgeCopySafe * bridgeShadow;

    // V11 still gate: a cold gravitational lens behind the released bracelet.
    float v11Gate = epilogue * farMix;
    vec2 haloPoint =
      (screenUv - vec2(0.780, 0.460)) * aspectScale;
    vec2 innerPoint = haloPoint / vec2(0.300, 0.220);
    vec2 outerPoint = haloPoint / vec2(0.440, 0.325);
    float innerDepth = exp(-1.35 * dot(innerPoint, innerPoint));
    float outerHalo = exp(-1.15 * dot(outerPoint, outerPoint));
    float rimHalo = max(outerHalo - 0.78 * innerDepth, 0.0);

    vec2 shadowPoint =
      (screenUv - vec2(0.735, 0.315)) * aspectScale;
    shadowPoint.x += shadowPoint.y * 0.42;
    shadowPoint /= vec2(0.310, 0.065);
    float suspendedShadow = exp(-1.25 * dot(shadowPoint, shadowPoint));
    float copySafe = smoothstep(0.50, 0.61, screenUv.x);
    float depthField = 0.150 * innerDepth + 0.050 * suspendedShadow;
    base *= 1.0 - v11Gate * copySafe * depthField;

    vec3 coldWhite = vec3(0.72, 0.87, 1.0);
    base += max(vec3(1.0) - base, vec3(0.0))
      * coldWhite
      * v11Gate
      * copySafe
      * 0.32
      * rimHalo;

    base = mix(base, ridgeColor.rgb, ridgeColor.a * ridgeMix);
    gl_FragColor = vec4(base, uIntro);
    #include <colorspace_fragment>
  }
`;

export type MaterialHumanBridgeCanvasProps = {
  activeMaterialId: LithosMaterialId | null;
  epilogueAssetsEnabled: boolean;
  eventSource: RefObject<HTMLElement | null>;
  interactionActive: boolean;
  interactionEnabled: MutableRefObject<boolean>;
  materialAssetsEnabled: boolean;
  onActiveMaterialChange: (materialId: LithosMaterialId | null) => void;
  onEpilogueAssetsReady: () => void;
  onInvalidateReady: (invalidate: () => void) => void;
  onMaterialAssetsReady: () => void;
  onReady: (braceletUuid: string) => void;
  onUnavailable: () => void;
  epilogueProgress: MutableRefObject<number>;
  progress: MutableRefObject<number>;
};

type TransformSnapshot = {
  position: Vector3;
  quaternion: Quaternion;
  scale: Vector3;
};

type InteractionState = {
  currentX: number;
  currentY: number;
  dragging: boolean;
  lastPointerX: number;
  lastPointerY: number;
  lastTime: number;
  pointerId: number | null;
  targetX: number;
  targetY: number;
  velocityX: number;
  velocityY: number;
};

function snapshot(
  object: Pick<Object3D, "position" | "quaternion" | "scale">,
): TransformSnapshot {
  return {
    position: object.position.clone(),
    quaternion: object.quaternion.clone(),
    scale: object.scale.clone(),
  };
}

function smoothstep(min: number, max: number, value: number) {
  const progress = MathUtils.clamp((value - min) / (max - min), 0, 1);
  return progress * progress * (3 - 2 * progress);
}

function EpilogueTextureAssets({
  onReady,
}: {
  onReady: (far: Texture, ridge: Texture) => void;
}) {
  const [v07Far, v07Ridge] = useTexture([V11_FAR_PATH, V07_RIDGE_PATH]);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    [v07Far, v07Ridge].forEach((texture) => {
      texture.colorSpace = SRGBColorSpace;
      texture.wrapS = ClampToEdgeWrapping;
      texture.wrapT = ClampToEdgeWrapping;
      texture.generateMipmaps = false;
      texture.minFilter = LinearFilter;
      texture.magFilter = LinearFilter;
      texture.anisotropy = 1;
      texture.needsUpdate = true;
    });
    onReady(v07Far, v07Ridge);
    invalidate();
  }, [invalidate, onReady, v07Far, v07Ridge]);

  return null;
}

function MaterialEventLayerGate({
  active,
  eventSource,
}: {
  active: boolean;
  eventSource: RefObject<HTMLElement | null>;
}) {
  const connect = useThree((state) => state.events.connect);
  const disconnect = useThree((state) => state.events.disconnect);
  const setEvents = useThree((state) => state.setEvents);

  useEffect(() => {
    const source = eventSource.current;
    setEvents({ enabled: active });

    if (active && source) {
      connect?.(source);
    } else {
      disconnect?.();
    }

    if (source) {
      source.dataset.materialEventLayer = active ? "connected" : "disconnected";
      source.dataset.materialRaycast = active ? "enabled" : "disabled";
    }

    return () => {
      setEvents({ enabled: false });
      disconnect?.();
      if (source) {
        delete source.dataset.materialEventLayer;
        delete source.dataset.materialRaycast;
      }
    };
  }, [active, connect, disconnect, eventSource, setEvents]);

  return null;
}

function BridgeModel({
  activeMaterialId,
  epilogueAssetsEnabled,
  epilogueProgress,
  interactionEnabled,
  materialAssetsEnabled,
  onActiveMaterialChange,
  onEpilogueAssetsReady,
  onMaterialAssetsReady,
  onReady,
  progress,
}: Pick<
  MaterialHumanBridgeCanvasProps,
  | "activeMaterialId"
  | "epilogueAssetsEnabled"
  | "epilogueProgress"
  | "interactionEnabled"
  | "materialAssetsEnabled"
  | "onActiveMaterialChange"
  | "onEpilogueAssetsReady"
  | "onMaterialAssetsReady"
  | "onReady"
  | "progress"
>) {
  const gltf = useGLTF(MODEL_PATH, DRACO_PATH);
  const lithosGltf = useGLTF(LITHOS_MODEL_PATH);
  const invalidate = useThree((state) => state.invalidate);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const gl = useThree((state) => state.gl);
  const size = useThree((state) => state.size);
  const refractionFieldRef = useRef<Mesh>(null);
  const refractionMaterialRef = useRef<ShaderMaterial>(null);
  const v07Ready = useRef(false);
  const v07ReadyBlend = useRef(0);
  const hoveredMaterialRef = useRef<LithosMaterialId | null>(null);
  const materialReadyNotifiedRef = useRef(false);
  const interaction = useRef<InteractionState>({
    currentX: 0,
    currentY: 0,
    dragging: false,
    lastPointerX: 0,
    lastPointerY: 0,
    lastTime: 0,
    pointerId: null,
    targetX: 0,
    targetY: 0,
    velocityX: 0,
    velocityY: 0,
  });
  const v07Placeholder = useMemo(() => {
    const texture = new DataTexture(
      new Uint8Array([242, 243, 244, 0]),
      1,
      1,
      RGBAFormat,
    );
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }, []);
  const refractionUniforms = useMemo(
    () => ({
      uBridge: { value: 0 },
      uEpilogue: { value: 0 },
      uIntro: { value: 0 },
      uResolution: { value: new Vector2(1, 1) },
      uV07AssetResolution: { value: new Vector2(1920, 1200) },
      uV07Blend: { value: 0 },
      uV07Far: { value: v07Placeholder as Texture },
      uV07Ridge: { value: v07Placeholder as Texture },
    }),
    [v07Placeholder],
  );
  const handleEpilogueTextureReady = useCallback((far: Texture, ridge: Texture) => {
    refractionUniforms.uV07Far.value = far;
    refractionUniforms.uV07Ridge.value = ridge;
    if (refractionMaterialRef.current) {
      refractionMaterialRef.current.uniforms.uV07Far.value = far;
      refractionMaterialRef.current.uniforms.uV07Ridge.value = ridge;
    }
    v07Ready.current = true;
    onEpilogueAssetsReady();
    invalidate();
  }, [invalidate, onEpilogueAssetsReady, refractionUniforms]);

  useEffect(() => () => v07Placeholder.dispose(), [v07Placeholder]);

  const model = useMemo(() => {
    const scene = gltf.scene.clone(true);
    scene.updateMatrixWorld(true);

    const handRoot = scene.getObjectByName("MU_V06_Hand_Root");
    const braceletRoot = scene.getObjectByName("MU_V06_Canonical_Bracelet_Root");
    const exportedCamera = scene.getObjectByName("MU_V06_Camera") as
      | PerspectiveCamera
      | undefined;

    if (!braceletRoot || !exportedCamera) {
      throw new Error("V06 material bridge is missing required objects");
    }

    scene.attach(braceletRoot);
    scene.remove(braceletRoot);
    handRoot?.removeFromParent();
    scene.updateMatrixWorld(true);

    const legacyProbe = braceletRoot.clone(true);
    legacyProbe.position.set(0, 0, 0);
    legacyProbe.quaternion.identity();
    legacyProbe.scale.set(1, 1, 1);
    legacyProbe.updateMatrixWorld(true);
    const legacyBounds = new Box3().setFromObject(legacyProbe);
    const legacySize = legacyBounds.getSize(new Vector3());
    const legacyCenter = legacyBounds.getCenter(new Vector3());
    const targetBraceletSize = Math.max(
      legacySize.x,
      legacySize.y,
      legacySize.z,
      0.001,
    );

    const calibrated = createCalibratedBracelet(lithosGltf.scene);
    calibrated.model.scale.setScalar(
      calibrated.scale * (targetBraceletSize / 1.72),
    );

    const interactionPivot = new Group();
    interactionPivot.name = "LITHOS_Interaction_Pivot";
    interactionPivot.position.copy(legacyCenter);
    interactionPivot.add(calibrated.model);
    [...braceletRoot.children].forEach((child) => braceletRoot.remove(child));
    braceletRoot.add(interactionPivot);

    const braceletFinal = snapshot(braceletRoot);
    const braceletApex = snapshot(braceletFinal);
    braceletApex.position.add(new Vector3(-0.008, 0.014, -0.012));
    braceletApex.quaternion.multiply(
      new Quaternion().setFromEuler(new Euler(-0.04, 0.065, -0.055)),
    );
    braceletApex.scale.multiplyScalar(0.92);
    const braceletLanding = snapshot(braceletRoot);
    braceletLanding.position.add(new Vector3(0.0015, 0.0015, 0.0035));
    braceletLanding.quaternion.multiply(
      new Quaternion().setFromEuler(new Euler(0.025, 0, -0.035)),
    );
    braceletLanding.scale.multiply(new Vector3(0.99, 0.99, 0.94));
    const braceletStart = snapshot(braceletRoot);
    braceletStart.position.add(new Vector3(-0.018, 0.04, 0.015));
    braceletStart.quaternion.multiply(
      new Quaternion().setFromEuler(new Euler(-0.12, 0.04, 0.2)),
    );
    braceletStart.scale.multiply(new Vector3(1.08, 1.28, 1.08));
    const braceletEpilogue = snapshot(braceletLanding);
    braceletEpilogue.position.add(new Vector3(0.01, 0.008, -0.007));
    braceletEpilogue.quaternion.multiply(
      new Quaternion().setFromEuler(new Euler(0.025, 0.105, -0.052)),
    );
    braceletEpilogue.scale.multiplyScalar(0.9);

    const cameraPosition = new Vector3();
    const cameraQuaternion = new Quaternion();
    exportedCamera.getWorldPosition(cameraPosition);
    exportedCamera.getWorldQuaternion(cameraQuaternion);

    return {
      braceletApex,
      braceletEpilogue,
      braceletLanding,
      braceletRoot,
      braceletStart,
      calibrated,
      cameraFov: exportedCamera.fov,
      cameraPosition,
      cameraQuaternion,
      interactionPivot,
      scene,
    };
  }, [gltf.scene, lithosGltf.scene]);

  useEffect(() => {
    camera.position.copy(model.cameraPosition);
    camera.quaternion.copy(model.cameraQuaternion);
    camera.fov = model.cameraFov;
    camera.aspect = size.width / size.height;
    camera.near = 0.01;
    camera.far = 5;
    camera.updateProjectionMatrix();
    refractionUniforms.uResolution.value.set(
      size.width * gl.getPixelRatio(),
      size.height * gl.getPixelRatio(),
    );
    invalidate();
  }, [camera, gl, invalidate, model, refractionUniforms, size.height, size.width]);

  useEffect(() => {
    onReady(model.braceletRoot.uuid);
    invalidate();
    return () => {
      model.calibrated.materialRecords.forEach(({ material }) =>
        material.dispose(),
      );
    };
  }, [invalidate, model, onReady]);

  useEffect(() => {
    hoveredMaterialRef.current = activeMaterialId;
    invalidate();
  }, [activeMaterialId, invalidate]);

  useEffect(() => {
    if (!materialAssetsEnabled) {
      materialReadyNotifiedRef.current = false;
      return;
    }
    if (materialReadyNotifiedRef.current) return;
    materialReadyNotifiedRef.current = true;
    onMaterialAssetsReady();
    invalidate();
  }, [invalidate, materialAssetsEnabled, onMaterialAssetsReady]);

  useFrame((_, delta) => {
    const value = MathUtils.clamp(progress.current, 0, 1);
    const epilogueValue = MathUtils.clamp(epilogueProgress.current, 0, 1);
    let keepRendering = false;
    const v07BlendTarget = v07Ready.current ? 1 : 0;
    v07ReadyBlend.current = MathUtils.damp(
      v07ReadyBlend.current,
      v07BlendTarget,
      8,
      delta,
    );
    if (Math.abs(v07BlendTarget - v07ReadyBlend.current) > 0.001) {
      invalidate();
    }
    const departureProgress = smoothstep(0.04, 0.54, value);
    const settleProgress = smoothstep(0.54, 0.96, value);
    const fieldIntro = smoothstep(0.07, 0.24, value);
    const braceletEpilogueProgress = smoothstep(0.18, 0.9, epilogueValue);
    const fieldProgress = smoothstep(0.12, 0.7, epilogueValue);

    if (refractionFieldRef.current) {
      refractionFieldRef.current.visible = fieldIntro > 0.001;
    }
    if (refractionMaterialRef.current) {
      refractionMaterialRef.current.uniforms.uBridge.value = value;
      refractionMaterialRef.current.uniforms.uEpilogue.value = fieldProgress;
      refractionMaterialRef.current.uniforms.uIntro.value = fieldIntro;
      refractionMaterialRef.current.uniforms.uV07Blend.value =
        epilogueValue * v07ReadyBlend.current;
    }

    model.braceletRoot.position.lerpVectors(
      model.braceletStart.position,
      model.braceletApex.position,
      departureProgress,
    );
    model.braceletRoot.quaternion
      .copy(model.braceletStart.quaternion)
      .slerp(model.braceletApex.quaternion, departureProgress);
    model.braceletRoot.scale.lerpVectors(
      model.braceletStart.scale,
      model.braceletApex.scale,
      departureProgress,
    );
    model.braceletRoot.position.lerp(
      model.braceletLanding.position,
      settleProgress,
    );
    model.braceletRoot.quaternion.slerp(
      model.braceletLanding.quaternion,
      settleProgress,
    );
    model.braceletRoot.scale.lerp(
      model.braceletLanding.scale,
      settleProgress,
    );
    model.braceletRoot.position.lerp(
      model.braceletEpilogue.position,
      braceletEpilogueProgress,
    );
    model.braceletRoot.quaternion.slerp(
      model.braceletEpilogue.quaternion,
      braceletEpilogueProgress,
    );
    model.braceletRoot.scale.lerp(
      model.braceletEpilogue.scale,
      braceletEpilogueProgress,
    );
    const motion = interaction.current;
    const canInspect =
      interactionEnabled.current &&
      value <= MATERIAL_INTERACTION_EXIT_PROGRESS;
    if (!canInspect) {
      motion.dragging = false;
      motion.pointerId = null;
      motion.velocityX = 0;
      motion.velocityY = 0;
      motion.targetX = MathUtils.damp(motion.targetX, 0, 7, delta);
      motion.targetY = MathUtils.damp(motion.targetY, 0, 7, delta);
    } else if (!motion.dragging) {
      motion.targetX = MathUtils.clamp(
        motion.targetX + motion.velocityX * delta,
        -MAX_VERTICAL_ROTATION,
        MAX_VERTICAL_ROTATION,
      );
      motion.targetY += motion.velocityY * delta;
      const friction = Math.exp(-INERTIA_FRICTION * delta);
      motion.velocityX *= friction;
      motion.velocityY *= friction;
      if (
        Math.abs(motion.velocityX) < 0.003 &&
        Math.abs(motion.velocityY) < 0.003
      ) {
        motion.velocityX = 0;
        motion.velocityY = 0;
      } else {
        keepRendering = true;
      }
    }

    const nextRotationX = MathUtils.damp(
      motion.currentX,
      motion.targetX,
      11,
      delta,
    );
    const nextRotationY = MathUtils.damp(
      motion.currentY,
      motion.targetY,
      11,
      delta,
    );
    if (
      Math.abs(nextRotationX - motion.currentX) > 0.0001 ||
      Math.abs(nextRotationY - motion.currentY) > 0.0001
    ) {
      keepRendering = true;
    }
    motion.currentX = nextRotationX;
    motion.currentY = nextRotationY;
    model.interactionPivot.rotation.x = motion.currentX;
    model.interactionPivot.rotation.y = motion.currentY;

    model.calibrated.materialRecords.forEach((record) => {
      const focused =
        activeMaterialId === null || record.id === activeMaterialId;
      const targetColor = focused ? record.baseColor : record.mutedColor;
      const targetRoughness = focused
        ? record.baseRoughness
        : Math.min(record.baseRoughness + 0.16, 0.72);
      const targetEnvMapIntensity = focused
        ? record.baseEnvMapIntensity
        : record.baseEnvMapIntensity * 0.68;

      record.material.color.lerp(targetColor, 1 - Math.exp(-8 * delta));
      record.material.roughness = MathUtils.damp(
        record.material.roughness,
        targetRoughness,
        8,
        delta,
      );
      record.material.envMapIntensity = MathUtils.damp(
        record.material.envMapIntensity,
        targetEnvMapIntensity,
        8,
        delta,
      );

      if (
        Math.abs(record.material.color.r - targetColor.r) +
          Math.abs(record.material.color.g - targetColor.g) +
          Math.abs(record.material.color.b - targetColor.b) >
          0.001 ||
        Math.abs(record.material.roughness - targetRoughness) > 0.001 ||
        Math.abs(
          record.material.envMapIntensity - targetEnvMapIntensity,
        ) > 0.001
      ) {
        keepRendering = true;
      }
    });

    model.calibrated.meshRecords.forEach((record) => {
      const offset =
        activeMaterialId !== null && record.id === activeMaterialId
          ? 0.0028
          : 0;
      const targetX = record.basePosition.x + record.direction.x * offset;
      const targetY = record.basePosition.y + record.direction.y * offset;
      const targetZ = record.basePosition.z + record.direction.z * offset;
      record.mesh.position.x = MathUtils.damp(
        record.mesh.position.x,
        targetX,
        9,
        delta,
      );
      record.mesh.position.y = MathUtils.damp(
        record.mesh.position.y,
        targetY,
        9,
        delta,
      );
      record.mesh.position.z = MathUtils.damp(
        record.mesh.position.z,
        targetZ,
        9,
        delta,
      );
      if (
        Math.abs(record.mesh.position.x - targetX) +
          Math.abs(record.mesh.position.y - targetY) +
          Math.abs(record.mesh.position.z - targetZ) >
        0.00001
      ) {
        keepRendering = true;
      }
    });

    if (keepRendering) invalidate();
  });

  const handleBraceletPointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (
      !interactionEnabled.current ||
      progress.current > MATERIAL_INTERACTION_EXIT_PROGRESS
    ) {
      return;
    }
    if (event.button !== 0) return;
    event.stopPropagation();
    const motion = interaction.current;
    motion.dragging = true;
    motion.pointerId = event.pointerId;
    motion.lastPointerX = event.clientX;
    motion.lastPointerY = event.clientY;
    motion.lastTime = event.timeStamp;
    motion.velocityX = 0;
    motion.velocityY = 0;
    const captureTarget = event.target as Element;
    captureTarget.setPointerCapture?.(event.pointerId);
    invalidate();
  };

  const handleBraceletPointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (
      !interactionEnabled.current ||
      progress.current > MATERIAL_INTERACTION_EXIT_PROGRESS
    ) {
      return;
    }
    event.stopPropagation();
    const motion = interaction.current;

    if (motion.dragging && motion.pointerId === event.pointerId) {
      const deltaX = event.clientX - motion.lastPointerX;
      const deltaY = event.clientY - motion.lastPointerY;
      const elapsed = Math.max(
        (event.timeStamp - motion.lastTime) / 1000,
        1 / 120,
      );
      const rotationX = deltaY * VERTICAL_DRAG_SPEED;
      const rotationY = deltaX * HORIZONTAL_DRAG_SPEED;
      motion.targetX = MathUtils.clamp(
        motion.targetX + rotationX,
        -MAX_VERTICAL_ROTATION,
        MAX_VERTICAL_ROTATION,
      );
      motion.targetY += rotationY;
      motion.velocityX = MathUtils.clamp(rotationX / elapsed, -2.2, 2.2);
      motion.velocityY = MathUtils.clamp(rotationY / elapsed, -3.6, 3.6);
      motion.lastPointerX = event.clientX;
      motion.lastPointerY = event.clientY;
      motion.lastTime = event.timeStamp;
    }

    const eventMaterial =
      (event.object.userData.lithosMaterialId as
        | LithosMaterialId
        | undefined) ??
      (event.object instanceof Mesh
        ? resolveMaterialId(
            event.object.name,
            Array.isArray(event.object.material)
              ? event.object.material[0]?.name
              : event.object.material.name,
          )
        : null);
    if (eventMaterial !== hoveredMaterialRef.current) {
      hoveredMaterialRef.current = eventMaterial;
      onActiveMaterialChange(eventMaterial);
    }
    invalidate();
  };

  const handleBraceletPointerUp = (event: ThreeEvent<PointerEvent>) => {
    const motion = interaction.current;
    if (!motion.dragging || motion.pointerId !== event.pointerId) return;
    event.stopPropagation();
    motion.dragging = false;
    motion.pointerId = null;
    const captureTarget = event.target as Element;
    if (captureTarget.hasPointerCapture?.(event.pointerId)) {
      captureTarget.releasePointerCapture(event.pointerId);
    }
    invalidate();
  };

  const handleBraceletPointerOut = () => {
    if (interaction.current.dragging) return;
    if (hoveredMaterialRef.current === null) return;
    hoveredMaterialRef.current = null;
    onActiveMaterialChange(null);
    invalidate();
  };

  const handleClearPointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (
      !interactionEnabled.current ||
      progress.current > MATERIAL_INTERACTION_EXIT_PROGRESS
    ) {
      return;
    }
    event.stopPropagation();
    if (hoveredMaterialRef.current === null) return;
    hoveredMaterialRef.current = null;
    onActiveMaterialChange(null);
    invalidate();
  };

  return (
    <>
      <ambientLight color="#edf8fb" intensity={0.18} />
      <hemisphereLight args={["#ffffff", "#9eabb0", 0.32]} />
      <spotLight
        angle={0.42}
        color="#f8fdff"
        decay={2}
        distance={2.2}
        intensity={3.2}
        penumbra={0.96}
        position={[-0.55, 0.8, 1.1]}
      />
      <spotLight
        angle={0.52}
        color="#a9d8e5"
        decay={2}
        distance={2}
        intensity={1.55}
        penumbra={0.9}
        position={[0.9, 0.38, 0.72]}
      />
      <Environment resolution={128}>
        <Lightformer
          color="#ffffff"
          intensity={2.5}
          position={[-0.28, 0.42, 0.6]}
          scale={[0.16, 0.9, 1]}
        />
        <Lightformer
          color="#b8dce5"
          intensity={1.4}
          position={[0.62, 0.06, 0.42]}
          rotation-y={-1.2}
          scale={[0.1, 0.85, 1]}
        />
        <Lightformer
          color="#f6cfb3"
          intensity={0.35}
          position={[-0.25, -0.55, 0.2]}
          rotation-x={Math.PI / 2}
          scale={[0.4, 0.4, 1]}
        />
      </Environment>

      <mesh onPointerMove={handleClearPointerMove} position={[0, 0, -0.18]}>
        <planeGeometry args={[1.6, 1.1]} />
        <meshBasicMaterial
          color="#edf2f3"
          depthWrite={false}
          opacity={0}
          transparent
        />
      </mesh>
      <mesh position={[0, 0, -0.28]} ref={refractionFieldRef}>
        <planeGeometry args={[1.8, 1.2]} />
        <shaderMaterial
          depthWrite={false}
          fragmentShader={REFRACTION_FIELD_FRAGMENT}
          ref={refractionMaterialRef}
          toneMapped={false}
          transparent
          uniforms={refractionUniforms}
          vertexShader={REFRACTION_FIELD_VERTEX}
        />
      </mesh>
      <primitive object={model.scene} />
      <primitive
        object={model.braceletRoot}
        onPointerCancel={handleBraceletPointerUp}
        onPointerDown={handleBraceletPointerDown}
        onPointerMove={handleBraceletPointerMove}
        onPointerOut={handleBraceletPointerOut}
        onPointerUp={handleBraceletPointerUp}
      />
      {epilogueAssetsEnabled ? (
        <Suspense fallback={null}>
          <EpilogueTextureAssets
            onReady={handleEpilogueTextureReady}
          />
        </Suspense>
      ) : null}
    </>
  );
}

export function MaterialHumanBridgeCanvas({
  activeMaterialId,
  epilogueAssetsEnabled,
  epilogueProgress,
  eventSource,
  interactionActive,
  interactionEnabled,
  materialAssetsEnabled,
  onActiveMaterialChange,
  onEpilogueAssetsReady,
  onInvalidateReady,
  onMaterialAssetsReady,
  onReady,
  onUnavailable,
  progress,
}: MaterialHumanBridgeCanvasProps) {
  return (
    <Canvas
      camera={{ far: 5, fov: 9, near: 0.01, position: [0.37, 0.3, 1] }}
      dpr={[1, 1.25]}
      eventPrefix="client"
      eventSource={eventSource.current ?? undefined}
      frameloop="demand"
      gl={{
        alpha: true,
        antialias: true,
        outputColorSpace: SRGBColorSpace,
        powerPreference: "high-performance",
        toneMapping: AgXToneMapping,
      }}
      onCreated={({ gl, invalidate }) => {
        gl.setClearColor("#000000", 0);
        gl.toneMappingExposure = 0.78;
        gl.transmissionResolutionScale = 0.72;
        onInvalidateReady(invalidate);
      }}
    >
      <MaterialEventLayerGate
        active={interactionActive}
        eventSource={eventSource}
      />
      <WebGLContextGuard onUnavailable={onUnavailable} />
      <Suspense fallback={null}>
        <BridgeModel
          activeMaterialId={activeMaterialId}
          epilogueAssetsEnabled={epilogueAssetsEnabled}
          epilogueProgress={epilogueProgress}
          interactionEnabled={interactionEnabled}
          materialAssetsEnabled={materialAssetsEnabled}
          onActiveMaterialChange={onActiveMaterialChange}
          onEpilogueAssetsReady={onEpilogueAssetsReady}
          onMaterialAssetsReady={onMaterialAssetsReady}
          onReady={onReady}
          progress={progress}
        />
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload(MODEL_PATH, DRACO_PATH);
useGLTF.preload(LITHOS_MODEL_PATH);
