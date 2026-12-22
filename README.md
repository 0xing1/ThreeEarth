<div align="center">

# ThreeEarth · 3D 全球环境态势感知平台

**基于 WebGL 与 Three.js 的零构建、纯前端三维地球可视化与环境监测应用**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0284c7?style=flat-square&logo=githubpages&logoColor=white)](https://0xing1.github.io/ThreeEarth/)
[![Three.js](https://img.shields.io/badge/Three.js-0.170-111827?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Zero Build](https://img.shields.io/badge/Build-Zero%20Build%20ESM-0f766e?style=flat-square)](#本地运行)
[![Tests](https://img.shields.io/badge/Unit%20Tests-7%2F7%20Pass-16a34a?style=flat-square)](#验证与测试)
[![License](https://img.shields.io/badge/License-MIT-475569?style=flat-square)](LICENSE)

[在线体验](https://0xing1.github.io/ThreeEarth/) · [界面预览](#界面预览) · [数据源](#数据源与透明度) · [架构设计](#系统架构) · [重构与优化](#关键工程优化) · [本地运行](#本地运行)

</div>

---

## 项目简介

**ThreeEarth** 将全球实时地震、活跃山火、主要城市空气质量以及环境热点简报叠加在同一颗可交互的 3D 地球上。无需后端服务、无需构建打包、无需预填 API Key，打开网页即可旋转缩放、按图层筛选、查看实时详情，并**点击地球任意位置**获取当地实时气象、空气质量及邻近灾害统计。

- **零构建纯前端**：原生 ES Modules + `importmap` 加载 Three.js `0.170.0`，静态资源直出，可一键部署到 GitHub Pages 或任意静态托管。
- **开箱即用的真实数据源**：默认全部采用**免 Key 且支持 CORS** 的公开接口（USGS、NASA EONET v3、Open-Meteo），并内置离线兜底数据。
- **诚实的状态标识**：顶部状态胶囊实时标明每个图层的数据性质（`实时` / `演示` / `兜底`），不将示例数据伪装为实时流。
- **交互与性能兼顾**：包含地平线背面剔除、屏幕空间防重叠标注、切面法向对齐地震波环、双层 GLSL Fresnel 大气层、平滑球面飞跃动画以及移动端响应式布局。

---

## 界面预览

| 亚太默认视角（实时地震 · 空气质量 · 大气辉光） | 欧非半球视角（修正经纬度映射，零镜像错位） |
| :---: | :---: |
| ![亚太视角](assets/screenshots/overview-asia.png) | ![欧非视角](assets/screenshots/europe-africa.png) |

| 美洲视角 + 监测面板（实时 NASA EONET 山火） | 聚焦东京 + 详情卡片自适应避让 |
| :---: | :---: |
| ![美洲与监测面板](assets/screenshots/americas-panel.png) | ![详情检查器](assets/screenshots/inspector-desktop.png) |

<p align="center">
  <img src="assets/screenshots/mobile-view.png" alt="移动端 390×844 自适应视图" width="260" />
  <br />
  <sub>移动端（390 × 844）：垂直 FOV 自动适配完整地球，工具栏切换为底部横向滚动条</sub>
</p>

> 截图均由本地静态服务 + 无头 Chrome（SwiftShader WebGL）真实渲染采集，数据为拍摄时刻的实时返回结果。

---

## 核心功能

- **四类环境态势图层**：
  - **地震（USGS）**：展示过去 24 小时 M2.5+ 地震，按震级映射颜色与尺度，配备与地球表面切面严格对齐的扩散波纹环。
  - **山火（NASA EONET v3 / 可选 FIRMS）**：实时渲染全球开放山火事件与垂直辐射锥；支持在「设置」弹窗填入个人 NASA FIRMS Key 切换为 VIIRS 卫星热异常点 CSV（Key 仅保存在浏览器 `localStorage`，不上传任何服务器）。
  - **空气质量（Open-Meteo）**：统一由单一城市表驱动 55 个全球主要城市（涵盖东亚、东南亚、南亚、中亚、中东、欧非、美洲与大洋洲），按 US AQI 分级着色渲染半透明穹顶与中心定位点。
  - **演示简报**：内置 30 条结构化环境/能源/公共卫生/科技事件示例，支持主题标签筛选（气候 / 地震 / 能源 / 公共卫生 / 经济 / 科技），显式标注「演示」并外链对应权威机构官网。
- **任意点位环境速览**：点击地球任意陆地或海洋位置，实时反算经纬度并并行请求 Open-Meteo 天气（温度、湿度、风速、WMO 天气描述）与 US AQI，同时基于 Haversine 球面距离计算最近监测城市、最近地震与 1500 km 内火点数。
- **防重叠城市标注**：独立 DOM 叠加层结合背面剔除与优先级 2D AABB 碰撞检测，选中项优先保留，密集区域自动让位，不再叠成一团。
- **可折叠监测抽屉**：右侧抽屉提供「地震 / 山火 / 空气 / 简报」四标签切换、实时关键词搜索、点击条目平滑球面飞跃定位与选中光环。
- **自动刷新与偏好持久化**：支持 5 分钟定时刷新（页面隐藏时暂停轮询）、独立图层与标注开关、暂停/恢复旋转、重置视角及键盘快捷键（`Space` 旋转 / `R` 重置 / `Esc` 关闭面板）。
- **无障碍与安全**：语义化地标（`<header>` / `<main>` / `<nav>` / `<aside>`）、原生 `<dialog>` 设置弹窗、`:focus-visible` 焦点环、`aria-pressed` / `aria-selected` 状态同步、`prefers-reduced-motion` 适配；所有外部接口文本均通过安全 DOM 节点构造（无原始 `innerHTML` 拼接），外链仅允许 `http:` / `https:`。

---

## 数据源与透明度

| 图层 / 能力 | 默认来源 | 是否需要 Key | 实时性 | 异常兜底 |
| :--- | :--- | :---: | :---: | :--- |
| 全球地震 | [USGS GeoJSON Feed](https://earthquake.usgs.gov/) (`2.5_day`) | 否 | 实时 | 离线示例（标记`兜底`） |
| 活跃山火 | [NASA EONET v3](https://eonet.gsfc.nasa.gov/)（可选自备 [FIRMS](https://firms.modaps.eosdis.nasa.gov/) Key） | 否（FIRMS 可选） | 实时 | 离线示例（标记`兜底`） |
| 全球城市 AQI | [Open-Meteo Air Quality](https://open-meteo.com/en/docs/air-quality-api)（分批并发） | 否 | 实时 | 基准示例（标记`兜底`） |
| 任意点气象 & AQI | [Open-Meteo Forecast](https://open-meteo.com/en/docs) + Air Quality | 否 | 实时 | 本地邻近态势统计 |
| 环境简报 | 内置结构化演示数据集 | 否 | 演示 | 显式标注`演示` |
| 地球贴图 | 本地打包 `assets/textures/`（1.3 MB） | 否 | 本地静态 | Canvas 程序化大陆纹理兜底 |

---

## 系统架构

```mermaid
flowchart LR
  subgraph Data["数据与资源层"]
    USGS["USGS 地震 GeoJSON"]
    EONET["NASA EONET / 可选 FIRMS"]
    OM["Open-Meteo AQI & 气象"]
    DEMO["内置演示简报 & 55城配置"]
    TEX["本地 2K 地球贴图 / Canvas 兜底"]
  end

  subgraph Core["核心逻辑与服务"]
    API["js/services/api.js\n超时控制 · 表头 CSV 解析 · 兜底"]
    GEO["js/geo.js\nSphereGeometry UV 对齐 · Haversine"]
    SEC["js/ui/sanitize.js\nURL 校验 · 安全 DOM 构造"]
  end

  subgraph Render["三维渲染与 HUD"]
    GLOBE["js/scene/globe.js\nEarth · 云层 · 双层 Fresnel · FlyTo"]
    LAYER["js/scene/layers.js\n四图层 · 切面波纹 · GPU 释放"]
    LABEL["js/scene/labels.js\n背面剔除 · 2D AABB 防重叠"]
    UI["js/ui/panels.js & hud.js\n抽屉 · 详情卡片 · 原生 dialog"]
  end

  USGS & EONET & OM & DEMO --> API
  TEX --> GLOBE
  API --> LAYER & UI
  GEO --> GLOBE & LAYER & LABEL & UI
  SEC --> API & UI
  GLOBE --> LAYER & LABEL
```

### 目录结构

```text
ThreeEarth/
├── index.html                  # 语义 HTML5 入口与 importmap
├── css/
│   └── style.css               # 深空毛玻璃设计令牌、响应式布局、无障碍与滚动条样式
├── js/
│   ├── config.js               # 半径、相机、API 端点、AQI / 震级分级与 WMO 天气码
│   ├── geo.js                  # 与 Three.js SphereGeometry 严格对齐的球面坐标与距离工具
│   ├── main.js                 # 启动入口、图层开关、拖拽阈值射线拾取、主循环
│   ├── data/
│   │   ├── cities.js           # 单一数据源：55 个全球监测城市及标注优先级
│   │   └── news-demo.js        # 演示简报数据
│   ├── services/
│   │   ├── api.js              # USGS / EONET / FIRMS CSV / Open-Meteo / 任意点查询
│   │   └── textures.js         # 本地贴图加载与程序化 Canvas 兜底
│   ├── scene/
│   │   ├── globe.js            # 场景、光照、星空、云层、双层 GLSL 大气辉光与飞跃控制器
│   │   ├── layers.js           # 数据图层构建、切面波纹动画、复用向量与资源释放
│   │   └── labels.js           # 屏幕空间优先级防重叠标注投影器
│   └── ui/
│       ├── sanitize.js         # 协议校验与安全 DOM 工具
│       ├── hud.js              # 实时时钟、数据源健康胶囊、aria-live 与可见性感知轮询
│       └── panels.js           # 四标签抽屉、搜索筛选、详情卡片、悬停提示与设置弹窗
├── assets/
│   ├── screenshots/            # 实拍验证截图
│   └── textures/               # 本地化地球漫反射/高光/法线/云层贴图
├── tests/core.test.mjs         # Node 原生单元测试
├── .nojekyll                   # GitHub Pages 静态直出
└── LICENSE                     # MIT
```

---

## 关键工程优化

相比早期原型，本次重构重点定位并修复了以下核心缺陷：

| 类别 | 原有问题 | 修复方案 |
| :--- | :--- | :--- |
| **地理投影错误** | `latLonToPos` 经度符号与 Three.js `SphereGeometry` UV 方向相反，导致欧亚城市落在南美洲和大西洋上 | 严格对齐 `u = (lon + 180) / 360` 推导 `x = -r·sinθ·cosφ, z = r·sinθ·sinφ`，并补齐往返单元测试 |
| **安全与凭证** | 源码硬编码第三方 NASA FIRMS API Key，且外部接口文本直接拼接 `innerHTML` | 完全移除硬编码 Key；默认切换免 Key 的 NASA EONET v3，保留本地 `localStorage` 可选配置；CSV 改为按表头列名解析；全部改为安全 `textContent` / DOM 构造 |
| **大气层渲染** | `BackSide` 外球片元着色器对法线点积取 `max(dot, 0)`，背面恒为 `0`，渲染成硬边实心蓝环 | 修正 `BackSide` 符号为 `clamp(-dot(vNormal, vViewDir), 0, 1)` 实现外缘自然羽化，并叠加 `FrontSide` 内缘瑞利散射辉光 |
| **标签重叠与 GC** | 大量 CSS2D 标签在欧洲/东亚叠成色块；每帧循环中为每个子节点 `new THREE.Vector3()` 产生大量垃圾回收 | 实现复用临时向量的背面剔除 + 基于优先级与视向角的 2D AABB 碰撞避让算法，移动端与桌面端分别限制最大可见数 |
| **交互与状态 Bug** | 点击 UI 穿透触发射线拾取；拖拽旋转松手误触点击；AQI 卡片始终打开第一个城市（忽略 `cityId`）；刷新图层未释放 GPU 材质 | 拾取严格绑定 `canvas` 并加 6px 拖拽阈值；仅拾取可见图层；按 `cityId` 精确匹配并联动飞跃定位；重建图层时遍历 `dispose()` |
| **数据源一致性** | 城市坐标存在重复键，HTML 卡片与 JS 列表数量不一致；声明 5 分钟自动刷新但缺少定时器；缺少任意点查询 | 收敛为 `js/data/cities.js` 单一数据源（55 城）；实现可见性感知定时轮询；补齐点击地球任意点实时天气/AQI 与邻近灾害查询 |
| **移动端与无障碍** | 窄屏下状态栏、面板与地球相互遮挡裁剪；开关缺少选中状态与焦点管理 | 竖屏自动适配相机垂直 FOV；底部工具栏横向滚动、详情卡片与抽屉互斥避让；完善语义地标、快捷键、原生 `<dialog>` 与 `prefers-reduced-motion` |

---

## 本地运行

项目无构建步骤，但由于使用 ES Modules 与本地贴图加载，请通过本地静态 HTTP 服务访问（勿直接 `file://` 双击打开）：

```bash
# 克隆仓库
git clone https://github.com/0xing1/ThreeEarth.git
cd ThreeEarth

# 方式一：Python 内置服务器
python -m http.server 8080

# 方式二：Node.js serve
npx serve -l 8080 .
```

然后打开浏览器访问 `http://localhost:8080/`。

---

## 验证与测试

1. **核心逻辑单元测试**（Node.js 内置 `node:test`，零第三方依赖）：
   ```bash
   node --test tests/core.test.mjs
   ```
   覆盖范围（**7/7 通过**）：`SphereGeometry` 基准点对齐、跨半球经纬度正反算往返误差、Haversine 距离与邻近查找、55 城数据唯一性、FIRMS CSV 表头乱序解析、URL 协议安全拦截、AQI 与震级分级。
2. **真机浏览器渲染验收**：
   通过无头 Chrome（SwiftShader WebGL）分别采集 1440×900（亚太、欧非、美洲+监测抽屉、东京聚焦+详情卡片）与 390×844（移动端竖屏）共 5 组视图，确认控制台 **0 报错**、网络请求 **0 失败**、实时接口（USGS / NASA EONET / Open-Meteo）全部正常返回、城市卡片点击精确切换至对应城市、设置弹窗正常开关。

---

## 部署

本项目已配置 `.nojekyll`，直接推送至 GitHub Pages（`main` 分支根目录）即可上线：

- 在线地址：**[https://0xing1.github.io/ThreeEarth/](https://0xing1.github.io/ThreeEarth/)**

---

## 致谢与说明

- 三维引擎：[Three.js](https://threejs.org/)（MIT License）
- 地球基础纹理：来自 Three.js 官方示例行星贴图（`earth_atmos_2048` / `earth_specular_2048` / `earth_normal_2048` / `earth_clouds_1024`）
- 公开数据接口：[USGS](https://earthquake.usgs.gov/)、[NASA EONET](https://eonet.gsfc.nasa.gov/)、[Open-Meteo](https://open-meteo.com/)
- 说明：「简报」图层为演示数据，其余环境监测数据仅供学习与可视化展示，不构成应急或气象决策依据。

## License

[MIT License](LICENSE) © 2026 0xing1
