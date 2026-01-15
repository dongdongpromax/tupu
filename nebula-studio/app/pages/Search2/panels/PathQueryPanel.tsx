// PathQueryPanel：路径查询面板
// 职责：配置起终点与路径规则，执行路径分析
import React from 'react';
import { Form, Input, Radio, Checkbox, InputNumber, Switch } from 'antd';
import styles from '../index.module.less';

const PathQueryPanel: React.FC<{ form: any }> = ({ form }) => {
  const edgeOptions = [
    { label: '全选', value: '__ALL__' },
    { label: '通话', value: '通话' },
    { label: '邮件发送', value: '邮件发送' },
    { label: '邮件抄送', value: '邮件抄送' },
    { label: '社交关注', value: '社交关注' },
    { label: '社交点赞', value: '社交点赞' },
    { label: '社交评论', value: '社交评论' },
    { label: '社交好友', value: '社交好友' },
  ];

  return (
    <Form form={form} layout="vertical" className={styles.searchTabs}>
      <div className={styles.panelSection}>
      <div className={styles.blockTitle}>查询类型</div>
      <Form.Item label="请选择查询类型" name={['path', 'type']}>
        <Radio.Group className={styles.radioRow}>
          <Radio value="full">全路径</Radio>
          <Radio value="simple">非循环路径</Radio>
        </Radio.Group>
      </Form.Item>
      <div className={styles.panelGrid}>
      <Form.Item label="起点" name={['path', 'source']}>
        <Input placeholder="请输入起点 VID" />
      </Form.Item>
      <Form.Item label="终点" name={['path', 'target']}>
        <Input placeholder="请输入终点 VID" />
      </Form.Item>
      </div>
      <div className={styles.sectionDivider} />
      <div className={styles.blockTitle}>边类型</div>
      <Checkbox.Group
        options={edgeOptions}
        onChange={(vals) => {
          const v = vals as string[];
          if (v.includes('__ALL__')) {
            form.setFieldsValue({ path: { edges: edgeOptions.filter((i) => i.value !== '__ALL__').map((i) => i.value) } });
          }
        }}
        style={{ width: '100%' }}
      />
      <div className={styles.sectionDivider} />
      <div className={styles.blockTitle}>方向</div>
      <Radio.Group className={styles.radioRow} onChange={(e) => form.setFieldsValue({ path: { direction: e.target.value } })}>
        <Radio value="all">全部</Radio>
        <Radio value="out">正向</Radio>
        <Radio value="in">反向</Radio>
      </Radio.Group>
      <div className={styles.sectionDivider} />
      <div style={{ marginTop: 16 }}>
      <div className={styles.blockTitle}>高级参数</div>
      <div className={styles.panelGrid}>
      <Form.Item label="最大邻接边数目" name={['path', 'maxAdjacent']}>
        <InputNumber min={0} style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item
        label="步数"
        name={['path', 'steps']}
        rules={[{ type: 'number', min: 1, max: 13, message: '请输入 1-13 之间的整数' }]}
      >
        <InputNumber min={1} max={13} step={1} style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item label="最大计算数" name={['path', 'maxCompute']} initialValue={10000000}>
        <InputNumber min={1} style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item label="最大展示数" name={['path', 'maxDisplay']} initialValue={10}>
        <InputNumber min={1} style={{ width: '100%' }} />
      </Form.Item>
      <Form.Item label="顶点舍弃规则" name={['path', 'vertexDiscard']}>
        <Switch />
      </Form.Item>
      </div>
      </div>
      </div>
    </Form>
  );
};

export default PathQueryPanel;
