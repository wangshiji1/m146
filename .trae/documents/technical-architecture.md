## 1. 架构设计

```mermaid
graph TD
    subgraph "前端应用层"
        A["主应用入口 App.tsx"] --> B["3D场景组件 SceneViewer"]
        A --> C["控制面板 ControlPanel"]
        A --> D["零件列表 PartsList"]
        A --> E["动画控制栏 AnimationBar"]
        A --> F["状态管理 Zustand Store"]
    end
    
    subgraph "核心功能模块"
        B --> G["模型加载模块 ModelLoader"]
        B --> H["零件拾取模块 PartPicker"]
        B --> I["运动约束模块 ConstraintSolver"]
        B --> J["动画编排模块 AnimationEngine"]
        B --> K["视角锁定模块 ViewController"]
    end
    
    subgraph "Three.js 渲染层"
        G --> L["GLTF/GLB 加载器"]
        H --> M["Raycaster 射线检测"]
        I --> N["碰撞检测 CollisionDetector"]
        J --> O["关键帧动画 KeyframeAnimator"]
        K --> P["相机控制器 CameraControls"]
        L --> Q["Three.js 场景 Scene"]
        M --> Q
        N --> Q
        O --> Q
        P --> Q
    end
    
    subgraph "数据层"
        F --> R["零件数据模型 PartModel"]
        F --> S["约束数据 ConstraintData"]
        F --> T["动画序列 AnimationSequence"]
        F --> U["视图状态 ViewState"]
    end
```

## 2. 技术描述

- **前端框架**：React@18 + TypeScript
- **构建工具**：Vite@5
- **样式方案**：TailwindCSS@3
- **状态管理**：Zustand@4
- **3D引擎**：Three@0.160
- **3D辅助库**：@react-three/fiber@8、@react-three/drei@9、@react-three/postprocessing@2
- **UI组件**：lucide-react（图标）
- **路由**：react-router-dom@6

## 3. 目录结构

```
src/
├── components/
│   ├── SceneViewer.tsx       # 3D场景主组件
│   ├── ControlPanel.tsx      # 左侧控制面板
│   ├── PartsList.tsx         # 右侧零件列表
│   ├── AnimationBar.tsx      # 底部动画控制栏
│   ├── PartTreeNode.tsx      # 零件树节点
│   ├── ToolButton.tsx        # 工具按钮组件
│   └── InfoToast.tsx         # 信息提示组件
├── hooks/
│   ├── useModelLoader.ts     # 模型加载Hook
│   ├── usePartPicker.ts      # 零件拾取Hook
│   ├── useConstraint.ts      # 运动约束Hook
│   ├── useAnimation.ts       # 动画控制Hook
│   └── useViewController.ts  # 视角控制Hook
├── store/
│   └── useSimulationStore.ts # 仿真状态管理
├── types/
│   └── simulation.ts         # 类型定义
├── utils/
│   ├── modelUtils.ts         # 模型处理工具
│   ├── constraintUtils.ts    # 约束计算工具
│   └── animationUtils.ts     # 动画工具函数
├── data/
│   └── sampleModels.ts       # 示例模型配置
├── pages/
│   └── SimulationPage.tsx    # 主仿真页面
├── App.tsx
├── main.tsx
└── index.css
```

## 4. 路由定义

| 路由 | 页面组件 | 功能描述 |
|-------|----------|----------|
| / | SimulationPage | 主仿真页面，包含3D场景和所有控制面板 |

## 5. 数据模型

### 5.1 零件数据模型

```typescript
interface Part {
  id: string;
  name: string;
  parentId: string | null;
  children: string[];
  mesh: THREE.Object3D | null;
  originalPosition: THREE.Vector3;
  originalRotation: THREE.Euler;
  currentPosition: THREE.Vector3;
  currentRotation: THREE.Euler;
  status: 'assembled' | 'disassembling' | 'disassembled' | 'assembling';
  constraints: Constraint[];
  material: THREE.Material | null;
  isSelected: boolean;
  isHighlighted: boolean;
}
```

### 5.2 约束数据模型

```typescript
interface Constraint {
  id: string;
  partId: string;
  type: 'translate' | 'rotate' | 'screw' | 'detach';
  axis: 'x' | 'y' | 'z';
  minLimit: number;
  maxLimit: number;
  targetPosition?: THREE.Vector3;
  targetRotation?: THREE.Euler;
  collisionParts: string[];
}
```

### 5.3 动画序列模型

```typescript
interface AnimationStep {
  id: string;
  partId: string;
  action: 'disassemble' | 'assemble';
  duration: number;
  delay: number;
  constraints: string[];
  description: string;
}

interface AnimationSequence {
  id: string;
  name: string;
  steps: AnimationStep[];
  totalDuration: number;
  currentStepIndex: number;
  isPlaying: boolean;
  speed: number;
}
```

### 5.4 视图状态模型

```typescript
interface ViewState {
  cameraMode: 'orbit' | 'firstPerson' | 'follow';
  followPartId: string | null;
  cameraPosition: THREE.Vector3;
  cameraTarget: THREE.Vector3;
  isLocked: boolean;
  fieldOfView: number;
}
```

## 6. 核心模块接口定义

### 6.1 模型加载模块

```typescript
interface IModelLoader {
  loadModel(url: string): Promise<THREE.Group>;
  parseParts(root: THREE.Group): Part[];
  buildPartTree(parts: Part[]): void;
  getPartById(id: string): Part | undefined;
}
```

### 6.2 零件拾取模块

```typescript
interface IPartPicker {
  setRaycasterFromMouse(event: MouseEvent): void;
  pickPart(parts: Part[]): Part | null;
  highlightPart(part: Part): void;
  selectPart(part: Part): void;
  clearSelection(): void;
}
```

### 6.3 运动约束模块

```typescript
interface IConstraintSolver {
  validateMovement(part: Part, targetPos: THREE.Vector3): boolean;
  checkCollision(part: Part, allParts: Part[]): boolean;
  applyConstraint(part: Part, constraint: Constraint): void;
  getAvailableDOF(part: Part): { translate: boolean[]; rotate: boolean[] };
}
```

### 6.4 动画编排模块

```typescript
interface IAnimationEngine {
  createSequence(name: string, steps: AnimationStep[]): AnimationSequence;
  playSequence(sequenceId: string): void;
  pauseSequence(): void;
  seekTo(time: number): void;
  setSpeed(speed: number): void;
  getCurrentProgress(): number;
}
```

### 6.5 视角锁定模块

```typescript
interface IViewController {
  setCameraMode(mode: ViewState['cameraMode']): void;
  setFollowTarget(partId: string | null): void;
  lockView(lock: boolean): void;
  resetView(): void;
  updateFirstPerson(position: THREE.Vector3, rotation: THREE.Euler): void;
}
```
