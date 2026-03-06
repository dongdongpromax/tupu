// NodeSearchPanel：节点搜索面板
// 职责：
// - 支持按 VID、标签、子图等维度进行搜索配置
// - 将用户输入转换为外层可执行的查询/绘图操作
import React, { useState, useEffect } from 'react';
import { Button, Form, Input, InputNumber, Tabs, Select, Upload, Checkbox, Radio, Spin } from 'antd';
import { getEdgeTypesComparison } from '../utils/service';
import styles from '../index.module.less';

const NodeSearchPanel: React.FC<{
  form: any;
  activeTab: 'vid' | 'tag' | 'subgraph';
  setActiveTab: (k: 'vid' | 'tag' | 'subgraph') => void;
  tagGroups: { category: string[]; level1: string[]; level2: string[] }[];
  setTagGroups: (updater: any) => void;
  buildAllOptions: (opts: { value: string; label: string }[]) => { value: string; label: string }[];
  handleMultiSelectChange: (
    path: (string | number)[],
    nodeOptions: { value: string; label: string }[],
    vals: string[],
  ) => void;
  removeTagGroup: (idx: number) => void;
  sketchModel: any;
  intl?: any;
  graphName?: string;
}> = ({
  form,
  activeTab,
  setActiveTab,
  tagGroups,
  setTagGroups,
  buildAllOptions,
  handleMultiSelectChange,
  removeTagGroup,
  sketchModel,
  graphName,
}) => {
  const [edgeOptions, setEdgeOptions] = useState<{ label: string; value: string }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchEdgeTypes = async () => {
      if (!graphName || activeTab !== 'subgraph') return;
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
  }, [graphName, activeTab]);

  return (
    <Form form={form} layout="vertical" className={styles.searchTabs}>
      <Tabs activeKey={activeTab} onChange={(k) => setActiveTab(k as any)}>
        <Tabs.TabPane tab="VID 查询" key="vid">
          <div className={styles.panelSection}>
            <Form.Item name={['vid', 'list']} label="请输入 VID">
              <Input.TextArea rows={4} placeholder="请输入 VID" />
            </Form.Item>
            <div className={styles.actionRow}>
              <Button
                type="dashed"
                onClick={() => {
                  const data = sketchModel.editor?.schema?.getData?.();
                  const vids = (data?.nodes || [])
                    .slice(0, 10)
                    .map((n: any) => n.name)
                    .join('\n');
                  form.setFieldsValue({ vid: { list: vids } });
                }}
              >
                随机导入
              </Button>
              <Upload
                beforeUpload={(file) => {
                  const reader = new FileReader();
                  reader.onload = () => {
                    form.setFieldsValue({ vid: { list: String(reader.result || '') } });
                  };
                  reader.readAsText(file);
                  return false;
                }}
                showUploadList={false}
              >
                <Button type="primary">文件导入</Button>
              </Upload>
            </div>
          </div>
        </Tabs.TabPane>
        <Tabs.TabPane tab="标签查询" key="tag">
          <div className={styles.actionRowTop}>
            <Button
              type="primary"
              onClick={() => setTagGroups((prev: any) => [...prev, { category: [], level1: [], level2: [] }])}
            >
              新增
            </Button>
          </div>
          <div className={styles.panelSection}>
            {tagGroups.map((_, idx) => {
              const nodeOptions = (sketchModel.editor?.schema?.getData?.()?.nodes || []).map((n: any) => ({
                value: n.name,
                label: n.name,
              }));
              const optionsWithAll = buildAllOptions(nodeOptions);
              return (
                <div key={idx} className={styles.tagGroupRow}>
                  <Form.Item name={['tag', 'groups', idx, 'category']} rules={[{ required: true }]}>
                    <Select
                      mode="multiple"
                      placeholder="请选择标签分类"
                      options={optionsWithAll}
                      maxTagCount={1}
                      maxTagPlaceholder={(omitted) => `+${omitted.length}`}
                      onChange={(vals) =>
                        handleMultiSelectChange(['tag', 'groups', idx, 'category'], nodeOptions, vals as string[])
                      }
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                  <Form.Item name={['tag', 'groups', idx, 'level1']} rules={[{ required: true }]}>
                    <Select
                      mode="multiple"
                      placeholder="请选择一级标签"
                      options={optionsWithAll}
                      maxTagCount={1}
                      maxTagPlaceholder={(omitted) => `+${omitted.length}`}
                      onChange={(vals) =>
                        handleMultiSelectChange(['tag', 'groups', idx, 'level1'], nodeOptions, vals as string[])
                      }
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                  <Form.Item name={['tag', 'groups', idx, 'level2']} rules={[{ required: true }]}>
                    <Select
                      mode="multiple"
                      placeholder="请选择二级标签"
                      options={optionsWithAll}
                      maxTagCount={1}
                      maxTagPlaceholder={(omitted) => `+${omitted.length}`}
                      onChange={(vals) =>
                        handleMultiSelectChange(['tag', 'groups', idx, 'level2'], nodeOptions, vals as string[])
                      }
                      style={{ width: '100%' }}
                    />
                  </Form.Item>
                  <div className={styles.tagGroupRowActions}>
                    <Button danger size="small" disabled={tagGroups.length <= 1} onClick={() => removeTagGroup(idx)}>
                      删除
                    </Button>
                  </div>
                </div>
              );
            })}
            <Form.Item
              name={['tag', 'limit']}
              label="结果数量限制"
              rules={[{ type: 'number', min: 1, message: '请输入不小于 1 的整数' }, { required: true }]}
            >
              <InputNumber min={1} placeholder="1，+♾️" style={{ width: '100%' }} />
            </Form.Item>
          </div>
        </Tabs.TabPane>
        <Tabs.TabPane tab="子图查询" key="subgraph">
          <div className={styles.panelGrid}>
            <Form.Item name={['sub', 'vids']} label="VID" rules={[{ required: true }]}>
              <Select mode="tags" placeholder="请输入 VID，回车生成标签" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              name={['sub', 'step']}
              label="步数"
              rules={[{ type: 'number', min: 1, message: '请输入不小于 1 的整数' }, { required: true }]}
            >
              <InputNumber min={1} placeholder="1，+♾️" style={{ width: '100%' }} />
            </Form.Item>
          </div>
          <div className={styles.panelSection}>
            <div className={styles.blockTitle}>边类型</div>
            <Spin spinning={loading}>
              <Form.Item name={['sub', 'edges']} style={{ marginBottom: 0 }}>
                <Checkbox.Group options={edgeOptions} style={{ width: '100%' }} />
              </Form.Item>
            </Spin>
          </div>
          <div className={styles.panelSection}>
            <div className={styles.blockTitle}>方向</div>
            <Radio.Group className={styles.radioRow}>
              <Radio value="all">全部</Radio>
              <Radio value="out">正向</Radio>
              <Radio value="in">反向</Radio>
            </Radio.Group>
          </div>
        </Tabs.TabPane>
      </Tabs>
    </Form>
  );
};

export default NodeSearchPanel;
