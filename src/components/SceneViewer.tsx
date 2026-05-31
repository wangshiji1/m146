import React, { useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Grid } from '@react-three/drei';
import { EffectComposer, Bloom, Outline } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useSimulationStore } from '@/store/useSimulationStore';
import { useViewController } from '@/hooks/useViewController';
import { useConstraint } from '@/hooks/useConstraint';
import { CameraController } from '@/components/CameraController';
import { PartPickerManager } from '@/components/PartPickerManager';

const SceneContent: React.FC = () => {
  const { parts, selectedPartId, showConstraints, modelLoaded, viewState } =
    useSimulationStore();
  const { createConstraintVisualization } = useConstraint();

  useFrame(() => {
    parts.forEach((part) => {
      if (part.mesh) {
        part.mesh.position.copy(part.currentPosition);
        part.mesh.rotation.copy(part.currentRotation);
      }
    });
  });

  const selectedPart = parts.find((p) => p.id === selectedPartId);

  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={[8, 8, 8]}
        fov={viewState.fieldOfView}
      />

      <CameraController />
      <PartPickerManager />

      <ambientLight intensity={0.4} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <directionalLight position={[-5, 5, -5]} intensity={0.5} />
      <pointLight position={[0, 5, 0]} intensity={0.5} color="#06b6d4" />

      <color attach="background" args={['#0f172a']} />

      <Grid
        args={[30, 30]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#334155"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#475569"
        fadeDistance={30}
        fadeStrength={1}
        followCamera={false}
        infiniteGrid
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]} receiveShadow>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial color="#0f172a" metalness={0.3} roughness={0.8} />
      </mesh>

      {parts.map((part) => {
        if (!part.mesh) return null;
        return (
          <group key={part.id}>
            <primitive object={part.mesh} />
            {showConstraints && part.id === selectedPartId && (
              <primitive
                object={createConstraintVisualization(part) || new THREE.Group()}
              />
            )}
          </group>
        );
      })}

      {selectedPart && selectedPart.mesh && (
        <EffectComposer multisampling={0}>
          <Outline
            selection={[selectedPart.mesh as any]}
            edgeStrength={3}
            pulseSpeed={0}
            visibleEdgeColor={0x06b6d4}
            hiddenEdgeColor={0x0891b2}
            xRay={false}
          />
          <Bloom
            luminanceThreshold={0.2}
            luminanceSmoothing={0.9}
            intensity={0.5}
          />
        </EffectComposer>
      )}
    </>
  );
};

const LoadingOverlay: React.FC = () => {
  const { isLoading, loadingProgress } = useSimulationStore();

  if (!isLoading) return null;

  return (
    <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-10">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin mx-auto mb-4" />
        <h3 className="text-xl font-bold text-cyan-400 mb-2">正在加载模型</h3>
        <div className="w-64 h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-cyan-400 transition-all duration-300"
            style={{ width: `${loadingProgress}%` }}
          />
        </div>
        <p className="text-slate-400 mt-2">{loadingProgress.toFixed(0)}%</p>
      </div>
    </div>
  );
};

const EmptyState: React.FC = () => {
  const { modelLoaded } = useSimulationStore();

  if (modelLoaded) return null;

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
      <div className="text-center max-w-md">
        <div className="w-24 h-24 mx-auto mb-6 relative">
          <div className="absolute inset-0 bg-cyan-500/20 rounded-xl rotate-6" />
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/30 to-cyan-600/30 rounded-xl flex items-center justify-center">
            <svg
              className="w-12 h-12 text-cyan-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
              />
            </svg>
          </div>
        </div>
        <h2 className="text-2xl font-bold text-slate-200 mb-3">
          工业设备拆装仿真系统
        </h2>
        <p className="text-slate-400 mb-6">
          点击左侧「示例电机」按钮加载演示模型，或导入您的GLTF/GLB格式工业设备模型开始拆装仿真
        </p>
        <div className="flex items-center justify-center gap-6 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-cyan-500 rounded-full" />
            <span>Three.js 3D渲染</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-emerald-500 rounded-full" />
            <span>运动约束控制</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-orange-500 rounded-full" />
            <span>拆装动画编排</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SceneViewer: React.FC = () => {
  const { viewState } = useViewController();
  const [currentMode, setCurrentMode] = useState('orbit');

  useEffect(() => {
    setCurrentMode(viewState.cameraMode);
  }, [viewState.cameraMode]);

  const getModeText = (mode: string) => {
    return {
      orbit: '轨道视角',
      firstPerson: '第一人称',
      follow: '跟随视角',
    }[mode];
  };

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      <Canvas
        shadows
        gl={{ antialias: true, alpha: false }}
        dpr={[1, 2]}
      >
        <SceneContent />
      </Canvas>
      <LoadingOverlay />
      <EmptyState />

      <div className="absolute top-4 left-4 flex items-center gap-2 px-4 py-2 bg-slate-900/80 backdrop-blur-sm rounded-lg border border-slate-700/50">
        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
        <span className="text-sm text-slate-300">3D引擎运行中</span>
      </div>

      <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
        <div className="px-3 py-1 bg-slate-900/80 backdrop-blur-sm rounded-lg border border-slate-700/50">
          <span className="text-xs text-slate-400">视角模式: </span>
          <span className="text-xs font-medium text-cyan-400">
            {getModeText(currentMode)}
          </span>
        </div>
      </div>
    </div>
  );
};
