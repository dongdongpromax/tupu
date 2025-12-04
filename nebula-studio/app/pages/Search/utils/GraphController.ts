import ForceGraph from '@vesoft-inc/force-graph';

/**
 * 图谱控制器类
 * 封装 ForceGraph 实例，管理图谱的初始化、交互、数据更新及视觉效果
 */
export class GraphController {
  private gv: any;
  private container: HTMLElement | null = null;
  private tooltipEl: HTMLElement | null = null;
  private hoverState: 'node' | 'link' | null = null;
  
  // 回调函数
  private onContextMenu: ((x: number, y: number, target?: any) => void) | null = null;
  private onSelectionChange: (() => void) | null = null;
  
  // 配置项
  private showParticles = false;

  constructor(
    onContextMenu: (x: number, y: number, target?: any) => void,
    onSelectionChange?: () => void
  ) {
    this.onContextMenu = onContextMenu;
    this.onSelectionChange = onSelectionChange || null;
  }

  /**
   * 初始化图谱实例
   * @param container 容器元素
   */
  init(container: HTMLElement) {
    this.container = container;
    this.initTooltip();

    this.gv = ForceGraph()(container)
      .width(container.offsetWidth)
      .height(container.offsetHeight)
      .backgroundColor('#fff')
      .nodeId('id')
      .nodeLabel(() => '')
      .linkLabel(() => '')
      // 节点样式配置
      .nodeVal(5)
      .nodeRelSize(4)
      .nodeCanvasObject(this.drawNode.bind(this))
      .nodePointerAreaPaint(this.drawNodePointerArea.bind(this))
      // 边样式配置
      .linkSource('source')
      .linkTarget('target')
      .linkColor((link: any) => link.showSelected ? '#1890ff' : '#999')
      .linkWidth((link: any) => link.showSelected ? 3 : 1.5)
      .linkDirectionalArrowLength(3.5)
      .linkDirectionalArrowRelPos(1)
      .linkDirectionalParticles((link: any) => ((this.showParticles && link.showSelected) || link._forceParticles ? 4 : 0))
      .linkDirectionalParticleSpeed((link: any) => ((this.showParticles && link.showSelected) || link._forceParticles ? 0.005 : 0))
      .linkDirectionalParticleWidth(4)
      .linkPointerAreaPaint(this.drawLinkPointerArea.bind(this))
      // 事件监听
      .onNodeHover(this.handleNodeHover.bind(this))
      .onLinkHover(this.handleLinkHover.bind(this))
      .onNodeClick(this.handleNodeClick.bind(this))
      .onLinkClick(this.handleLinkClick.bind(this))
      .onBackgroundClick(this.handleBackgroundClick.bind(this))
      .onNodeRightClick(this.handleNodeRightClick.bind(this))
      .onLinkRightClick(this.handleLinkRightClick.bind(this));

    // 阻止默认右键菜单
    container.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /**
   * 调整画布尺寸
   * @param width 宽
   * @param height 高
   */
  resize(width: number, height: number) {
    if (this.gv) {
      this.gv.width(width);
      this.gv.height(height);
    }
  }

  /**
   * 更新图谱数据
   * @param nodes 节点列表
   * @param links 边列表
   * @param maintainPositions 是否保持位置（仅更新边或属性）
   */
  updateData(nodes: any[], links: any[], maintainPositions = false) {
    if (!this.gv) return;
    
    if (maintainPositions) {
      // 1. 禁止自动预热和冷却
      this.gv.cooldownTicks(0);
      this.gv.cooldownTime(0);
      
      // 2. 暂停当前模拟
      if (this.gv.d3Alpha) this.gv.d3Alpha(0);

      // 3. 预先锁定输入节点的位置
      nodes.forEach((n: any) => {
        if (n.x !== undefined && n.y !== undefined) {
          n.fx = n.x;
          n.fy = n.y;
          n.vx = 0;
          n.vy = 0;
        }
      });
    } else {
      // 恢复默认冷却设置
      this.gv.cooldownTicks(Infinity);
      this.gv.cooldownTime(15000);
      
      // 清除锁定
      nodes.forEach((n: any) => {
         if (!n.lockPosition) { 
            n.fx = undefined;
            n.fy = undefined;
         }
      });
    }

    // 4. 更新数据
    this.gv.graphData({ nodes, links });

    if (maintainPositions) {
      // 5. 二次锁定：确保内部节点状态被正确锁定
      // graphData 可能内部复制了对象或重置了状态，我们需要再次强制锁定
      const internalData = this.gv.graphData();
      if (internalData && internalData.nodes) {
        internalData.nodes.forEach((n: any) => {
          // 如果有坐标，强制锁定
          if (n.x !== undefined && n.y !== undefined) {
            n.fx = n.x;
            n.fy = n.y;
            n.vx = 0;
            n.vy = 0;
          }
        });
      }

      // 6. 再次停止模拟
      if (this.gv.d3Alpha) {
        this.gv.d3Alpha(0);
        this.gv.d3AlphaTarget(0);
      }
      if (this.gv.d3VelocityDecay) this.gv.d3VelocityDecay(1);
      
      // 7. 渲染一帧
      this.gv.tickFrame(); 
    } else {
      // 重启模拟
      if (this.gv.d3Alpha) {
        this.gv.d3Alpha(1);
        this.gv.d3AlphaTarget(0);
      }
      if (this.gv.d3VelocityDecay) this.gv.d3VelocityDecay(0.07);
    }
  }

  /**
   * 获取当前图谱数据
   */
  getData() {
    if (!this.gv) return { nodes: [], links: [] };
    return this.gv.graphData();
  }

  /**
   * 销毁实例
   */
  destroy() {
    if (this.tooltipEl && this.tooltipEl.parentNode) {
      this.tooltipEl.parentNode.removeChild(this.tooltipEl);
    }
    if (this.container) {
      this.container.innerHTML = '';
    }
    this.gv = null;
  }

  // ================== 内部绘制方法 ==================

  private drawNode(node: any, ctx: CanvasRenderingContext2D, globalScale: number) {
    const label = node.name || node.label || '';
    const fontSize = 12 / globalScale;
    ctx.font = `${fontSize}px Sans-Serif`;
    
    // 绘制节点圆圈
    ctx.beginPath();
    const r = 5;
    ctx.arc(node.x, node.y, r, 0, 2 * Math.PI, false);
    ctx.fillStyle = node.color || node.fill || '#FF7875';
    ctx.fill();
    
    // 绘制选中效果
    if (node.showSelected) {
      ctx.strokeStyle = '#1890ff';
      ctx.lineWidth = 2 / globalScale;
      ctx.stroke();
    } else if (node.strokeColor) {
      ctx.strokeStyle = node.strokeColor;
      ctx.lineWidth = 1 / globalScale;
      ctx.stroke();
    }

    // 绘制标签
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#666';
    ctx.fillText(label, node.x, node.y + r + fontSize);
  }

  private drawNodePointerArea(node: any, color: string, ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = color;
    const r = 5;
    ctx.beginPath();
    ctx.arc(node.x, node.y, r + 2, 0, 2 * Math.PI, false);
    ctx.fill();
  }

  private drawLinkPointerArea(link: any, color: string, ctx: CanvasRenderingContext2D) {
    ctx.beginPath();
    ctx.moveTo(link.source.x, link.source.y);
    ctx.lineTo(link.target.x, link.target.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  // ================== 事件处理 ==================

  private initTooltip() {
    let el = document.getElementById('sketch-view-tooltip');
    if (!el) {
      el = document.createElement('div');
      el.id = 'sketch-view-tooltip';
      el.style.position = 'fixed';
      el.style.zIndex = '9999';
      el.style.pointerEvents = 'none';
      el.style.display = 'none';
      document.body.appendChild(el);
    }
    this.tooltipEl = el;

    // 鼠标跟随
    if (this.container) {
        this.container.addEventListener('mousemove', (e) => {
            if (this.tooltipEl && this.tooltipEl.style.display !== 'none') {
                this.tooltipEl.style.left = `${e.clientX + 10}px`;
                this.tooltipEl.style.top = `${e.clientY + 10}px`;
            }
        });
    }
  }

  private handleNodeHover(node: any) {
    if (!this.tooltipEl || !this.container) return;
    
    if (node) {
      this.hoverState = 'node';
      this.container.style.cursor = 'pointer';
      const props = node.properties || {};
      const propStr = Object.entries(props)
        .map(([k, v]) => `<div><span style="color:#aaa">${k}:</span> ${v}</div>`)
        .join('');
      this.tooltipEl.innerHTML = `
        <div style="padding:8px; background:#fff; color:#333; border-radius:4px; font-size:12px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); border: 1px solid #f0f0f0;">
          <div style="font-weight:bold; margin-bottom:4px; border-bottom:1px solid #eee; padding-bottom:4px;">${node.name || node.label || node.id}</div>
          <div style="margin-bottom:4px; color:#999;">ID: ${node.id}</div>
          ${propStr}
        </div>
      `;
      this.tooltipEl.style.display = 'block';
    } else {
      if (this.hoverState === 'node') {
        this.hoverState = null;
        this.container.style.cursor = '';
        this.tooltipEl.style.display = 'none';
      }
    }
  }

  private handleLinkHover(link: any) {
    if (!this.tooltipEl || !this.container || this.hoverState === 'node') return;

    if (link) {
      this.hoverState = 'link';
      this.container.style.cursor = 'pointer';
      const props = link.properties || {};
      const propStr = Object.entries(props)
        .map(([k, v]) => `<div><span style="color:#aaa">${k}:</span> ${v}</div>`)
        .join('');
      this.tooltipEl.innerHTML = `
        <div style="padding:8px; background:#fff; color:#333; border-radius:4px; font-size:12px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); border: 1px solid #f0f0f0;">
          <div style="font-weight:bold; margin-bottom:4px; border-bottom:1px solid #eee; padding-bottom:4px;">${link.label || link.type}</div>
          <div style="margin-bottom:4px; color:#999;">ID: ${link.id}</div>
          ${propStr}
        </div>
      `;
      this.tooltipEl.style.display = 'block';
    } else {
      if (this.hoverState === 'link') {
        this.hoverState = null;
        this.container.style.cursor = '';
        this.tooltipEl.style.display = 'none';
      }
    }
  }

  private handleNodeClick(node: any, event: any) {
    if (event.ctrlKey || event.altKey || event.metaKey) {
      node.showSelected = !node.showSelected;
    } else {
      const { nodes, links } = this.getData();
      nodes.forEach((n: any) => (n.showSelected = false));
      links.forEach((l: any) => (l.showSelected = false));
      node.showSelected = true;
    }
    this.refreshStyles();
    this.onSelectionChange?.();
  }

  private handleLinkClick(link: any, event: any) {
    if (event.ctrlKey || event.altKey || event.metaKey) {
      link.showSelected = !link.showSelected;
    } else {
      const { nodes, links } = this.getData();
      nodes.forEach((n: any) => (n.showSelected = false));
      links.forEach((l: any) => (l.showSelected = false));
      link.showSelected = true;
    }
    this.refreshStyles();
    this.onSelectionChange?.();
  }

  private handleBackgroundClick() {
    const { nodes, links } = this.getData();
    let changed = false;
    nodes.forEach((n: any) => {
      if (n.showSelected) {
        n.showSelected = false;
        changed = true;
      }
    });
    links.forEach((l: any) => {
      if (l.showSelected) {
        l.showSelected = false;
        changed = true;
      }
      if (l._forceParticles) {
        l._forceParticles = false;
        changed = true;
      }
    });

    if (changed) {
      this.refreshStyles();
      this.onSelectionChange?.();
    }
  }

  private handleNodeRightClick(node: any, event: any) {
    this.onContextMenu?.(event.clientX, event.clientY, { type: 'node', data: node });
  }

  private handleLinkRightClick(link: any, event: any) {
    this.onContextMenu?.(event.clientX, event.clientY, { type: 'link', data: link });
  }

  private refreshStyles() {
    if (!this.gv) return;
    
    // 记录当前 alpha 值，避免样式更新导致的模拟重置（防止点击时抖动）
    const currentAlpha = this.gv.d3Alpha ? this.gv.d3Alpha() : 0;

    this.gv.nodeColor(this.gv.nodeColor());
    this.gv.linkColor(this.gv.linkColor())
      .linkWidth(this.gv.linkWidth())
      .linkDirectionalParticles(this.gv.linkDirectionalParticles())
      .linkDirectionalParticleSpeed(this.gv.linkDirectionalParticleSpeed());
      
    // 恢复 alpha 值
    if (this.gv.d3Alpha) {
       this.gv.d3Alpha(currentAlpha);
       // 如果之前是静止的(alpha < 0.01)，需要手动渲染一帧以应用样式
       if (currentAlpha < 0.01) {
           this.gv.tickFrame();
       }
    }
  }

  // ================== 公共操作方法 ==================

  public zoom(scale: number, duration = 400) {
    if (this.gv) this.gv.zoom(scale, duration);
  }

  public getZoom() {
    return this.gv ? this.gv.zoom() : 1;
  }

  public centerAt(x: number, y: number, duration = 400) {
    if (this.gv) this.gv.centerAt(x, y, duration);
  }

  public zoomToFit(duration = 400, padding = 50) {
    if (this.gv) this.gv.zoomToFit(duration, padding);
  }

  public setParticleEnabled(enable: boolean) {
    this.showParticles = enable;
    this.refreshStyles();
  }

  public getSelectionStatus() {
    if (!this.gv) return { hasSelection: false, hasMultiSelection: false, selectedNodes: 0, selectedEdges: 0 };
    const { nodes, links } = this.getData();
    const selectedNodes = nodes.filter((n: any) => n.showSelected);
    const selectedEdges = links.filter((l: any) => l.showSelected);
    return {
      hasSelection: selectedNodes.length > 0 || selectedEdges.length > 0,
      hasMultiSelection: selectedNodes.length + selectedEdges.length > 1,
      selectedNodes: selectedNodes.length,
      selectedEdges: selectedEdges.length,
    };
  }
}
