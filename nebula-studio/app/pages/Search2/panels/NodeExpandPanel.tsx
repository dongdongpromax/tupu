// NodeExpandPanel：节点扩展面板
// 职责：基于当前选中节点执行邻接扩展或规则扩展
import React from 'react';
import { Form, Select, Checkbox, Radio } from 'antd';
import styles from '../index.module.less';

const NodeExpandPanel: React.FC<{
  form: any;
}> = ({ form }) => {
  const edgeOptions = [
    { label: '全选', value: '__ALL__' },
    { label: '通话', value: '通话' },
    { label: '邮件发送', value: '邮件发送' },
    { label: '社交点赞', value: '社交点赞' },
    { label: '邮件抄送', value: '邮件抄送' },
    { label: '社交关注', value: '社交关注' },
    { label: '社交评论', value: '社交评论' },
  ];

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
        <Checkbox.Group
          options={edgeOptions}
          onChange={(vals) => {
            const v = vals as string[];
            if (v.includes('__ALL__')) {
              form.setFieldsValue({ expand: { edges: edgeOptions.filter((i) => i.value !== '__ALL__').map((i) => i.value) } });
            }
          }}
          style={{ width: '100%' }}
        />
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