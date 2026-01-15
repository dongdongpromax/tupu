import ForceGraph from '@vesoft-inc/force-graph';

/**
 * 核心图谱引擎类 (GraphEngine)
 * 职责：
 * 1. 封装 ForceGraph 实例及其 D3 力导向仿真逻辑
 * 2. 提供面向对象的数据操作 API
 * 3. 统一管理视觉样式（节点绘制、边动画、粒子等）
 * 4. 封装复杂的交互行为（拖拽、悬停、右键菜单等）
 */
export class GraphEngine {
  private gv: any;
  private container: HTMLElement;
  private options: any;
  
  // 内部状态
  private showParticles = false;
  private history: any[] = [];
  private redoStack: any[] = [];

  constructor(container: HTMLElement, options: any = {}) {
    this.container = container;
    this.options = options;
    this.init();
  }

  /**
   * 初始化 ForceGraph 实例
   */
  private init() {
    this.gv = ForceGraph()(this.container)
      .width(this.container.offsetWidth)
      .height(this.container.offsetHeight)
      .backgroundColor('#fff')
      .nodeId('id')
      .nodeLabel(() => '')
      .linkLabel(() => '')
      .nodeCanvasObject(this.drawNode.bind(this))
      .linkDirectionalParticles((l: any) => ((this.showParticles && l.showSelected) || l._forceParticles ? 4 : 0))
      .linkDirectionalParticleSpeed((l: any) => ((this.showParticles && l.showSelected) || l._forceParticles ? 0.005 : 0))
      .onNodeDrag(this.handleNodeDrag.bind(this))
      .onNodeDragEnd(this.handleNodeDragEnd.bind(this))
      .onEngineStop(this.handleEngineStop.bind(this));

    // 默认禁用交互重加热，防止抖动
    const _gv = this.gv as any;
    if (_gv.d3ReheatSimulation) _gv.d3ReheatSimulation(false);
    
    // 初始化 D3 仿真参数
    this.setupSimulationDefaults();
  }

  /**
   * 设置默认的 D3 仿真参数
   */
  private setupSimulationDefaults() {
    this.gv.d3AlphaDecay(0.04);
    this.gv.d3VelocityDecay(0.4);
    this.gv.d3Force('charge').strength(-150);
    this.gv.d3Force('link').distance(120);
    this.gv.d3Force('center').strength(0.05);
    (this.gv as any).d3AlphaTarget(0);
    (this.gv as any).d3AlphaMin(0.005);
  }

  /**
   * 停止所有仿真动力（用于保持位置稳定）
   */
  public stopSimulation() {
    const _gv = this.gv as any;
    if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(0);
    if (_gv.d3Force) _gv.d3Force('charge').strength(0);
    if (_gv.cooldownTicks) _gv.cooldownTicks(0);
  }

  /**
   * 开启仿真动力（用于初始布局或手动布局）
   */
  public startSimulation(alpha = 0.3, ticks = 120) {
    const _gv = this.gv as any;
    if (_gv.d3Force) _gv.d3Force('charge').strength(-150);
    if (_gv.d3AlphaTarget) _gv.d3AlphaTarget(alpha);
    if (_gv.cooldownTicks) _gv.cooldownTicks(ticks);
  }

  /**
   * 更新图谱数据，并根据当前状态决定是否开启仿真
   */
  public setData(data: { nodes: any[], links: any[] }, options: { reheat?: boolean, lockNodes?: boolean } = {}) {
    const oldNodes = this.gv.graphData().nodes;
    
    // 如果需要锁定节点位置
    if (options.lockNodes) {
      data.nodes.forEach(n => {
        n.fx = n.x;
        n.fy = n.y;
      });
    }

    this.gv.graphData(data);

    if (options.reheat || (oldNodes.length === 0 && data.nodes.length > 0)) {
      this.startSimulation();
    } else {
      this.stopSimulation();
    }
  }

  /**
   * 撤销操作
   */
  public undo() {
    if (this.history.length === 0) return;
    const current = this.gv.graphData();
    this.redoStack.push({ nodes: current.nodes.map((n: any) => ({ ...n })), links: current.links.map((l: any) => ({ ...l })) });
    const prev = this.history.pop();
    this.setData(prev, { lockNodes: true });
  }

  /**
   * 节点绘制逻辑（Canvas）
   */
  private drawNode(node: any, ctx: CanvasRenderingContext2D, globalScale: number) {
    const label = node.name || node.label || '';
    const r = node.val || 7;
    const fontSize = 12 / globalScale;

    ctx.font = `${fontSize}px Sans-Serif`;
    ctx.beginPath();
    ctx.arc(node.x, node.y, r, 0, 2 * Math.PI, false);
    ctx.fillStyle = node.color || node.fill || '#FF7875';
    ctx.fill();

    if (node.showSelected) {
      ctx.strokeStyle = '#1890ff';
      ctx.lineWidth = 2 / globalScale;
      ctx.stroke();
    }

    if (globalScale > 0.2) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#666';
      ctx.fillText(label, node.x, node.y + r + fontSize);
    }
  }

  private handleNodeDrag(node: any, translate: any) {
    node.fx = translate.x;
    node.fy = translate.y;
  }

  private handleNodeDragEnd(node: any) {
    node.fx = node.x;
    node.fy = node.y;
    this.stopSimulation();
  }

  private handleEngineStop() {
    const { nodes } = this.gv.graphData();
    nodes.forEach((node: any) => {
      node.fx = node.x;
      node.fy = node.y;
    });
    this.gv.d3Force('charge').strength(0);
  }

  // 更多 API...
  public getGv() { return this.gv; }
  public zoomToFit() { this.gv.zoomToFit(400, 100); }
}
