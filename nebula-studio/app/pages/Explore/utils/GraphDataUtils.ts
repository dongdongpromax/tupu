import { v4 as uuidv4 } from 'uuid';

/**
 * 图谱数据工具类
 * 负责数据转换、Mock 数据生成等
 */
export class GraphDataUtils {
  /**
   * 将 Schema 数据转换为 GraphVis 数据格式
   * @param data Schema 数据 { nodes, lines }
   * @param posMap 位置映射表 (可选)
   */
  static transformSchemaToGraphData(
    data: { nodes: any[]; lines: any[] },
    posMap: Map<string, { x: number; y: number; fx?: number; fy?: number; vx?: number; vy?: number }> = new Map()
  ) {
    const nodes = (data.nodes || []).map((n: any) => {
      const pos = posMap.get(n.uuid);
      return {
        id: n.uuid,
        label: n.name,
        name: n.name,
        type: 'Tag',
        properties: { label: n.name },
        color: n.fill,
        fill: n.fill,
        strokeColor: n.strokeColor,
        ...(pos || {}),
        // 如果有固定位置，设置 fx, fy
        fx: pos ? pos.x : undefined,
        fy: pos ? pos.y : undefined,
      };
    });

    const links = (data.lines || []).map((l: any) => {
      // 兼容 ID 可能是 uuid 或 id 字段
      const source = l.from?.uuid || l.from?.id || l.from;
      const target = l.to?.uuid || l.to?.id || l.to;
      return {
        id: l.uuid,
        label: l.name,
        type: 'Edge',
        properties: {},
        source,
        target,
      };
    });

    return { nodes, links };
  }

  /**
   * 生成 Mock 数据
   * @param type 类型 'force' | 'tree' 等
   * @param count 节点数量
   */
  static generateMockData(type: string, count = 20) {
    if (type === 'force') {
      const nodes = [];
      const links = [];
      for (let i = 0; i < count; i++) {
        nodes.push({
          id: uuidv4(),
          name: `Node ${i}`,
          val: Math.random() * 10 + 5,
          color: i % 2 === 0 ? '#FF7875' : '#40A9FF'
        });
      }
      for (let i = 0; i < count * 1.5; i++) {
        const source = nodes[Math.floor(Math.random() * count)].id;
        const target = nodes[Math.floor(Math.random() * count)].id;
        if (source !== target) {
          links.push({
            source,
            target,
            id: uuidv4()
          });
        }
      }
      return { nodes, links };
    }
    return { nodes: [], links: [] };
  }
}
