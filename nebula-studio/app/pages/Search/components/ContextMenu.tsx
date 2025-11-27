// ContextMenu 组件：承载 2D/3D 通用右键菜单的展示与操作触发
// - 复用于 GraphCanvas，避免在容器组件内联写菜单逻辑
// - 通过 visible/x/y 控制菜单的展示与定位
// - 提供查看详情、仅显示选中、隐藏选中、下载图片等通用操作入口
import React from 'react';

type Props = {
  visible: boolean;
  x: number;
  y: number;
  target?: any;
  menuRef: React.RefObject<HTMLDivElement>;
  onViewDetail: () => void;
  onShowOnlySelected: () => void;
  onHideSelected: () => void;
  onDownloadImage: () => void;
};

const ContextMenu: React.FC<Props> = ({ visible, x, y, target, menuRef, onViewDetail, onShowOnlySelected, onHideSelected, onDownloadImage }) => {
  if (!visible) return null;
  return (
    <div
      ref={menuRef}
      style={{ position: 'absolute', left: x, top: y, background: '#fff', border: '1px solid #e7e9ee', borderRadius: 6, boxShadow: '0 2px 8px rgba(0,0,0,0.15)', zIndex: 20 }}
    >
      <div style={{ padding: '8px 12px', cursor: 'pointer' }} onClick={onViewDetail}>查看详情</div>
      {target && <div style={{ padding: '8px 12px', cursor: 'pointer' }} onClick={onShowOnlySelected}>仅显示选中</div>}
      {target && <div style={{ padding: '8px 12px', cursor: 'pointer' }} onClick={onHideSelected}>隐藏选中</div>}
      <div style={{ padding: '8px 12px', cursor: 'pointer' }} onClick={onDownloadImage}>下载图谱图片</div>
    </div>
  );
};

export default ContextMenu;