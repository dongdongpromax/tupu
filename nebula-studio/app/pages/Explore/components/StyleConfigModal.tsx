import React, { useEffect } from 'react';
import { Modal, Form, ColorPicker, Slider, InputNumber, Row, Col } from 'antd';

interface StyleConfigModalProps {
  visible: boolean;
  onCancel: () => void;
  onApply: (values: any) => void;
  initialValues: any;
}

const StyleConfigModal: React.FC<StyleConfigModalProps> = ({ visible, onCancel, onApply, initialValues }) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (visible && initialValues) {
      form.setFieldsValue({
        nodeColor: initialValues.fill || initialValues.color,
        nodeSize: initialValues.val || 10,
      });
    }
  }, [visible, initialValues, form]);

  const handleOk = () => {
    form.validateFields().then((values) => {
      const formattedValues = {
        ...values,
        nodeColor: typeof values.nodeColor === 'string' ? values.nodeColor : values.nodeColor?.toHexString(),
      };
      onApply(formattedValues);
    });
  };

  return (
    <Modal title="节点样式" open={visible} onOk={handleOk} onCancel={onCancel} width={400} okText="保存" cancelText="取消">
      <Form form={form} layout="vertical">
        <Form.Item label="颜色" name="nodeColor">
          <ColorPicker showText />
        </Form.Item>
        <Form.Item label="大小">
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
      </Form>
    </Modal>
  );
};

export default StyleConfigModal;
