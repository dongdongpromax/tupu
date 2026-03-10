// NodeExpandPanel：节点扩展面板
// 职责：基于当前选中节点执行邻接扩展或规则扩展
import React, { useState, useEffect } from 'react';
import { Form, Select, Checkbox, InputNumber, Switch, Button, Collapse } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { getEdgeTypesComparison, getVerticesFromGraph } from '../utils/service';
import styles from '../index.module.less';

const { Panel } = Collapse;

const NodeExpandPanel: React.FC<{
  form: any;
  graphName?: string;
}> = ({ form, graphName }) => {
  const [expandModel, setExpandModel] = useState<string>('collision');
  const [pathRules, setPathRules] = useState<any[]>([]);
  const [edgeOptions, setEdgeOptions] = useState<{ label: string; value: string }[]>([]);
  const [vidOptions, setVidOptions] = useState<{ label: string; value: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [vidLoading, setVidLoading] = useState(false);

  useEffect(() => {
    // 设置默认值
    form.setFieldsValue({
      expand: {
        model: 'collision',
        maxDisplay: 100,
        maxCompute: 1000,
        depth: 1,
        probability: 80,
        maxVisit: 1000,
        filterRatio: 0.5,
        direction: 'all',
        maxAdjacency: 100,
        discard: false,
      },
    });
  }, []);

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
          setEdgeOptions(options);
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

  const handleAddPathRule = () => {
    const newRule = {
      id: Date.now(),
      direction: 'all',
      edges: [],
      maxAdjacency: 100,
    };
    setPathRules([...pathRules, newRule]);
  };

  const handleRemovePathRule = (id: number) => {
    setPathRules(pathRules.filter((rule) => rule.id !== id));
  };

  return (
    <Form form={form} layout="vertical" className={styles.searchTabs}>
      <div className={styles.panelSection}>
        <Form.Item name={['expand', 'model']} label="请选择关系拓展模型">
          <Select onChange={(value) => setExpandModel(value)} style={{ width: '100%' }}>
            <Select.Option value="collision">关系碰撞分析模型</Select.Option>
            <Select.Option value="expansion">关系扩线分析模型</Select.Option>
            <Select.Option value="recommendation">基于亲密度的点推荐</Select.Option>
          </Select>
        </Form.Item>
      </div>

      <div className={styles.panelSection}>
        <div className={styles.panelGrid}>
          <Form.Item name={['expand', 'vids']} label="选择节点" style={{ gridColumn: '1 / -1' }}>
            <Select
              mode="tags"
              placeholder="请输入或选择 VID"
              style={{ width: '100%' }}
              options={vidOptions}
              loading={vidLoading}
              showSearch
              filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
            />
          </Form.Item>

          {expandModel === 'collision' && (
            <>
              <Form.Item name={['expand', 'maxDisplay']} label="最大展示数">
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
              <Form.Item name={['expand', 'maxCompute']} label="最大计算数">
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
              <Form.Item name={['expand', 'depth']} label="分析深度">
                <Select>
                  {Array.from({ length: 10 }).map((_, i) => (
                    <Select.Option key={i + 1} value={i + 1}>
                      {i + 1}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </>
          )}

          {expandModel === 'expansion' && (
            <>
              <Form.Item name={['expand', 'probability']} label="扩线概率(%)">
                <InputNumber style={{ width: '100%' }} min={0} max={100} />
              </Form.Item>
              <Form.Item name={['expand', 'maxVisit']} label="最大访问的顶点数">
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
              <Form.Item name={['expand', 'filterRatio']} label="过滤比值">
                <InputNumber style={{ width: '100%' }} min={0} max={1} step={0.01} precision={2} />
              </Form.Item>
              <Form.Item name={['expand', 'depth']} label="分析深度">
                <Select>
                  {Array.from({ length: 10 }).map((_, i) => (
                    <Select.Option key={i + 1} value={i + 1}>
                      {i + 1}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </>
          )}

          {expandModel === 'recommendation' && (
            <>
              <Form.Item name={['expand', 'direction']} label="方向">
                <Select>
                  <Select.Option value="all">全部</Select.Option>
                  <Select.Option value="out">正向</Select.Option>
                  <Select.Option value="in">反向</Select.Option>
                </Select>
              </Form.Item>
              <Form.Item name={['expand', 'edgeType']} label="边类型">
                <Select loading={loading} options={edgeOptions} placeholder="请选择边类型" />
              </Form.Item>
              <Form.Item name={['expand', 'maxAdjacency']} label="最大邻接边树木">
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
              <Form.Item name={['expand', 'discard']} label="顶点舍弃规则" valuePropName="checked">
                <Switch />
              </Form.Item>
              <Form.Item name={['expand', 'maxDisplay']} label="最大展示数">
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
              <Form.Item name={['expand', 'maxCompute']} label="最大计算数">
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
              <Form.Item name={['expand', 'filterRatio']} label="过滤比值">
                <InputNumber style={{ width: '100%' }} min={0} max={1} step={0.01} precision={2} />
              </Form.Item>
            </>
          )}
        </div>
      </div>

      {expandModel !== 'recommendation' && (
        <div className={styles.panelSection}>
          <div className={styles.sectionTitle} style={{ justifyContent: 'space-between' }}>
            <span>路径规则</span>
            <Button type="link" icon={<PlusOutlined />} onClick={handleAddPathRule}>
              新增
            </Button>
          </div>

          <Collapse ghost className={styles.rulesCollapse}>
            {pathRules.map((rule, index) => (
              <Panel
                header={
                  <div className={styles.ruleHeader}>
                    <span className={styles.ruleIndex}>规则 {index + 1}</span>
                    <div className={styles.ruleSummary}>
                      {rule.direction && (
                        <span className={styles.ruleTag}>
                          {rule.direction === 'all' ? '全部' : rule.direction === 'out' ? '正向' : '反向'}
                        </span>
                      )}
                      {rule.edges?.length > 0 && (
                        <span className={styles.ruleTag}>{rule.edges.length} 个边类型</span>
                      )}
                    </div>
                  </div>
                }
                key={rule.id}
                extra={
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemovePathRule(rule.id);
                    }}
                  />
                }
                className={styles.rulePanel}
              >
                <div className={styles.ruleContent}>
                  <div className={styles.ruleRow}>
                    <Form.Item label="方向" className={styles.ruleItem}>
                      <Select 
                        defaultValue="all" 
                        onChange={(val) => {
                          const next = [...pathRules];
                          next[index].direction = val;
                          setPathRules(next);
                        }}
                      >
                        <Select.Option value="all">全部</Select.Option>
                        <Select.Option value="out">正向</Select.Option>
                        <Select.Option value="in">反向</Select.Option>
                      </Select>
                    </Form.Item>
                    <Form.Item label="最大邻接边" className={styles.ruleItem}>
                      <InputNumber 
                        style={{ width: '100%' }} 
                        defaultValue={100} 
                        onChange={(val) => {
                          const next = [...pathRules];
                          next[index].maxAdjacency = val;
                          setPathRules(next);
                        }}
                      />
                    </Form.Item>
                  </div>
                  <Form.Item label="边类型" className={styles.ruleEdges}>
                    <Checkbox.Group 
                      options={edgeOptions} 
                      onChange={(val) => {
                        const next = [...pathRules];
                        next[index].edges = val;
                        setPathRules(next);
                      }}
                    />
                  </Form.Item>
                </div>
              </Panel>
            ))}
          </Collapse>
        </div>
      )}
    </Form>
  );
};

export default NodeExpandPanel;
