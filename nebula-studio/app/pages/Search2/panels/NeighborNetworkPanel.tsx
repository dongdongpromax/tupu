// NeighborNetworkPanel：邻居网络查询面板
// 职责：配置并执行邻居网络分析，展示结果到画布
import React from 'react';
import { Form, Select, Radio } from 'antd';
import styles from '../index.module.less';

const NeighborNetworkPanel: React.FC<{ form: any }> = ({ form }) => {
  return (
    <Form form={form} layout="vertical" className={styles.searchTabs}>
      <div className={styles.panelSection}>
        <div className={styles.panelGrid}>
          <Form.Item name={['neighbor', 'vids']} label="所选节点">
            <Select mode="tags" placeholder="请输入 VID，回车生成标签" style={{ width: '100%' }} />
          </Form.Item>
        </div>
        <div className={styles.sectionDivider} />
        <div className={styles.blockTitle}>展示方式</div>
        <Form.Item name={['neighbor', 'display']}> 
          <Radio.Group className={styles.radioRow}>
            <Radio value="highlight">高亮结果</Radio>
            <Radio value="only">只展示结果</Radio>
          </Radio.Group>
        </Form.Item>
      </div>
    </Form>
  );
};

export default NeighborNetworkPanel;