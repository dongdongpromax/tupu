import { App } from 'antd';
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { GraphEngine } from '../utils/GraphEngine';
import { GraphDataUtils } from '../utils/GraphDataUtils';

/**
 * 2D 图谱视图组件 (Search2 版本)
 * 职责：
 * 1. UI 渲染与容器管理
 * 2. 对接 GraphEngine 实现业务逻辑
 * 3. 响应式监听数据变化
 * 4. 向上层提供命令式 API (Imperative Handle)
 */
export interface SketchViewHandle {
  highlightIsolated: () => void;
  undo: () => void;
  // ... 其他 API
}

interface Props {
  editorRef: React.RefObject<HTMLDivElement>;
  overlayRef: React.RefObject<HTMLDivElement>;
  sketchModel: any;
  onContextMenu: (x: number, y: number, target?: any) => void;
  onSelectionChange?: () => void;
  dataVersion?: number;
}

const SketchView = forwardRef<SketchViewHandle, Props>(
  ({ editorRef, overlayRef, sketchModel, onContextMenu, onSelectionChange, dataVersion }, ref) => {
    const { message } = App.useApp();
    const engineRef = useRef<GraphEngine | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);

    // 初始化引擎
    useEffect(() => {
      if (overlayRef.current && !engineRef.current) {
        engineRef.current = new GraphEngine(overlayRef.current, {
          onContextMenu,
          onSelectionChange
        });
      }
    }, [onContextMenu, onSelectionChange]);

    // 监听数据变化
    useEffect(() => {
      if (engineRef.current) {
        const rawData = sketchModel.editor?.schema?.getData?.() || { nodes: [], lines: [] };
        const gvData = GraphDataUtils.transformSchemaToGraphData(rawData);
        
        // 调用封装好的引擎 API
        engineRef.current.setData(gvData);
      }
    }, [dataVersion, sketchModel.editor]);

    // 暴露 API 给外部
    useImperativeHandle(ref, () => ({
      highlightIsolated: () => {
        if (!engineRef.current) return;
        const gv = engineRef.current.getGv();
        const { nodes, links } = gv.graphData();
        
        // 核心逻辑：检测孤立点
        const connectedIds = new Set();
        links.forEach((l: any) => {
          connectedIds.add(typeof l.source === 'object' ? l.source.id : l.source);
          connectedIds.add(typeof l.target === 'object' ? l.target.id : l.target);
        });

        nodes.forEach((n: any) => {
          n.showSelected = !connectedIds.has(n.id);
        });

        // 更新数据并保持静止
        engineRef.current?.setData({ nodes, links }, { lockNodes: true });
        onSelectionChange?.();
      },
      undo: () => engineRef.current?.undo(),
      // ... 实现更多业务方法
    }));

    return null; // 这是一个逻辑型 UI 组件，实际渲染由 GraphEngine 接管容器
  }
);

export default SketchView;
