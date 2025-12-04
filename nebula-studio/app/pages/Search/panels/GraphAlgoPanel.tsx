import React, { useState } from 'react';
import { Tooltip, Modal, Form, Input, InputNumber } from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';
import styles from '../index.module.less';

interface AlgoItem {
  key: string;
  label: string;
  desc: string;
}

interface AlgoCategory {
  title: string;
  key: string;
  items: AlgoItem[];
}

const ALGO_CATEGORIES: AlgoCategory[] = [
  {
    title: '路径',
    key: 'path',
    items: [
      {
        key: 'sssp',
        label: 'SSSP',
        desc: 'SSSP（单源最短路）：用于计算给定的一个点（起始点）出发到其余各点的最短路径长度。通常使用在网络路由、路径设计等场景',
      },
      { key: 'apsp', label: 'APSP', desc: 'APSP（全图最短路径）：用于寻找图中两点之间的所有最短路径' },
      {
        key: 'bfs',
        label: 'BFS',
        desc: 'BFS（广度优先遍历）：给定一个起始点，以递增的跳数访问其他点，即先遍历点的所有相邻点，再往相邻点的相邻点延伸',
      },
    ],
  },
  {
    title: '节点重要性',
    key: 'nodeImportance',
    items: [
      {
        key: 'pageRank',
        label: 'PageRank',
        desc: 'PageRank（页面排序）：根据点之间的关系（边）计算点的相关性和重要性，通常使用在搜索引擎页面排名中',
      },
      {
        key: 'kCore',
        label: 'KCore',
        desc: 'KCore：用于计算出没有小于 K 度的点组成的子图，通常使用在社区发现、金融风控等场景',
      },
      {
        key: 'degreeCentrality',
        label: 'DegreeCentrality',
        desc: 'DegreeCentrality（NStepDegree，度中心性） ：用于查找图中的流行点。度中心性测量来自点的传入或传出（或两者）关系的数量，具体取决于关系投影的方向。一个点的度越大就意味着这个点的度中心性越高，该点在网络中就越重要',
      },
      {
        key: 'bnc',
        label: 'BNC',
        desc: 'BNC（中介中心性）：一种检测点对图中信息流的影响量的方法，用于查找从图的一部分到另一部分时作为桥梁的点',
      },
      {
        key: 'cnc',
        label: 'CNC',
        desc: 'CNC（紧密中心性）：计算一个点到所有其他可达点的最短距离的平均值的倒数。值越大，点在图中的位置越靠近中心',
      },
      {
        key: 'degreeWithTime',
        label: 'DegreeWithTime',
        desc: 'DegreeWithTime：基于边的时间范围统计邻居，查找出图中的流行点',
      },
    ],
  },
  {
    title: '图特征',
    key: 'graphFeatures',
    items: [
      {
        key: 'triangleCount',
        label: 'TriangleCount',
        desc: 'TriangleCount（三角计数）算法用于统计图中三角形个数。三角形越多，代表图中节点关联程度越高，组织关系越严密',
      },
    ],
  },
  {
    title: '社区发现',
    key: 'communityDiscovery',
    items: [
      {
        key: 'lpa',
        label: 'LPA',
        desc: 'LPA（标签传播）：一种基于图的半监督学习方法，其基本思路是用已标记点的标签信息去预测未标记点的标签信息。点的相似度越大，标签越容易传播',
      },
      {
        key: 'hanp',
        label: 'HANP',
        desc: 'HANP（Hop Attenuation & Node Preference）：LPA算法的优化算法，考虑了标签的其他信息，例如度的信息、距离信息等，同时在传播时引入了衰减系数，防止过渡传播',
      },
      {
        key: 'wcc',
        label: 'WCC',
        desc: 'WCC（联通分量）：用于计算出图中的一个子图，当中所有节点都相互连接。考虑路径方向的为强联通分量，不考虑路径方向的为弱联通分量',
      },
      {
        key: 'louvain',
        label: 'Louvain',
        desc: 'Louvain ：基于模块度的社区发现算法。用于区分社区内和社区间链路密度的差异，衡量每个点划分社区的好坏',
      },
    ],
  },
  {
    title: '聚类',
    key: 'clustering',
    items: [
      {
        key: 'clusteringCoefficient',
        label: 'ClusteringCoefficient',
        desc: 'ClusteringCoefficient（聚集系数）：计算图中节点的聚集程度。在各类反映真实世界的网络结构，特别是社交网络结构中，各个点之间倾向于形成密度相对较高的网络群',
      },
    ],
  },
  {
    title: '相似度',
    key: 'similarity',
    items: [
      {
        key: 'jaccard',
        label: 'Jaccard',
        desc: 'Jaccard：用于计算两个点（或集合）的相似程度，预测他们之间的关系。适用于社交网上的好友推荐、关系预测等场景',
      },
    ],
  },
];

interface GraphAlgoPanelProps {
  onSave?: (values: any) => void;
  onCancel?: () => void;
}

const GraphAlgoPanel: React.FC<GraphAlgoPanelProps> = ({ onSave }) => {
  const [selectedAlgo, setSelectedAlgo] = useState<AlgoItem | null>(null);
  const [form] = Form.useForm();
  const [modalVisible, setModalVisible] = useState(false);

  const handleMenuClick = (item: AlgoItem) => {
    setSelectedAlgo(item);
    setModalVisible(true);
    form.resetFields();
  };

  const handleModalOk = () => {
    form.validateFields().then((values) => {
      if (onSave) {
        onSave({ algo: selectedAlgo?.key, ...values });
      }
      setModalVisible(false);
    });
  };

  const handleModalCancel = () => {
    setModalVisible(false);
  };

  return (
    <div className={styles.graphAlgoPanel}>
      {ALGO_CATEGORIES.map((category) => (
        <div key={category.key} className={styles.panelSection}>
          <div className={styles.blockTitle}>{category.title}</div>
          <div className={styles.algoGrid}>
            {category.items.map((item) => (
              <div key={item.key} className={styles.algoItem} onClick={() => handleMenuClick(item)}>
                <span>{item.label}</span>
                <Tooltip title={item.desc} placement="right">
                  <QuestionCircleOutlined
                    style={{ color: '#999', fontSize: 14 }}
                    onClick={(e) => e.stopPropagation()}
                  />
                </Tooltip>
              </div>
            ))}
          </div>
        </div>
      ))}

      <Modal
        title={selectedAlgo?.label}
        open={modalVisible}
        onOk={handleModalOk}
        onCancel={handleModalCancel}
        width={600}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          {/* Common parameters for demonstration */}
          <Form.Item name="source" label="Source VID" tooltip="The starting vertex ID">
            <Input placeholder="Enter source VID" />
          </Form.Item>

          {/* Dynamic fields based on algorithm can be added here */}
          {['sssp', 'bfs', 'path'].includes(selectedAlgo?.key || '') && (
            <Form.Item name="target" label="Target VID">
              <Input placeholder="Enter target VID" />
            </Form.Item>
          )}

          {['pageRank', 'louvain'].includes(selectedAlgo?.key || '') && (
            <Form.Item name="iterations" label="Iterations" initialValue={10}>
              <InputNumber min={1} max={1000} />
            </Form.Item>
          )}

          <Form.Item name="commonParam" label="Common Parameter">
            <Input placeholder="Optional parameter" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default GraphAlgoPanel;
