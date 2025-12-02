// ContextMenu 组件：承载 2D/3D 通用右键菜单的展示与操作触发
// - 复用于 GraphCanvas，避免在容器组件内联写菜单逻辑
// - 通过 visible/x/y 控制菜单的展示与定位
// - 提供查看详情、仅显示选中、隐藏选中、下载图片等通用操作入口
import React from 'react';
import Icon from '@app/components/Icon';
import styles from '../index.module.less';

interface Props {
  visible: boolean;
  x: number;
  y: number;
  target?: any;
  menuRef: React.RefObject<HTMLDivElement>;
  onExpand?: () => void;
  onCommonNeighbor?: () => void;
  onFindPath?: () => void;
  onNodeStyle?: () => void;
  onViewProperty: () => void;
  onInvertSelection?: () => void;
  onFitToSelection?: () => void;
}

const ContextMenu: React.FC<Props> = ({ 
  visible, x, y, target, menuRef, 
  onExpand, onCommonNeighbor, onFindPath, onNodeStyle, onViewProperty, onInvertSelection, onFitToSelection 
}) => {
  if (!visible) return null;
  
  const isNode = target?.type === 'node';
  // const isEdge = target?.type === 'edge';

  return (
    <div
      ref={menuRef}
      className={styles.contextMenu}
      style={{ left: x, top: y }}
    >
      <div className={styles.menuItem} onClick={onExpand}>
        <Icon type="icon-nav-expand" className={styles.menuIcon} />
        <span>拓展</span>
      </div>
      
      <div className={`${styles.menuItem} ${!isNode ? styles.disabled : ''}`} onClick={isNode ? onCommonNeighbor : undefined}>
        <Icon type="icon-nav-commonNeighbor" className={styles.menuIcon} />
        <span>共同邻居</span>
      </div>
      
      <div className={`${styles.menuItem} ${!isNode ? styles.disabled : ''}`} onClick={isNode ? onFindPath : undefined}>
        <Icon type="icon-nav-findPath" className={styles.menuIcon} />
        <span>路径查询</span>
      </div>
      
      {isNode && (
        <div className={styles.menuColorItem} onClick={onNodeStyle}>
           <div className={styles.nodeStyleSet}>
              <div className={styles.colorGroup}>
                <span className={styles.circle} style={{ backgroundColor: target?.data?.color || '#FF7875' }}></span>
              </div>
              <span>点的样式</span>
           </div>
        </div>
      )}
      
      <div className={styles.menuItem} onClick={onViewProperty}>
        <Icon type="icon-nav-propertyView" className={styles.menuIcon} />
        <span>查看属性</span>
      </div>
      
      <div className={styles.menuItem} onClick={onInvertSelection}>
        <Icon type="icon-rightclickmenu-invertSelection" className={styles.menuIcon} />
        <span>反选</span>
      </div>
      
      <div className={styles.menuItem} onClick={onFitToSelection}>
        <Icon type="icon-rightclickmenu-fitToSelection" className={styles.menuIcon} />
        <span>居中选中内容</span>
      </div>
    </div>
  );
};

export default ContextMenu;