import React from 'react';
import { Modal, Table, Button } from 'antd';

interface RecommendationModalProps {
  visible: boolean;
  onCancel: () => void;
  data: any[];
  sourceNode: string;
  sourceNodeProperty?: string;
}

const RecommendationModal: React.FC<RecommendationModalProps> = ({
  visible,
  onCancel,
  data,
  sourceNode,
  sourceNodeProperty,
}) => {
  const columns = [
    {
      title: '节点ID',
      dataIndex: 'vid',
      key: 'vid',
    },
    {
      title: '节点属性',
      dataIndex: 'properties',
      key: 'properties',
      render: (text: any) => {
        if (typeof text === 'object') {
          // Display the first property value or a specific one if known?
          // The screenshot shows names like "Megan Davis".
          // We'll join values or show JSON string if complex.
          return Object.values(text).join(', ');
        }
        return text;
      },
    },
    {
      title: '亲密度得分',
      dataIndex: 'score',
      key: 'score',
      render: (_text: any, record: any) => {
        // If score is not directly in record, check properties
        // According to typical Nebula output for this algo, it might be in properties._score or similar.
        // Let's check a few possibilities.
        const score =
          record.score || record.properties?.score || record.properties?._score || record.properties?.leachValue || 0;
        return score;
      },
    },
  ];

  return (
    <Modal
      title="亲密度数据表现"
      open={visible}
      onCancel={onCancel}
      footer={[
        <Button key="confirm" type="primary" onClick={onCancel}>
          确定
        </Button>,
      ]}
      width={800}
    >
      <div style={{ marginBottom: 16 }}>
        <span style={{ marginRight: 24 }}>已选节点: {sourceNode}</span>
        {sourceNodeProperty && <span>节点属性: {sourceNodeProperty}</span>}
      </div>
      <Table dataSource={data} columns={columns} rowKey="vid" pagination={false} scroll={{ y: 400 }} />
    </Modal>
  );
};

export default RecommendationModal;
