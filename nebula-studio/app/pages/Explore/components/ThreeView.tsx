// ThreeView：3D 图谱视图（ForceGraph3D）封装
// 职责：
// - 初始化 3D 画布并注入数据（节点/连线）
// - 提供概览布局应用与恢复普通布局
// - 提供节点右键菜单触发（位置换算在外层完成）
import React, { useEffect, forwardRef, useImperativeHandle, useRef } from 'react';
import ForceGraph3D from '3d-force-graph';
import * as THREE from 'three';
import { message } from 'antd';

export interface ThreeViewHandle {
  applyOverview: (type?: string, params?: { maxNodes: number; maxEdges: number }) => void;
  applyNormal: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  fitView: () => void;
  reheat: () => void;
  selectByTag: (tag: string) => void;
  selectByEdgeType: (type: string) => void;
  hideOthers: () => void;
  getSelectionStatus: () => { hasSelection: boolean; selectedNodes: number; selectedEdges: number };
  highlightPath: (pathData: any) => void;
}

interface Props {
  threeRef: React.RefObject<HTMLDivElement>;
  sketchModel: any;
  viewMode: '2d' | '3d' | 'overview';
  quality: 'normal' | 'high';
  dataVersion: number;
  onReady: (inst: any) => void;
  onNodeRightClick: (node: any, ev: MouseEvent) => void;
  onSelectionChange?: () => void;
}

const ThreeView = forwardRef<ThreeViewHandle, Props>(
  ({ threeRef, sketchModel, viewMode, quality, dataVersion, onReady, onNodeRightClick, onSelectionChange }, ref) => {
    // ForceGraph3D 实例引用
    const instRef = useRef<any>(null);
    useEffect(() => {
      if (viewMode !== '3d') return;
      const el = threeRef.current;
      if (!el) return;
      const data = sketchModel.editor?.schema?.getData?.();
      const rect = el.getBoundingClientRect();
      const nodes = (data?.nodes || []).map((n: any) => ({
        ...n,
        id: n.uuid,
        name: n.name,
        color: n.fill,
        tag: n.tag || 'node',
      }));
      const links = (data?.lines || []).map((l: any) => ({
        id: l.uuid,
        source: l.from,
        target: l.to,
        label: l.name,
        type: l.type,
        arrowStyle: l.arrowStyle,
        curvature: l.curvature,
      }));
      const Graph3D = (ForceGraph3D as any)({ controlType: 'orbit' })(el);
      Graph3D.width(rect.width).height(rect.height);

      // Material cache for high quality mode
      const materialCache = new Map<string, THREE.MeshStandardMaterial>();
      const geometryCache = new Map<number, THREE.SphereGeometry>();

      // Config based on quality
      if (quality === 'high') {
        Graph3D.nodeRelSize(10)
          .nodeResolution(32)
          .linkWidth(1)
          .linkResolution(24)
          .linkDirectionalArrowLength((l: any) => (l.arrowStyle ? 5 : 0))
          .linkDirectionalArrowRelPos(1)
          .linkCurvature((l: any) => l.curvature || 0);

        // In high quality mode, use custom material for nodes to make them look better (shiny)
        Graph3D.nodeThreeObject((node: any) => {
          const color = node.color || '#1890ff';
          const val = node.val || 14;
          const size = val * 0.5; // Scale size

          let geometry = geometryCache.get(size);
          if (!geometry) {
            geometry = new THREE.SphereGeometry(size, 32, 32);
            geometryCache.set(size, geometry);
          }

          let material = materialCache.get(color);
          if (!material) {
            material = new THREE.MeshStandardMaterial({
              color: color,
              roughness: 0.2,
              metalness: 0.5,
              emissive: color,
              emissiveIntensity: 0.1,
            });
            materialCache.set(color, material);
          }
          return new THREE.Mesh(geometry, material);
        });
      } else {
        Graph3D.nodeRelSize(10).nodeResolution(8).linkWidth(0.5).linkResolution(6).nodeThreeObject(null); // Use default
        Graph3D.linkDirectionalArrowLength((l: any) => (l.arrowStyle ? 5 : 0))
          .linkDirectionalArrowRelPos(1)
          .linkCurvature((l: any) => l.curvature || 0);
      }

      Graph3D.nodeLabel((n: any) => {
        const tag = n.tag || 'node';
        const properties = n.properties || {};
        const propsHtml = Array.isArray(properties)
          ? properties.map((p: any) => `<div>${tag}.${p.name}: "${p.value}"</div>`).join('')
          : Object.entries(properties)
              .map(([k, v]) => `<div>${tag}.${k}: "${v}"</div>`)
              .join('');

        return `
        <div style="
          padding: 8px 12px; 
          background: rgba(0, 0, 0, 0.75); 
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 4px; 
          color: #fff; 
          font-size: 12px;
          line-height: 1.6;
          pointer-events: none;
          box-shadow: 0 4px 12px rgba(0,0,0,0.5);
        ">
          <div style="font-weight: bold; border-bottom: 1px solid rgba(255,255,255,0.2); margin-bottom: 4px; padding-bottom: 2px;">点详情</div>
          <div style="color: #1890ff; font-weight: bold;">${tag}</div>
          <div>vid: "${n.id}"</div>
          ${propsHtml}
        </div>
      `;
      });
      Graph3D.nodeColor((n: any) => {
        if (n.showSelected) return '#1890ff';
        return n.color;
      });
      Graph3D.linkColor((l: any) => {
        if (l.showSelected) return '#1890ff';
        return l.color || '#999999';
      });
      // Graph3D.linkDirectionalArrowLength(3);
      // Graph3D.linkDirectionalArrowRelPos(0.9);
      Graph3D.cooldownTicks(90);
      Graph3D.backgroundColor('#000000');
      Graph3D.enableNodeDrag(true);

      // Selection handlers for 3D
      Graph3D.onNodeClick((node: any, event: MouseEvent) => {
        const inst = instRef.current;
        if (!inst) return;
        const { nodes, links } = inst.graphData();

        if (event.ctrlKey || event.altKey || event.metaKey) {
          node.showSelected = !node.showSelected;
        } else {
          nodes.forEach((n: any) => (n.showSelected = false));
          links.forEach((l: any) => (l.showSelected = false));
          node.showSelected = true;
        }

        // Refresh colors
        inst.nodeColor(inst.nodeColor());
        inst.linkColor(inst.linkColor());
        onSelectionChange?.();
      });

      Graph3D.onLinkClick((link: any, event: MouseEvent) => {
        const inst = instRef.current;
        if (!inst) return;
        const { nodes, links } = inst.graphData();

        if (event.ctrlKey || event.altKey || event.metaKey) {
          link.showSelected = !link.showSelected;
        } else {
          nodes.forEach((n: any) => (n.showSelected = false));
          links.forEach((l: any) => (l.showSelected = false));
          link.showSelected = true;
        }

        // Refresh colors
        inst.nodeColor(inst.nodeColor());
        inst.linkColor(inst.linkColor());
        onSelectionChange?.();
      });

      Graph3D.onBackgroundClick(() => {
        const inst = instRef.current;
        if (!inst) return;
        const { nodes, links } = inst.graphData();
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
        });
        if (changed) {
          inst.nodeColor(inst.nodeColor());
          inst.linkColor(inst.linkColor());
          onSelectionChange?.();
        }
      });

      // 节点右键：透传给上层用于统一显示菜单
      Graph3D.onNodeRightClick((node: any, ev: MouseEvent) => {
        ev.preventDefault();
        ev.stopPropagation();
        onNodeRightClick(node, ev);
      });
      Graph3D.graphData({ nodes, links });
      Graph3D.enableNavigationControls(true);
      const ctrl: any = Graph3D.controls?.();
      if (ctrl) {
        ctrl.enablePan = true;
        ctrl.enableZoom = true;
        ctrl.enableRotate = true; // 启用旋转
        ctrl.screenSpacePanning = true;
        ctrl.enableDamping = true;
        ctrl.dampingFactor = 0.08;
        ctrl.panSpeed = 0.8;
        if (ctrl.mouseButtons) {
          ctrl.mouseButtons = {
            LEFT: (THREE as any).MOUSE.ROTATE, // 左键旋转
            RIGHT: (THREE as any).MOUSE.PAN, // 右键移动
            MIDDLE: (THREE as any).MOUSE.DOLLY,
          };
        }
        ctrl.update && ctrl.update();
      }
      instRef.current = Graph3D;
      if ((Graph3D as any).zoomToFit) {
        (Graph3D as any).zoomToFit(300, 40);
      }
      if ((Graph3D as any).cameraPosition) {
        (Graph3D as any).cameraPosition({ z: 180 }, undefined, 0);
      }
      onReady(Graph3D);
      return () => {
        Graph3D && Graph3D._destructor && Graph3D._destructor();
      };
    }, [viewMode, quality, dataVersion, sketchModel.editor]);

    const data = sketchModel.editor?.schema?.getData?.();
    const nodeCount = data?.nodes?.length || 0;
    const edgeCount = data?.lines?.length || 0;

    useImperativeHandle(
      ref,
      () => ({
        applyOverview: (type?: string, params?: { maxNodes: number; maxEdges: number }) => {
          const inst = instRef.current;
          if (!inst) return;
          const data = sketchModel.editor?.schema?.getData?.();

          let rawNodes = data?.nodes || [];
          let rawLines = data?.lines || [];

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

          const nodes = rawNodes.map((n: any) => ({
            ...n,
            id: n.uuid,
            name: n.name,
            color: n.fill,
            tag: n.tag || 'node',
          }));
          const links = rawLines.map((l: any) => ({
            id: l.uuid,
            source: l.from,
            target: l.to,
            label: l.name,
            type: l.type,
            arrowStyle: l.arrowStyle,
            curvature: l.curvature,
          }));
          inst.graphData({ nodes, links });

          const gd: any = inst.graphData();
          if ((type || 'sphere') === 'grid3d') {
            const n = gd.nodes.length || 1;
            const s = Math.ceil(Math.cbrt(n));
            const spacing = 60;
            gd.nodes.forEach((node: any, i: number) => {
              const x = i % s;
              const y = Math.floor(i / s) % s;
              const z = Math.floor(i / (s * s));
              node.fx = (x - s / 2) * spacing;
              node.fy = (y - s / 2) * spacing;
              node.fz = (z - s / 2) * spacing;
            });
          } else {
            const n = gd.nodes.length || 1;
            const radius = 120;
            gd.nodes.forEach((node: any, i: number) => {
              const theta = (2 * Math.PI * i) / n;
              const phi = Math.acos((2 * (i + 1)) / (n + 1) - 1);
              node.fx = radius * Math.sin(phi) * Math.cos(theta);
              node.fy = radius * Math.sin(phi) * Math.sin(theta);
              node.fz = radius * Math.cos(phi);
            });
          }
          inst.graphData(gd);
          inst.zoomToFit?.(300, 40);
        },
        applyNormal: () => {
          const inst = instRef.current;
          if (!inst) return;
          const data = sketchModel.editor?.schema?.getData?.();
          const gd: any = inst.graphData();

          // 更新节点数据（包括大小和颜色）
          const nodes = (data?.nodes || []).map((n: any) => {
            const existing = gd.nodes.find((en: any) => en.id === n.uuid);
            return {
              ...existing,
              ...n,
              id: n.uuid,
              name: n.name,
              color: n.fill,
              val: n.val || 10,
              tag: n.tag || 'node',
              // 保留现有位置
              x: existing?.x,
              y: existing?.y,
              z: existing?.z,
              fx: existing?.fx,
              fy: existing?.fy,
              fz: existing?.fz,
            };
          });

          const links = (data?.lines || []).map((l: any) => ({
            id: l.uuid,
            source: l.from,
            target: l.to,
            label: l.name,
            type: l.type,
            arrowStyle: l.arrowStyle,
            curvature: l.curvature,
          }));

          inst.graphData({ nodes, links });

          // 刷新视图
          inst.nodeColor(inst.nodeColor());
          if (quality === 'high') {
            // High quality mode uses custom objects, need to refresh them?
            // ForceGraph3D doesn't have a direct method to refresh node objects,
            // but graphData update should trigger it.
          } else {
            inst.nodeRelSize(inst.nodeRelSize());
          }
          inst.linkColor(inst.linkColor());
        },
        zoomIn: () => {
          const inst = instRef.current;
          if (!inst) return;
          const pos = inst.cameraPosition();
          inst.cameraPosition({ x: pos.x * 0.8, y: pos.y * 0.8, z: pos.z * 0.8 }, undefined, 300);
        },
        zoomOut: () => {
          const inst = instRef.current;
          if (!inst) return;
          const pos = inst.cameraPosition();
          inst.cameraPosition({ x: pos.x * 1.25, y: pos.y * 1.25, z: pos.z * 1.25 }, undefined, 300);
        },
        fitView: () => {
          const inst = instRef.current;
          if (!inst) return;
          inst.zoomToFit?.(300, 40);
        },
        reheat: () => {
          const inst = instRef.current;
          if (!inst) return;
          inst.d3ReheatSimulation?.();
        },
        selectByTag: (tag: string) => {
          const inst = instRef.current;
          if (!inst) return;
          const { nodes } = inst.graphData();
          let found = false;
          nodes.forEach((node: any) => {
            const nodeTag = node.tag || node.name || 'default';
            if (nodeTag === tag) {
              node.showSelected = true;
              found = true;
            }
          });
          if (found) {
            inst.nodeColor(inst.nodeColor());
            onSelectionChange?.();
          }
        },
        selectByEdgeType: (type: string) => {
          const inst = instRef.current;
          if (!inst) return;
          const { links } = inst.graphData();
          let found = false;
          links.forEach((link: any) => {
            if (link.type === type || link.label === type) {
              link.showSelected = true;
              found = true;
            }
          });
          if (found) {
            inst.linkColor(inst.linkColor());
            onSelectionChange?.();
          }
        },
        hideOthers: () => {
          const inst = instRef.current;
          if (!inst) return;
          const { nodes, links } = inst.graphData();

          // 1. 识别选中的节点和边
          const selectedNodes = nodes.filter((n: any) => n.showSelected);
          const selectedLinks = links.filter((l: any) => l.showSelected);

          if (selectedNodes.length === 0 && selectedLinks.length === 0) {
            message.warning('请先选择要保留的节点或边');
            return;
          }

          // 2. 收集需要保留的节点 ID（选中的节点 + 选中边的端点）
          // 统一转为字符串处理以避免类型不一致问题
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
            n.fz = n.z;
          });

          // 5. 更新画布数据
          inst.graphData({ nodes: newNodes, links: newLinks });
          if (newNodes.length <= 2) {
            const focus = selectedNodes[0] || newNodes[0];
            const lookAt = { x: focus?.x || 0, y: focus?.y || 0, z: focus?.z || 0 };
            const pos = inst.cameraPosition();
            inst.cameraPosition({ x: pos.x, y: pos.y, z: pos.z }, lookAt, 300);
          } else {
            inst.zoomToFit?.(300, 120);
            setTimeout(() => {
              const focus = selectedNodes[0] || newNodes[0];
              const lookAt = { x: focus?.x || 0, y: focus?.y || 0, z: focus?.z || 0 };
              const pos = inst.cameraPosition();
              const dx = pos.x - lookAt.x;
              const dy = pos.y - lookAt.y;
              const dz = pos.z - lookAt.z;
              const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0;
              const minDist = 180;
              if (dist > 0 && dist < minDist) {
                const scale = minDist / dist;
                inst.cameraPosition(
                  { x: lookAt.x + dx * scale, y: lookAt.y + dy * scale, z: lookAt.z + dz * scale },
                  lookAt,
                  200,
                );
              } else if (dist === 0) {
                inst.cameraPosition({ x: lookAt.x, y: lookAt.y, z: lookAt.z + minDist }, lookAt, 200);
              }
            }, 320);
          }

          // 6. 强制重绘颜色以应用选中状态高亮
          inst.nodeColor(inst.nodeColor());
          inst.linkColor(inst.linkColor());

          // 7. 通知父组件
          onSelectionChange?.();
        },
        getSelectionStatus: () => {
          const inst = instRef.current;
          if (!inst) return { hasSelection: false, selectedNodes: 0, selectedEdges: 0 };
          const { nodes, links } = inst.graphData();
          const selectedNodes = nodes.filter((n: any) => n.showSelected);
          const selectedEdges = links.filter((l: any) => l.showSelected);
          return {
            hasSelection: selectedNodes.length > 0 || selectedEdges.length > 0,
            selectedNodes: selectedNodes.length,
            selectedEdges: selectedEdges.length,
          };
        },
        highlightPath: (pathData: any) => {
          const inst = instRef.current;
          if (!inst || !pathData) return;
          const { vertices, edges } = pathData;
          const vids = new Set(vertices.map((v: any) => v.vid));
          const edgeSigs = new Set(edges.map((e: any) => `${e.src}-${e.dst}-${e.type}`));

          const { nodes, links } = inst.graphData();
          nodes.forEach((n: any) => {
            n.showSelected = vids.has(n.id);
          });
          links.forEach((l: any) => {
            const sId = typeof l.source === 'object' ? l.source.id : l.source;
            const tId = typeof l.target === 'object' ? l.target.id : l.target;
            const sig = `${sId}-${tId}-${l.type || l.label}`;
            l.showSelected = edgeSigs.has(sig);
          });
          inst.nodeColor(inst.nodeColor());
          inst.linkColor(inst.linkColor());
          onSelectionChange?.();
        },
      }),
      [onSelectionChange, sketchModel.editor],
    );

    if (viewMode !== '3d') return null;

    return (
      <div
        style={{
          position: 'absolute',
          top: 80,
          right: 20,
          color: '#fff',
          backgroundColor: 'rgba(0,0,0,0.6)',
          padding: '12px 16px',
          borderRadius: '4px',
          pointerEvents: 'none',
          zIndex: 1000,
          fontSize: '14px',
          lineHeight: '1.8',
          border: '1px solid rgba(255,255,255,0.2)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
        }}
      >
        <div
          style={{
            fontWeight: 'bold',
            borderBottom: '1px solid rgba(255,255,255,0.2)',
            marginBottom: '8px',
            paddingBottom: '4px',
          }}
        >
          提示：<span style={{ color: '#1890ff' }}>鼠标左键</span> 旋转 |{' '}
          <span style={{ color: '#1890ff' }}>鼠标右键</span> 移动
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', minWidth: '120px' }}>
          <span>节点：</span>
          <span style={{ color: '#1890ff', fontWeight: 'bold' }}>{nodeCount}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', minWidth: '120px' }}>
          <span>边：</span>
          <span style={{ color: '#1890ff', fontWeight: 'bold' }}>{edgeCount}</span>
        </div>
      </div>
    );
  },
);

export default ThreeView;
