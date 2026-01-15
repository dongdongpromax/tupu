// ThreeView：3D 图谱视图（ForceGraph3D）封装
// 职责：
// - 初始化 3D 画布并注入数据（节点/连线）
// - 提供概览布局应用与恢复普通布局
// - 提供节点右键菜单触发（位置换算在外层完成）
import React, { useEffect, forwardRef, useImperativeHandle, useRef } from 'react';
import ForceGraph3D from '3d-force-graph';
import * as THREE from 'three';

export interface ThreeViewHandle {
  applyOverview: (type?: string, params?: { maxNodes: number; maxEdges: number }) => void;
  applyNormal: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  fitView: () => void;
  reheat: () => void;
  selectByTag: (tag: string) => void;
  selectByEdgeType: (type: string) => void;
}

interface Props {
  threeRef: React.RefObject<HTMLDivElement>;
  sketchModel: any;
  viewMode: '2d' | '3d' | 'overview';
  quality: 'normal' | 'high';
  dataVersion: number;
  onReady: (inst: any) => void;
  onNodeRightClick: (node: any, ev: MouseEvent) => void;
}

const ThreeView = forwardRef<ThreeViewHandle, Props>(({ threeRef, sketchModel, viewMode, quality, dataVersion, onReady, onNodeRightClick }, ref) => {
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
      tag: n.tag || 'node' 
    }));
    const links = (data?.lines || []).map((l: any) => ({ id: l.uuid, source: l.from, target: l.to, label: l.name, type: l.type }));
    const Graph3D = (ForceGraph3D as any)({ controlType: 'orbit' })(el);
    Graph3D.width(rect.width).height(rect.height);
    
    // Material cache for high quality mode
    const materialCache = new Map<string, THREE.MeshStandardMaterial>();
    const geometryCache = new Map<number, THREE.SphereGeometry>();

    // Config based on quality
    if (quality === 'high') {
      Graph3D.nodeRelSize(6)
        .nodeResolution(32)
        .linkWidth(1)
        .linkResolution(24)
        .linkDirectionalArrowLength(3)
        .linkDirectionalArrowRelPos(1);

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
            emissiveIntensity: 0.1
          });
          materialCache.set(color, material);
        }
        return new THREE.Mesh(geometry, material);
      });
    } else {
      Graph3D.nodeRelSize(5)
        .nodeResolution(8)
        .linkWidth(0.5)
        .linkResolution(6)
        .nodeThreeObject(null); // Use default
    }

    Graph3D.nodeLabel((n: any) => {
      const tag = n.tag || 'node';
      const properties = n.properties || [];
      const propsHtml = properties.map((p: any) => `<div>${tag}.${p.name}: "${p.value}"</div>`).join('');
      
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
    Graph3D.nodeColor((n: any) => n.color);
    Graph3D.linkColor((l: any) => l.color || '#999999');
    // Graph3D.linkDirectionalArrowLength(3);
    // Graph3D.linkDirectionalArrowRelPos(0.9);
    Graph3D.cooldownTicks(90);
    Graph3D.backgroundColor('#000000');
    Graph3D.enableNodeDrag(true);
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
          RIGHT: (THREE as any).MOUSE.PAN,   // 右键移动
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

  useImperativeHandle(ref, () => ({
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
        tag: n.tag || 'node' 
      }));
      const links = rawLines.map((l: any) => ({ id: l.uuid, source: l.from, target: l.to, label: l.name, type: l.type }));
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
          const phi = Math.acos(2 * (i + 1) / (n + 1) - 1);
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
      const gd: any = inst.graphData();
      gd.nodes.forEach((node: any) => {
        delete node.fx; delete node.fy; delete node.fz;
      });
      inst.graphData(gd);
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
      const { nodes, links } = inst.graphData();
      nodes.forEach((node: any) => {
        const nodeTag = node.tag || node.name || 'default';
        if (!node.originColor) node.originColor = node.color;
        if (nodeTag === tag) {
          node.color = node.originColor;
        } else {
          node.color = 'rgba(255,255,255,0.1)';
        }
      });
      inst.graphData({ nodes, links });
    },
    selectByEdgeType: (type: string) => {
      const inst = instRef.current;
      if (!inst) return;
      const { nodes, links } = inst.graphData();
      links.forEach((link: any) => {
        if (link.type === type) {
          link.color = '#ff4d4f';
          link.width = 2;
        } else {
          link.color = 'rgba(255,255,255,0.1)';
          link.width = 0.5;
        }
      });
      inst.graphData({ nodes, links });
    }
  }), []);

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
        boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
      }}
    >
      <div style={{ fontWeight: 'bold', borderBottom: '1px solid rgba(255,255,255,0.2)', marginBottom: '8px', paddingBottom: '4px' }}>
        提示：<span style={{ color: '#1890ff' }}>鼠标左键</span> 旋转 | <span style={{ color: '#1890ff' }}>鼠标右键</span> 移动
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
});

export default ThreeView;