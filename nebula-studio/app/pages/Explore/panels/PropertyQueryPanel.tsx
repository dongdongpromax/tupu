// PropertyQueryPanel：属性查询面板
// 职责：
// - 提供属性查询的参数配置表单
// - 展示聚合边校验提示
import React from 'react';
import { Form, Alert, Button, Select } from 'antd';
import { InfoCircleOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import styles from '../index.module.less';

const PropertyQueryPanel: React.FC<{
  form: any;
  intl: any;
  isClustered?: boolean;
  sketchModel?: any;
}> = ({ form, isClustered, sketchModel }) => {
  const edgeOptions = (sketchModel?.editor?.schema?.getData?.()?.lines || []).map((l: any) => ({
    value: l.name,
    label: l.name,
  }));

  const calcOptions = [
    { value: 'sum', label: '求和 (sum)' },
    { value: 'avg', label: '平均值 (avg)' },
    { value: 'max', label: '最大值 (max)' },
    { value: 'min', label: '最小值 (min)' },
    { value: 'count', label: '计数 (count)' },
  ];

  return (
    <div className={styles.propertyQueryPanel}>
      {!isClustered && (
        <div style={{ marginBottom: 16 }}>
          <Alert
            message="请先进行边聚合"
            description="当前图谱未发现聚合边，请先在工具栏执行“聚合所有边”或“聚合选中边”后再进行属性查询。"
            type="warning"
            showIcon
            icon={<InfoCircleOutlined />}
          />
        </div>
      )}
      <Form layout="vertical" form={form}>
        <Form.List name="edgeConfigs">
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, ...restField }) => (
                <div
                  key={key}
                  style={{
                    marginBottom: 16,
                    padding: 16,
                    background: '#f9f9f9',
                    borderRadius: 4,
                    position: 'relative',
                  }}
                >
                  <DeleteOutlined
                    onClick={() => remove(name)}
                    style={{
                      position: 'absolute',
                      right: 12,
                      top: 12,
                      color: '#ff4d4f',
                      cursor: 'pointer',
                      zIndex: 1,
                    }}
                  />
                  <div style={{ marginBottom: 8, fontWeight: 500 }}>边类型配置</div>
                  <Form.Item
                    {...restField}
                    name={[name, 'edgeType']}
                    label="边类型"
                    rules={[{ required: true, message: '请选择边类型' }]}
                  >
                    <Select placeholder="请选择边类型" options={edgeOptions} showSearch />
                  </Form.Item>
                  <Form.Item
                    {...restField}
                    name={[name, 'properties']}
                    label="属性"
                    rules={[{ required: true, message: '请输入属性' }]}
                  >
                    <Select mode="tags" placeholder="输入后按回车生成标签" style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item
                    {...restField}
                    name={[name, 'calculation']}
                    label="计算"
                    rules={[{ required: true, message: '请选择计算方式' }]}
                  >
                    <Select placeholder="请选择计算方式" options={calcOptions} />
                  </Form.Item>
                </div>
              ))}
              <Form.Item>
                <Button
                  type="primary"
                  onClick={() => add()}
                  icon={<PlusOutlined />}
                  disabled={!isClustered}
                  style={{ width: '100%' }}
                >
                  新增
                </Button>
              </Form.Item>
            </>
          )}
        </Form.List>
      </Form>
    </div>
  );
};

export default PropertyQueryPanel;
