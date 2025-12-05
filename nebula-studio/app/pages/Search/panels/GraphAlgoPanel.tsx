import React, { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { Tooltip, Form, Input, Button, InputNumber, Select, Checkbox, Row, Col } from 'antd';
import { QuestionCircleOutlined, RightOutlined, SearchOutlined, LeftOutlined, CalendarOutlined, InfoCircleOutlined, PlusOutlined, MinusCircleOutlined } from '@ant-design/icons';
import styles from '../index.module.less';
import { ALGO_CATEGORIES } from './graphAlgoConfig';
import { useStore } from '@app/stores';

export const EdgePropCalcPanel: React.FC<{
  onCancel: () => void;
  sketchModel: any;
}> = observer(({ onCancel, sketchModel }) => {
  const { schema } = useStore();
  const [form] = Form.useForm();
  const [hasAggregated, setHasAggregated] = useState(false);
  const [edgeTypes, setEdgeTypes] = useState<any[]>([]);

  useEffect(() => {
    if (schema.edgeList.length === 0) {
      schema.getEdgeList();
    }
  }, []);

  useEffect(() => {
    // Sync edge types from schema store
    setEdgeTypes(schema.edgeList);
  }, [schema.edgeList]);

  useEffect(() => {
    // Check if any edge is aggregated
    const checkAggregation = () => {
      const data = sketchModel.editor?.schema?.getData();
      if (data?.lines) {
        const hasClustered = data.lines.some((line: any) => line._clustered && line._clustered.length > 0);
        setHasAggregated(hasClustered);
      }
    };

    checkAggregation();
  }, [sketchModel]);

  const handleFinish = (values: any) => {
    const { calcRules } = values;
    const editor = sketchModel.editor;
    if (!editor) return;

    const data = editor.schema.getData();
    const newLines = data.lines.map((line: any) => {
      if (line._clustered && line._clustered.length > 0) {
        // This is an aggregated edge
        const results: string[] = [];
        
        calcRules.forEach((rule: any) => {
          const { edgeType, property, method } = rule;
          
          // Filter edges in the cluster that match the edge type
          // Original edges in _clustered usually have 'name' or 'label' as edge type
          const relevantEdges = line._clustered.filter((e: any) => 
            (e.name === edgeType || e.label === edgeType)
          );

          if (relevantEdges.length > 0) {
            let sum = 0;
            let count = 0;
            
            relevantEdges.forEach((e: any) => {
              const val = e.properties?.[property];
              // Check if value is a number
              const num = parseFloat(val);
              if (!isNaN(num)) {
                sum += num;
                count++;
              }
            });

            if (count > 0 && method === 'sum') {
              results.push(`${edgeType}.${property}(sum): ${sum}`);
            }
          }
        });

        if (results.length > 0) {
          // Update label to show results
          const baseLabel = line.label.split('\n')[0]; // Keep original label part
          return {
            ...line,
            label: `${baseLabel}\n${results.join('\n')}`,
          };
        }
      }
      return line;
    });

    editor.schema.setData({ ...data, lines: newLines });
    editor.graph.line.update();
    onCancel();
  };

  return (
    <div className={styles.graphAlgoPanel} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className={styles.algoHeader} style={{ paddingBottom: 12, borderBottom: '1px solid #f0f0f0', marginBottom: 16 }}>
        <span style={{ fontWeight: 500, fontSize: 16 }}>属性计算</span>
      </div>

      {!hasAggregated ? (
        <div style={{ textAlign: 'center', marginTop: 40, padding: 20 }}>
          <InfoCircleOutlined style={{ fontSize: 48, color: '#1890ff', marginBottom: 16 }} />
          <p style={{ fontSize: 16, marginBottom: 8 }}>请先对边进行聚合</p>
          <p style={{ color: '#999', fontSize: 12 }}>当前画布中未检测到聚合边，无法进行属性计算。</p>
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <Form form={form} layout="vertical" onFinish={handleFinish}>
            <Form.List name="calcRules">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...restField }) => (
                    <div key={key} style={{ background: '#f7f8fa', padding: 12, borderRadius: 4, marginBottom: 12, position: 'relative' }}>
                      {fields.length > 1 && (
                        <MinusCircleOutlined
                          style={{ position: 'absolute', right: 8, top: 8, color: '#999', cursor: 'pointer' }}
                          onClick={() => remove(name)}
                        />
                      )}
                      <Form.Item
                        {...restField}
                        name={[name, 'edgeType']}
                        label="边类型"
                        rules={[{ required: true, message: '请选择边类型' }]}
                      >
                        <Select 
                          placeholder="选择边类型"
                          onChange={() => {
                            // Reset property field when edge type changes
                            const currentRules = form.getFieldValue('calcRules');
                            currentRules[name].property = undefined;
                            form.setFieldsValue({ calcRules: currentRules });
                          }}
                        >
                          {edgeTypes.map(edge => (
                            <Select.Option key={edge.name} value={edge.name}>{edge.name}</Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                      <Form.Item
                        shouldUpdate={(prev, curr) => prev.calcRules?.[name]?.edgeType !== curr.calcRules?.[name]?.edgeType}
                      >
                        {({ getFieldValue }) => {
                          const edgeType = getFieldValue(['calcRules', name, 'edgeType']);
                          const edge = edgeTypes.find(e => e.name === edgeType);
                          const intProps = edge?.fields?.filter((f: any) => 
                            ['int', 'int64', 'int32', 'integer', 'timestamp'].includes(f.Type.toLowerCase())
                          ) || [];

                          return (
                            <Form.Item
                              {...restField}
                              name={[name, 'property']}
                              label="属性"
                              rules={[{ required: true, message: '请选择属性' }]}
                            >
                              <Select placeholder={edgeType ? "选择属性 (仅支持数值型)" : "请先选择边类型"}>
                                {intProps.map((f: any) => (
                                  <Select.Option key={f.Field} value={f.Field}>{f.Field}</Select.Option>
                                ))}
                              </Select>
                            </Form.Item>
                          );
                        }}
                      </Form.Item>
                      <Form.Item
                        {...restField}
                        name={[name, 'method']}
                        label="计算方式"
                        initialValue="sum"
                        rules={[{ required: true, message: '请选择计算方式' }]}
                      >
                        <Select>
                          <Select.Option value="sum">求和 (Sum)</Select.Option>
                        </Select>
                      </Form.Item>
                    </div>
                  ))}
                  <Form.Item>
                    <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                      添加计算项
                    </Button>
                  </Form.Item>
                </>
              )}
            </Form.List>
          </Form>
        </div>
      )}

      {hasAggregated && (
        <div className={styles.panelFooter} style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #f0f0f0', textAlign: 'right' }}>
          <Button onClick={onCancel} style={{ marginRight: 8 }}>取消</Button>
          <Button type="primary" onClick={form.submit}>确认</Button>
        </div>
      )}
    </div>
  );
});

const GraphAlgoPanel: React.FC<{ onCancel?: () => void }> = ({ onCancel }) => {
  const [currentAlgo, setCurrentAlgo] = useState<any>(null);
  const [form] = Form.useForm();
  const [searchText, setSearchText] = useState('');

  const handleClick = (item: any) => {
    setCurrentAlgo(item);
    form.resetFields();
  };

  const handleBack = () => {
    setCurrentAlgo(null);
    form.resetFields();
  };

  const handleRun = () => {
    form.validateFields().then((values) => {
      console.log('Run Algo:', currentAlgo.key, values);
      // Trigger run logic here
    });
  };

  const filteredCategories = ALGO_CATEGORIES.map((cat) => ({
    ...cat,
    items: cat.items.filter((item) => item.label.toLowerCase().includes(searchText.toLowerCase())),
  })).filter((cat) => cat.items.length > 0);

  const renderFormContent = () => {
    switch (currentAlgo?.key) {
      case 'apsp':
        return (
          <div className={styles.panelSection}>
            <div className={styles.blockTitle}>权重</div>
            <div style={{ background: '#f7f8fa', padding: '8px', borderRadius: '4px' }}>
              <Row gutter={12} style={{ marginBottom: 8, color: '#888', fontSize: 12 }}>
                <Col span={12}>边类型</Col>
                <Col span={12}>权重</Col>
              </Row>
              <Row gutter={12} align="middle" style={{ marginBottom: 12 }}>
                <Col span={12}>
                  <span style={{ paddingLeft: 4 }}>follow</span>
                </Col>
                <Col span={12}>
                  <Form.Item name={['weights', 'follow']} initialValue="degree" noStyle>
                    <Select options={[{ label: 'degree', value: 'degree' }]} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={12} align="middle">
                <Col span={12}>
                  <span style={{ paddingLeft: 4 }}>serve</span>
                </Col>
                <Col span={12}>
                  <Form.Item name={['weights', 'serve']} initialValue="start_year" noStyle>
                    <Select
                      options={[
                        { label: 'start_year', value: 'start_year' },
                        { label: 'end_year', value: 'end_year' },
                      ]}
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                </Col>
              </Row>
            </div>
          </div>
        );
      case 'sssp':
        return (
          <div className={styles.panelSection}>
            <Form.Item label={<span style={{ color: '#ff4d4f' }}>RootId</span>} name="rootId" rules={[{ required: true, message: '请输入 RootId' }]}>
              <Input placeholder="请输入" />
            </Form.Item>
            <div className={styles.blockTitle}>权重</div>
            <div style={{ background: '#f7f8fa', padding: '8px', borderRadius: '4px' }}>
              <Row gutter={12} style={{ marginBottom: 8, color: '#888', fontSize: 12 }}>
                <Col span={12}>边类型</Col>
                <Col span={12}>权重</Col>
              </Row>
              <Row gutter={12} align="middle" style={{ marginBottom: 12 }}>
                <Col span={12}>
                  <span style={{ paddingLeft: 4 }}>follow</span>
                </Col>
                <Col span={12}>
                  <Form.Item name={['weights', 'follow']} initialValue="degree" noStyle>
                    <Select options={[{ label: 'degree', value: 'degree' }]} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={12} align="middle">
                <Col span={12}>
                  <span style={{ paddingLeft: 4 }}>serve</span>
                </Col>
                <Col span={12}>
                  <Form.Item name={['weights', 'serve']} initialValue="start_year" noStyle>
                    <Select
                      options={[
                        { label: 'start_year', value: 'start_year' },
                        { label: 'end_year', value: 'end_year' },
                      ]}
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                </Col>
              </Row>
            </div>
          </div>
        );
      case 'bfs':
        return (
          <div className={styles.panelSection}>
            <Form.Item name="isDirected" valuePropName="checked" initialValue={true}>
              <Checkbox>Is Directed</Checkbox>
            </Form.Item>
            <Form.Item label={<span style={{ color: '#ff4d4f' }}>RootId</span>} name="rootId" rules={[{ required: true, message: '请输入 RootId' }]}>
              <Input placeholder="请输入" />
            </Form.Item>
          </div>
        );
      case 'pagerank':
        return (
          <div className={styles.panelSection}>
            <Form.Item label="Iterations" name="iterations" initialValue={10}>
              <InputNumber style={{ width: '100%' }} min={1} />
            </Form.Item>
            <Form.Item name="isDirected" valuePropName="checked" initialValue={true}>
              <Checkbox>Is Directed</Checkbox>
            </Form.Item>
            <Form.Item label="Eps" name="eps" initialValue={0.0001}>
              <InputNumber style={{ width: '100%' }} step={0.0001} />
            </Form.Item>
            <Form.Item label="Damping" name="damping" initialValue={0.85}>
              <InputNumber style={{ width: '100%' }} step={0.01} max={1} min={0} />
            </Form.Item>
          </div>
        );
      case 'kcore':
        return (
          <div className={styles.panelSection}>
            <Form.Item label="Type" name="type" initialValue="Vertex">
              <Select
                options={[
                  { label: 'Vertex', value: 'Vertex' },
                  { label: 'Subgraph', value: 'Subgraph' },
                ]}
                style={{ width: '100%' }}
              />
            </Form.Item>
            <Form.Item label="Vertices" name="vertices" initialValue={0}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Edges" name="edges" initialValue={0}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Kmin" name="kmin" initialValue={1}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Kmax" name="kmax" initialValue={1000000}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Iterations" name="iterations" initialValue={10}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
          </div>
        );
      case 'nstepdegrees':
        return (
          <div className={styles.panelSection}>
            <Form.Item label="Type" name="type" initialValue="Both">
              <Select
                options={[
                  { label: 'Both', value: 'Both' },
                  { label: 'Out', value: 'Out' },
                  { label: 'In', value: 'In' },
                ]}
                style={{ width: '100%' }}
              />
            </Form.Item>
            <Form.Item label="Step" name="step" initialValue={3}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Bits" name="bits" initialValue={6}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
          </div>
        );
      case 'bnc':
        return (
          <div className={styles.panelSection}>
            <Form.Item label="Iterations" name="iterations" initialValue={10}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="isDirected" valuePropName="checked" initialValue={false}>
              <Checkbox>Is Directed</Checkbox>
            </Form.Item>
          </div>
        );
      case 'cnc':
        return (
          <div className={styles.panelSection}>
            <Form.Item label="Iterations" name="iterations" initialValue={10}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="isDirected" valuePropName="checked" initialValue={false}>
              <Checkbox>Is Directed</Checkbox>
            </Form.Item>
          </div>
        );
      case 'degreewithtime':
        return (
          <div className={styles.panelSection}>
            <Form.Item label="Type" name="type" initialValue="Both">
              <Select
                options={[
                  { label: 'Both', value: 'Both' },
                  { label: 'Out', value: 'Out' },
                  { label: 'In', value: 'In' },
                ]}
                style={{ width: '100%' }}
              />
            </Form.Item>
            <Form.Item label="Begin Time" name="beginTime">
              <Input placeholder="请输入" suffix={<CalendarOutlined />} />
            </Form.Item>
            <Form.Item label="End Time" name="endTime">
              <Input placeholder="请输入" suffix={<CalendarOutlined />} />
            </Form.Item>
            <div className={styles.blockTitle}>权重</div>
            <div style={{ background: '#f7f8fa', padding: '8px', borderRadius: '4px' }}>
              <Row gutter={12} style={{ marginBottom: 8, color: '#888', fontSize: 12 }}>
                <Col span={12}>边类型</Col>
                <Col span={12}>权重</Col>
              </Row>
              <Row gutter={12} align="middle" style={{ marginBottom: 12 }}>
                <Col span={12}>
                  <span style={{ paddingLeft: 4 }}>follow</span>
                </Col>
                <Col span={12}>
                  <Form.Item name={['weights', 'follow']} initialValue="degree" noStyle>
                    <Select options={[{ label: 'degree', value: 'degree' }]} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={12} align="middle">
                <Col span={12}>
                  <span style={{ paddingLeft: 4 }}>serve</span>
                </Col>
                <Col span={12}>
                  <Form.Item name={['weights', 'serve']} initialValue="start_year" noStyle>
                    <Select
                      options={[
                        { label: 'start_year', value: 'start_year' },
                        { label: 'end_year', value: 'end_year' },
                      ]}
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                </Col>
              </Row>
            </div>
          </div>
        );
      case 'trianglecount':
        return (
          <div className={styles.panelSection}>
            <Form.Item label="Type" name="type" initialValue="stat whole graph">
              <Select
                options={[
                  { label: 'stat whole graph', value: 'stat whole graph' },
                  { label: 'stat by each vertex', value: 'stat by each vertex' },
                  { label: 'list all triangles', value: 'list all triangles' },
                ]}
                style={{ width: '100%' }}
              />
            </Form.Item>
            <Form.Item name="removeDuplicationEdge" valuePropName="checked" initialValue={true}>
              <Checkbox>Remove Duplication Edge</Checkbox>
            </Form.Item>
            <Form.Item name="removeSelfEdge" valuePropName="checked" initialValue={true}>
              <Checkbox>Remove Self Edge</Checkbox>
            </Form.Item>
            <Form.Item label="Iterations" name="iterations" initialValue={10}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
          </div>
        );
      case 'lpa':
        return (
          <div className={styles.panelSection}>
            <Form.Item label="Iterations" name="iterations" initialValue={10}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="isDirected" valuePropName="checked" initialValue={true}>
              <Checkbox>Is Directed</Checkbox>
            </Form.Item>
            <Form.Item name="calcModularity" valuePropName="checked" initialValue={false}>
              <Checkbox>Calc Modularity</Checkbox>
            </Form.Item>
          </div>
        );
      case 'hanp':
        return (
          <div className={styles.panelSection}>
            <Form.Item label="Iterations" name="iterations" initialValue={10}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="isDirected" valuePropName="checked" initialValue={true}>
              <Checkbox>Is Directed</Checkbox>
            </Form.Item>
            <Form.Item label="Preference" name="preference" initialValue={1}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Hop Att" name="hopAtt" initialValue={0.1}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="calcModularity" valuePropName="checked" initialValue={false}>
              <Checkbox>Calc Modularity</Checkbox>
            </Form.Item>
            <div className={styles.blockTitle}>权重</div>
            <div style={{ background: '#f7f8fa', padding: '8px', borderRadius: '4px' }}>
              <Row gutter={12} style={{ marginBottom: 8, color: '#888', fontSize: 12 }}>
                <Col span={12}>边类型</Col>
                <Col span={12}>权重</Col>
              </Row>
              <Row gutter={12} align="middle" style={{ marginBottom: 12 }}>
                <Col span={12}>
                  <span style={{ paddingLeft: 4 }}>follow</span>
                </Col>
                <Col span={12}>
                  <Form.Item name={['weights', 'follow']} initialValue="degree" noStyle>
                    <Select options={[{ label: 'degree', value: 'degree' }]} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={12} align="middle">
                <Col span={12}>
                  <span style={{ paddingLeft: 4 }}>serve</span>
                </Col>
                <Col span={12}>
                  <Form.Item name={['weights', 'serve']} initialValue="start_year" noStyle>
                    <Select
                      options={[
                        { label: 'start_year', value: 'start_year' },
                        { label: 'end_year', value: 'end_year' },
                      ]}
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                </Col>
              </Row>
            </div>
          </div>
        );
      case 'wcc':
        return (
          <div className={styles.panelSection}>
            <Form.Item name="isDirected" valuePropName="checked" initialValue={false}>
              <Checkbox>Is Directed</Checkbox>
            </Form.Item>
            <Form.Item name="calcModularity" valuePropName="checked" initialValue={false}>
              <Checkbox>Calc Modularity</Checkbox>
            </Form.Item>
          </div>
        );
      case 'louvain':
        return (
          <div className={styles.panelSection}>
            <Form.Item name="isDirected" valuePropName="checked" initialValue={false}>
              <Checkbox>Is Directed</Checkbox>
            </Form.Item>
            <Form.Item label="Out Iterations" name="outIterations" initialValue={3}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Inner Iterations" name="innerIterations" initialValue={2}>
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="calcModularity" valuePropName="checked" initialValue={false}>
              <Checkbox>Calc Modularity</Checkbox>
            </Form.Item>
            <div className={styles.blockTitle}>权重</div>
            <div style={{ background: '#f7f8fa', padding: '8px', borderRadius: '4px' }}>
              <Row gutter={12} style={{ marginBottom: 8, color: '#888', fontSize: 12 }}>
                <Col span={12}>边类型</Col>
                <Col span={12}>权重</Col>
              </Row>
              <Row gutter={12} align="middle" style={{ marginBottom: 12 }}>
                <Col span={12}>
                  <span style={{ paddingLeft: 4 }}>follow</span>
                </Col>
                <Col span={12}>
                  <Form.Item name={['weights', 'follow']} initialValue="weight" noStyle>
                    <Select options={[{ label: 'weight', value: 'weight' }]} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={12} align="middle">
                <Col span={12}>
                  <span style={{ paddingLeft: 4 }}>serve</span>
                </Col>
                <Col span={12}>
                  <Form.Item name={['weights', 'serve']} initialValue="weight" noStyle>
                    <Select options={[{ label: 'weight', value: 'weight' }]} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>
            </div>
          </div>
        );
      case 'clusteringcoefficient':
        return (
          <div className={styles.panelSection}>
            <Form.Item label="Type" name="type" initialValue="Local">
              <Select
                options={[
                  { label: 'Local', value: 'Local' },
                  { label: 'Global', value: 'Global' },
                ]}
                style={{ width: '100%' }}
              />
            </Form.Item>
            <Form.Item name="removeDuplicationEdge" valuePropName="checked" initialValue={true}>
              <Checkbox>Remove Duplication Edge</Checkbox>
            </Form.Item>
            <Form.Item name="removeSelfEdge" valuePropName="checked" initialValue={true}>
              <Checkbox>Remove Self Edge</Checkbox>
            </Form.Item>
          </div>
        );
      case 'jaccard':
        return (
          <div className={styles.panelSection}>
            <Form.Item label="Ids1" name="ids1" required rules={[{ required: true, message: '请输入 Ids1' }]} initialValue="100,101">
              <Input />
            </Form.Item>
            <Form.Item label="Ids2" name="ids2" required rules={[{ required: true, message: '请输入 Ids2' }]} initialValue="100,101">
              <Input />
            </Form.Item>
            <Form.Item name="removeSelfEdge" valuePropName="checked" initialValue={true}>
              <Checkbox>Remove Self Edge</Checkbox>
            </Form.Item>
          </div>
        );
      default:
        return <div className={styles.panelSection} style={{ color: '#999', textAlign: 'center', padding: 20 }}>该算法暂未配置参数表单</div>;
    }
  };

  if (currentAlgo) {
    return (
      <div className={styles.graphAlgoPanel} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div className={styles.algoHeader} style={{ display: 'flex', alignItems: 'center', paddingBottom: 12, borderBottom: '1px solid #f0f0f0', marginBottom: 16 }}>
          <Button type="text" icon={<LeftOutlined />} onClick={handleBack} style={{ marginRight: 8 }} />
          <span style={{ fontWeight: 500, fontSize: 16 }}>{currentAlgo.label}</span>
        </div>
        
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <Form form={form} layout="vertical">
            {renderFormContent()}
          </Form>
        </div>

        <div className={styles.panelFooter} style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #f0f0f0', textAlign: 'right' }}>
          <Button onClick={onCancel} style={{ marginRight: 8 }}>取消</Button>
          <Button type="primary" onClick={handleRun}>运行</Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.graphAlgoPanel} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '0 0 12px 0' }}>
        <Input
          placeholder="路径"
          prefix={<SearchOutlined style={{ color: '#ccc' }} />}
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
      </div>

      <div className={styles.algoList} style={{ flex: 1, overflowY: 'auto' }}>
        {filteredCategories.map((category) => (
          <div key={category.key}>
            <div className={styles.algoCategoryTitle}>{category.title}</div>
            {category.items.map((item) => (
              <div key={item.key} className={styles.algoItem} onClick={() => handleClick(item)}>
                <div className={styles.algoItemLeft}>
                  <span className={styles.algoLabel}>{item.label}</span>
                  <Tooltip title={item.description} placement="right" overlayStyle={{ maxWidth: 300 }}>
                    <QuestionCircleOutlined className={styles.algoHelpIcon} />
                  </Tooltip>
                </div>
                <RightOutlined className={styles.algoArrow} />
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className={styles.panelFooter} style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #f0f0f0', textAlign: 'right' }}>
        <Button onClick={onCancel}>取消</Button>
      </div>
    </div>
  );
};

export default GraphAlgoPanel;
