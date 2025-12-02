// OperationSidebar：左侧操作栏
// 职责：
// - 渲染各类操作入口（起始、节点搜索、过滤、扩展、邻居网络、路径查询、属性查询、图算法、列表）
// - 鼠标悬浮时通知外层展示相应 Panel
import React from 'react';
import styles from '../index.module.less';
import OperationItem from './OperationItem';
import type { OperationType } from '../index';

const OperationSidebar: React.FC<{
  operations: { key: string; label: string; icon: string }[];
  onClick: (type: OperationType) => void;
  disabled?: boolean;
}> = ({ operations, onClick, disabled }) => {
  return (
    <div className={styles.leftColumn}>
      {operations.map((op) => (
        <OperationItem
          key={op.key}
          type={op.key as OperationType}
          label={op.label}
          icon={op.icon}
          onClick={onClick}
          disabled={disabled}
        />
      ))}
    </div>
  );
};

export default OperationSidebar;