import React from 'react';
import { Modal, Table, Button } from 'antd';

interface PathListModalProps {
  visible: boolean;
  onCancel: () => void;
  data: any;
  onShowPath: (pathData: any) => void;
}

const PathListModal: React.FC<PathListModalProps> = ({ visible, onCancel, data, onShowPath }) => {
  const columns = [
    {
      title: '序号',
      dataIndex: 'index',
      key: 'index',
      render: (_: any, __: any, index: number) => index + 1,
    },
    {
      title: '路径长度',
      dataIndex: 'length',
      key: 'length',
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Button type="link" onClick={() => onShowPath(record.flagInfoMap[record.flag])}>
          查看路径
        </Button>
      ),
    },
  ];

  return (
    <Modal
      title="路径清单"
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={600}
    >
      <div style={{ marginBottom: 16 }}>
        <div>起点：{data?.dataInfo?.sources}</div>
        <div>终点：{data?.dataInfo?.targets}</div>
      </div>
      <Table
        dataSource={data?.dataInfo?.pathList || []}
        columns={columns}
        rowKey="flag"
        pagination={{ pageSize: 5 }}
      />
    </Modal>
  );
};

export default PathListModal;
