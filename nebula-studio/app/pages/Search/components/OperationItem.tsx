// OperationItem：左侧操作项组件
// 职责：
// - 渲染单个操作入口（图标与文字），并在悬浮时触发提示与外层回调
import React from 'react';
import { Tooltip } from 'antd';
import Icon from '@app/components/Icon';
import styles from '../index.module.less';
import type { OperationType } from '../index';

const OperationItem: React.FC<{
  type: OperationType;
  label: string;
  icon: string;
  onHover: (type: OperationType) => void;
}> = ({ type, label, icon, onHover }) => {
  return (
    <Tooltip title={label} placement="right">
      <div className={styles.operationItem} onMouseEnter={() => onHover(type)}>
        <Icon type={icon} className={styles.operationIcon} />
      </div>
    </Tooltip>
  );
};

export default OperationItem;