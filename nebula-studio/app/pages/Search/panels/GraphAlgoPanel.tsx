import React, { useState } from 'react';
import { Tooltip, Form, Input, Button, InputNumber, Select, Checkbox, Row, Col, Alert } from 'antd';
import { QuestionCircleOutlined, RightOutlined, SearchOutlined, LeftOutlined, CalendarOutlined, InfoCircleOutlined } from '@ant-design/icons';
import styles from '../index.module.less';
import { ALGO_CATEGORIES } from './graphAlgoConfig';

const GraphAlgoPanel: React.FC<{ onCancel?: () => void; isClustered?: boolean }> = ({ onCancel, isClustered }) => {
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
          {!isClustered && (
            <div style={{ marginBottom: 16 }}>
              <Alert
                message="请先进行边聚合"
                description="当前图谱未发现聚合边，请先在工具栏执行“聚合所有边”或“聚合选中边”后再进行图算法计算。"
                type="warning"
                showIcon
                icon={<InfoCircleOutlined />}
              />
            </div>
          )}
          <Form form={form} layout="vertical">
            {renderFormContent()}
          </Form>
        </div>

        <div className={styles.panelFooter} style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #f0f0f0', textAlign: 'right' }}>
          <Button onClick={onCancel} style={{ marginRight: 8 }}>取消</Button>
          <Button type="primary" onClick={handleRun} disabled={!isClustered}>运行</Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.graphAlgoPanel} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {!isClustered && (
        <div style={{ marginBottom: 16 }}>
          <Alert
            message="请先进行边聚合"
            description="当前图谱未发现聚合边，请先在工具栏执行“聚合所有边”或“聚合选中边”后再进行图算法计算。"
            type="warning"
            showIcon
            icon={<InfoCircleOutlined />}
          />
        </div>
      )}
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
