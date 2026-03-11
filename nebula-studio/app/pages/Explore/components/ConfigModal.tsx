import React, { useEffect } from 'react';
import { Modal, Form, Select, Switch, ColorPicker, Row, Col, InputNumber, Slider } from 'antd';

interface ConfigModalProps {
  visible: boolean;
  onCancel: () => void;
  onApply: (values: any) => void;
  initialValues: any;
  attributes: string[];
}

const ConfigModal: React.FC<ConfigModalProps> = ({ visible, onCancel, onApply, initialValues, attributes }) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (visible) {
      form.setFieldsValue(initialValues);
    }
  }, [visible, initialValues, form]);

  const handleOk = () => {
    form.validateFields().then((values) => {
      // Convert ColorPicker value to hex string if necessary
      const formattedValues = {
        ...values,
        nodeColor: typeof values.nodeColor === 'string' ? values.nodeColor : values.nodeColor?.toHexString(),
        edgeColor: typeof values.edgeColor === 'string' ? values.edgeColor : values.edgeColor?.toHexString(),
      };
      onApply(formattedValues);
      onCancel();
    });
  };

  return (
    <Modal title="可视化配置" open={visible} onOk={handleOk} onCancel={onCancel} width={500}>
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item label="展示属性类型" name="nodeLabelField">
              <Select>
                <Select.Option value="vid">VID</Select.Option>
                {attributes.map((attr) => (
                  <Select.Option key={attr} value={attr}>
                    {attr}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label="节点颜色" name="nodeColor">
              <ColorPicker showText />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={24}>
            <Form.Item label="节点大小">
              <Row gutter={16}>
                <Col span={16}>
                  <Form.Item name="nodeSize" noStyle>
                    <Slider min={1} max={50} />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="nodeSize" noStyle>
                    <InputNumber min={1} max={50} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item label="连线类型" name="edgeType">
              <Select>
                <Select.Option value="normal">直线</Select.Option>
                <Select.Option value="dash">虚线</Select.Option>
                <Select.Option value="curve">曲线</Select.Option>
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label="连线箭头" name="edgeArrow" valuePropName="checked">
              <Switch checkedChildren="显示" unCheckedChildren="不显示" />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item label="线的颜色" name="edgeColor">
              <ColorPicker showText />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label="关系展示" name="edgeLabelVisible" valuePropName="checked">
              <Switch checkedChildren="是" unCheckedChildren="否" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};

export default ConfigModal;
