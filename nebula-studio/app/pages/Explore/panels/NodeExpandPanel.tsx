// NodeExpandPanel：节点扩展面板
// 职责：基于当前选中节点执行邻接扩展或规则扩展
import React, { useState, useEffect } from 'react';
import { Form, Select, Checkbox, Radio, Spin } from 'antd';
import { getEdgeTypesComparison } from '../utils/service';
import styles from '../index.module.less';

const NodeExpandPanel: React.FC<{
  form: any;
  graphName?: string;
}> = ({ form, graphName }) => {
  const [edgeOptions, setEdgeOptions] = useState<{ label: string; value: string }[]>([
    { label: '全选', value: '__ALL__' },
  ]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchEdgeTypes = async () => {
      if (!graphName) return;
      setLoading(true);
      try {
        const res = await getEdgeTypesComparison(graphName);
        if (res.code === 200 && Array.isArray(res.data)) {
          const options = res.data.map((item: any) => ({
            label: item.localName || item.remoteName,
            value: item.remoteName,
          }));
          setEdgeOptions([{ label: '全选', value: '__ALL__' }, ...options]);
        }
      } catch (error) {
        console.error('Fetch edge types failed', error);
      } finally {
        setLoading(false);
      }
    };
    fetchEdgeTypes();
  }, [graphName]);

  return (
    <Form form={form} layout="vertical" className={styles.searchTabs}>
      <div className={styles.panelSection}>
        <div className={styles.panelGrid}>
          <Form.Item name={['expand', 'vids']} label="所选节点">
            <Select mode="tags" placeholder="请输入 VID，回车生成标签" style={{ width: '100%' }} />
          </Form.Item>
        </div>
        <div className={styles.sectionDivider} />
        <div className={styles.blockTitle}>边类型</div>
        <Spin spinning={loading}>
          <Form.Item name={['expand', 'edges']} style={{ marginBottom: 0 }}>
            <Checkbox.Group
              options={edgeOptions}
              onChange={(vals) => {
                const v = vals as string[];
                if (v.includes('__ALL__')) {
                  form.setFieldsValue({
                    expand: { edges: edgeOptions.filter((i) => i.value !== '__ALL__').map((i) => i.value) },
                  });
                }
              }}
              style={{ width: '100%' }}
            />
          </Form.Item>
        </Spin>
        <div className={styles.sectionDivider} />
        <div className={styles.blockTitle}>方向</div>
        <Form.Item name={['expand', 'direction']} rules={[{ required: true }]}>
          <Radio.Group className={styles.radioRow}>
            <Radio value="all">全部</Radio>
            <Radio value="out">正向</Radio>
            <Radio value="in">反向</Radio>
          </Radio.Group>
        </Form.Item>
      </div>

      <div className={styles.panelSection}>
        <div className={styles.blockTitle}>样式与步数</div>
        <div className={styles.panelGrid}>
          <Form.Item name={['expand', 'nodeStyle']} label="点的样式">
            <Radio.Group className={styles.radioRow}>
              <Radio value="byTag">按标签类型分类</Radio>
              <Radio value="custom">自定义样式</Radio>
            </Radio.Group>
          </Form.Item>
          <Form.Item name={['expand', 'stepMode']} label="步数">
            <Radio.Group className={styles.radioRow}>
              <Radio value="single">单步</Radio>
              <Radio value="custom">自定义</Radio>
            </Radio.Group>
          </Form.Item>
        </div>
      </div>
    </Form>
  );
};

export default NodeExpandPanel;
