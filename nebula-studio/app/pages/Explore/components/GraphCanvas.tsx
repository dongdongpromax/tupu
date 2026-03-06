// GraphCanvas 组件：负责承载 2D（GraphVis）与 3D（ForceGraph3D）画布容器，以及通用右键菜单渲染。
// - 通过 props 的 viewMode 控制显示 2D 或 3D 容器
// - 通过 overlayRef 提供 GraphVis 的挂载点（gvOverlay）
// - 通过 threeRef 提供 3D 画布的挂载点
// - 右键菜单由 ContextMenu 组件承载，复用性更强
import React, { useRef } from 'react';
import { Spin } from 'antd';
import emptyImg from '@app/static/images/empty.png';
import styles from '../index.module.less';
import ContextMenu from './ContextMenu';

// 通用右键菜单状态类型，供外部（index.tsx）复用
export interface MenuState { visible: boolean; x: number; y: number; target?: any }

interface Props {
  loading?: boolean;
  viewMode: '2d' | '3d' | 'overview';
  hasData?: boolean;
  onQuickStart?: () => void;
  editorRef: React.RefObject<HTMLDivElement>;
  threeRef: React.RefObject<HTMLDivElement>;
  overlayRef: React.RefObject<HTMLDivElement>;
  menu: MenuState;
  menuRef: React.RefObject<HTMLDivElement>;
  onExpand: () => void;
  onCommonNeighbor: () => void;
  onFindPath: () => void;
  onNodeStyle: () => void;
  onViewProperty: () => void;
  onInvertSelection: () => void;
  selectionStatus?: {
    selectedNodes: number;
    selectedEdges: number;
  };
}

const GraphCanvas: React.FC<Props> = ({ 
  loading, viewMode, hasData, onQuickStart, editorRef, overlayRef, threeRef, menu, menuRef, 
  onExpand, onCommonNeighbor, onFindPath, onNodeStyle, onViewProperty, onInvertSelection,
  selectionStatus
}) => {
  // 整体画布包裹容器，用于定位右键菜单的绝对位置参考
  const canvasRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={canvasRef} className={styles.canvas}>
      {loading && (
        <div className={styles.emptyPlaceholder} style={{ zIndex: 101 }}>
          <Spin size="large" />
        </div>
      )}
      {!loading && !hasData && (
        <div className={styles.emptyPlaceholder}>
          <img src={emptyImg} alt="empty" />
          <div className={styles.emptyText}>
            当前画板没有点数据，请
            <span className={styles.quickStart} onClick={onQuickStart}>
              快速开始（随机导入数据）
            </span>
          </div>
        </div>
      )}
      {/* 2D 画布容器：GraphVis 挂载入口，非 3D 模式下展示 */}
      <div 
        className={styles.sketchContainer} 
        ref={editorRef} 
        style={{ 
          display: viewMode === '3d' ? 'none' : 'block',
          opacity: !hasData ? 0 : 1,
          pointerEvents: !hasData ? 'none' : 'auto'
        }}
      >
        <div className={styles.gvOverlay} ref={overlayRef} />
      </div>
      {/* 3D 画布容器：ForceGraph3D 挂载入口，仅 3D 模式下展示 */}
      <div 
        className={styles.threeContainer} 
        ref={threeRef} 
        style={{ 
          display: viewMode === '3d' ? 'block' : 'none',
          opacity: !hasData ? 0 : 1,
          pointerEvents: !hasData ? 'none' : 'auto'
        }} 
      />
      
      {/* 选中状态提示 */}
      {viewMode === '2d' && hasData && selectionStatus && (selectionStatus.selectedNodes > 0 || selectionStatus.selectedEdges > 0) && (
        <div style={{
          position: 'absolute',
          left: 24,
          bottom: 24,
          background: 'rgba(0, 0, 0, 0.65)',
          color: '#fff',
          padding: '6px 12px',
          borderRadius: 4,
          fontSize: 12,
          pointerEvents: 'none',
          zIndex: 10,
          userSelect: 'none',
        }}>
          当前选中 {selectionStatus.selectedNodes} 个点，{selectionStatus.selectedEdges} 个边
        </div>
      )}

      <ContextMenu
        visible={menu.visible}
        x={menu.x}
        y={menu.y}
        target={menu.target}
        menuRef={menuRef}
        onExpand={onExpand}
        onCommonNeighbor={onCommonNeighbor}
        onFindPath={onFindPath}
        onNodeStyle={onNodeStyle}
        onViewProperty={onViewProperty}
        onInvertSelection={onInvertSelection}
      />
    </div>
  );
};

export default GraphCanvas;