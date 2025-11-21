import React, { useEffect, useRef } from 'react';
import styles from '../index.module.less';

type MenuState = { visible: boolean; x: number; y: number; target?: any };

interface Props {
  viewMode: '2d' | '3d' | 'overview';
  editorRef: React.RefObject<HTMLDivElement>;
  threeRef: React.RefObject<HTMLDivElement>;
  menu: MenuState;
  menuRef: React.RefObject<HTMLDivElement>;
  onViewDetail: () => void;
  onShowOnlySelected: () => void;
  onHideSelected: () => void;
  onDownloadImage: () => void;
}

const GraphCanvas: React.FC<Props> = ({ viewMode, editorRef, threeRef, menu, menuRef, onViewDetail, onShowOnlySelected, onHideSelected, onDownloadImage }) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const applySize = () => {
      const rect = el.getBoundingClientRect();
      const top = rect.top;
      const h = Math.max(window.innerHeight - top - 12, 360);
      el.style.height = `${h}px`;
    };
    applySize();
    window.addEventListener('resize', applySize);
    return () => window.removeEventListener('resize', applySize);
  }, []);
  return (
    <div ref={canvasRef} className={styles.canvas}>
      <div className={styles.sketchContainer} ref={editorRef} style={{ display: viewMode === '3d' ? 'none' : 'block' }} />
      <div className={styles.threeContainer} ref={threeRef} style={{ display: viewMode === '3d' ? 'block' : 'none' }} />
      {menu.visible && (
        <div
          ref={menuRef}
          style={{ position: 'absolute', left: menu.x, top: menu.y, background: '#fff', border: '1px solid #e7e9ee', borderRadius: 6, boxShadow: '0 2px 8px rgba(0,0,0,0.15)', zIndex: 20 }}
        >
          <div style={{ padding: '8px 12px', cursor: 'pointer' }} onClick={onViewDetail}>查看详情</div>
          {menu.target && <div style={{ padding: '8px 12px', cursor: 'pointer' }} onClick={onShowOnlySelected}>仅显示选中</div>}
          {menu.target && <div style={{ padding: '8px 12px', cursor: 'pointer' }} onClick={onHideSelected}>隐藏选中</div>}
          <div style={{ padding: '8px 12px', cursor: 'pointer' }} onClick={onDownloadImage}>下载图谱图片</div>
        </div>
      )}
    </div>
  );
};

export default GraphCanvas;