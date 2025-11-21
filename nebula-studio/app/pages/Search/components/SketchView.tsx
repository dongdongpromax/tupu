import React, { useEffect, useImperativeHandle, forwardRef, useCallback, useRef } from 'react';
import { NODE_RADIUS } from '@app/config/sketch';
import { makeLineSort } from '@app/config/sketch';
import GraphVis from '../plugins/graphvis/graphvis.esm.min.js';
import { getDefaultConfig } from '../plugins/graphvis/defaultConfig';
import { v4 as uuidv4 } from 'uuid';

export interface SketchViewHandle {
  applyOverview: (type?: string) => void;
  applyNormal: () => void;
  showOnlySelected: (target?: any) => void;
  hideSelected: (target?: any) => void;
  downloadImage: () => void;
}

interface Props {
  editorRef: React.RefObject<HTMLDivElement>;
  sketchModel: any;
  onEmptyData: () => void;
  onContextMenu: (x: number, y: number, target?: any) => void;
  dataVersion?: number;
}

const SketchView = forwardRef<SketchViewHandle, Props>(
  ({ editorRef, sketchModel, onEmptyData, onContextMenu, dataVersion }, ref) => {
    const gvRef = useRef<any>(null);
    const gvContainerRef = useRef<HTMLDivElement | null>(null);

    const applyOverview = useCallback(
      (type?: string) => {
        const gv = gvRef.current;
        if (gv) {
          const t = type || 'circle';
          const specials = new Set([
            'hierarchy',
            'flow',
            'arc',
            'sankey',
            'radial',
            'compactTree',
            'indentTree',
            'pack',
            'org',
            'mindMap',
          ]);
          if (specials.has(t)) {
            const gen = (k: string) => {
              if (k === 'hierarchy') {
                const root = uuidv4();
                const a = uuidv4();
                const b = uuidv4();
                const c = uuidv4();
                const a1 = uuidv4();
                const a2 = uuidv4();
                const b1 = uuidv4();
                const b2 = uuidv4();
                const c1 = uuidv4();
                const c2 = uuidv4();
                const nodes = [
                  { id: root, label: '根', name: '根', type: 'Tag', properties: { label: '根' } },
                  { id: a, label: 'A', name: 'A', type: 'Tag', properties: { label: 'A' } },
                  { id: b, label: 'B', name: 'B', type: 'Tag', properties: { label: 'B' } },
                  { id: c, label: 'C', name: 'C', type: 'Tag', properties: { label: 'C' } },
                  { id: a1, label: 'A1', name: 'A1', type: 'Tag', properties: { label: 'A1' } },
                  { id: a2, label: 'A2', name: 'A2', type: 'Tag', properties: { label: 'A2' } },
                  { id: b1, label: 'B1', name: 'B1', type: 'Tag', properties: { label: 'B1' } },
                  { id: b2, label: 'B2', name: 'B2', type: 'Tag', properties: { label: 'B2' } },
                  { id: c1, label: 'C1', name: 'C1', type: 'Tag', properties: { label: 'C1' } },
                  { id: c2, label: 'C2', name: 'C2', type: 'Tag', properties: { label: 'C2' } },
                ];
                const links = [
                  { id: uuidv4(), label: '根-A', type: 'Edge', properties: {}, source: root, target: a },
                  { id: uuidv4(), label: '根-B', type: 'Edge', properties: {}, source: root, target: b },
                  { id: uuidv4(), label: '根-C', type: 'Edge', properties: {}, source: root, target: c },
                  { id: uuidv4(), label: 'A-A1', type: 'Edge', properties: {}, source: a, target: a1 },
                  { id: uuidv4(), label: 'A-A2', type: 'Edge', properties: {}, source: a, target: a2 },
                  { id: uuidv4(), label: 'B-B1', type: 'Edge', properties: {}, source: b, target: b1 },
                  { id: uuidv4(), label: 'B-B2', type: 'Edge', properties: {}, source: b, target: b2 },
                  { id: uuidv4(), label: 'C-C1', type: 'Edge', properties: {}, source: c, target: c1 },
                  { id: uuidv4(), label: 'C-C2', type: 'Edge', properties: {}, source: c, target: c2 },
                ];
                return { nodes, links };
              }
              if (k === 'flow') {
                const s1 = uuidv4();
                const s2 = uuidv4();
                const s3 = uuidv4();
                const s4 = uuidv4();
                const s5 = uuidv4();
                const alt1 = uuidv4();
                const alt2 = uuidv4();
                const nodes = [
                  { id: s1, label: '开始', name: '开始', type: 'Tag', properties: { label: '开始' } },
                  { id: s2, label: '步骤1', name: '步骤1', type: 'Tag', properties: { label: '步骤1' } },
                  { id: s3, label: '步骤2', name: '步骤2', type: 'Tag', properties: { label: '步骤2' } },
                  { id: s4, label: '步骤3', name: '步骤3', type: 'Tag', properties: { label: '步骤3' } },
                  { id: s5, label: '结束', name: '结束', type: 'Tag', properties: { label: '结束' } },
                  { id: alt1, label: '分支A', name: '分支A', type: 'Tag', properties: { label: '分支A' } },
                  { id: alt2, label: '分支B', name: '分支B', type: 'Tag', properties: { label: '分支B' } },
                ];
                const links = [
                  { id: uuidv4(), label: '开始-步骤1', type: 'Edge', properties: {}, source: s1, target: s2 },
                  { id: uuidv4(), label: '步骤1-步骤2', type: 'Edge', properties: {}, source: s2, target: s3 },
                  { id: uuidv4(), label: '步骤2-步骤3', type: 'Edge', properties: {}, source: s3, target: s4 },
                  { id: uuidv4(), label: '步骤3-结束', type: 'Edge', properties: {}, source: s4, target: s5 },
                  { id: uuidv4(), label: '步骤2-分支A', type: 'Edge', properties: {}, source: s3, target: alt1 },
                  { id: uuidv4(), label: '步骤2-分支B', type: 'Edge', properties: {}, source: s3, target: alt2 },
                ];
                return { nodes, links };
              }
              if (k === 'arc') {
                const ids = Array.from({ length: 8 }).map(() => uuidv4());
                const nodes = ids.map((id, i) => ({
                  id,
                  label: `节点${i + 1}`,
                  name: `节点${i + 1}`,
                  type: 'Tag',
                  properties: { label: `节点${i + 1}` },
                }));
                const links = [] as any[];
                for (let i = 0; i < ids.length; i++) {
                  links.push({
                    id: uuidv4(),
                    label: `连线${i + 1}`,
                    type: 'Edge',
                    properties: {},
                    source: ids[i],
                    target: ids[(i + 2) % ids.length],
                  });
                }
                links.push({
                  id: uuidv4(),
                  label: '跨层连接',
                  type: 'Edge',
                  properties: {},
                  source: ids[0],
                  target: ids[4],
                });
                return { nodes, links };
              }
              if (k === 'sankey') {
                const l1 = [uuidv4(), uuidv4()];
                const l2 = [uuidv4(), uuidv4(), uuidv4()];
                const l3 = [uuidv4()];
                const nodes = [
                  ...l1.map((id, i) => ({
                    id,
                    label: `源${i + 1}`,
                    name: `源${i + 1}`,
                    type: 'Tag',
                    properties: { label: `源${i + 1}` },
                  })),
                  ...l2.map((id, i) => ({
                    id,
                    label: `中间${i + 1}`,
                    name: `中间${i + 1}`,
                    type: 'Tag',
                    properties: { label: `中间${i + 1}` },
                  })),
                  ...l3.map((id, i) => ({
                    id,
                    label: `汇${i + 1}`,
                    name: `汇${i + 1}`,
                    type: 'Tag',
                    properties: { label: `汇${i + 1}` },
                  })),
                ];
                const links = [
                  { id: uuidv4(), label: '流1', type: 'Edge', properties: { value: 8 }, source: l1[0], target: l2[0] },
                  { id: uuidv4(), label: '流2', type: 'Edge', properties: { value: 5 }, source: l1[0], target: l2[1] },
                  { id: uuidv4(), label: '流3', type: 'Edge', properties: { value: 3 }, source: l1[1], target: l2[1] },
                  { id: uuidv4(), label: '流4', type: 'Edge', properties: { value: 6 }, source: l1[1], target: l2[2] },
                  { id: uuidv4(), label: '流5', type: 'Edge', properties: { value: 10 }, source: l2[0], target: l3[0] },
                  { id: uuidv4(), label: '流6', type: 'Edge', properties: { value: 4 }, source: l2[1], target: l3[0] },
                  { id: uuidv4(), label: '流7', type: 'Edge', properties: { value: 7 }, source: l2[2], target: l3[0] },
                ];
                return { nodes, links };
              }
              if (k === 'radial') {
                const center = uuidv4();
                const rays = Array.from({ length: 10 }).map(() => uuidv4());
                const nodes = [
                  { id: center, label: '中心', name: '中心', type: 'Tag', properties: { label: '中心' } },
                  ...rays.map((id, i) => ({
                    id,
                    label: `射线${i + 1}`,
                    name: `射线${i + 1}`,
                    type: 'Tag',
                    properties: { label: `射线${i + 1}` },
                  })),
                ];
                const links = rays.map((id) => ({
                  id: uuidv4(),
                  label: '连接',
                  type: 'Edge',
                  properties: {},
                  source: center,
                  target: id,
                }));
                return { nodes, links };
              }
              if (k === 'compactTree') {
                const ids = Array.from({ length: 15 }).map(() => uuidv4());
                const nodes = ids.map((id, i) => ({
                  id,
                  label: `T${i + 1}`,
                  name: `T${i + 1}`,
                  type: 'Tag',
                  properties: { label: `T${i + 1}` },
                }));
                const links = [] as any[];
                for (let i = 0; i < 7; i++) {
                  const left = 2 * i + 1;
                  const right = 2 * i + 2;
                  if (left < ids.length)
                    links.push({
                      id: uuidv4(),
                      label: 'L',
                      type: 'Edge',
                      properties: {},
                      source: ids[i],
                      target: ids[left],
                    });
                  if (right < ids.length)
                    links.push({
                      id: uuidv4(),
                      label: 'R',
                      type: 'Edge',
                      properties: {},
                      source: ids[i],
                      target: ids[right],
                    });
                }
                return { nodes, links };
              }
              if (k === 'indentTree') {
                const ids = Array.from({ length: 10 }).map(() => uuidv4());
                const nodes = ids.map((id, i) => ({
                  id,
                  label: `层级${i + 1}`,
                  name: `层级${i + 1}`,
                  type: 'Tag',
                  properties: { label: `层级${i + 1}` },
                }));
                const links = ids
                  .slice(1)
                  .map((id, i) => ({
                    id: uuidv4(),
                    label: '下一层',
                    type: 'Edge',
                    properties: {},
                    source: ids[i],
                    target: id,
                  }));
                return { nodes, links };
              }
              if (k === 'pack') {
                const root = uuidv4();
                const cA = uuidv4();
                const cB = uuidv4();
                const aMembers = Array.from({ length: 6 }).map(() => uuidv4());
                const bMembers = Array.from({ length: 5 }).map(() => uuidv4());
                const nodes = [
                  { id: root, label: '集群', name: '集群', type: 'Tag', properties: { label: '集群' } },
                  { id: cA, label: 'A组', name: 'A组', type: 'Tag', properties: { label: 'A组' } },
                  { id: cB, label: 'B组', name: 'B组', type: 'Tag', properties: { label: 'B组' } },
                  ...aMembers.map((id, i) => ({
                    id,
                    label: `A${i + 1}`,
                    name: `A${i + 1}`,
                    type: 'Tag',
                    properties: { label: `A${i + 1}` },
                  })),
                  ...bMembers.map((id, i) => ({
                    id,
                    label: `B${i + 1}`,
                    name: `B${i + 1}`,
                    type: 'Tag',
                    properties: { label: `B${i + 1}` },
                  })),
                ];
                const links = [
                  { id: uuidv4(), label: '集群-A组', type: 'Edge', properties: {}, source: root, target: cA },
                  { id: uuidv4(), label: '集群-B组', type: 'Edge', properties: {}, source: root, target: cB },
                  ...aMembers.map((m) => ({
                    id: uuidv4(),
                    label: 'A组成员',
                    type: 'Edge',
                    properties: {},
                    source: cA,
                    target: m,
                  })),
                  ...bMembers.map((m) => ({
                    id: uuidv4(),
                    label: 'B组成员',
                    type: 'Edge',
                    properties: {},
                    source: cB,
                    target: m,
                  })),
                ];
                return { nodes, links };
              }
              if (k === 'org') {
                const boss = uuidv4();
                const dept1 = uuidv4();
                const dept2 = uuidv4();
                const e1 = uuidv4();
                const e2 = uuidv4();
                const e3 = uuidv4();
                const e4 = uuidv4();
                const nodes = [
                  { id: boss, label: '总经理', name: '总经理', type: 'Tag', properties: { label: '总经理' } },
                  { id: dept1, label: '技术部', name: '技术部', type: 'Tag', properties: { label: '技术部' } },
                  { id: dept2, label: '运营部', name: '运营部', type: 'Tag', properties: { label: '运营部' } },
                  { id: e1, label: '前端', name: '前端', type: 'Tag', properties: { label: '前端' } },
                  { id: e2, label: '后端', name: '后端', type: 'Tag', properties: { label: '后端' } },
                  { id: e3, label: '市场', name: '市场', type: 'Tag', properties: { label: '市场' } },
                  { id: e4, label: '客服', name: '客服', type: 'Tag', properties: { label: '客服' } },
                ];
                const links = [
                  { id: uuidv4(), label: '领导-技术部', type: 'Edge', properties: {}, source: boss, target: dept1 },
                  { id: uuidv4(), label: '领导-运营部', type: 'Edge', properties: {}, source: boss, target: dept2 },
                  { id: uuidv4(), label: '技术部-前端', type: 'Edge', properties: {}, source: dept1, target: e1 },
                  { id: uuidv4(), label: '技术部-后端', type: 'Edge', properties: {}, source: dept1, target: e2 },
                  { id: uuidv4(), label: '运营部-市场', type: 'Edge', properties: {}, source: dept2, target: e3 },
                  { id: uuidv4(), label: '运营部-客服', type: 'Edge', properties: {}, source: dept2, target: e4 },
                ];
                return { nodes, links };
              }
              if (k === 'mindMap') {
                const center = uuidv4();
                const cats = ['需求', '设计', '实现', '测试'].map(() => uuidv4());
                const sub1 = Array.from({ length: 3 }).map(() => uuidv4());
                const sub2 = Array.from({ length: 3 }).map(() => uuidv4());
                const sub3 = Array.from({ length: 3 }).map(() => uuidv4());
                const sub4 = Array.from({ length: 3 }).map(() => uuidv4());
                const nodes = [
                  { id: center, label: '主题', name: '主题', type: 'Tag', properties: { label: '主题' } },
                  { id: cats[0], label: '需求', name: '需求', type: 'Tag', properties: { label: '需求' } },
                  { id: cats[1], label: '设计', name: '设计', type: 'Tag', properties: { label: '设计' } },
                  { id: cats[2], label: '实现', name: '实现', type: 'Tag', properties: { label: '实现' } },
                  { id: cats[3], label: '测试', name: '测试', type: 'Tag', properties: { label: '测试' } },
                  ...sub1.map((id, i) => ({
                    id,
                    label: `需${i + 1}`,
                    name: `需${i + 1}`,
                    type: 'Tag',
                    properties: { label: `需${i + 1}` },
                  })),
                  ...sub2.map((id, i) => ({
                    id,
                    label: `设${i + 1}`,
                    name: `设${i + 1}`,
                    type: 'Tag',
                    properties: { label: `设${i + 1}` },
                  })),
                  ...sub3.map((id, i) => ({
                    id,
                    label: `实${i + 1}`,
                    name: `实${i + 1}`,
                    type: 'Tag',
                    properties: { label: `实${i + 1}` },
                  })),
                  ...sub4.map((id, i) => ({
                    id,
                    label: `测${i + 1}`,
                    name: `测${i + 1}`,
                    type: 'Tag',
                    properties: { label: `测${i + 1}` },
                  })),
                ];
                const links = [
                  { id: uuidv4(), label: '中心-需求', type: 'Edge', properties: {}, source: center, target: cats[0] },
                  { id: uuidv4(), label: '中心-设计', type: 'Edge', properties: {}, source: center, target: cats[1] },
                  { id: uuidv4(), label: '中心-实现', type: 'Edge', properties: {}, source: center, target: cats[2] },
                  { id: uuidv4(), label: '中心-测试', type: 'Edge', properties: {}, source: center, target: cats[3] },
                  ...sub1.map((id) => ({
                    id: uuidv4(),
                    label: '需求-子项',
                    type: 'Edge',
                    properties: {},
                    source: cats[0],
                    target: id,
                  })),
                  ...sub2.map((id) => ({
                    id: uuidv4(),
                    label: '设计-子项',
                    type: 'Edge',
                    properties: {},
                    source: cats[1],
                    target: id,
                  })),
                  ...sub3.map((id) => ({
                    id: uuidv4(),
                    label: '实现-子项',
                    type: 'Edge',
                    properties: {},
                    source: cats[2],
                    target: id,
                  })),
                  ...sub4.map((id) => ({
                    id: uuidv4(),
                    label: '测试-子项',
                    type: 'Edge',
                    properties: {},
                    source: cats[3],
                    target: id,
                  })),
                ];
                return { nodes, links };
              }
              return { nodes: [], links: [] };
            };
            const data = gen(t);
            gv.clearAll();
            gv.addGraph({ nodes: data.nodes, links: data.links });
            const layoutMap: any = {
              hierarchy: 'hierarchical',
              flow: 'hierarchical',
              sankey: 'hierarchical',
              compactTree: 'hierarchical',
              indentTree: 'hierarchical',
              org: 'hierarchical',
              mindMap: 'hierarchical',
              radial: 'circle',
              arc: 'circle',
              pack: 'circle',
            };
            const layoutName = layoutMap[t] || t;
            if (layoutName === 'grid' || layoutName === 'hierarchical' || layoutName === 'circle') {
              gv.excuteLocalLayout(layoutName, {}, () => {}, true);
            }
            gv.moveCenter();
            gv.zoomFit?.();
            return;
          }
          const layout = t === 'hierarchy' ? 'hierarchical' : t;
          if (layout === 'grid' || layout === 'hierarchical' || layout === 'circle') {
            gv.excuteLocalLayout(layout, {}, () => {}, true);
          }
          gv.moveCenter();
          gv.zoomFit?.();
          return;
        }
        const editor = sketchModel.editor;
        if (!editor || !editorRef.current) return;
        const data = editor.schema.getData();
        const rect = editorRef.current.getBoundingClientRect();
        let nodes: any[] = [];
        const list = data.nodes || [];
        if ((type || 'circle') === 'grid') {
          const n = list.length || 1;
          const cols = Math.ceil(Math.sqrt(n));
          const rows = Math.ceil(n / cols);
          const cw = rect.width / cols;
          const ch = rect.height / rows;
          nodes = list.map((n: any, i: number) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = col * cw + cw / 2 - (n.width || NODE_RADIUS * 2) / 2;
            const y = row * ch + ch / 2 - (n.height || NODE_RADIUS * 2) / 2;
            return { ...n, x, y };
          });
        } else if (type === 'hierarchy') {
          const n = list.length || 1;
          const levels = Math.min(4, Math.ceil(Math.sqrt(n)));
          const per = Math.ceil(n / levels);
          const spacingY = Math.max(120, rect.height / (levels + 1));
          const spacingX = Math.max(120, rect.width / (per + 1));
          nodes = list.map((n: any, i: number) => {
            const level = Math.floor(i / per);
            const idx = i % per;
            const x = spacingX * (idx + 1) - (n.width || NODE_RADIUS * 2) / 2;
            const y = spacingY * (level + 1) - (n.height || NODE_RADIUS * 2) / 2;
            return { ...n, x, y };
          });
        } else {
          const cx = rect.width / 2;
          const cy = rect.height / 2;
          const radius = Math.max(80, Math.min(cx, cy) - 40);
          nodes = list.map((n: any, i: number, arr: any[]) => {
            const angle = (2 * Math.PI * i) / Math.max(arr.length, 1);
            return {
              ...n,
              x: cx + radius * Math.cos(angle) - (n.width || NODE_RADIUS * 2) / 2,
              y: cy + radius * Math.sin(angle) - (n.height || NODE_RADIUS * 2) / 2,
            };
          });
        }
        const lines = data.lines || [];
        makeLineSort(lines as any);
        editor.schema.setData({ nodes, lines });
        editor.graph.line.update();
        editor.controller.autoFit();
      },
      [sketchModel.editor, editorRef.current],
    );

    const applyNormal = useCallback(() => {
      const gv = gvRef.current;
      if (gv) {
        gv.stopLayout?.();
        gv.moveCenter?.();
        gv.refreshView?.();
        return;
      }
      const editor = sketchModel.editor;
      if (!editor) return;
      editor.schema.format();
      editor.graph.line.update();
      editor.controller.autoFit();
    }, [sketchModel.editor]);

    const showOnlySelected = useCallback(
      (target?: any) => {
        const gv = gvRef.current;
        if (!gv) return;
        const d = sketchModel.editor?.schema?.getData?.() || { nodes: [], lines: [] };
        const id =
          target?.data?.id || target?.data?.uuid || target?.data?.properties?.id || target?.data?.properties?.uuid;
        if (!id) return;
        const nodeMap = new Map((d.nodes || []).map((n: any) => [n.uuid, n]));
        const linksAll = d.lines || [];
        if (target?.type === 'link') {
          const sId = target?.data?.source?.id || target?.data?.source;
          const tId = target?.data?.target?.id || target?.data?.target;
          const keepNodes = [sId, tId].filter(Boolean);
          const nodes = keepNodes.map((nid) => nodeMap.get(nid)).filter(Boolean);
          const links = linksAll.filter((l: any) => l.uuid === (target?.data?.id || target?.data?.uuid));
          const nodesG = nodes.map((n: any) => ({
            id: n.uuid,
            label: n.name,
            name: n.name,
            type: 'Tag',
            properties: { label: n.name },
          }));
          const linksG = links.map((l: any) => ({
            id: l.uuid,
            label: l.name,
            type: 'Edge',
            properties: {},
            source: l.from,
            target: l.to,
          }));
          gv.clearAll();
          gv.addGraph({ nodes: nodesG, links: linksG });
          gv.moveCenter?.();
          return;
        }
        const neighborIds = new Set<string>();
        neighborIds.add(id);
        linksAll.forEach((l: any) => {
          if (l.from === id) neighborIds.add(l.to);
          if (l.to === id) neighborIds.add(l.from);
        });
        const nodes = Array.from(neighborIds)
          .map((nid) => nodeMap.get(nid))
          .filter(Boolean);
        const links = linksAll.filter((l: any) => neighborIds.has(l.from) && neighborIds.has(l.to));
        const nodesG = nodes.map((n: any) => ({
          id: n.uuid,
          label: n.name,
          name: n.name,
          type: 'Tag',
          properties: { label: n.name },
        }));
        const linksG = links.map((l: any) => ({
          id: l.uuid,
          label: l.name,
          type: 'Edge',
          properties: {},
          source: l.from,
          target: l.to,
        }));
        gv.clearAll();
        gv.addGraph({ nodes: nodesG, links: linksG });
        gv.moveCenter?.();
      },
      [sketchModel.editor],
    );

    const hideSelected = useCallback(
      (target?: any) => {
        const gv = gvRef.current;
        if (!gv) return;
        const d = sketchModel.editor?.schema?.getData?.() || { nodes: [], lines: [] };
        const nodesAll = d.nodes || [];
        const linksAll = d.lines || [];
        if (target?.type === 'link') {
          const links = linksAll.filter((l: any) => l.uuid !== (target?.data?.id || target?.data?.uuid));
          const nodeIds = new Set<string>();
          links.forEach((l: any) => {
            nodeIds.add(l.from);
            nodeIds.add(l.to);
          });
          const nodes = nodesAll.filter((n: any) => nodeIds.has(n.uuid));
          const nodesG = nodes.map((n: any) => ({
            id: n.uuid,
            label: n.name,
            name: n.name,
            type: 'Tag',
            properties: { label: n.name },
          }));
          const linksG = links.map((l: any) => ({
            id: l.uuid,
            label: l.name,
            type: 'Edge',
            properties: {},
            source: l.from,
            target: l.to,
          }));
          gv.clearAll();
          gv.addGraph({ nodes: nodesG, links: linksG });
          gv.moveCenter?.();
          return;
        }
        const id = target?.data?.id || target?.data?.uuid;
        const nodes = nodesAll.filter((n: any) => n.uuid !== id);
        const links = linksAll.filter((l: any) => l.from !== id && l.to !== id);
        const nodesG = nodes.map((n: any) => ({
          id: n.uuid,
          label: n.name,
          name: n.name,
          type: 'Tag',
          properties: { label: n.name },
        }));
        const linksG = links.map((l: any) => ({
          id: l.uuid,
          label: l.name,
          type: 'Edge',
          properties: {},
          source: l.from,
          target: l.to,
        }));
        gv.clearAll();
        gv.addGraph({ nodes: nodesG, links: linksG });
        gv.moveCenter?.();
      },
      [sketchModel.editor],
    );

    const downloadImage = useCallback(() => {
      try {
        // Lazy import to avoid bundle size impacts
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const domtoimage = require('dom-to-image');
        const el = gvContainerRef.current;
        if (!el) return;
        domtoimage.toPng(el, { bgcolor: '#FFFFFF' }).then((url: string) => {
          const a = document.createElement('a');
          a.href = url;
          a.download = 'graph.png';
          a.click();
        });
      } catch {}
    }, []);

    useImperativeHandle(ref, () => ({ applyOverview, applyNormal, showOnlySelected, hideSelected, downloadImage }), [
      applyOverview,
      applyNormal,
      showOnlySelected,
      hideSelected,
      downloadImage,
    ]);
    useEffect(() => {
      let canceled = false;
      let brandObs: any = null;
      const waitAndInit = () => {
        if (canceled) return;
        const el = editorRef.current;
        if (!el) {
          setTimeout(waitAndInit, 50);
          return;
        }
        const rect = el.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) {
          setTimeout(waitAndInit, 50);
          return;
        }
        const doInit = async () => {
          const hidden = document.createElement('div');
          hidden.style.display = 'none';
          document.body.appendChild(hidden);
          await sketchModel.initEditor({ container: hidden as any, options: { mode: 'view' } as any });
          // create GraphVis container overlay to capture events above VEditor
          const overlay = document.createElement('div');
          overlay.style.position = 'absolute';
          overlay.style.top = '0';
          overlay.style.left = '0';
          overlay.style.right = '0';
          overlay.style.bottom = '0';
          overlay.style.width = '100%';
          overlay.style.height = '100%';
          overlay.style.zIndex = '10';
          overlay.style.pointerEvents = 'auto';
          el.appendChild(overlay);
          gvContainerRef.current = overlay;
          try {
            const gv = new (GraphVis as any)({
              container: overlay,
              licenseKey: 'licensekey',
              config: getDefaultConfig(),
            });
            gv.setDragHideLine(false);
            gv.setSmoothWheelMode(true);
            gv.setShowDetailScale(0.03);
            gv.openDragNodeRelateMove(true);
            gv.setBackGroundColor('#fff');
            gvRef.current = gv;
            const removeBrand = () => {
              Array.from(overlay.querySelectorAll('a[href*="graphvis.cn"]')).forEach((n) => n.remove());
              Array.from(overlay.querySelectorAll('*')).forEach((n: any) => {
                const t = (n.innerText || '').toLowerCase();
                if (t.includes('graphvis.cn')) n.remove();
              });
            };
            removeBrand();
            brandObs = new MutationObserver(() => removeBrand());
            brandObs.observe(overlay, { childList: true, subtree: true });
            const mask = document.createElement('div');
            mask.style.position = 'absolute';
            mask.style.right = '0';
            mask.style.bottom = '0';
            mask.style.width = '320px';
            mask.style.height = '60px';
            mask.style.background = '#fff';
            mask.style.zIndex = '2147483647';
            mask.style.pointerEvents = 'none';
            overlay.appendChild(mask);
            const d = sketchModel.editor?.schema?.getData?.() || { nodes: [], lines: [] };
            const nodes = (d.nodes || []).map((n: any) => ({
              id: n.uuid,
              label: n.name,
              name: n.name,
              type: 'Tag',
              properties: { label: n.name },
            }));
            const links = (d.lines || []).map((l: any) => ({
              id: l.uuid,
              label: l.name,
              type: 'Edge',
              properties: {},
              source: l.from,
              target: l.to,
            }));
            gv.addGraph({ nodes, links });
            // register GraphVis events
            gv.registEventListener('node', 'mouseOver', (_event: MouseEvent, node: any) => {
              node.showSelected = true;
              node.headTipText = node.properties?.label || node.label || node.name || node.id;
            });
            gv.registEventListener('node', 'mouseOut', (_event: MouseEvent, node: any) => {
              node.showSelected = false;
              node.headTipText = null;
            });
            gv.registEventListener('node', 'click', (_event: MouseEvent, node: any) => {
              node.showSelected = !node.showSelected;
            });
            gv.registEventListener('link', 'mouseOver', (_ev: MouseEvent, link: any) => {
              if (link?.source) link.source.showSelected = true;
              if (link?.target) link.target.showSelected = true;
            });
            gv.registEventListener('link', 'mouseOut', (_ev: MouseEvent, link: any) => {
              if (link?.source) link.source.showSelected = false;
              if (link?.target) link.target.showSelected = false;
            });
            // right menus
            gv.registRightMenu?.('node', {
              show: (evt: MouseEvent, _client: any, node: any) => {
                const rect = (gvContainerRef.current || el).getBoundingClientRect();
                const x = (evt as any).clientX - rect.left;
                const y = (evt as any).clientY - rect.top;
                onContextMenu(x, y, { type: 'node', data: node });
              },
              hide: () => {},
            });
            gv.registRightMenu?.('link', {
              show: (evt: MouseEvent, _client: any, link: any) => {
                const rect = (gvContainerRef.current || el).getBoundingClientRect();
                const x = (evt as any).clientX - rect.left;
                const y = (evt as any).clientY - rect.top;
                onContextMenu(x, y, { type: 'link', data: link });
              },
              hide: () => {},
            });
          } catch {}
          if (canceled) return;

          const tryRender = () => {
            const rect = el.getBoundingClientRect();
            if (rect && rect.width > 0 && rect.height > 0) {
              const data = sketchModel.editor?.schema?.getData?.();
              if (!data?.nodes?.length && !data?.lines?.length) {
                onEmptyData();
              }
            } else {
              setTimeout(tryRender, 50);
            }
          };
          requestAnimationFrame(tryRender);
        };
        doInit();
      };
      waitAndInit();
      return () => {
        canceled = true;
        try {
          gvRef.current?.destroy?.();
        } catch {}

        try {
          brandObs?.disconnect?.();
        } catch {}
      };
    }, []);

    useEffect(() => {
      const onResize = () => {
        const gv = gvRef.current;
        if (!gv) return;
        gv.refreshView?.();
        gv.zoomFit?.();
      };
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
      const d = sketchModel.editor?.schema?.getData?.() || { nodes: [], lines: [] };
      const gv = gvRef.current;
      if (gv) {
        const nodesG = (d.nodes || []).map((n: any) => ({
          id: n.uuid,
          label: n.name,
          name: n.name,
          type: 'Tag',
          properties: { label: n.name },
        }));
        const linksG = (d.lines || []).map((l: any) => ({
          id: l.uuid,
          label: l.name,
          type: 'Edge',
          properties: {},
          source: l.from,
          target: l.to,
        }));
        gv.clearAll();
        gv.addGraph({ nodes: nodesG, links: linksG });
        gv.moveCenter?.();
      }
    }, [dataVersion, sketchModel.editor]);
    return null;
  },
);

export default SketchView;
