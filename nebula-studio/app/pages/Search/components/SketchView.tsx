// SketchView：2D 图谱视图（GraphVis）封装
// 职责：
// - 初始化 GraphVis 实例并注入数据
// - 提供概览/普通模式切换、仅显示/隐藏选中、下载图片等能力
// - 监听容器尺寸变化并在必要时重建实例，确保画布尺寸与渲染一致
import React, { useEffect, useImperativeHandle, forwardRef, useCallback, useRef } from 'react';
import { App } from 'antd';
import ForceGraph from '@vesoft-inc/force-graph';
import { v4 as uuidv4 } from 'uuid';

export interface SketchViewHandle {
  applyOverview: (type?: string) => void;
  applyNormal: () => void;
  showOnlySelected: (target?: any) => void;
  hideSelected: (target?: any) => void;
  invertSelection: () => void;
  downloadImage: () => void;
  setNodeSizeByWeight: () => void;
  resetNodeSize: () => void;
  clusterEdges: () => void;
  cancelClusterEdges: () => void;
  highlightIsolated: () => void;
  highlightHangEdges: () => void;
  highlightCycles: () => void;
  nStepDetection: (params: { showPath: boolean; steps: number }) => void;
  clusterEdgesSelected: () => void;
  cancelClusterEdgesSelected: () => void;
  hideOthers: () => void;
  undo: () => void;
  redo: () => void;
  search: (value: string) => void;
  snapshot: (name: string, remark: string) => void;
  exportData: (type: 'csv' | 'png') => void;
  getThumbnail: () => Promise<string>;
  zoomIn: () => void;
  zoomOut: () => void;
  getSelectionStatus: () => { hasSelection: boolean; hasMultiSelection: boolean; selectedNodes: number; selectedEdges: number; canUndo: boolean; canRedo: boolean };
  toggleParticles: (enable: boolean) => void;
  selectByTag: (tag: string) => void;
  selectByEdgeType: (type: string) => void;
}

interface Props {
  editorRef: React.RefObject<HTMLDivElement>;
  overlayRef: React.RefObject<HTMLDivElement>;
  sketchModel: any;
  onEmptyData: () => void;
  onContextMenu: (x: number, y: number, target?: any) => void;
  onSelectionChange?: () => void;
  dataVersion?: number;
}

const SketchView = forwardRef<SketchViewHandle, Props>(
  ({ editorRef, overlayRef, sketchModel, onEmptyData, onContextMenu, onSelectionChange, dataVersion }, ref) => {
    const { message } = App.useApp();
    const gvRef = useRef<any>(null);
    const gvContainerRef = useRef<HTMLDivElement | null>(null);
    const overlayResizeObsRef = useRef<ResizeObserver | null>(null);
    const lastSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
    const reinitTimerRef = useRef<number | null>(null);
    const historyRef = useRef<any[]>([]);
    const redoStackRef = useRef<any[]>([]);
    const showParticlesRef = useRef(false);
    const tooltipCleanupRef = useRef<(() => void) | null>(null);

    const pushHistory = useCallback(() => {
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();
      const clone = {
        nodes: nodes.map((n: any) => ({ ...n })),
        links: links.map((l: any) => ({ ...l })),
      };
      historyRef.current.push(clone);
      if (historyRef.current.length > 20) historyRef.current.shift();
      redoStackRef.current = [];
      onSelectionChange?.();
    }, [onSelectionChange]);

    const applyOverview = useCallback(
      (type?: string) => {
        const gv = gvRef.current;
        if (gv) {
          const t = type || 'circle';
          const specials = new Set([
            'force',
            'dagre',
            'dagre-lr',
            'circle',
            'grid',
            'neural',
            'radial',
            'hierarchy',
            'flow',
            'arc',
            'sankey',
            'compactTree',
            'indentTree',
            'pack',
            'org',
            'mindMap',
          ]);
          if (specials.has(t)) {
            const gen = (k: string) => {
              if (k === 'force') {
                const nodes = Array.from({ length: 15 }).map((_, i) => ({
                  id: uuidv4(),
                  label: `Node ${i + 1}`,
                  name: `Node ${i + 1}`,
                  type: 'Tag',
                  properties: { id: i + 1 },
                }));
                const links = Array.from({ length: 20 }).map(() => {
                  const s = nodes[Math.floor(Math.random() * nodes.length)];
                  const t = nodes[Math.floor(Math.random() * nodes.length)];
                  return {
                    id: uuidv4(),
                    label: 'Link',
                    type: 'Edge',
                    properties: {},
                    source: s.id,
                    target: t.id,
                  };
                });
                return { nodes, links };
              }
              if (k === 'dagre') {
                const root = uuidv4();
                const l1 = [uuidv4(), uuidv4()];
                const l2 = [uuidv4(), uuidv4(), uuidv4(), uuidv4()];
                const nodes = [
                  { id: root, label: 'Root', name: 'Root', type: 'Tag', properties: { level: 0 } },
                  ...l1.map((id, i) => ({ id, label: `L1-${i}`, name: `L1-${i}`, type: 'Tag', properties: { level: 1 } })),
                  ...l2.map((id, i) => ({ id, label: `L2-${i}`, name: `L2-${i}`, type: 'Tag', properties: { level: 2 } })),
                ];
                const links = [
                  ...l1.map(id => ({ id: uuidv4(), label: 'to', type: 'Edge', properties: {}, source: root, target: id })),
                  ...l2.map((id, i) => ({ id: uuidv4(), label: 'to', type: 'Edge', properties: {}, source: l1[i % 2], target: id })),
                ];
                return { nodes, links };
              }
              if (k === 'dagre-lr') {
                const root = uuidv4();
                const l1 = [uuidv4(), uuidv4()];
                const l2 = [uuidv4(), uuidv4(), uuidv4(), uuidv4()];
                const nodes = [
                  { id: root, label: 'Start', name: 'Start', type: 'Tag', properties: { level: 0 } },
                  ...l1.map((id, i) => ({ id, label: `Step1-${i}`, name: `Step1-${i}`, type: 'Tag', properties: { level: 1 } })),
                  ...l2.map((id, i) => ({ id, label: `Step2-${i}`, name: `Step2-${i}`, type: 'Tag', properties: { level: 2 } })),
                ];
                const links = [
                  ...l1.map(id => ({ id: uuidv4(), label: 'next', type: 'Edge', properties: {}, source: root, target: id })),
                  ...l2.map((id, i) => ({ id: uuidv4(), label: 'next', type: 'Edge', properties: {}, source: l1[i % 2], target: id })),
                ];
                return { nodes, links };
              }
              if (k === 'circle') {
                const n = 12;
                const r = 200;
                const nodes = Array.from({ length: n }).map((_, i) => {
                  const angle = (i / n) * 2 * Math.PI;
                  return {
                    id: uuidv4(),
                    label: `C${i}`,
                    name: `C${i}`,
                    type: 'Tag',
                    properties: { idx: i },
                    fx: Math.cos(angle) * r,
                    fy: Math.sin(angle) * r,
                  };
                });
                const links = nodes.map((node, i) => ({
                  id: uuidv4(),
                  label: 'ring',
                  type: 'Edge',
                  properties: {},
                  source: node.id,
                  target: nodes[(i + 1) % n].id,
                }));
                links.push({ id: uuidv4(), label: 'cross', type: 'Edge', properties: {}, source: nodes[0].id, target: nodes[6].id });
                return { nodes, links };
              }
              if (k === 'grid') {
                 const rows = 4;
                 const cols = 5;
                 const gap = 100;
                 const nodes = [];
                 for(let r=0; r<rows; r++) {
                   for(let c=0; c<cols; c++) {
                     nodes.push({
                       id: uuidv4(),
                       label: `G${r}-${c}`,
                       name: `G${r}-${c}`,
                       type: 'Tag',
                       properties: { r, c },
                       fx: c * gap - (cols*gap)/2,
                       fy: r * gap - (rows*gap)/2,
                     });
                   }
                 }
                 const links = [];
                 return { nodes, links };
              }
              if (k === 'neural') {
                 const layers = [3, 5, 5, 2];
                 const gapX = 150;
                 const gapY = 60;
                 const nodes: any[] = [];
                 const layerNodes: any[] = [];
                 layers.forEach((count, lIdx) => {
                   const lNodes = [];
                   for(let i=0; i<count; i++) {
                      const id = uuidv4();
                      const node = {
                        id,
                        label: `N${lIdx}-${i}`,
                        name: `N${lIdx}-${i}`,
                        type: 'Tag',
                        properties: { layer: lIdx },
                        fx: lIdx * gapX - (layers.length * gapX)/2,
                        fy: i * gapY - (count * gapY)/2,
                      };
                      nodes.push(node);
                      lNodes.push(node);
                   }
                   layerNodes.push(lNodes);
                 });
                 const links: any[] = [];
                 for(let l=0; l<layers.length-1; l++) {
                    const curr = layerNodes[l];
                    const next = layerNodes[l+1];
                    curr.forEach((src: any) => {
                      next.forEach((tgt: any) => {
                         links.push({
                           id: uuidv4(),
                           label: 'w',
                           type: 'Edge',
                           properties: { weight: Math.random().toFixed(2) },
                           source: src.id,
                           target: tgt.id,
                         });
                      });
                    });
                 }
                 return { nodes, links };
              }
              if (k === 'radial') {
                 const center = uuidv4();
                 const nodes = [{ id: center, label: 'Center', name: 'Center', type: 'Tag', properties: {}, fx: 0, fy: 0 }];
                 const r1 = 100;
                 const n1 = 6;
                 const r2 = 200;
                 const n2 = 12;
                 for(let i=0; i<n1; i++) {
                    const angle = (i/n1)*2*Math.PI;
                    nodes.push({
                      id: uuidv4(),
                      label: `R1-${i}`,
                      name: `R1-${i}`,
                      type: 'Tag',
                      properties: {},
                      fx: Math.cos(angle)*r1,
                      fy: Math.sin(angle)*r1,
                    });
                 }
                 for(let i=0; i<n2; i++) {
                    const angle = (i/n2)*2*Math.PI;
                    nodes.push({
                      id: uuidv4(),
                      label: `R2-${i}`,
                      name: `R2-${i}`,
                      type: 'Tag',
                      properties: {},
                      fx: Math.cos(angle)*r2,
                      fy: Math.sin(angle)*r2,
                    });
                 }
                 const links = nodes.slice(1).map(n => ({
                    id: uuidv4(),
                    label: 'ray',
                    type: 'Edge',
                    properties: {},
                    source: center,
                    target: n.id,
                 }));
                 return { nodes, links };
              }

              if (k === 'hierarchy') {
                const root = uuidv4();
                const a = uuidv4();
                const b = uuidv4();
                const c = uuidv4();
                const a1 = uuidv4();
                const a2 = uuidv4();
                const b1 = uuidv4();
                const b2 = uuidv4();
                const c1 = uuidv4();
                const c2 = uuidv4();
                const nodes = [
                  { id: root, label: '根', name: '根', type: 'Tag', properties: { label: '根' } },
                  { id: a, label: 'A', name: 'A', type: 'Tag', properties: { label: 'A' } },
                  { id: b, label: 'B', name: 'B', type: 'Tag', properties: { label: 'B' } },
                  { id: c, label: 'C', name: 'C', type: 'Tag', properties: { label: 'C' } },
                  { id: a1, label: 'A1', name: 'A1', type: 'Tag', properties: { label: 'A1' } },
                  { id: a2, label: 'A2', name: 'A2', type: 'Tag', properties: { label: 'A2' } },
                  { id: b1, label: 'B1', name: 'B1', type: 'Tag', properties: { label: 'B1' } },
                  { id: b2, label: 'B2', name: 'B2', type: 'Tag', properties: { label: 'B2' } },
                  { id: c1, label: 'C1', name: 'C1', type: 'Tag', properties: { label: 'C1' } },
                  { id: c2, label: 'C2', name: 'C2', type: 'Tag', properties: { label: 'C2' } },
                ];
                const links = [
                  { id: uuidv4(), label: '根-A', type: 'Edge', properties: {}, source: root, target: a },
                  { id: uuidv4(), label: '根-B', type: 'Edge', properties: {}, source: root, target: b },
                  { id: uuidv4(), label: '根-C', type: 'Edge', properties: {}, source: root, target: c },
                  { id: uuidv4(), label: 'A-A1', type: 'Edge', properties: {}, source: a, target: a1 },
                  { id: uuidv4(), label: 'A-A2', type: 'Edge', properties: {}, source: a, target: a2 },
                  { id: uuidv4(), label: 'B-B1', type: 'Edge', properties: {}, source: b, target: b1 },
                  { id: uuidv4(), label: 'B-B2', type: 'Edge', properties: {}, source: b, target: b2 },
                  { id: uuidv4(), label: 'C-C1', type: 'Edge', properties: {}, source: c, target: c1 },
                  { id: uuidv4(), label: 'C-C2', type: 'Edge', properties: {}, source: c, target: c2 },
                ];
                return { nodes, links };
              }
              if (k === 'flow') {
                const s1 = uuidv4();
                const s2 = uuidv4();
                const s3 = uuidv4();
                const s4 = uuidv4();
                const s5 = uuidv4();
                const alt1 = uuidv4();
                const alt2 = uuidv4();
                const nodes = [
                  { id: s1, label: '开始', name: '开始', type: 'Tag', properties: { label: '开始' } },
                  { id: s2, label: '步骤1', name: '步骤1', type: 'Tag', properties: { label: '步骤1' } },
                  { id: s3, label: '步骤2', name: '步骤2', type: 'Tag', properties: { label: '步骤2' } },
                  { id: s4, label: '步骤3', name: '步骤3', type: 'Tag', properties: { label: '步骤3' } },
                  { id: s5, label: '结束', name: '结束', type: 'Tag', properties: { label: '结束' } },
                  { id: alt1, label: '分支A', name: '分支A', type: 'Tag', properties: { label: '分支A' } },
                  { id: alt2, label: '分支B', name: '分支B', type: 'Tag', properties: { label: '分支B' } },
                ];
                const links = [
                  { id: uuidv4(), label: '开始-步骤1', type: 'Edge', properties: {}, source: s1, target: s2 },
                  { id: uuidv4(), label: '步骤1-步骤2', type: 'Edge', properties: {}, source: s2, target: s3 },
                  { id: uuidv4(), label: '步骤2-步骤3', type: 'Edge', properties: {}, source: s3, target: s4 },
                  { id: uuidv4(), label: '步骤3-结束', type: 'Edge', properties: {}, source: s4, target: s5 },
                  { id: uuidv4(), label: '步骤2-分支A', type: 'Edge', properties: {}, source: s3, target: alt1 },
                  { id: uuidv4(), label: '步骤2-分支B', type: 'Edge', properties: {}, source: s3, target: alt2 },
                ];
                return { nodes, links };
              }
              if (k === 'arc') {
                const ids = Array.from({ length: 8 }).map(() => uuidv4());
                const nodes = ids.map((id, i) => ({
                  id,
                  label: `节点${i + 1}`,
                  name: `节点${i + 1}`,
                  type: 'Tag',
                  properties: { label: `节点${i + 1}` },
                }));
                const links = [] as any[];
                for (let i = 0; i < ids.length; i++) {
                  links.push({
                    id: uuidv4(),
                    label: `连线${i + 1}`,
                    type: 'Edge',
                    properties: {},
                    source: ids[i],
                    target: ids[(i + 2) % ids.length],
                  });
                }
                links.push({
                  id: uuidv4(),
                  label: '跨层连接',
                  type: 'Edge',
                  properties: {},
                  source: ids[0],
                  target: ids[4],
                });
                return { nodes, links };
              }
              if (k === 'sankey') {
                const l1 = [uuidv4(), uuidv4()];
                const l2 = [uuidv4(), uuidv4(), uuidv4()];
                const l3 = [uuidv4()];
                const nodes = [
                  ...l1.map((id, i) => ({
                    id,
                    label: `源${i + 1}`,
                    name: `源${i + 1}`,
                    type: 'Tag',
                    properties: { label: `源${i + 1}` },
                  })),
                  ...l2.map((id, i) => ({
                    id,
                    label: `中间${i + 1}`,
                    name: `中间${i + 1}`,
                    type: 'Tag',
                    properties: { label: `中间${i + 1}` },
                  })),
                  ...l3.map((id, i) => ({
                    id,
                    label: `汇${i + 1}`,
                    name: `汇${i + 1}`,
                    type: 'Tag',
                    properties: { label: `汇${i + 1}` },
                  })),
                ];
                const links = [
                  { id: uuidv4(), label: '流1', type: 'Edge', properties: { value: 8 }, source: l1[0], target: l2[0] },
                  { id: uuidv4(), label: '流2', type: 'Edge', properties: { value: 5 }, source: l1[0], target: l2[1] },
                  { id: uuidv4(), label: '流3', type: 'Edge', properties: { value: 3 }, source: l1[1], target: l2[1] },
                  { id: uuidv4(), label: '流4', type: 'Edge', properties: { value: 6 }, source: l1[1], target: l2[2] },
                  { id: uuidv4(), label: '流5', type: 'Edge', properties: { value: 10 }, source: l2[0], target: l3[0] },
                  { id: uuidv4(), label: '流6', type: 'Edge', properties: { value: 4 }, source: l2[1], target: l3[0] },
                  { id: uuidv4(), label: '流7', type: 'Edge', properties: { value: 7 }, source: l2[2], target: l3[0] },
                ];
                return { nodes, links };
              }
              if (k === 'radial') {
                const center = uuidv4();
                const rays = Array.from({ length: 10 }).map(() => uuidv4());
                const nodes = [
                  { id: center, label: '中心', name: '中心', type: 'Tag', properties: { label: '中心' } },
                  ...rays.map((id, i) => ({
                    id,
                    label: `射线${i + 1}`,
                    name: `射线${i + 1}`,
                    type: 'Tag',
                    properties: { label: `射线${i + 1}` },
                  })),
                ];
                const links = rays.map((id) => ({
                  id: uuidv4(),
                  label: '连接',
                  type: 'Edge',
                  properties: {},
                  source: center,
                  target: id,
                }));
                return { nodes, links };
              }
              if (k === 'compactTree') {
                const ids = Array.from({ length: 15 }).map(() => uuidv4());
                const nodes = ids.map((id, i) => ({
                  id,
                  label: `T${i + 1}`,
                  name: `T${i + 1}`,
                  type: 'Tag',
                  properties: { label: `T${i + 1}` },
                }));
                const links = [] as any[];
                for (let i = 0; i < 7; i++) {
                  const left = 2 * i + 1;
                  const right = 2 * i + 2;
                  if (left < ids.length)
                    links.push({
                      id: uuidv4(),
                      label: 'L',
                      type: 'Edge',
                      properties: {},
                      source: ids[i],
                      target: ids[left],
                    });
                  if (right < ids.length)
                    links.push({
                      id: uuidv4(),
                      label: 'R',
                      type: 'Edge',
                      properties: {},
                      source: ids[i],
                      target: ids[right],
                    });
                }
                return { nodes, links };
              }
              if (k === 'indentTree') {
                const ids = Array.from({ length: 10 }).map(() => uuidv4());
                const nodes = ids.map((id, i) => ({
                  id,
                  label: `层级${i + 1}`,
                  name: `层级${i + 1}`,
                  type: 'Tag',
                  properties: { label: `层级${i + 1}` },
                }));
                const links = ids.slice(1).map((id, i) => ({
                  id: uuidv4(),
                  label: '下一层',
                  type: 'Edge',
                  properties: {},
                  source: ids[i],
                  target: id,
                }));
                return { nodes, links };
              }
              if (k === 'pack') {
                const root = uuidv4();
                const cA = uuidv4();
                const cB = uuidv4();
                const aMembers = Array.from({ length: 6 }).map(() => uuidv4());
                const bMembers = Array.from({ length: 5 }).map(() => uuidv4());
                const nodes = [
                  { id: root, label: '集群', name: '集群', type: 'Tag', properties: { label: '集群' } },
                  { id: cA, label: 'A组', name: 'A组', type: 'Tag', properties: { label: 'A组' } },
                  { id: cB, label: 'B组', name: 'B组', type: 'Tag', properties: { label: 'B组' } },
                  ...aMembers.map((id, i) => ({
                    id,
                    label: `A${i + 1}`,
                    name: `A${i + 1}`,
                    type: 'Tag',
                    properties: { label: `A${i + 1}` },
                  })),
                  ...bMembers.map((id, i) => ({
                    id,
                    label: `B${i + 1}`,
                    name: `B${i + 1}`,
                    type: 'Tag',
                    properties: { label: `B${i + 1}` },
                  })),
                ];
                const links = [
                  { id: uuidv4(), label: '集群-A组', type: 'Edge', properties: {}, source: root, target: cA },
                  { id: uuidv4(), label: '集群-B组', type: 'Edge', properties: {}, source: root, target: cB },
                  ...aMembers.map((m) => ({
                    id: uuidv4(),
                    label: 'A组成员',
                    type: 'Edge',
                    properties: {},
                    source: cA,
                    target: m,
                  })),
                  ...bMembers.map((m) => ({
                    id: uuidv4(),
                    label: 'B组成员',
                    type: 'Edge',
                    properties: {},
                    source: cB,
                    target: m,
                  })),
                ];
                return { nodes, links };
              }
              if (k === 'org') {
                const boss = uuidv4();
                const dept1 = uuidv4();
                const dept2 = uuidv4();
                const e1 = uuidv4();
                const e2 = uuidv4();
                const e3 = uuidv4();
                const e4 = uuidv4();
                const nodes = [
                  { id: boss, label: '总经理', name: '总经理', type: 'Tag', properties: { label: '总经理' } },
                  { id: dept1, label: '技术部', name: '技术部', type: 'Tag', properties: { label: '技术部' } },
                  { id: dept2, label: '运营部', name: '运营部', type: 'Tag', properties: { label: '运营部' } },
                  { id: e1, label: '前端', name: '前端', type: 'Tag', properties: { label: '前端' } },
                  { id: e2, label: '后端', name: '后端', type: 'Tag', properties: { label: '后端' } },
                  { id: e3, label: '市场', name: '市场', type: 'Tag', properties: { label: '市场' } },
                  { id: e4, label: '客服', name: '客服', type: 'Tag', properties: { label: '客服' } },
                ];
                const links = [
                  { id: uuidv4(), label: '领导-技术部', type: 'Edge', properties: {}, source: boss, target: dept1 },
                  { id: uuidv4(), label: '领导-运营部', type: 'Edge', properties: {}, source: boss, target: dept2 },
                  { id: uuidv4(), label: '技术部-前端', type: 'Edge', properties: {}, source: dept1, target: e1 },
                  { id: uuidv4(), label: '技术部-后端', type: 'Edge', properties: {}, source: dept1, target: e2 },
                  { id: uuidv4(), label: '运营部-市场', type: 'Edge', properties: {}, source: dept2, target: e3 },
                  { id: uuidv4(), label: '运营部-客服', type: 'Edge', properties: {}, source: dept2, target: e4 },
                ];
                return { nodes, links };
              }
              if (k === 'mindMap') {
                const center = uuidv4();
                const cats = ['需求', '设计', '实现', '测试'].map(() => uuidv4());
                const sub1 = Array.from({ length: 3 }).map(() => uuidv4());
                const sub2 = Array.from({ length: 3 }).map(() => uuidv4());
                const sub3 = Array.from({ length: 3 }).map(() => uuidv4());
                const sub4 = Array.from({ length: 3 }).map(() => uuidv4());
                const nodes = [
                  { id: center, label: '主题', name: '主题', type: 'Tag', properties: { label: '主题' } },
                  { id: cats[0], label: '需求', name: '需求', type: 'Tag', properties: { label: '需求' } },
                  { id: cats[1], label: '设计', name: '设计', type: 'Tag', properties: { label: '设计' } },
                  { id: cats[2], label: '实现', name: '实现', type: 'Tag', properties: { label: '实现' } },
                  { id: cats[3], label: '测试', name: '测试', type: 'Tag', properties: { label: '测试' } },
                  ...sub1.map((id, i) => ({
                    id,
                    label: `需${i + 1}`,
                    name: `需${i + 1}`,
                    type: 'Tag',
                    properties: { label: `需${i + 1}` },
                  })),
                  ...sub2.map((id, i) => ({
                    id,
                    label: `设${i + 1}`,
                    name: `设${i + 1}`,
                    type: 'Tag',
                    properties: { label: `设${i + 1}` },
                  })),
                  ...sub3.map((id, i) => ({
                    id,
                    label: `实${i + 1}`,
                    name: `实${i + 1}`,
                    type: 'Tag',
                    properties: { label: `实${i + 1}` },
                  })),
                  ...sub4.map((id, i) => ({
                    id,
                    label: `测${i + 1}`,
                    name: `测${i + 1}`,
                    type: 'Tag',
                    properties: { label: `测${i + 1}` },
                  })),
                ];
                const links = [
                  { id: uuidv4(), label: '中心-需求', type: 'Edge', properties: {}, source: center, target: cats[0] },
                  { id: uuidv4(), label: '中心-设计', type: 'Edge', properties: {}, source: center, target: cats[1] },
                  { id: uuidv4(), label: '中心-实现', type: 'Edge', properties: {}, source: center, target: cats[2] },
                  { id: uuidv4(), label: '中心-测试', type: 'Edge', properties: {}, source: center, target: cats[3] },
                  ...sub1.map((id) => ({
                    id: uuidv4(),
                    label: '需求-子项',
                    type: 'Edge',
                    properties: {},
                    source: cats[0],
                    target: id,
                  })),
                  ...sub2.map((id) => ({
                    id: uuidv4(),
                    label: '设计-子项',
                    type: 'Edge',
                    properties: {},
                    source: cats[1],
                    target: id,
                  })),
                  ...sub3.map((id) => ({
                    id: uuidv4(),
                    label: '实现-子项',
                    type: 'Edge',
                    properties: {},
                    source: cats[2],
                    target: id,
                  })),
                  ...sub4.map((id) => ({
                    id: uuidv4(),
                    label: '测试-子项',
                    type: 'Edge',
                    properties: {},
                    source: cats[3],
                    target: id,
                  })),
                ];
                return { nodes, links };
              }
              return { nodes: [], links: [] };
            };
          const data = gen(t);
          // gv.clearAll();
          // gv.addGraph({ nodes: data.nodes, links: data.links });
          gv.graphData(data);
          
          if (['hierarchy', 'flow', 'org', 'mindMap', 'compactTree', 'indentTree', 'sankey', 'dagre'].includes(t)) {
            gv.dagMode('td');
          } else if (t === 'dagre-lr') {
            gv.dagMode('lr');
          } else {
            gv.dagMode(null);
          }
          gv.numDimensions(2); // re-heat
          return;
        }
        
        // For other layouts or if not in specials list
        gv.dagMode(null);
        gv.numDimensions(2);
      }
    },
    [sketchModel.editor, editorRef.current],
  );

    const applyNormal = useCallback(() => {
      const gv = gvRef.current;
      if (gv) {
        gv.dagMode(null);
        // Reset to normal data
        const d = sketchModel.editor?.schema?.getData?.() || { nodes: [], lines: [] };
        const nodes = (d.nodes || []).map((n: any) => ({
          id: n.uuid,
          label: n.name,
          name: n.name,
          type: 'Tag',
          properties: { label: n.name },
          color: n.fill,
          fill: n.fill,
          strokeColor: n.strokeColor,
        }));
        const links = (d.lines || []).map((l: any) => ({
          id: l.uuid,
          label: l.name,
          type: 'Edge',
          properties: {},
          source: l.from,
          target: l.to,
        }));
        gv.graphData({ nodes, links });
        return;
      }
      const editor = sketchModel.editor;
      if (!editor) return;
      editor.schema.format();
      editor.graph.line.update();
      editor.controller.autoFit();
    }, [sketchModel.editor]);

    const showOnlySelected = useCallback(
      (target?: any) => {
        const gv = gvRef.current;
        if (!gv) return;
        const d = sketchModel.editor?.schema?.getData?.() || { nodes: [], lines: [] };
        const id =
          target?.data?.id || target?.data?.uuid || target?.data?.properties?.id || target?.data?.properties?.uuid;
        if (!id) return;
        const nodeMap = new Map((d.nodes || []).map((n: any) => [n.uuid, n]));
        const linksAll = d.lines || [];
        if (target?.type === 'link') {
          const sId = target?.data?.source?.id || target?.data?.source;
          const tId = target?.data?.target?.id || target?.data?.target;
          const keepNodes = [sId, tId].filter(Boolean);
          const nodes = keepNodes.map((nid) => nodeMap.get(nid)).filter(Boolean);
          const links = linksAll.filter((l: any) => l.uuid === (target?.data?.id || target?.data?.uuid));
          const nodesG = nodes.map((n: any) => ({
            id: n.uuid,
            label: n.name,
            name: n.name,
            type: 'Tag',
            properties: { label: n.name },
            color: n.fill,
            fill: n.fill,
            strokeColor: n.strokeColor,
          }));
          const linksG = links.map((l: any) => ({
            id: l.uuid,
            label: l.name,
            type: 'Edge',
            properties: {},
            source: l.from,
            target: l.to,
          }));
          gv.graphData({ nodes: nodesG, links: linksG });
          return;
        }
        const neighborIds = new Set<string>();
        neighborIds.add(id);
        linksAll.forEach((l: any) => {
          if (l.from === id) neighborIds.add(l.to);
          if (l.to === id) neighborIds.add(l.from);
        });
        const nodes = Array.from(neighborIds)
          .map((nid) => nodeMap.get(nid))
          .filter(Boolean);
        const links = linksAll.filter((l: any) => neighborIds.has(l.from) && neighborIds.has(l.to));
        const nodesG = nodes.map((n: any) => ({
          id: n.uuid,
          label: n.name,
          name: n.name,
          type: 'Tag',
          properties: { label: n.name },
          color: n.fill,
          fill: n.fill,
          strokeColor: n.strokeColor,
        }));
        const linksG = links.map((l: any) => ({
          id: l.uuid,
          label: l.name,
          type: 'Edge',
          properties: {},
          source: l.from,
          target: l.to,
        }));
        gv.graphData({ nodes: nodesG, links: linksG });
      },
      [sketchModel.editor],
    );

    const hideSelected = useCallback(
      (target?: any) => {
        pushHistory();
        const gv = gvRef.current;
        if (!gv) return;
        const { nodes, links } = gv.graphData();
        
        const nodesToRemove = new Set<string>();
        
        if (target) {
          if (target.type === 'link') {
            const id = target.data?.id || target.data?.uuid;
            const newLinks = links.filter((l: any) => l.id !== id);
            gv.graphData({ nodes, links: newLinks });
            return;
          } else {
            const id = target.data?.id || target.data?.uuid;
            if (id) nodesToRemove.add(id);
          }
        } else {
          nodes.filter((n: any) => n.showSelected).forEach((n: any) => nodesToRemove.add(n.id));
        }

        if (nodesToRemove.size === 0) return;

        const newNodes = nodes.filter((n: any) => !nodesToRemove.has(n.id));
        const newLinks = links.filter((l: any) => {
          const s = typeof l.source === 'object' ? l.source.id : l.source;
          const t = typeof l.target === 'object' ? l.target.id : l.target;
          return !nodesToRemove.has(s) && !nodesToRemove.has(t);
        });
        
        gv.graphData({ nodes: newNodes, links: newLinks });
      },
      [pushHistory],
    );

    const invertSelection = useCallback(() => {
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes } = gv.graphData();
      if (Array.isArray(nodes)) {
        nodes.forEach((n: any) => {
          n.showSelected = !n.showSelected;
        });
        // Trigger update
        gv.nodeColor(gv.nodeColor());
      }
    }, []);

    const downloadImage = useCallback(() => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const domtoimage = require('dom-to-image');
        const el = gvContainerRef.current;
        if (!el) return;
        domtoimage.toPng(el, { bgcolor: '#FFFFFF' }).then((url: string) => {
          const a = document.createElement('a');
          a.href = url;
          a.download = 'graph.png';
          a.click();
        });
      } catch (error) {
        console.warn('Download image failed:', error);
      }
    }, []);

    const setNodeSizeByWeight = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();
      nodes.forEach((n: any) => {
        const inDegree = links.filter((l: any) => (typeof l.target === 'object' ? l.target.id : l.target) === n.id).length;
        const outDegree = links.filter((l: any) => (typeof l.source === 'object' ? l.source.id : l.source) === n.id).length;
        const weight = inDegree + outDegree;
        n.val = 5 + weight * 0.5;
      });
      gv.nodeVal(gv.nodeVal()); // Update visual only
    }, [pushHistory]);

    const resetNodeSize = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes } = gv.graphData();
      nodes.forEach((n: any) => {
        n.val = 5;
      });
      gv.nodeVal(gv.nodeVal()); // Update visual only
    }, [pushHistory]);

    const clusterEdges = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();
      const groups: Record<string, any[]> = {};
      links.forEach((l: any) => {
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        const key = `${s}-${t}-${l.type || 'edge'}`;
        if (!groups[key]) groups[key] = [];
        groups[key].push(l);
      });
      const newLinks: any[] = [];
      Object.values(groups).forEach((group) => {
        if (group.length > 1) {
          const first = group[0];
          newLinks.push({
            ...first,
            id: `cluster-${first.id}`,
            label: `${first.label || ''} (${group.length})`,
            _clustered: group,
          });
        } else {
          newLinks.push(group[0]);
        }
      });
      gv.graphData({ nodes, links: newLinks });
    }, [pushHistory]);

    const cancelClusterEdges = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();
      let newLinks: any[] = [];
      links.forEach((l: any) => {
        if (l._clustered) {
          newLinks = newLinks.concat(l._clustered);
        } else {
          newLinks.push(l);
        }
      });
      gv.graphData({ nodes, links: newLinks });
    }, [pushHistory]);

    const highlightIsolated = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();
      
      // Reset particles
      links.forEach((l: any) => { l._forceParticles = false; });

      nodes.forEach((n: any) => {
        const degree = links.filter(
          (l: any) =>
            (typeof l.source === 'object' ? l.source.id : l.source) === n.id ||
            (typeof l.target === 'object' ? l.target.id : l.target) === n.id,
        ).length;
        if (degree === 0) {
          n.showSelected = true;
        } else {
          n.showSelected = false;
        }
      });
      
      gv.nodeColor(gv.nodeColor()); // Trigger node redraw
      gv.linkColor(gv.linkColor()).linkWidth(gv.linkWidth()); // Trigger link redraw
      
      // Force update particles
      gv.linkDirectionalParticles((l: any) => ((showParticlesRef.current && l.showSelected) || l._forceParticles ? 4 : 0));
      gv.linkDirectionalParticleSpeed((l: any) => ((showParticlesRef.current && l.showSelected) || l._forceParticles ? 0.005 : 0));
    }, [pushHistory]);

    const highlightHangEdges = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();
      
      // Reset particles
      links.forEach((l: any) => { l._forceParticles = false; });

      nodes.forEach((n: any) => {
        const degree = links.filter(
          (l: any) =>
            (typeof l.source === 'object' ? l.source.id : l.source) === n.id ||
            (typeof l.target === 'object' ? l.target.id : l.target) === n.id,
        ).length;
        
        if (degree > 0) {
          n.showSelected = true;
          // Particles for connected edges
          links.forEach((l: any) => {
            const s = typeof l.source === 'object' ? l.source.id : l.source;
            const t = typeof l.target === 'object' ? l.target.id : l.target;
            if (s === n.id || t === n.id) {
              l._forceParticles = true;
            }
          });
        } else {
          n.showSelected = false;
        }
      });
      
      gv.nodeColor(gv.nodeColor()); // Trigger node redraw
      gv.linkColor(gv.linkColor()).linkWidth(gv.linkWidth()); // Trigger link redraw
      
      // Force update particles
      gv.linkDirectionalParticles((l: any) => ((showParticlesRef.current && l.showSelected) || l._forceParticles ? 4 : 0));
      gv.linkDirectionalParticleSpeed((l: any) => ((showParticlesRef.current && l.showSelected) || l._forceParticles ? 0.005 : 0));
    }, [pushHistory]);

    const highlightCycles = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();
      
      links.forEach((l: any) => { l._forceParticles = false; });
      
      const pairs = new Set<string>();
      const cycleLinks = new Set<string>();

      links.forEach((l: any) => {
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        const reverse = links.find((rl: any) => {
          const rs = typeof rl.source === 'object' ? rl.source.id : rl.source;
          const rt = typeof rl.target === 'object' ? rl.target.id : rl.target;
          return rs === t && rt === s;
        });
        if (reverse) {
          pairs.add(s);
          pairs.add(t);
          cycleLinks.add(l.id);
          cycleLinks.add(reverse.id);
        }
      });
      
      nodes.forEach((n: any) => {
        if (pairs.has(n.id)) {
          n.showSelected = true;
        } else {
          n.showSelected = false;
        }
      });

      links.forEach((l: any) => {
        if (cycleLinks.has(l.id)) {
          l._forceParticles = true;
        }
      });

      gv.nodeColor(gv.nodeColor()); // Trigger node redraw
      gv.linkColor(gv.linkColor()).linkWidth(gv.linkWidth()); // Trigger link redraw
      
      // Force update particles
      gv.linkDirectionalParticles((l: any) => ((showParticlesRef.current && l.showSelected) || l._forceParticles ? 4 : 0));
      gv.linkDirectionalParticleSpeed((l: any) => ((showParticlesRef.current && l.showSelected) || l._forceParticles ? 0.005 : 0));
    }, [pushHistory]);

    const nStepDetection = useCallback(
      ({ showPath, steps }: { showPath: boolean; steps: number }) => {
        pushHistory();
        const gv = gvRef.current;
        if (!gv) return;
        const { nodes, links } = gv.graphData();
        const selected = nodes.filter((n: any) => n.showSelected);
        if (selected.length === 0) return;
        
        // Reset particles and selection for links first
        links.forEach((l: any) => { 
          l._forceParticles = false; 
          l.showSelected = false;
        });
        
        const visited = new Set<string>();
        const queue: { id: string; step: number }[] = selected.map((n: any) => ({ id: n.id, step: 0 }));
        selected.forEach((n: any) => visited.add(n.id));

        const pathLinks = new Set<string>();

        while (queue.length > 0) {
          const { id, step } = queue.shift()!;
          if (step >= steps) continue;

          links.forEach((l: any) => {
            const s = typeof l.source === 'object' ? l.source.id : l.source;
            const t = typeof l.target === 'object' ? l.target.id : l.target;

            if (s === id && !visited.has(t)) {
              visited.add(t);
              queue.push({ id: t, step: step + 1 });
              pathLinks.add(l.id);
            }
            if (t === id && !visited.has(s)) {
              visited.add(s);
              queue.push({ id: s, step: step + 1 });
              pathLinks.add(l.id);
            }
          });
        }

        nodes.forEach((n: any) => {
          if (visited.has(n.id)) {
            n.showSelected = true;
          }
        });

        if (showPath) {
          links.forEach((l: any) => {
            if (pathLinks.has(l.id)) {
              l.showSelected = true;
              l._forceParticles = true;
            }
          });
        }
        
        gv.nodeColor(gv.nodeColor()); // Trigger node redraw
        gv.linkColor(gv.linkColor()).linkWidth(gv.linkWidth()); // Trigger link redraw
        
        // Force update particles
        gv.linkDirectionalParticles((l: any) => ((showParticlesRef.current && l.showSelected) || l._forceParticles ? 4 : 0));
        gv.linkDirectionalParticleSpeed((l: any) => ((showParticlesRef.current && l.showSelected) || l._forceParticles ? 0.005 : 0));
      },
      [pushHistory],
    );

    const clusterEdgesSelected = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();
      const selectedIds = new Set(nodes.filter((n: any) => n.showSelected).map((n: any) => n.id));
      if (selectedIds.size < 2) return;

      const groups: Record<string, any[]> = {};
      const keptLinks: any[] = [];

      links.forEach((l: any) => {
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        if (selectedIds.has(s) && selectedIds.has(t)) {
          const key = `${s}-${t}-${l.type || 'edge'}`;
          if (!groups[key]) groups[key] = [];
          groups[key].push(l);
        } else {
          keptLinks.push(l);
        }
      });

      const hasClusterable = Object.values(groups).some((group) => group.length > 1);
      if (!hasClusterable) {
        message.info('没有符合条件的聚合边');
        return;
      }

      const newLinks = [...keptLinks];
      Object.values(groups).forEach((group) => {
        if (group.length > 1) {
          const first = group[0];
          newLinks.push({
            ...first,
            id: `cluster-${first.id}`,
            label: `${first.label || ''} (${group.length})`,
            _clustered: group,
          });
        } else {
          newLinks.push(group[0]);
        }
      });
      gv.graphData({ nodes, links: newLinks });
    }, [pushHistory, message]);

    const cancelClusterEdgesSelected = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();
      const selectedIds = new Set(nodes.filter((n: any) => n.showSelected).map((n: any) => n.id));

      let newLinks: any[] = [];
      links.forEach((l: any) => {
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        if (l._clustered && (selectedIds.has(s) || selectedIds.has(t))) {
          newLinks = newLinks.concat(l._clustered);
        } else {
          newLinks.push(l);
        }
      });
      gv.graphData({ nodes, links: newLinks });
    }, [pushHistory]);

    const hideOthers = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();
      const selectedIds = new Set(nodes.filter((n: any) => n.showSelected).map((n: any) => n.id));

      const newNodes = nodes.filter((n: any) => selectedIds.has(n.id));
      const newLinks = links.filter((l: any) => {
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        return selectedIds.has(s) && selectedIds.has(t);
      });
      gv.graphData({ nodes: newNodes, links: newLinks });
    }, [pushHistory]);

    const undo = useCallback(() => {
      if (historyRef.current.length === 0) return;
      const gv = gvRef.current;
      if (!gv) return;
      const currentData = gv.graphData();
      redoStackRef.current.push({
        nodes: currentData.nodes.map((n: any) => ({ ...n })),
        links: currentData.links.map((l: any) => ({ ...l })),
      });
      const prevState = historyRef.current.pop();
      
      // Reset velocity to prevent jumping
      prevState.nodes.forEach((n: any) => {
        n.vx = 0;
        n.vy = 0;
      });
      
      gv.graphData(prevState);
      
      // Stop simulation to keep restored positions stable
      if (gv.d3AlphaTarget) gv.d3AlphaTarget(0); 
      if (gv.d3VelocityDecay) gv.d3VelocityDecay(1);

      // Refresh visuals
      gv.nodeColor(gv.nodeColor());
      gv.linkColor(gv.linkColor());
      gv.linkDirectionalParticles(gv.linkDirectionalParticles());
      
      onSelectionChange?.();
    }, [onSelectionChange]);

    const redo = useCallback(() => {
      if (redoStackRef.current.length === 0) return;
      const gv = gvRef.current;
      if (!gv) return;
      const currentData = gv.graphData();
      historyRef.current.push({
        nodes: currentData.nodes.map((n: any) => ({ ...n })),
        links: currentData.links.map((l: any) => ({ ...l })),
      });
      const nextState = redoStackRef.current.pop();
      
       // Reset velocity
      nextState.nodes.forEach((n: any) => {
        n.vx = 0;
        n.vy = 0;
      });

      gv.graphData(nextState);
      
      if (gv.d3AlphaTarget) gv.d3AlphaTarget(0);
      if (gv.d3VelocityDecay) gv.d3VelocityDecay(1);
      
      gv.nodeColor(gv.nodeColor());
      gv.linkColor(gv.linkColor());
      gv.linkDirectionalParticles(gv.linkDirectionalParticles());

      onSelectionChange?.();
    }, [onSelectionChange]);

    const search = useCallback(
      (value: string) => {
        const gv = gvRef.current;
        if (!gv) return;
        const { nodes } = gv.graphData();
        let found = false;
        nodes.forEach((n: any) => {
          if (n.id === value || (n.properties && Object.values(n.properties).some((v) => String(v).includes(value)))) {
            n.showSelected = true;
            found = true;
          }
        });
        if (found) {
          gv.nodeColor(gv.nodeColor());
          onSelectionChange?.();
        }
      },
      [onSelectionChange],
    );

    const selectByTag = useCallback(
      (tag: string) => {
        const gv = gvRef.current;
        if (!gv) return;
        const { nodes } = gv.graphData();
        let found = false;
        console.log('Selecting by tag:', tag);
        nodes.forEach((n: any) => {
          // Debugging: log node structure to confirm where tag information is stored
          // console.log('Node check:', n); 
          // Check properties if tag not in label/name
          // Prioritize label/name as type is often 'Tag'
          const nodeTag = n.label || n.name || n.tag || 'default';
          // If tag is stored in properties
          const propertyTag = n.properties?.tag || n.properties?.label; 
          
          if (nodeTag === tag || propertyTag === tag) {
            n.showSelected = true;
            found = true;
          }
        });
        if (found) {
          console.log('Found nodes for tag:', tag);
          gv.nodeColor(gv.nodeColor());
          onSelectionChange?.();
        } else {
          console.log('No nodes found for tag:', tag);
        }
      },
      [onSelectionChange],
    );

    const selectByEdgeType = useCallback(
      (type: string) => {
        const gv = gvRef.current;
        if (!gv) return;
        const { links } = gv.graphData();
        let found = false;
        console.log('Selecting by edge type:', type);
        links.forEach((l: any) => {
           // Debugging: log link structure
           // console.log('Link check:', l);
           // Prioritize label/name over type because type is often hardcoded to 'Edge' in mapping
           const edgeType = l.label || l.name || l.type || 'default';
           if (edgeType === type) {
             l.showSelected = true;
             found = true;
           }
        });
        if (found) {
          console.log('Found edges for type:', type);
          gv.linkColor(gv.linkColor())
            .linkWidth(gv.linkWidth())
            .linkDirectionalParticles(gv.linkDirectionalParticles())
            .linkDirectionalParticleSpeed(gv.linkDirectionalParticleSpeed());
          onSelectionChange?.();
        } else {
          console.log('No edges found for type:', type);
        }
      },
      [onSelectionChange],
    );

    const snapshot = useCallback((name: string, remark: string) => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const domtoimage = require('dom-to-image');
        const el = gvContainerRef.current;
        if (!el) return;
        domtoimage.toPng(el, { bgcolor: '#FFFFFF' }).then((url: string) => {
          const a = document.createElement('a');
          a.href = url;
          const fileName = remark ? `${name || 'snapshot'}-${remark}.png` : `${name || 'snapshot'}.png`;
          a.download = fileName;
          a.click();
        });
      } catch (error) {
        console.warn('Snapshot failed:', error);
      }
    }, []);

    const getThumbnail = useCallback(() => {
      return new Promise<string>((resolve, reject) => {
        try {
          const el = gvContainerRef.current;
          if (!el) {
            reject('No container');
            return;
          }
          const canvas = el.querySelector('canvas');
          if (canvas) {
            try {
              const url = canvas.toDataURL('image/png');
              resolve(url);
              return;
            } catch (err) {
              console.warn('Canvas toDataURL failed', err);
            }
          }
          
          // Fallback to dom-to-image if canvas method fails or canvas not found
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const domtoimage = require('dom-to-image');
          domtoimage.toPng(el, { bgcolor: '#FFFFFF', quality: 0.5 }).then((url: string) => {
            resolve(url);
          }).catch((err: any) => reject(err));
        } catch (error) {
          reject(error);
        }
      });
    }, []);

    const exportData = useCallback(
      (type: 'csv' | 'png') => {
        if (type === 'png') {
          snapshot('export', '');
        } else {
          const gv = gvRef.current;
          if (!gv) return;
          const { nodes, links } = gv.graphData();
          let csv = 'Type,ID,Name,Source,Target\n';
          nodes.forEach((n: any) => {
            csv += `Node,${n.id},${n.name || ''},,\n`;
          });
          links.forEach((l: any) => {
            const s = typeof l.source === 'object' ? l.source.id : l.source;
            const t = typeof l.target === 'object' ? l.target.id : l.target;
            csv += `Edge,${l.id},${l.label || ''},${s},${t}\n`;
          });
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'graph_data.csv';
          a.click();
        }
      },
      [snapshot],
    );

    const zoomIn = useCallback(() => {
    const gv = gvRef.current;
    if (!gv) return;
    const currentZoom = gv.zoom();
    gv.zoom(currentZoom * 1.2, 400);
  }, []);

  const zoomOut = useCallback(() => {
    const gv = gvRef.current;
    if (!gv) return;
    const currentZoom = gv.zoom();
    gv.zoom(currentZoom * 0.8, 400);
  }, []);

  const getSelectionStatus = useCallback(() => {
      const gv = gvRef.current;
      if (!gv) return { hasSelection: false, hasMultiSelection: false, selectedNodes: 0, selectedEdges: 0, canUndo: false, canRedo: false };
      const { nodes, links } = gv.graphData();
      const selectedNodes = nodes.filter((n: any) => n.showSelected);
      const selectedEdges = links.filter((l: any) => l.showSelected);
      return {
        hasSelection: selectedNodes.length > 0 || selectedEdges.length > 0,
        hasMultiSelection: selectedNodes.length + selectedEdges.length > 1,
        selectedNodes: selectedNodes.length,
        selectedEdges: selectedEdges.length,
        canUndo: historyRef.current.length > 0,
        canRedo: redoStackRef.current.length > 0,
      };
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        applyOverview,
        applyNormal,
        showOnlySelected,
        hideSelected,
        invertSelection,
        downloadImage,
        setNodeSizeByWeight,
        resetNodeSize,
        clusterEdges,
        cancelClusterEdges,
        highlightIsolated,
        highlightHangEdges,
        highlightCycles,
        nStepDetection,
        clusterEdgesSelected,
        cancelClusterEdgesSelected,
        hideOthers,
        undo,
        redo,
        search,
        snapshot,
        exportData,
        zoomIn,
        zoomOut,
        getSelectionStatus,
        getThumbnail,
        toggleParticles: (enable: boolean) => {
          showParticlesRef.current = enable;
          const gv = gvRef.current;
          if (gv) {
             // Trigger re-evaluation of link properties by passing a new function reference or just re-setting
             gv.linkDirectionalParticles(gv.linkDirectionalParticles())
               .linkDirectionalParticleSpeed(gv.linkDirectionalParticleSpeed());
          }
        },
        selectByTag,
        selectByEdgeType,
      }),
      [
        applyOverview,
        applyNormal,
        showOnlySelected,
        hideSelected,
        invertSelection,
        downloadImage,
        setNodeSizeByWeight,
        resetNodeSize,
        clusterEdges,
        cancelClusterEdges,
        highlightIsolated,
        highlightHangEdges,
        highlightCycles,
        nStepDetection,
        clusterEdgesSelected,
        cancelClusterEdgesSelected,
        hideOthers,
        undo,
        redo,
        search,
        snapshot,
        exportData,
        zoomIn,
        zoomOut,
        getSelectionStatus,
        getThumbnail,
        selectByTag,
        selectByEdgeType,
      ],
    );
    useEffect(() => {
      let canceled = false;
      const initGraphVis = async (overlay: HTMLDivElement) => {
        gvContainerRef.current = overlay;
        // Prevent default context menu globally on the container
        overlay.addEventListener('contextmenu', (e) => e.preventDefault());

        // Custom Tooltip Setup
        let tooltipEl = document.getElementById('sketch-view-tooltip');
        if (!tooltipEl) {
          tooltipEl = document.createElement('div');
          tooltipEl.id = 'sketch-view-tooltip';
          tooltipEl.style.position = 'fixed';
          tooltipEl.style.zIndex = '9999';
          tooltipEl.style.pointerEvents = 'none';
          tooltipEl.style.display = 'none';
          document.body.appendChild(tooltipEl);
        }
        const onMouseMove = (e: MouseEvent) => {
          if (tooltipEl && tooltipEl.style.display !== 'none') {
            tooltipEl.style.left = `${e.clientX + 10}px`;
            tooltipEl.style.top = `${e.clientY + 10}px`;
          }
        };
        overlay.addEventListener('mousemove', onMouseMove);
        tooltipCleanupRef.current = () => {
          overlay.removeEventListener('mousemove', onMouseMove);
          if (tooltipEl) tooltipEl.style.display = 'none';
        };
        
        let hoverState: 'node' | 'link' | null = null;

        try {
          const gv = ForceGraph()(overlay)
            .width(overlay.offsetWidth)
            .height(overlay.offsetHeight)
            .backgroundColor('#fff')
            .nodeId('id')
            .nodeLabel(() => '')
            .linkLabel(() => '')
            .onNodeHover((node: any) => {
              const el = document.getElementById('sketch-view-tooltip');
              if (!el) return;
              if (node) {
                hoverState = 'node';
                overlay.style.cursor = 'pointer';
                const props = node.properties || {};
                const propStr = Object.entries(props)
                  .map(([k, v]) => `<div><span style="color:#aaa">${k}:</span> ${v}</div>`)
                  .join('');
                el.innerHTML = `
                  <div style="padding:8px; background:#fff; color:#333; border-radius:4px; font-size:12px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); border: 1px solid #f0f0f0;">
                    <div style="font-weight:bold; margin-bottom:4px; border-bottom:1px solid #eee; padding-bottom:4px;">${node.name || node.label || node.id}</div>
                    <div style="margin-bottom:4px; color:#999;">ID: ${node.id}</div>
                    ${propStr}
                  </div>
                `;
                el.style.display = 'block';
              } else {
                if (hoverState === 'node') {
                  hoverState = null;
                  overlay.style.cursor = null;
                  el.style.display = 'none';
                }
              }
            })
            .onLinkHover((link: any) => {
              const el = document.getElementById('sketch-view-tooltip');
              if (!el) return;
              if (hoverState === 'node') return;
              
              if (link) {
                hoverState = 'link';
                overlay.style.cursor = 'pointer';
                const props = link.properties || {};
                const propStr = Object.entries(props)
                  .map(([k, v]) => `<div><span style="color:#aaa">${k}:</span> ${v}</div>`)
                  .join('');
                el.innerHTML = `
                  <div style="padding:8px; background:#fff; color:#333; border-radius:4px; font-size:12px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); border: 1px solid #f0f0f0;">
                    <div style="font-weight:bold; margin-bottom:4px; border-bottom:1px solid #eee; padding-bottom:4px;">${link.label || link.type}</div>
                    <div style="margin-bottom:4px; color:#999;">ID: ${link.id}</div>
                    ${propStr}
                  </div>
                `;
                el.style.display = 'block';
              } else {
                if (hoverState === 'link') {
                  hoverState = null;
                  overlay.style.cursor = null;
                  el.style.display = 'none';
                }
              }
            })
            .nodeVal(5)
            .nodeRelSize(4)
            .linkSource('source')
            .linkTarget('target')
            .linkColor((link: any) => link.showSelected ? '#1890ff' : '#999')
            .linkWidth((link: any) => link.showSelected ? 3 : 1.5)
            .linkDirectionalArrowLength(3.5)
            .linkDirectionalArrowRelPos(1)
            .linkDirectionalParticles((link: any) => ((showParticlesRef.current && link.showSelected) || link._forceParticles ? 4 : 0))
            .linkDirectionalParticleSpeed((link: any) => ((showParticlesRef.current && link.showSelected) || link._forceParticles ? 0.005 : 0))
            .linkDirectionalParticleWidth(4)
            .nodePointerAreaPaint((node: any, color: string, ctx: CanvasRenderingContext2D) => {
              ctx.fillStyle = color;
              const r = 5;
              ctx.beginPath();
              ctx.arc(node.x, node.y, r + 2, 0, 2 * Math.PI, false);
              ctx.fill();
            })
            .linkPointerAreaPaint((link: any, color: string, ctx: CanvasRenderingContext2D) => {
              ctx.beginPath();
              ctx.moveTo(link.source.x, link.source.y);
              ctx.lineTo(link.target.x, link.target.y);
              ctx.strokeStyle = color;
              ctx.lineWidth = 6;
              ctx.stroke();
            })
            .onNodeClick((node: any, event: any) => {
              if (event.ctrlKey || event.altKey || event.metaKey) {
                node.showSelected = !node.showSelected;
              } else {
                const { nodes, links } = gv.graphData();
                nodes.forEach((n: any) => (n.showSelected = false));
                links.forEach((l: any) => (l.showSelected = false));
                node.showSelected = true;
              }
              gv.nodeColor(gv.nodeColor()); // trigger update
              gv.linkColor(gv.linkColor())
                .linkWidth(gv.linkWidth())
                .linkDirectionalParticles(gv.linkDirectionalParticles())
                .linkDirectionalParticleSpeed(gv.linkDirectionalParticleSpeed());
              onSelectionChange?.();
            })
            .onLinkClick((link: any, event: any) => {
              if (event.ctrlKey || event.altKey || event.metaKey) {
                link.showSelected = !link.showSelected;
              } else {
                const { nodes, links } = gv.graphData();
                nodes.forEach((n: any) => (n.showSelected = false));
                links.forEach((l: any) => (l.showSelected = false));
                link.showSelected = true;
              }
              // trigger update for link style
              gv.nodeColor(gv.nodeColor());
              gv.linkColor(gv.linkColor())
                .linkWidth(gv.linkWidth())
                .linkDirectionalParticles(gv.linkDirectionalParticles())
                .linkDirectionalParticleSpeed(gv.linkDirectionalParticleSpeed());
              onSelectionChange?.();
            })
            .onBackgroundClick(() => {
              const { nodes, links } = gv.graphData();
              let changed = false;
              nodes.forEach((n: any) => {
                if (n.showSelected) {
                  n.showSelected = false;
                  changed = true;
                }
              });
              links.forEach((l: any) => {
                if (l.showSelected) {
                  l.showSelected = false;
                  changed = true;
                }
                if (l._forceParticles) {
                  l._forceParticles = false;
                  changed = true;
                }
              });

              if (changed) {
                gv.nodeColor(gv.nodeColor());
                gv.linkColor(gv.linkColor())
                  .linkWidth(gv.linkWidth())
                  .linkDirectionalParticles(gv.linkDirectionalParticles())
                  .linkDirectionalParticleSpeed(gv.linkDirectionalParticleSpeed());
                onSelectionChange?.();
              }
            })
            .onNodeRightClick((node: any, event: any) => {
                // event.preventDefault(); // Removed to avoid passive listener error
                // const rect = overlay.getBoundingClientRect();
                // const x = event.clientX - rect.left;
                // const y = event.clientY - rect.top;
                onContextMenu(event.clientX, event.clientY, { type: 'node', data: node });
             })
             .onLinkRightClick((link: any, event: any) => {
                // event.preventDefault(); // Removed to avoid passive listener error
                // const rect = overlay.getBoundingClientRect();
                // const x = event.clientX - rect.left;
                // const y = event.clientY - rect.top;
                onContextMenu(event.clientX, event.clientY, { type: 'link', data: link });
             })
            .nodeCanvasObject((node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
               const label = node.name || node.label || '';
               const fontSize = 12 / globalScale;
               ctx.font = `${fontSize}px Sans-Serif`;
               
               // Draw node
               ctx.beginPath();
               const r = 5;
               ctx.arc(node.x, node.y, r, 0, 2 * Math.PI, false);
               ctx.fillStyle = node.color || node.fill || '#FF7875';
               ctx.fill();
               
               // Selection
               if (node.showSelected) {
                  ctx.strokeStyle = '#1890ff';
                  ctx.lineWidth = 2 / globalScale;
                  ctx.stroke();
               } else if (node.strokeColor) {
                  ctx.strokeStyle = node.strokeColor;
                  ctx.lineWidth = 1 / globalScale;
                  ctx.stroke();
               }

               // Label
               ctx.textAlign = 'center';
               ctx.textBaseline = 'middle';
               ctx.fillStyle = '#666';
               ctx.fillText(label, node.x, node.y + r + fontSize);
            });
            
          gvRef.current = gv;
          
          const d = sketchModel.editor?.schema?.getData?.() || { nodes: [], lines: [] };
          const nodes = (d.nodes || []).map((n: any) => ({
            id: n.uuid,
            label: n.name,
            name: n.name,
            type: 'Tag',
            properties: { label: n.name },
            color: n.fill,
            fill: n.fill,
            strokeColor: n.strokeColor,
          }));
          const links = (d.lines || []).map((l: any) => ({
            id: l.uuid,
            label: l.name,
            type: 'Edge',
            properties: {},
            source: l.from,
            target: l.to,
          }));
          gv.graphData({ nodes, links });
        } catch (error) {
          console.warn('Init GraphVis failed:', error);
        }
      };
      const waitAndInit = () => {
        if (canceled) return;
        const el = editorRef.current;
        if (!el) {
          setTimeout(waitAndInit, 50);
          return;
        }
        const doInit = async () => {
          const hidden = document.createElement('div');
          hidden.style.display = 'none';
          document.body.appendChild(hidden);
          await sketchModel.initEditor({ container: hidden as any, options: { mode: 'view' } as any });
          const overlay = overlayRef.current || null;
          if (!overlay) return;
          const rect = overlay.getBoundingClientRect();
          lastSizeRef.current = { w: Math.round(rect.width), h: Math.round(rect.height) };
          if (!lastSizeRef.current.w || !lastSizeRef.current.h) {
            setTimeout(waitAndInit, 50);
            return;
          }
          await initGraphVis(overlay);
          if (!overlayResizeObsRef.current) {
            overlayResizeObsRef.current = new ResizeObserver((entries: any[]) => {
              const r = entries?.[0]?.contentRect || {};
              const w = Math.round(r.width || 0);
              const h = Math.round(r.height || 0);
              if (!w || !h) return;
              const prev = lastSizeRef.current;
              if (Math.abs(w - prev.w) > 4 || Math.abs(h - prev.h) > 4) {
                lastSizeRef.current = { w, h };
                if (reinitTimerRef.current) clearTimeout(reinitTimerRef.current);
                reinitTimerRef.current = window.setTimeout(async () => {
                  const ov = overlayRef.current || overlay;
                  if (ov && gvRef.current) {
                     gvRef.current.width(w);
                     gvRef.current.height(h);
                  }
                }, 100);
              }
            });
            try {
              overlayResizeObsRef.current.observe(overlay);
            } catch (error) {
              console.warn('ResizeObserver observe failed:', error);
            }
          }
          if (canceled) return;

          const data = sketchModel.editor?.schema?.getData?.();
          if (!data?.nodes?.length && !data?.lines?.length) {
            onEmptyData();
          }
        };
        doInit();
      };
      waitAndInit();
      return () => {
        canceled = true;
        tooltipCleanupRef.current?.();
        try {
           // Cleanup ForceGraph? It is just a DOM element manipulation usually
           if (gvContainerRef.current) {
              gvContainerRef.current.innerHTML = '';
           }
        } catch (e) {
          // ignore
        }

        try {
          overlayResizeObsRef.current?.disconnect?.();
          overlayResizeObsRef.current = null;
        } catch (e) {
          // ignore
        }
        try {
          if (reinitTimerRef.current) clearTimeout(reinitTimerRef.current);
        } catch (e) {
          // ignore
        }
        try {
          tooltipCleanupRef.current?.();
        } catch (e) {
          // ignore
        }
      };
    }, []);

    useEffect(() => {
      const d = sketchModel.editor?.schema?.getData?.() || { nodes: [], lines: [] };
      const gv = gvRef.current;
      if (gv) {
        // Preserve previous positions
        const { nodes: oldNodes } = gv.graphData();
        if (oldNodes.length > 0) {
          pushHistory();
        }
        
        const posMap = new Map();
        oldNodes.forEach((n: any) => {
          posMap.set(n.id, { x: n.x, y: n.y, fx: n.fx, fy: n.fy, vx: n.vx, vy: n.vy });
        });

        const nodesG = (d.nodes || []).map((n: any) => {
          const pos = posMap.get(n.uuid);
          return {
            id: n.uuid,
            label: n.name,
            name: n.name,
            type: 'Tag',
            properties: { label: n.name },
            color: n.fill,
            fill: n.fill,
            strokeColor: n.strokeColor,
            ...(pos || {}),
            // Fix position to prevent diffusion
            fx: pos ? pos.x : undefined,
            fy: pos ? pos.y : undefined,
          };
        });
        
        const linksG = (d.lines || []).map((l: any) => {
          const source = l.from?.uuid || l.from?.id || l.from;
          const target = l.to?.uuid || l.to?.id || l.to;
          return {
            id: l.uuid,
            label: l.name,
            type: 'Edge',
            properties: {},
            source,
            target,
          };
        });

        console.log('SketchView update links:', {
           count: linksG.length,
           sample: linksG[0],
           nodesMapSize: posMap.size
        });
        
        gv.graphData({ nodes: nodesG, links: linksG });
        
        // Reset simulation params to ensure edges are rendered but nodes stay fixed
         if (gv.d3AlphaTarget) gv.d3AlphaTarget(0);
         if (gv.d3VelocityDecay) gv.d3VelocityDecay(0.07); // Default value
         if (gv.d3Alpha) {
            gv.d3Alpha(1); // Restart simulation to render edges
            // Force a few ticks to update link positions immediately
            for(let i=0; i<10; i++) gv.tickFrame(); 
         }
      }
    }, [dataVersion, sketchModel.editor, pushHistory]);
    return null;
  },
);

export default SketchView;
