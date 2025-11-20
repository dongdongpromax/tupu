import React from 'react';
import styles from '../index.module.less';

type MenuState = { visible: boolean; x: number; y: number; target?: any };

interface Props {
  viewMode: '2d' | '3d' | 'overview';
  editorRef: React.RefObject<HTMLDivElement>;
  threeRef: React.RefObject<HTMLDivElement>;
  menu: MenuState;
  menuRef: React.RefObject<HTMLDivElement>;
  onViewDetail: () => void;
}

const GraphCanvas: React.FC<Props> = ({ viewMode, editorRef, threeRef, menu, menuRef, onViewDetail }) => {
  return (
    <div className={styles.canvas}>
      <div className={styles.sketchContainer} ref={editorRef} style={{ display: viewMode === '3d' ? 'none' : 'block' }} />
      <div className={styles.threeContainer} ref={threeRef} style={{ display: viewMode === '3d' ? 'block' : 'none' }} />
      {menu.visible && (
        <div
          ref={menuRef}
          style={{ position: 'absolute', left: menu.x, top: menu.y, background: '#fff', border: '1px solid #e7e9ee', borderRadius: 6, boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}
        >
          <div style={{ padding: '8px 12px', cursor: 'pointer' }} onClick={onViewDetail}>查看详情</div>
        </div>
      )}
    </div>
  );
};

export default GraphCanvas;