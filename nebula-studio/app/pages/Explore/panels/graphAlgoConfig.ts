export const ALGO_CATEGORIES = [
  {
    title: '路径',
    key: 'path',
    items: [
      {
        key: 'sssp',
        label: 'SSSP',
        description:
          'SSSP（单源最短路）：用于计算给定的一个点（起始点）出发到其余各点的最短路径长度。通常使用在网络路由、路径设计等场景',
      },
      {
        key: 'apsp',
        label: 'APSP',
        description: 'APSP（全图最短路径）：用于寻找图中两点之间的所有最短路径',
      },
      {
        key: 'bfs',
        label: 'BFS',
        description:
          'BFS（广度优先遍历）：给定一个起始点，以递增的跳数访问其他点，即先遍历点的所有相邻点，再往相邻点的相邻点延伸',
      },
    ],
  },
  {
    title: '节点重要度',
    key: 'importance',
    items: [
      {
        key: 'pagerank',
        label: 'PageRank',
        description:
          'PageRank（页面排序）：根据点之间的关系（边）计算点的相关性和重要性，通常使用在搜索引擎页面排名中',
      },
      {
        key: 'kcore',
        label: 'KCore',
        description: 'KCore：用于计算出没有小于 K 度的点组成的子图，通常使用在社区发现、金融风控等场景',
      },
      {
        key: 'nstepdegrees',
        label: 'NStepDegrees',
        description:
          'DegreeCentrality（NStepDegree，度中心性） ：用于查找图中的流行点。度中心性测量来自点的传入或传出（或两者）关系的数量，具体取决于关系投影的方向。一个点的度越大就意味着这个点的度中心性越高，该点在网络中就越重要',
      },
      {
        key: 'bnc',
        label: 'BNC',
        description:
          'BNC（中介中心性）：一种检测点对图中信息流的影响量的方法，用于查找从图的一部分到另一部分时作为桥梁的点',
      },
      {
        key: 'cnc',
        label: 'CNC',
        description:
          'CNC（紧密中心性）：计算一个点到所有其他可达点的最短距离的平均值的倒数。值越大，点在图中的位置越靠近中心',
      },
      {
        key: 'degreewithtime',
        label: 'DegreeWithTime',
        description: 'DegreeWithTime：基于边的时间范围统计邻居，查找出图中的流行点',
      },
    ],
  },
  {
    title: '图特征',
    key: 'features',
    items: [
      {
        key: 'trianglecount',
        label: 'TriangleCount',
        description:
          'TriangleCount（三角计数）算法用于统计图中三角形个数。三角形越多，代表图中节点关联程度越高，组织关系越严密',
      },
    ],
  },
  {
    title: '社区发现',
    key: 'community',
    items: [
      {
        key: 'lpa',
        label: 'LPA',
        description:
          'LPA（标签传播）：一种基于图的半监督学习方法，其基本思路是用已标记点的标签信息去预测未标记点的标签信息。点的相似度越大，标签越容易传播',
      },
      {
        key: 'hanp',
        label: 'HANP',
        description:
          'HANP（Hop Attenuation & Node Preference）：LPA算法的优化算法，考虑了标签的其他信息，例如度的信息、距离信息等，同时在传播时引入了衰减系数，防止过渡传播',
      },
      {
        key: 'wcc',
        label: 'WCC',
        description:
          'WCC（联通分量）：用于计算出图中的一个子图，当中所有节点都相互连接。考虑路径方向的为强联通分量，不考虑路径方向的为弱联通分量',
      },
      {
        key: 'louvain',
        label: 'Louvain',
        description:
          'Louvain ：基于模块度的社区发现算法。用于区分社区内和社区间链路密度的差异，衡量每个点划分社区的好坏',
      },
    ],
  },
  {
    title: '聚类',
    key: 'clustering',
    items: [
      {
        key: 'clusteringcoefficient',
        label: 'ClusteringCoefficient',
        description:
          'ClusteringCoefficient（聚集系数）：计算图中节点的聚集程度。在各类反映真实世界的网络结构，特别是社交网络结构中，各个点之间倾向于形成密度相对较高的网络群',
      },
      {
        key: 'jaccard',
        label: 'Jaccard',
        description:
          'Jaccard：用于计算两个点（或集合）的相似程度，预测他们之间的关系。适用于社交网上的好友推荐、关系预测等场景',
      },
    ],
  },
];
