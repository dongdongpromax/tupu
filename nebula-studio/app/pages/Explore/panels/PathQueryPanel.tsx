// PathQueryPanel：路径查询面板
// 职责：配置起终点与路径规则，执行路径分析
import React, { useState, useEffect } from 'react';
import { Form, Radio, Checkbox, InputNumber, Switch, Spin, Select } from 'antd';
import { getEdgeTypesComparison, getVerticesFromGraph } from '../utils/service';
import styles from '../index.module.less';

const PathQueryPanel: React.FC<{ form: any; graphName?: string }> = ({ form, graphName }) => {
  const [edgeOptions, setEdgeOptions] = useState<{ label: string; value: string }[]>([
    { label: '全选', value: '__ALL__' },
  ]);
  const [vidOptions, setVidOptions] = useState<{ label: string; value: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [vidLoading, setVidLoading] = useState(false);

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

  useEffect(() => {
    const fetchVids = async () => {
      if (!graphName) return;
      setVidLoading(true);
      try {
        const res = await getVerticesFromGraph({
          graphName,
          limit: 1000,
          searchStatus: 0,
        });
        if (res.code === 200 && res.data?.data?.vertices) {
          const options = res.data.data.vertices.map((v: any) => ({
            label: v.vid,
            value: v.vid,
          }));
          setVidOptions(options);
        }
      } catch (error) {
        console.error('Fetch vids failed', error);
      } finally {
        setVidLoading(false);
      }
    };
    fetchVids();
  }, [graphName]);

  const queryType = Form.useWatch(['path', 'type'], form) || 'full';

  return (
    <Form form={form} layout="vertical" className={styles.searchTabs} initialValues={{ path: { type: 'full' } }}>
      <div className={styles.panelSection}>
        <div className={styles.blockTitle}>查询类型</div>
        <Form.Item label="请选择查询类型" name={['path', 'type']}>
          <Radio.Group className={styles.radioRow}>
            <Radio value="full">全路径</Radio>
            <Radio value="simple">非循环路径</Radio>
          </Radio.Group>
        </Form.Item>
        <div className={styles.panelGrid}>
          <Form.Item label="起点" name={['path', 'source']} rules={[{ required: true, message: '请选择起点' }]}>
            <Select
              showSearch
              placeholder="请选择或输入起点 VID"
              options={vidOptions}
              loading={vidLoading}
              filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
            />
          </Form.Item>
          {queryType === 'full' && (
            <Form.Item label="终点" name={['path', 'target']} rules={[{ required: true, message: '请选择终点' }]}>
              <Select
                showSearch
                placeholder="请选择或输入终点 VID"
                options={vidOptions}
                loading={vidLoading}
                filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
              />
            </Form.Item>
          )}
        </div>
        <div className={styles.sectionDivider} />
        <div className={styles.blockTitle}>边类型</div>
        <Spin spinning={loading}>
          <Form.Item name={['path', 'edges']} style={{ marginBottom: 0 }}>
            {queryType === 'full' ? (
              <Checkbox.Group
                options={edgeOptions}
                onChange={(vals) => {
                  const v = vals as string[];
                  if (v.includes('__ALL__')) {
                    form.setFieldsValue({
                      path: { edges: edgeOptions.filter((i) => i.value !== '__ALL__').map((i) => i.value) },
                    });
                  }
                }}
                style={{ width: '100%' }}
              />
            ) : (
              <Radio.Group style={{ width: '100%' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {edgeOptions
                    .filter((opt) => opt.value !== '__ALL__')
                    .map((opt) => (
                      <Radio key={opt.value} value={opt.value}>
                        {opt.label}
                      </Radio>
                    ))}
                </div>
              </Radio.Group>
            )}
          </Form.Item>
        </Spin>
        <div className={styles.sectionDivider} />
        <div className={styles.blockTitle}>方向</div>
        <Radio.Group
          className={styles.radioRow}
          onChange={(e) => form.setFieldsValue({ path: { direction: e.target.value } })}
        >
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
