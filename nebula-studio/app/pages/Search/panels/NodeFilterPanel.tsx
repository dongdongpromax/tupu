// NodeFilterPanel：节点过滤面板
// 职责：配置过滤条件并应用到当前图数据
import React, { useMemo, useState, useEffect } from 'react';
import { Button, Form, Input, Select, Radio, Collapse, Switch, Tooltip } from 'antd';
import { EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { getCorrespondingNodes } from '../utils/service';
import styles from '../index.module.less';

const NodeFilterPanel: React.FC<{
  form: any;
  filterRules: { enabled: boolean }[];
  setFilterRules: (updater: any) => void;
  sketchModel: any;
}> = ({ form, filterRules, setFilterRules, sketchModel }) => {
  const [activeKey, setActiveKey] = useState<string | string[] | undefined>(undefined);
  const [filterConfig, setFilterConfig] = useState<any>(null);

  useEffect(() => {
    getCorrespondingNodes().then((res) => {
      if (res.code === 200 && res.data?.data) {
        setFilterConfig(res.data.data);
      }
    });
  }, []);

  const items = useMemo(() => {
    return filterRules.map((rule, idx) => {
      // 从画布中的所有节点中提取所有唯一的属性名
      const canvasNodes = sketchModel.editor?.schema?.getData?.()?.nodes || [];
      const propertyKeys = new Set<string>();
      canvasNodes.forEach((node: any) => {
        if (node.properties) {
          Object.keys(node.properties).forEach((key) => propertyKeys.add(key));
        }
      });

      // 将属性名映射为下拉选项，优先从 filterConfig 中获取描述信息
      const attrOptions = Array.from(propertyKeys).map((key) => {
        const ops = filterConfig?.[key] || [];
        const label = ops.length > 0 ? ops[0].description : key;
        return { value: key, label: `${label} (${key})` };
      });

      return {
        key: String(idx),
        label: `筛选条件 ${idx + 1}`,
        collapsible: 'disabled' as const,
        extra: (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={(e) => e.stopPropagation()}>
            <span className={styles.smallNote}>启动筛选</span>
            <Switch
              size="small"
              checked={rule.enabled}
              onChange={(checked) => {
                setFilterRules((prev: any) =>
                  prev.map((r: any, i: number) => (i === idx ? { ...r, enabled: checked } : r)),
                );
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
        ),
        children: (
          <>
            <Form.Item name={['filter', idx, 'attr']} label="实体属性" rules={[{ required: true }]}>
              <Select
                placeholder="请选择实体属性"
                options={attrOptions}
                style={{ width: '100%' }}
                onChange={() => {
                  // 重置条件和属性值
                  const current = form.getFieldValue(['filter']) || [];
                  if (current[idx]) {
                    current[idx].op = undefined;
                    current[idx].value = undefined;
                    form.setFieldsValue({ filter: current });
                  }
                }}
              />
            </Form.Item>
            <Form.Item shouldUpdate={(prev, curr) => prev.filter?.[idx]?.attr !== curr.filter?.[idx]?.attr}>
              {({ getFieldValue }) => {
                const attr = getFieldValue(['filter', idx, 'attr']);
                const defaultOps = [
                  { label: '等于', value: '=' },
                  { label: '不等于', value: '!=' },
                  { label: '包含', value: 'contains' },
                ];
                const configOps = filterConfig?.[attr] || [];
                const ops =
                  configOps.length > 0 ? configOps.map((o: any) => ({ label: o.name, value: o.value })) : defaultOps;

                return (
                  <Form.Item name={['filter', idx, 'op']} label="条件" rules={[{ required: true }]}>
                    <Select placeholder="请选择条件" options={ops} style={{ width: '100%' }} disabled={!attr} />
                  </Form.Item>
                );
              }}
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
          </>
        ),
      };
    });
  }, [filterRules, sketchModel]);

  return (
    <Form form={form} layout="vertical" className={styles.searchTabs}>
      <div className={styles.actionRowTop}>
        <Button
          type="primary"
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
        <Collapse activeKey={activeKey} items={items} />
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
