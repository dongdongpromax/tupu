// SketchView：2D 图谱视图（GraphVis）封装
// 职责：
// - 初始化 GraphVis 实例并注入数据
// - 提供概览/普通模式切换、仅显示/隐藏选中、下载图片等能力
// - 监听容器尺寸变化并在必要时重建实例，确保画布尺寸与渲染一致
import React, { useEffect, useImperativeHandle, forwardRef, useCallback, useRef } from 'react';
import { App } from 'antd';
import ForceGraph from '@vesoft-inc/force-graph';

export interface SketchViewHandle {
  applyOverview: (type?: string, params?: { maxNodes: number; maxEdges: number }) => void;
  applyNormal: () => void;
  showOnlySelected: (target?: any) => void;
  hideSelected: (target?: any) => void;
  invertSelection: (target?: any) => void;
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
  getSelectionStatus: () => {
    hasSelection: boolean;
    hasMultiSelection: boolean;
    selectedNodes: number;
    selectedEdges: number;
    canUndo: boolean;
    canRedo: boolean;
    isClustered: boolean;
  };
  toggleParticles: (enable: boolean) => void;
  selectByTag: (tag: string) => void;
  selectByEdgeType: (type: string) => void;
  highlightPath: (pathData: any) => void;
}

interface Props {
  editorRef: React.RefObject<HTMLDivElement>;
  overlayRef: React.RefObject<HTMLDivElement>;
  sketchModel: any;
  onContextMenu: (x: number, y: number, target?: any) => void;
  onSelectionChange?: () => void;
  dataVersion?: number;
}

const cloneGraphData = (nodes: any[], links: any[]) => ({
  nodes: nodes.map((n: any) => ({ ...n })),
  links: links.map((l: any) => ({
    ...l,
    source: typeof l.source === 'object' ? l.source.id : l.source,
    target: typeof l.target === 'object' ? l.target.id : l.target,
  })),
});

const SketchView = forwardRef<SketchViewHandle, Props>(
  ({ editorRef, overlayRef, sketchModel, onContextMenu, onSelectionChange, dataVersion }, ref) => {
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
      const clone = cloneGraphData(nodes, links);
      historyRef.current.push(clone);
      if (historyRef.current.length > 20) historyRef.current.shift();
      redoStackRef.current = [];
    }, []);

    const applyOverview = useCallback(
      (type?: string, params?: { maxNodes: number; maxEdges: number }) => {
        const gv = gvRef.current;
        if (gv) {
          const t = type || 'circle';

          // Get current data
          const d = sketchModel.editor?.schema?.getData?.() || { nodes: [], lines: [] };

          let rawNodes = d.nodes || [];
          let rawLines = d.lines || [];

          if (params) {
            if (params.maxNodes && rawNodes.length > params.maxNodes) {
              rawNodes = rawNodes.slice(0, params.maxNodes);
              const nodeIds = new Set(rawNodes.map((n: any) => n.uuid));
              rawLines = rawLines.filter((l: any) => nodeIds.has(l.from) && nodeIds.has(l.to));
            }
            if (params.maxEdges && rawLines.length > params.maxEdges) {
              rawLines = rawLines.slice(0, params.maxEdges);
            }
          }

          // Map to graph nodes/links
          const { nodes: currentNodes } = gv.graphData();
          const posMap = new Map();
          currentNodes.forEach((n: any) => {
            posMap.set(n.id, { x: n.x, y: n.y });
          });

          const isDagreLayout = ['dagre', 'dagre-lr'].includes(t);

          const nodes = rawNodes.map((n: any) => {
            const oldPos = posMap.get(n.uuid);
            const node: any = {
              ...n,
              id: n.uuid,
              label: n.name,
              name: n.name,
              tag: n.tag || 'node',
              type: 'Tag',
              properties: { label: n.name, ...(n.properties || {}) },
              color: n.fill,
              fill: n.fill,
              strokeColor: n.strokeColor,
              val: n.val || 7,
              fx: null,
              fy: null,
            };

            // 如果是层次图布局，不保留旧坐标，让算法重新计算
            // 如果是力导向图，保留旧坐标可以产生平滑过渡效果
            // 如果是静态布局（圆形、网格等），后面会统一设置 fx/fy，这里是否保留坐标不影响
            if (oldPos && !isDagreLayout) {
              node.x = oldPos.x;
              node.y = oldPos.y;
            }

            return node;
          });

          const links = rawLines.map((l: any) => ({
            id: l.uuid,
            label: l.labelVisible === false ? '' : l.name,
            type: 'Edge',
            properties: {},
            source: l.from,
            target: l.to,
            arrowStyle: l.arrowStyle,
            curvature: l.curvature,
            lineDash: l.style && l.style['stroke-dasharray'],
          }));

          // Reset dagMode by default
          gv.dagMode(null);

          try {
            if (t === 'force') {
              // 恢复仿真参数，允许力导向布局计算
              const _gv = gv as any;
              if (_gv.d3Force && _gv.d3Force('charge')) {
                _gv.d3Force('charge').strength(-150);
              }
              gv.cooldownTicks(90);
              gv.graphData({ nodes, links });
              // 强制预热仿真，确保节点位置更新
              gv.d3ReheatSimulation();
            } else if (t === 'dagre') {
              gv.dagMode('td');
              gv.dagLevelDistance(100);
              gv.graphData({ nodes, links });
            } else if (t === 'dagre-lr') {
              gv.dagMode('lr');
              gv.dagLevelDistance(150);
              gv.graphData({ nodes, links });
            } else if (t === 'circle') {
              const n = nodes.length;
              const r = 250 + n * 8;
              nodes.forEach((node: any, i: number) => {
                const angle = (i / n) * 2 * Math.PI;
                node.fx = Math.cos(angle) * r;
                node.fy = Math.sin(angle) * r;
              });
              gv.graphData({ nodes, links });
            } else if (t === 'grid') {
              const n = nodes.length;
              const cols = Math.ceil(Math.sqrt(n));
              const rows = Math.ceil(n / cols);
              const gap = 200;
              nodes.forEach((node: any, i: number) => {
                const c = i % cols;
                const r = Math.floor(i / cols);
                node.fx = c * gap - (cols * gap) / 2;
                node.fy = r * gap - (rows * gap) / 2;
              });
              gv.graphData({ nodes, links });
            } else if (t === 'neural') {
              const layers = 4;
              const nodesPerLayer = Math.ceil(nodes.length / layers);
              const gapX = 250;
              const gapY = 120;
              nodes.forEach((node: any, i: number) => {
                const l = Math.floor(i / nodesPerLayer);
                const idxInLayer = i % nodesPerLayer;
                node.fx = l * gapX - ((layers - 1) * gapX) / 2;
                node.fy = idxInLayer * gapY - ((nodesPerLayer - 1) * gapY) / 2;
              });
              gv.graphData({ nodes, links });
            } else if (t === 'radial') {
              if (nodes.length > 0) {
                nodes[0].fx = 0;
                nodes[0].fy = 0;
                const others = nodes.slice(1);
                const rings = 3;
                const perRing = Math.ceil(others.length / rings);
                const baseR = 200;
                others.forEach((node: any, i: number) => {
                  const ringIdx = Math.floor(i / perRing);
                  const idxInRing = i % perRing;
                  const r = baseR * (ringIdx + 1);
                  const angle = (idxInRing / perRing) * 2 * Math.PI;
                  node.fx = Math.cos(angle) * r;
                  node.fy = Math.sin(angle) * r;
                });
              }
              gv.graphData({ nodes, links });
            } else {
              gv.graphData({ nodes, links });
            }
          } catch (e: any) {
            if (e.message && e.message.includes('DAG')) {
              message.warning('当前图结构包含环路，无法使用层次布局');
              // Fallback to circle
              gv.dagMode(null);
              const n = nodes.length;
              const r = 250 + n * 8;
              nodes.forEach((node: any, i: number) => {
                const angle = (i / n) * 2 * Math.PI;
                node.fx = Math.cos(angle) * r;
                node.fy = Math.sin(angle) * r;
              });
              gv.graphData({ nodes, links });
            } else {
              throw e;
            }
          }

          // 在布局变化后，确保图谱居中并可见于当前视口
          setTimeout(() => {
            // zoomToFit(duration, padding, filterFn)
            gv.zoomToFit(400, 100);

            // 若节点极少，zoomToFit 可能放大过度（如 scale > 2），
            // 导致节点显得巨大。因此需对缩放级别做上限处理。
            setTimeout(() => {
              if (gv.zoom() > 2) {
                gv.zoom(1.5, 300);
              }
            }, 450);
          }, 100);

          onSelectionChange?.();
        }
      },
      [sketchModel.editor, onSelectionChange],
    );

    const applyNormal = useCallback(() => {
      const gv = gvRef.current;
      if (gv) {
        gv.dagMode(null);
        // 恢复仿真参数，允许力导向布局计算
        const _gv = gv as any;
        if (_gv.d3Force && _gv.d3Force('charge')) {
          _gv.d3Force('charge').strength(-150);
        }
        gv.cooldownTicks(90);

        // Reset to normal data
        const d = sketchModel.editor?.schema?.getData?.() || { nodes: [], lines: [] };
        // 保留现有节点位置
        const { nodes: oldNodes } = gv.graphData();
        const posMap = new Map();
        oldNodes.forEach((n: any) => {
          if (n.id) posMap.set(n.id, { x: n.x, y: n.y, fx: n.fx, fy: n.fy });
        });

        const nodes = (d.nodes || []).map((n: any) => {
          const pos = posMap.get(n.uuid);
          return {
            ...n,
            id: n.uuid,
            label: n.name,
            name: n.name,
            tag: n.tag || 'node',
            type: 'Tag',
            properties: { label: n.name, ...(n.properties || {}) },
            color: n.fill,
            fill: n.fill,
            strokeColor: n.strokeColor,
            val: n.val || 10,
            x: pos ? pos.x : undefined,
            y: pos ? pos.y : undefined,
            fx: pos ? pos.fx : undefined,
            fy: pos ? pos.fy : undefined,
          };
        });
        const links = (d.lines || []).map((l: any) => ({
          id: l.uuid,
          label: l.labelVisible === false ? '' : l.name,
          type: 'Edge',
          properties: {},
          source: l.from,
          target: l.to,
          arrowStyle: l.arrowStyle,
          curvature: l.curvature,
          lineDash: l.style && l.style['stroke-dasharray'],
        }));
        gv.graphData({ nodes, links });

        // 如果所有节点都有固定位置，则不进行热启动
        const allFixed = nodes.every((n: any) => n.fx !== undefined && n.fy !== undefined);
        if (!allFixed) {
          gv.d3ReheatSimulation();
        } else {
          // 仅重绘
          gv.nodeColor(gv.nodeColor());
          gv.nodeVal(gv.nodeVal());
          gv.nodeRelSize(gv.nodeRelSize());
          gv.linkColor(gv.linkColor());
        }

        onSelectionChange?.();
        return;
      }
      const editor = sketchModel.editor;
      if (!editor) return;
      editor.schema.format();
      editor.graph.line.update();
      editor.controller.autoFit();
    }, [sketchModel.editor, onSelectionChange]);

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
            // Keep position if possible
            x: n.x,
            y: n.y,
            fx: n.x,
            fy: n.y,
          }));
          const linksG = links.map((l: any) => ({
            id: l.uuid,
            label: l.labelVisible === false ? '' : l.name,
            type: 'Edge',
            properties: {},
            source: l.from,
            target: l.to,
            arrowStyle: l.arrowStyle,
          }));
          gv.graphData({ nodes: nodesG, links: linksG });

          // 当有新数据载入时，恢复排斥力以允许初始布局计算
          // if (nodesG.length > 0) {
          //   gv.d3Force('charge').strength(-80);
          // }

          const _gv = gv as any;
          if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
          if (_gv.d3Force && _gv.d3Force('charge')) {
            _gv.d3Force('charge').strength(0);
          }
          if (_gv.cooldownTicks) _gv.cooldownTicks(0);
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
          // Keep position if possible
          x: n.x,
          y: n.y,
          fx: n.x,
          fy: n.y,
        }));
        const linksG = links.map((l: any) => ({
          id: l.uuid,
          label: l.labelVisible === false ? '' : l.name,
          type: 'Edge',
          properties: {},
          source: l.from,
          target: l.to,
          arrowStyle: l.arrowStyle,
          curvature: l.curvature,
          lineDash: l.style && l.style['stroke-dasharray'],
        }));
        gv.graphData({ nodes: nodesG, links: linksG });
        const _gv = gv as any;
        if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
        if (_gv.d3Force && _gv.d3Force('charge')) {
          _gv.d3Force('charge').strength(0);
        }
        if (_gv.cooldownTicks) _gv.cooldownTicks(0);
        onSelectionChange?.();
      },
      [sketchModel.editor, onSelectionChange],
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

            // Lock nodes to prevent explosion
            nodes.forEach((n: any) => {
              n.fx = n.x;
              n.fy = n.y;
            });

            gv.graphData({ nodes, links: newLinks });
            const _gv = gv as any;
            if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
            if (_gv.d3Force && _gv.d3Force('charge')) {
              _gv.d3Force('charge').strength(0);
            }
            if (_gv.cooldownTicks) _gv.cooldownTicks(0);
            onSelectionChange?.();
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

        // Lock remaining nodes to prevent explosion
        newNodes.forEach((n: any) => {
          n.fx = n.x;
          n.fy = n.y;
        });

        gv.graphData({ nodes: newNodes, links: newLinks });
        const _gv = gv as any;
        if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
        if (_gv.d3Force && _gv.d3Force('charge')) {
          _gv.d3Force('charge').strength(0);
        }
        if (_gv.cooldownTicks) _gv.cooldownTicks(0);
        onSelectionChange?.();
      },
      [pushHistory, onSelectionChange],
    );

    const invertSelection = useCallback(
      (target?: any) => {
        const gv = gvRef.current;
        if (!gv) return;
        const { nodes, links } = gv.graphData();

        // Fix node positions
        nodes.forEach((n: any) => {
          n.fx = n.x;
          n.fy = n.y;
        });

        // If clicking on a specific target to invert, we should exclude that target from being "inverted"
        // so that it stays in its current state (which is usually unselected when right-clicking)
        const targetId = target?.data?.id || target?.data?.uuid;

        if (Array.isArray(nodes)) {
          nodes.forEach((n: any) => {
            if (n.id !== targetId) {
              n.showSelected = !n.showSelected;
            }
          });
        }
        if (Array.isArray(links)) {
          links.forEach((l: any) => {
            if (l.id !== targetId) {
              l.showSelected = !l.showSelected;
            }
          });
        }
        // Trigger update
        gv.nodeColor(gv.nodeColor());
        gv.linkColor(gv.linkColor());
        const _gv = gv as any;
        if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
        if (_gv.d3Force) _gv.d3Force('charge').strength(0);
        if (_gv.cooldownTicks) _gv.cooldownTicks(0);
        onSelectionChange?.();
      },
      [onSelectionChange],
    );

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

      // Fix node positions
      nodes.forEach((n: any) => {
        n.fx = n.x;
        n.fy = n.y;
      });

      // Store original sizes if not already stored
      nodes.forEach((n: any) => {
        if (n._originalVal === undefined) {
          n._originalVal = n.val || 7;
        }
      });

      const weights = nodes.map((n: any) => {
        const inDegree = links.filter(
          (l: any) => (typeof l.target === 'object' ? l.target.id : l.target) === n.id,
        ).length;
        const outDegree = links.filter(
          (l: any) => (typeof l.source === 'object' ? l.source.id : l.source) === n.id,
        ).length;
        return { id: n.id, weight: inDegree + outDegree };
      });

      const maxWeight = Math.max(...weights.map((w) => w.weight), 1);
      const minSize = 6;
      const maxSize = 20;

      nodes.forEach((n: any) => {
        const weightObj = weights.find((w) => w.id === n.id);
        const weight = weightObj ? weightObj.weight : 0;
        // 线性缩放: size = minSize + (weight / maxWeight) * (maxSize - minSize)
        n.val = minSize + (weight / maxWeight) * (maxSize - minSize);
      });
      gv.nodeVal(gv.nodeVal()); // Update visual only
      const _gv = gv as any;
      if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
      if (_gv.d3Force) _gv.d3Force('charge').strength(0);
      if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      onSelectionChange?.();
      message.success('已根据出入度权重调整节点大小');
    }, [pushHistory, message, onSelectionChange]);

    const resetNodeSize = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes } = gv.graphData();

      // Fix node positions
      nodes.forEach((n: any) => {
        n.fx = n.x;
        n.fy = n.y;
      });

      nodes.forEach((n: any) => {
        n.val = n._originalVal !== undefined ? n._originalVal : 7;
      });
      gv.nodeVal(gv.nodeVal()); // Update visual only
      const _gv = gv as any;
      if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
      if (_gv.d3Force) _gv.d3Force('charge').strength(0);
      if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      onSelectionChange?.();
      message.success('已重置节点大小');
    }, [pushHistory, message, onSelectionChange]);

    const clusterEdges = useCallback(() => {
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

      const hasClusterable = Object.values(groups).some((group) => group.length > 1);
      if (!hasClusterable) {
        message.info('当前图中没有可聚合的边');
        return;
      }

      pushHistory();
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

      // Fix node positions to prevent "jumping" when data updates
      nodes.forEach((n: any) => {
        n.fx = n.x;
        n.fy = n.y;
      });

      gv.graphData({ nodes, links: newLinks });
      const _gv = gv as any;
      if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
      if (_gv.d3Force) _gv.d3Force('charge').strength(0);
      if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      onSelectionChange?.();
    }, [pushHistory, onSelectionChange, message]);

    const cancelClusterEdges = useCallback(() => {
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();

      const hasClustered = links.some((l: any) => l._clustered);
      if (!hasClustered) {
        message.info('当前图中没有已聚合的边');
        return;
      }

      pushHistory();
      let newLinks: any[] = [];
      links.forEach((l: any) => {
        if (l._clustered) {
          newLinks = newLinks.concat(l._clustered);
        } else {
          newLinks.push(l);
        }
      });

      // Fix node positions to prevent "jumping" when data updates
      nodes.forEach((n: any) => {
        n.fx = n.x;
        n.fy = n.y;
      });

      gv.graphData({ nodes, links: newLinks });
      const _gv = gv as any;
      if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
      if (_gv.d3Force) _gv.d3Force('charge').strength(0);
      if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      onSelectionChange?.();
    }, [pushHistory, onSelectionChange, message]);

    const highlightIsolated = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();

      // Fix node positions to prevent "jumping"
      nodes.forEach((n: any) => {
        n.fx = n.x;
        n.fy = n.y;
      });

      // Reset particles
      links.forEach((l: any) => {
        l._forceParticles = false;
      });

      let found = 0;
      nodes.forEach((n: any) => {
        const degree = links.filter(
          (l: any) =>
            (typeof l.source === 'object' ? l.source.id : l.source) === n.id ||
            (typeof l.target === 'object' ? l.target.id : l.target) === n.id,
        ).length;
        if (degree === 0) {
          n.showSelected = true;
          found++;
        } else {
          n.showSelected = false;
        }
      });

      if (found === 0) {
        message.warning('暂无孤立点');
      } else {
        message.success(`已检测到 ${found} 个孤立点`);
      }

      gv.nodeColor(gv.nodeColor()); // Trigger node redraw
      gv.linkColor(gv.linkColor()).linkWidth(gv.linkWidth()); // Trigger link redraw

      // Force update particles
      gv.linkDirectionalParticles((l: any) =>
        (showParticlesRef.current && l.showSelected) || l._forceParticles ? 4 : 0,
      );
      gv.linkDirectionalParticleSpeed((l: any) =>
        (showParticlesRef.current && l.showSelected) || l._forceParticles ? 0.005 : 0,
      );
      const _gv = gv as any;
      if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
      if (_gv.d3Force) _gv.d3Force('charge').strength(0);
      if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      onSelectionChange?.();
    }, [pushHistory, message, onSelectionChange]);

    const highlightHangEdges = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();

      // Fix node positions to prevent "jumping"
      nodes.forEach((n: any) => {
        n.fx = n.x;
        n.fy = n.y;
      });

      // Reset particles
      links.forEach((l: any) => {
        l._forceParticles = false;
      });

      let found = 0;
      nodes.forEach((n: any) => {
        const degree = links.filter(
          (l: any) =>
            (typeof l.source === 'object' ? l.source.id : l.source) === n.id ||
            (typeof l.target === 'object' ? l.target.id : l.target) === n.id,
        ).length;

        if (degree === 1) {
          // 悬边的定义通常是度为 1 的点连接的边
          n.showSelected = true;
          found++;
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

      if (found === 0) {
        message.warning('暂无悬边');
      } else {
        message.success(`已检测到 ${found} 条悬边相关的点`);
      }

      gv.nodeColor(gv.nodeColor()); // Trigger node redraw
      gv.linkColor(gv.linkColor()).linkWidth(gv.linkWidth()); // Trigger link redraw

      // Force update particles
      gv.linkDirectionalParticles((l: any) =>
        (showParticlesRef.current && l.showSelected) || l._forceParticles ? 4 : 0,
      );
      gv.linkDirectionalParticleSpeed((l: any) =>
        (showParticlesRef.current && l.showSelected) || l._forceParticles ? 0.005 : 0,
      );
      const _gv = gv as any;
      if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
      if (_gv.d3Force) _gv.d3Force('charge').strength(0);
      if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      onSelectionChange?.();
    }, [pushHistory, message, onSelectionChange]);

    const highlightCycles = useCallback(() => {
      pushHistory();
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();

      // Fix node positions to prevent "jumping"
      nodes.forEach((n: any) => {
        n.fx = n.x;
        n.fy = n.y;
      });

      links.forEach((l: any) => {
        l._forceParticles = false;
      });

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

      if (cycleLinks.size === 0) {
        message.warning('暂无环');
      } else {
        message.success(`已检测到 ${cycleLinks.size / 2} 组双向环`);
      }

      gv.nodeColor(gv.nodeColor()); // Trigger node redraw
      gv.linkColor(gv.linkColor()).linkWidth(gv.linkWidth()); // Trigger link redraw

      // Force update particles
      gv.linkDirectionalParticles((l: any) =>
        (showParticlesRef.current && l.showSelected) || l._forceParticles ? 4 : 0,
      );
      gv.linkDirectionalParticleSpeed((l: any) =>
        (showParticlesRef.current && l.showSelected) || l._forceParticles ? 0.005 : 0,
      );
      const _gv = gv as any;
      if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
      if (_gv.d3Force) _gv.d3Force('charge').strength(0);
      if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      onSelectionChange?.();
    }, [pushHistory, message, onSelectionChange]);

    const nStepDetection = useCallback(
      ({ showPath, steps }: { showPath: boolean; steps: number }) => {
        pushHistory();
        const gv = gvRef.current;
        if (!gv) return;
        const { nodes, links } = gv.graphData();

        // Fix node positions to prevent "jumping"
        nodes.forEach((n: any) => {
          n.fx = n.x;
          n.fy = n.y;
        });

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
        gv.linkDirectionalParticles((l: any) =>
          (showParticlesRef.current && l.showSelected) || l._forceParticles ? 4 : 0,
        );
        gv.linkDirectionalParticleSpeed((l: any) =>
          (showParticlesRef.current && l.showSelected) || l._forceParticles ? 0.005 : 0,
        );
        const _gv = gv as any;
        if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
        if (_gv.d3Force) _gv.d3Force('charge').strength(0);
        if (_gv.cooldownTicks) _gv.cooldownTicks(0);
        onSelectionChange?.();
      },
      [pushHistory, onSelectionChange],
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

      // Fix node positions to prevent "jumping" when data updates
      nodes.forEach((n: any) => {
        n.fx = n.x;
        n.fy = n.y;
      });

      gv.graphData({ nodes, links: newLinks });
      const _gv = gv as any;
      if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
      if (_gv.d3Force) _gv.d3Force('charge').strength(0);
      if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      onSelectionChange?.();
    }, [pushHistory, message, onSelectionChange]);

    const cancelClusterEdgesSelected = useCallback(() => {
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();
      const selectedIds = new Set(nodes.filter((n: any) => n.showSelected).map((n: any) => n.id));

      const hasClustered = links.some((l: any) => {
        const s = typeof l.source === 'object' ? l.source.id : l.source;
        const t = typeof l.target === 'object' ? l.target.id : l.target;
        return l._clustered && (selectedIds.has(s) || selectedIds.has(t));
      });

      if (!hasClustered) {
        message.info('选中范围内没有已聚合的边');
        return;
      }

      pushHistory();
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

      // Fix node positions to prevent "jumping" when data updates
      nodes.forEach((n: any) => {
        n.fx = n.x;
        n.fy = n.y;
      });

      gv.graphData({ nodes, links: newLinks });
      const _gv = gv as any;
      if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
      if (_gv.d3Force) _gv.d3Force('charge').strength(0);
      if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      onSelectionChange?.();
    }, [pushHistory, message, onSelectionChange]);

    const hideOthers = useCallback(() => {
      const gv = gvRef.current;
      if (!gv) return;
      const { nodes, links } = gv.graphData();

      // 1. 识别选中的节点和边
      const selectedNodes = nodes.filter((n: any) => n.showSelected);
      const selectedLinks = links.filter((l: any) => l.showSelected);

      if (selectedNodes.length === 0 && selectedLinks.length === 0) {
        message.warning('请先选择要保留的节点或边');
        return;
      }

      pushHistory();

      // 2. 收集需要保留的节点 ID（选中的节点 + 选中边的端点）
      // 使用 Set 存储以提高查询效率，同时兼容 id 和 uuid，统一转为字符串处理
      const keepNodeIds = new Set<string>();
      selectedNodes.forEach((n: any) => {
        if (n.id !== undefined && n.id !== null) keepNodeIds.add(n.id.toString());
        if (n.uuid !== undefined && n.uuid !== null) keepNodeIds.add(n.uuid.toString());
      });

      selectedLinks.forEach((l: any) => {
        const s = typeof l.source === 'object' ? l.source.id || l.source.uuid : l.source;
        const t = typeof l.target === 'object' ? l.target.id || l.target.uuid : l.target;
        if (s !== undefined && s !== null) keepNodeIds.add(s.toString());
        if (t !== undefined && t !== null) keepNodeIds.add(t.toString());
      });

      // 3. 过滤出新的节点和边
      const newNodes = nodes.filter((n: any) => {
        const idStr = n.id?.toString();
        const uuidStr = n.uuid?.toString();
        return (idStr && keepNodeIds.has(idStr)) || (uuidStr && keepNodeIds.has(uuidStr));
      });

      const newLinks = links.filter((l: any) => {
        const s = typeof l.source === 'object' ? l.source.id || l.source.uuid : l.source;
        const t = typeof l.target === 'object' ? l.target.id || l.target.uuid : l.target;
        return s !== undefined && t !== undefined && keepNodeIds.has(s.toString()) && keepNodeIds.has(t.toString());
      });

      // 4. 锁定位置，防止跳动
      newNodes.forEach((n: any) => {
        n.fx = n.x;
        n.fy = n.y;
      });

      // 5. 更新画布数据
      gv.graphData({ nodes: newNodes, links: newLinks });
      if (newNodes.length <= 2) {
        const focus = selectedNodes[0] || newNodes[0];
        if (focus?.x !== undefined && focus?.y !== undefined) {
          gv.centerAt(focus.x, focus.y, 300);
        }
      } else {
        (gv as any).zoomToFit?.(300, 120);
        setTimeout(() => {
          if (gv.zoom() > 2) gv.zoom(1.5, 200);
        }, 320);
      }

      // 6. 停止仿真并触发重绘，确保样式（如选中高亮）正确显示
      const _gv = gv as any;
      if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
      if (_gv.d3Force) _gv.d3Force('charge').strength(0);
      if (_gv.cooldownTicks) _gv.cooldownTicks(0);

      // 强制触发重绘以应用选中状态样式
      gv.nodeColor(gv.nodeColor());
      gv.linkColor(gv.linkColor());

      // 7. 通知父组件选择状态已变更
      onSelectionChange?.();
    }, [pushHistory, onSelectionChange, message]);

    const undo = useCallback(() => {
      if (historyRef.current.length === 0) return;
      const gv = gvRef.current;
      if (!gv) return;
      const currentData = gv.graphData();
      redoStackRef.current.push(cloneGraphData(currentData.nodes, currentData.links));
      const prevState = historyRef.current.pop();

      // Reset velocity to prevent jumping and lock positions
      prevState.nodes.forEach((n: any) => {
        n.vx = 0;
        n.vy = 0;
        n.fx = n.x;
        n.fy = n.y;
      });

      gv.graphData(prevState);

      // Refresh visuals
      gv.nodeColor(gv.nodeColor());
      gv.linkColor(gv.linkColor());
      gv.linkDirectionalParticles(gv.linkDirectionalParticles());
      const _gv = gv as any;
      if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
      if (_gv.d3Force) _gv.d3Force('charge').strength(0);
      if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      onSelectionChange?.();
    }, [onSelectionChange]);

    const redo = useCallback(() => {
      if (redoStackRef.current.length === 0) return;
      const gv = gvRef.current;
      if (!gv) return;
      const currentData = gv.graphData();
      historyRef.current.push(cloneGraphData(currentData.nodes, currentData.links));
      const nextState = redoStackRef.current.pop();

      // Reset velocity and lock positions
      nextState.nodes.forEach((n: any) => {
        n.vx = 0;
        n.vy = 0;
        n.fx = n.x;
        n.fy = n.y;
      });

      gv.graphData(nextState);

      gv.nodeColor(gv.nodeColor());
      gv.linkColor(gv.linkColor());
      gv.linkDirectionalParticles(gv.linkDirectionalParticles());
      const _gv = gv as any;
      if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
      if (_gv.d3Force) _gv.d3Force('charge').strength(0);
      if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      onSelectionChange?.();
    }, [onSelectionChange]);

    const search = useCallback(
      (value: string) => {
        const gv = gvRef.current;
        if (!gv) return;
        const { nodes } = gv.graphData();

        // Fix node positions
        nodes.forEach((n: any) => {
          n.fx = n.x;
          n.fy = n.y;
        });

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
        const _gv = gv as any;
        if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
        if (_gv.d3Force) _gv.d3Force('charge').strength(0);
        if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      },
      [onSelectionChange],
    );

    const selectByTag = useCallback(
      (tag: string) => {
        const gv = gvRef.current;
        if (!gv) return;
        const { nodes } = gv.graphData();

        // Fix node positions
        nodes.forEach((n: any) => {
          n.fx = n.x;
          n.fy = n.y;
        });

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
        const _gv = gv as any;
        if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
        if (_gv.d3Force) _gv.d3Force('charge').strength(0);
        if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      },
      [onSelectionChange],
    );

    const selectByEdgeType = useCallback(
      (type: string) => {
        const gv = gvRef.current;
        if (!gv) return;
        const { nodes, links } = gv.graphData();

        // Fix node positions
        nodes.forEach((n: any) => {
          n.fx = n.x;
          n.fy = n.y;
        });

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
        const _gv = gv as any;
        if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
        if (_gv.d3Force) _gv.d3Force('charge').strength(0);
        if (_gv.cooldownTicks) _gv.cooldownTicks(0);
      },
      [onSelectionChange],
    );

    const snapshot = useCallback(
      (name: string, remark: string) => {
        try {
          const el = gvContainerRef.current;
          if (!el) return;

          const download = (url: string) => {
            const a = document.createElement('a');
            a.href = url;
            const fileName = remark ? `${name || 'snapshot'}-${remark}.png` : `${name || 'snapshot'}.png`;
            a.download = fileName;
            a.click();
          };

          const canvas = el.querySelector('canvas');
          if (canvas) {
            try {
              const url = canvas.toDataURL('image/png');
              download(url);
              return;
            } catch (e) {
              console.warn('Canvas export failed, trying dom-to-image', e);
            }
          }

          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const domtoimage = require('dom-to-image');
          domtoimage
            .toPng(el, { bgcolor: '#FFFFFF' })
            .then(download)
            .catch((error: any) => {
              console.warn('Snapshot failed:', error);
              message.error('导出图片失败');
            });
        } catch (error) {
          console.warn('Snapshot failed:', error);
          message.error('导出图片失败');
        }
      },
      [message],
    );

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
          domtoimage
            .toPng(el, { bgcolor: '#FFFFFF', quality: 0.5 })
            .then((url: string) => {
              resolve(url);
            })
            .catch((err: any) => reject(err));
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
          try {
            const gv = gvRef.current;
            if (!gv) return;
            const { nodes, links } = gv.graphData();
            const escape = (str: string) => `"${(str || '').replace(/"/g, '""')}"`;

            let csv = 'Type,ID,Name,Source,Target\n';
            nodes.forEach((n: any) => {
              csv += `Node,${escape(n.id)},${escape(n.name)},,\n`;
            });
            links.forEach((l: any) => {
              const s = typeof l.source === 'object' ? l.source.id : l.source;
              const t = typeof l.target === 'object' ? l.target.id : l.target;
              csv += `Edge,${escape(l.id)},${escape(l.label)},${escape(s)},${escape(t)}\n`;
            });
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'graph_data.csv';
            a.click();
          } catch (e) {
            console.warn('Export CSV failed:', e);
            message.error('导出CSV失败');
          }
        }
      },
      [snapshot, message],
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
      if (!gv)
        return {
          hasSelection: false,
          hasMultiSelection: false,
          selectedNodes: 0,
          selectedEdges: 0,
          canUndo: false,
          canRedo: false,
          isClustered: false,
        };
      const { nodes, links } = gv.graphData();
      const selectedNodes = nodes.filter((n: any) => n.showSelected);
      const selectedEdges = links.filter((l: any) => l.showSelected);
      const isClustered = links.some((l: any) => l._clustered);
      return {
        hasSelection: selectedNodes.length > 0 || selectedEdges.length > 0,
        hasMultiSelection: selectedNodes.length + selectedEdges.length > 1,
        selectedNodes: selectedNodes.length,
        selectedEdges: selectedEdges.length,
        canUndo: historyRef.current.length > 0,
        canRedo: redoStackRef.current.length > 0,
        isClustered: isClustered,
      };
    }, []);

    const highlightPath = useCallback(
      (pathData: any) => {
        const gv = gvRef.current;
        if (!gv || !pathData) return;
        const { vertices, edges } = pathData;
        const vids = new Set(vertices.map((v: any) => v.vid));
        // Create a set of edge signatures: src-dst-type
        const edgeSigs = new Set(edges.map((e: any) => `${e.src}-${e.dst}-${e.type}`));

        const { nodes, links } = gv.graphData();
        nodes.forEach((n: any) => {
          n.showSelected = vids.has(n.id);
        });
        links.forEach((l: any) => {
          const sId = l.source.id || l.source;
          const tId = l.target.id || l.target;
          const sig = `${sId}-${tId}-${l.name || l.type}`;
          l.showSelected = edgeSigs.has(sig);
        });
        gv.graphData({ nodes, links });
        onSelectionChange?.();
      },
      [onSelectionChange],
    );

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
            gv.linkDirectionalParticles(gv.linkDirectionalParticles()).linkDirectionalParticleSpeed(
              gv.linkDirectionalParticleSpeed(),
            );
          }
        },
        selectByTag,
        selectByEdgeType,
        highlightPath,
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
        highlightPath,
      ],
    );
    useEffect(() => {
      let canceled = false;
      const initGraphVis = async (overlay: HTMLDivElement) => {
        gvContainerRef.current = overlay;
        // Prevent default context menu globally on the container
        overlay.addEventListener('contextmenu', (e) => e.preventDefault());

        // Override getContext to support willReadFrequently for better performance
        // This is a workaround for the warning in force-graph.js
        const originalGetContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (contextId: string, options?: any): any {
          if (contextId === '2d' && (this as HTMLElement).parentElement === overlay) {
            return originalGetContext.call(this, contextId, { ...options, willReadFrequently: true });
          }
          return originalGetContext.call(this, contextId, options);
        };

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
            .linkCanvasObjectMode(() => 'after')
            .linkCanvasObject((link: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
              const label = link.label || '';
              if (!label || globalScale < 0.5) return;

              const fontSize = 10 / globalScale;
              ctx.font = `${fontSize}px Sans-Serif`;

              const start = link.source;
              const end = link.target;

              // ignore fragmented links
              if (typeof start !== 'object' || typeof end !== 'object') return;

              // calculate label position
              const x = start.x + (end.x - start.x) / 2;
              const y = start.y + (end.y - start.y) / 2;

              const relAngle = Math.atan2(end.y - start.y, end.x - start.x);
              let labelAngle = relAngle;
              if (labelAngle > Math.PI / 2) labelAngle -= Math.PI;
              if (labelAngle < -Math.PI / 2) labelAngle += Math.PI;

              ctx.save();
              ctx.translate(x, y);
              ctx.rotate(labelAngle);

              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';

              // Draw background for label
              const textWidth = ctx.measureText(label).width;
              const bckgDimensions = [textWidth, fontSize].map((n) => n + fontSize * 0.2);
              ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
              ctx.fillRect(-bckgDimensions[0] / 2, -bckgDimensions[1] / 2, bckgDimensions[0], bckgDimensions[1]);

              ctx.fillStyle = link.showSelected ? '#1890ff' : '#8c8c8c';
              ctx.fillText(label, 0, 0);
              ctx.restore();
            })
            .onNodeHover((node: any) => {
              const el = document.getElementById('sketch-view-tooltip');
              if (!el) return;
              if (node) {
                hoverState = 'node';
                overlay.style.cursor = 'pointer';
                const tag = node.tag || 'node';
                const properties = node.properties || {};
                const propStr = Object.entries(properties)
                  .map(([k, v]) => `<div><span style="color:#aaa">${tag}.${k}:</span> ${v}</div>`)
                  .join('');
                el.innerHTML = `
                  <div style="padding: 10px 14px; background: #fff; color: #333; border-radius: 6px; font-size: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); border: 1px solid #f0f0f0; min-width: 150px; line-height: 1.6;">
                    <div style="font-weight: bold; margin-bottom: 6px; border-bottom: 1px solid #eee; padding-bottom: 6px; font-size: 14px; color: #1f1f1f;">点详情</div>
                    <div style="margin-bottom: 4px; color: #1890ff; font-weight: bold; font-size: 13px;">${tag}</div>
                    <div style="margin-bottom: 4px; color: #595959;"><span style="color:#aaa">vid:</span> "${node.id}"</div>
                    <div style="margin-top: 4px; border-top: 1px dashed #f0f0f0; padding-top: 4px;">
                      ${propStr}
                    </div>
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
                    <div style="font-weight:bold; margin-bottom:4px; border-bottom:1px solid #eee; padding-bottom:4px;">${
                      link.label || ''
                    }</div>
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
            .nodeVal((n: any) => n.val || 10)
            .nodeRelSize(1)
            .linkSource('source')
            .linkTarget('target')
            .linkColor((link: any) => (link.showSelected ? '#1890ff' : '#999'))
            .linkWidth((link: any) => (link.showSelected ? 3 : 1.5))
            .linkDirectionalArrowLength((link: any) => (link.arrowStyle ? 5 : 0))
            .linkDirectionalArrowRelPos(1)
            .linkCurvature((link: any) => link.curvature || 0)
            .linkLineDash((link: any) => (link.lineDash ? [5, 5] : null))
            .linkDirectionalParticles((link: any) =>
              (showParticlesRef.current && link.showSelected) || link._forceParticles ? 4 : 0,
            )
            .linkDirectionalParticleSpeed((link: any) =>
              (showParticlesRef.current && link.showSelected) || link._forceParticles ? 0.005 : 0,
            )
            .linkDirectionalParticleWidth(4)
            .nodePointerAreaPaint((node: any, color: string, ctx: CanvasRenderingContext2D) => {
              ctx.fillStyle = color;
              const r = node.val || 10;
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
              // 仅重绘画布，不触发仿真重加热
              gv.nodeColor(gv.nodeColor());
              gv.linkColor(gv.linkColor());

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
              // 仅重绘画布
              gv.nodeColor(gv.nodeColor());
              gv.linkColor(gv.linkColor());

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
                // 仅重绘画布
                gv.nodeColor(gv.nodeColor());
                gv.linkColor(gv.linkColor());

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
              // Use node.val for radius if it exists, otherwise default to 10
              const r = node.val || 10;

              // Font size should be responsive to zoom, but with a maximum size to avoid overwhelming the view
              // 12 / globalScale means it's always roughly 12px on screen
              const fontSize = 12 / globalScale;
              ctx.font = `${fontSize}px Sans-Serif`;

              // Draw node
              ctx.beginPath();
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

              // Label - only draw if zoomed in enough or always draw?
              // Usually labels are hidden when zoomed out too far, but here we keep them 12px on screen.
              // Let's add a check to hide labels if they would overlap too much or if we are extremely zoomed out
              if (globalScale > 0.2) {
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#666';
                ctx.fillText(label, node.x, node.y + r + fontSize);
              }
            });

          gvRef.current = gv;

          // 彻底禁用交互时的仿真重加热，防止点击或选择时节点位移
          (gv as any).d3ReheatSimulation(false);

          // 优化力导向图参数，增加节点间距，使其更分散
          gv.d3AlphaDecay(0.04); // 减慢仿真冷却速度，让节点有更多时间扩散，默认约 0.02
          gv.d3VelocityDecay(0.4); // 恢复默认阻尼，增加运动灵活性，原值 0.6
          if (gv.d3Force('charge')) {
            gv.d3Force('charge').strength(-150); // 增加排斥力，让节点更分散，原值 -80
          }
          if (gv.d3Force('link')) {
            gv.d3Force('link').distance(120); // 增加边长，拉开节点距离，原值 80
          }
          if (gv.d3Force('center')) {
            gv.d3Force('center').strength(0.05); // 减小向心力强度，防止节点过于向中心靠拢，原值 0.1
          }

          // 彻底解决点击或操作时图表抖动的问题
          const _gv2 = gv as any;
          if (_gv2.d3AlphaTarget) _gv2.d3AlphaTarget(0); // 确保交互不会自动大幅提升 alpha
          if (_gv2.d3AlphaMin) _gv2.d3AlphaMin(0.005); // 仿真达到这个阈值即停止，默认很小

          // 当仿真停止时，固定所有节点的位置，防止后续交互导致位移
          (gv as any).onEngineStop(() => {
            const { nodes } = gv.graphData();
            nodes.forEach((node: any) => {
              node.fx = node.x;
              node.fy = node.y;
            });
            // 彻底禁用排斥力强度，确保布局稳定后不再受力场影响
            if (gv.d3Force('charge')) {
              gv.d3Force('charge').strength(0);
            }
          });

          // 为了支持拖拽同时保持固定，需要处理拖拽事件
          (gv as any).onNodeDrag((node: any, translate: any) => {
            node.fx = translate.x;
            node.fy = translate.y;
          });
          (gv as any).onNodeDragEnd((node: any) => {
            node.fx = node.x;
            node.fy = node.y;
            // 拖拽结束后强制停止仿真，防止其余节点位移
            if (_gv2.d3AlphaTarget) _gv2.d3AlphaTarget(0);
          });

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
            label: l.labelVisible === false ? '' : l.name,
            type: 'Edge',
            properties: {},
            source: l.from,
            target: l.to,
            arrowStyle: l.arrowStyle,
            curvature: l.curvature,
            lineDash: l.style && l.style['stroke-dasharray'],
          }));
          gv.graphData({ nodes, links });

          // 初始加载时强制开启一次仿真扩散
          const _gv = gv as any;
          if (_gv.d3Force && _gv.d3Force('charge')) {
            _gv.d3Force('charge').strength(-150);
          }
          if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0.3);
          if (_gv.cooldownTicks) _gv.cooldownTicks(120);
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
          // 如果 editor 已经存在，不需要再次初始化
          if (!sketchModel.editor) {
            const hidden = document.createElement('div');
            hidden.style.display = 'none';
            document.body.appendChild(hidden);
            await sketchModel.initEditor({ container: hidden as any, options: { mode: 'view' } as any });
          }
          const overlay = overlayRef.current || null;
          if (!overlay) return;
          const rect = overlay.getBoundingClientRect();
          lastSizeRef.current = { w: Math.round(rect.width), h: Math.round(rect.height) };
          if (!lastSizeRef.current.w || !lastSizeRef.current.h) {
            // 如果容器还没有尺寸（比如 display: none），稍后重试，但不再重新创建 editor
            setTimeout(waitAndInit, 100);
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
            ...n,
            id: n.uuid,
            label: n.name,
            name: n.name,
            tag: n.tag || 'node',
            type: 'Tag',
            properties: { label: n.name, ...(n.properties || {}) },
            color: n.fill,
            fill: n.fill,
            strokeColor: n.strokeColor,
            val: n.val || 10,
            x: pos ? pos.x : undefined,
            y: pos ? pos.y : undefined,
            fx: pos ? pos.fx : undefined,
            fy: pos ? pos.fy : undefined,
          };
        });

        const linksG = (d.lines || []).map((l: any) => {
          const source = l.from?.uuid || l.from?.id || l.from;
          const target = l.to?.uuid || l.to?.id || l.to;
          return {
            id: l.uuid,
            label: l.labelVisible === false ? '' : l.name,
            type: 'Edge',
            properties: {},
            source,
            target,
            arrowStyle: l.arrowStyle,
            curvature: l.curvature,
            lineDash: l.style && l.style['stroke-dasharray'],
            // Keep original name for reference
            _originalName: l.name,
          };
        });

        console.log('SketchView update links:', {
          count: linksG.length,
          sample: linksG[0],
          nodesMapSize: posMap.size,
        });

        gv.graphData({ nodes: nodesG, links: linksG });

        // 当有新数据载入时，恢复排斥力以允许初始布局计算
        const _gv = gv as any;

        // 解决 willReadFrequently 警告
        // 该属性需要在 getContext 时设置，force-graph 内部已经创建了 context，外部难以直接修改
        // 但可以通过修改 HTMLCanvasElement.prototype.getContext 来拦截（不推荐）
        // 或者忽略该警告，因为它只是建议，不影响功能
        // 真正的解决方案通常是减少 getImageData 调用频率，或者使用 WebGL
        // 在这里我们暂时不处理，或者等待库更新支持

        if (_gv.d3Force && _gv.d3Force('charge')) {
          if (oldNodes.length === 0 && nodesG.length > 0) {
            // 初始加载：允许扩散
            _gv.d3Force('charge').strength(-150);
            if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0.3); // 给一点初始动力
            if (_gv.cooldownTicks) _gv.cooldownTicks(120);
          } else {
            // 交互更新：保持静止
            if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
            _gv.d3Force('charge').strength(0);
            if (_gv.cooldownTicks) _gv.cooldownTicks(0);
          }
        }
      }
    }, [dataVersion, sketchModel.editor, pushHistory]);
    return null;
  },
);

export default SketchView;
