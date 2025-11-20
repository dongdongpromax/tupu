import React from 'react';
import styles from '../index.module.less';
import OperationItem from './OperationItem';
import type { OperationType } from '../index';

const OperationSidebar: React.FC<{
  operations: { key: string; label: string; icon: string }[];
  onHover: (type: OperationType) => void;
}> = ({ operations, onHover }) => {
  return (
    <div className={styles.leftColumn}>
      {operations.map((op) => (
        <OperationItem
          key={op.key}
          type={op.key as OperationType}
          label={op.label}
          icon={op.icon}
          onHover={onHover}
        />
      ))}
    </div>
  );
};

export default OperationSidebar;