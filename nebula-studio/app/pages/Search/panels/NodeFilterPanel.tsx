import React, { useState } from 'react';
import { Button, Form, Input, Select, Radio, Collapse, Switch, Tooltip } from 'antd';
import { EditOutlined, DeleteOutlined } from '@ant-design/icons';
import styles from '../index.module.less';

const NodeFilterPanel: React.FC<{
  form: any;
  filterRules: { enabled: boolean }[];
  setFilterRules: (updater: any) => void;
  sketchModel: any;
}> = ({ form, filterRules, setFilterRules, sketchModel }) => {
  const [activeKey, setActiveKey] = useState<string | string[] | undefined>(undefined);
  return (
    <Form form={form} layout="vertical" className={styles.searchTabs}>
      <div className={styles.actionRowTop}>
        <Button type="primary"
          onClick={() => {
            setFilterRules((prev: any) => [...prev, { enabled: true }]);
            const current = form.getFieldValue(['filter']) || [];
            form.setFieldsValue({ filter: [...current, { attr: undefined, op: undefined, value: undefined }] });
          }}
        >
          添加筛选条件
        </Button>
      </div>
      <div className={styles.panelSection}>
      <Collapse activeKey={activeKey}>
        {filterRules.map((rule, idx) => {
          const nodeOptions = (sketchModel.editor?.schema?.getData?.()?.nodes || []).map((n: any) => ({
            value: n.name,
            label: n.name,
          }));
          const ops = [
            { value: 'eq', label: '等于' },
            { value: 'neq', label: '不等于' },
            { value: 'gt', label: '大于' },
            { value: 'lt', label: '小于' },
            { value: 'like', label: '包含' },
          ];
          return (
            <Collapse.Panel
              header={`筛选条件 ${idx + 1}`}
              key={String(idx)}
              collapsible="disabled"
              extra={
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={(e) => e.stopPropagation()}>
                  <span className={styles.smallNote}>启动筛选</span>
                  <Switch
                    size="small"
                    checked={rule.enabled}
                    onChange={(checked) => {
                      setFilterRules((prev: any) => prev.map((r: any, i: number) => (i === idx ? { ...r, enabled: checked } : r)));
                    }}
                  />
                  <Tooltip title="编辑">
                    <Button
                      type="text"
                      size="small"
                      icon={<EditOutlined />}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveKey(String(idx));
                      }}
                    />
                  </Tooltip>
                  <Tooltip title="删除">
                    <Button
                      type="text"
                      size="small"
                      icon={<DeleteOutlined />}
                      onClick={(e) => {
                        e.stopPropagation();
                        setFilterRules((prev: any) => prev.filter((_: any, i: number) => i !== idx));
                        const current = form.getFieldValue(['filter']) || [];
                        const next = (Array.isArray(current) ? current : []).filter((_: any, i: number) => i !== idx);
                        form.setFieldsValue({ filter: next });
                        setActiveKey(undefined);
                      }}
                    />
                  </Tooltip>
                </div>
              }
            >
              <Form.Item name={['filter', idx, 'attr']} label="实体属性" rules={[{ required: true }]}> 
                <Select placeholder="请选择实体属性" options={nodeOptions} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name={['filter', idx, 'op']} label="条件" rules={[{ required: true }]}> 
                <Select placeholder="请选择条件" options={ops} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name={['filter', idx, 'value']} label="属性值" rules={[{ required: true }]}> 
                <Input placeholder="请输入属性值" />
              </Form.Item>
              <div className={styles.actionRow}>
                <Button
                  onClick={() => {
                    setActiveKey(undefined);
                  }}
                  size="small"
                  type="primary"
                >
                  保存
                </Button>
                <Button
                  onClick={() => {
                    const current = form.getFieldValue(['filter']) || [];
                    const next = [...(Array.isArray(current) ? current : [])];
                    if (next[idx]) {
                      next[idx] = { attr: undefined, op: undefined, value: undefined };
                      form.setFieldsValue({ filter: next });
                    }
                    setActiveKey(undefined);
                  }}
                  size="small"
                >
                  取消
                </Button>
              </div>
            </Collapse.Panel>
          );
        })}
      </Collapse>
      </div>
      <div className={styles.panelSection}>
        <Form.Item label="展示方式" name={['filterView', 'mode']} rules={[{ required: true }]}> 
          <Radio.Group className={styles.radioRow}>
            <Radio value="highlight">高亮筛选结果</Radio>
            <Radio value="only">只展示筛选结果</Radio>
          </Radio.Group>
        </Form.Item>
      </div>
    </Form>
  );
};

export default NodeFilterPanel;