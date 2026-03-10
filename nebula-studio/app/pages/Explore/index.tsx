// Search 页面：承载搜索与分析视图的主入口，负责：
// - 左侧操作栏（OperationSidebar）
// - 顶部工具栏（SearchToolbar）
// - 画布容器（GraphCanvas），以及 2D/3D 视图（SketchView/ThreeView）的初始化与切换
// - 右键菜单与详情展示、仅显示/隐藏选中、下载图片等通用操作
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Form, App, Drawer, Modal, Radio, InputNumber, Slider, Divider } from 'antd';
import { useParams, useHistory } from 'react-router-dom';
import { useI18n } from '@vesoft-inc/i18n';
import { useStore } from '@app/stores';
import { trackPageView } from '@app/utils/stat';
import styles from './index.module.less';
import { ISchemaEnum } from '@app/interfaces/schema';
import { makeLineSort, NODE_RADIUS, COLOR_LIST, LINE_STYLE, ARROW_STYLE } from '@app/config/sketch';
import { v4 as uuidv4 } from 'uuid';
import SchemaPanel from './components/SchemaPanel';
import CanvasToolbar from './components/CanvasToolbar';
import OperationSidebar from './components/OperationSidebar';
import HoverPanel from './components/HoverPanel';
import SearchToolbar from './components/SearchToolbar';
import GraphCanvas, { MenuState } from './components/GraphCanvas';
import SketchView, { SketchViewHandle } from './components/SketchView';
import ThreeView, { ThreeViewHandle } from './components/ThreeView';
import { getDisplayName } from './utils/display';
import { getVerticesFromGraph, findFullPath, findNonCyclicalPath, getSocietyInfo } from './utils/service';
import PathListModal from './components/PathListModal';
import ConfigModal from './components/ConfigModal';
import RecommendationModal from './components/RecommendationModal';

export type OperationType =
  | 'start'
  | 'nodeSearch'
  | 'nodeFilter'
  | 'nodeExpand'
  | 'neighborNetwork'
  | 'pathQuery'
  | 'propertyQuery'
  | 'graphAlgo'
  | 'edgePropCalc'
  | 'snapshot'
  | 'graphSpace'
  | 'listPanel';

const ExplorePage: React.FC = () => {
  const { intl } = useI18n();
  const history = useHistory();
  const { graphName } = useParams<{ graphName: string }>();
  const { sketchModel, schema } = useStore();
  const [selectedSpace, setSelectedSpace] = useState<string>(graphName || '');
  const editorRef = useRef<HTMLDivElement>(null);
  const threeRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const threeInstanceRef = useRef<any>(null);

  useEffect(() => {
    const initSpace = async () => {
      if (graphName) {
        if (graphName === 'demo') {
          schema.update({
            currentSpace: 'demo',
            tags: Array.from({ length: 20 }).map((_, i) => ({ Name: `${intl.get('common.tag')}${i + 1}` })),
            edgeTypes: ['serve', 'follow', 'manage', 'link', 'connect'],
            tagList: Array.from({ length: 20 }).map((_, i) => ({
              name: `${intl.get('common.tag')}${i + 1}`,
              fields: [],
            })),
            edgeList: ['serve', 'follow', 'manage', 'link', 'connect'].map((name) => ({ name, fields: [] })),
          });
        } else {
          await schema.updateSpaceInfo(graphName);
        }
        if (sketchModel.editor) {
          sketchModel.editor.schema.setData({ nodes: [], lines: [] });
        }
        setSelectedSpace(graphName);
        initialLoadRef.current = false;
      }
    };
    initSpace();
  }, [graphName, schema, intl]);
  // 右键菜单状态管理：控制菜单显隐、位置与目标对象（节点/边）
  const [menu, setMenu] = useState<MenuState>({
    visible: false,
    x: 0,
    y: 0,
  });
  const menuRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<'2d' | '3d' | 'overview'>('2d');
  const [propertyVisible, setPropertyVisible] = useState(false);
  const [propertyTarget, setPropertyTarget] = useState<any>(null);
  const [quality, setQuality] = useState<'normal' | 'high'>('normal');
  const [, setIsOverview] = useState<boolean>(false);
  const [dataVersion, setDataVersion] = useState<number>(0);
  const [hasData, setHasData] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [layout, setLayout] = useState<string>('circle');
  const [limitModalVisible, setLimitModalVisible] = useState<boolean>(false);
  const [dataLimit, setDataLimit] = useState<number>(1000);
  const [isCustomLimit, setIsCustomLimit] = useState<boolean>(false);
  const sketchViewRef = useRef<SketchViewHandle>(null);
  const threeViewRef = useRef<ThreeViewHandle>(null);
  const [hoverType, setHoverType] = useState<OperationType | null>(null);
  const [activeTab, setActiveTab] = useState<'vid' | 'tag' | 'subgraph'>('vid');
  const [tagGroups, setTagGroups] = useState<{ category: string[]; level1: string[]; level2: string[] }[]>([
    { category: [], level1: [], level2: [] },
  ]);
  const [filterRules, setFilterRules] = useState<{ enabled: boolean }[]>([{ enabled: true }]);
  const [form] = Form.useForm();
  const initialLoadRef = useRef(false);
  const [pathListModalVisible, setPathListModalVisible] = useState(false);
  const [pathListData, setPathListData] = useState<any>(null);
  const [nodeStyleVisible, setNodeStyleVisible] = useState(false);
  const [currentNodeStyle, setCurrentNodeStyle] = useState<{
    uuid: string;
    fill: string;
    strokeColor: string;
    width: number;
  } | null>(null);

  const [recommendationModalVisible, setRecommendationModalVisible] = useState(false);
  const [recommendationData, setRecommendationData] = useState<any[]>([]);
  const [recommendationSource, setRecommendationSource] = useState<string>('');

  const [configModalVisible, setConfigModalVisible] = useState(false);
  const [vizConfig, setVizConfig] = useState({
    nodeLabelField: 'vid',
    nodeColor: COLOR_LIST[0].fill,
    edgeType: 'normal',
    edgeArrow: true,
    edgeColor: '#999',
    edgeLabelVisible: true,
  });

  const attributes = useMemo(() => {
    const fields = new Set<string>();
    const editor = sketchModel.editor;
    if (editor) {
      const data = editor.schema.getData();
      (data.nodes || []).forEach((node: any) => {
        if (node.properties) {
          Object.keys(node.properties).forEach((key) => fields.add(key));
        }
      });
    }
    return Array.from(fields);
  }, [sketchModel.editor, dataVersion]);

  const handleConfig = useCallback(() => {
    setConfigModalVisible(true);
  }, []);

  const applyVizConfig = useCallback(
    (config: any) => {
      setVizConfig(config);
      const editor = sketchModel.editor;
      if (!editor) return;
      const data = editor.schema.getData();

      const newNodes = (data.nodes || []).map((node: any) => {
        let label = node.uuid;
        if (config.nodeLabelField !== 'vid') {
          if (node.properties && node.properties[config.nodeLabelField]) {
            label = String(node.properties[config.nodeLabelField]);
          }
        }
        return {
          ...node,
          name: label,
          label: label,
          fill: config.nodeColor,
          color: config.nodeColor,
        };
      });

      const newLines = (data.lines || []).map((line: any) => {
        const newLine = { ...line };
        if (!newLine.style) newLine.style = {};
        newLine.style.stroke = config.edgeColor;
        newLine.color = config.edgeColor;

        if (config.edgeArrow) {
          newLine.arrowStyle = ARROW_STYLE;
        } else {
          newLine.arrowStyle = null;
        }

        if (config.edgeType === 'dash') {
          newLine.style['stroke-dasharray'] = '5,5';
        } else {
          delete newLine.style['stroke-dasharray'];
        }

        // For curve, we might need to handle it in layout or specific renderer properties
        // GraphVis usually handles straight lines by default.
        // ForceGraph handles curvature via `curvature` property.
        if (config.edgeType === 'curve') {
          // newLine.type = 'bezier'; // Do not change type as it breaks VEditor
          newLine.curvature = 0.2;
        } else {
          // newLine.type = 'line'; // Do not change type as it breaks VEditor
          newLine.curvature = 0;
        }

        // Handle edge label visibility
        // GraphVis typically shows `name` as label.
        // We can try to toggle `showLabel` property if supported.
        // Otherwise, we might need to manipulate `name` but that is destructive.
        // Let's assume `showLabel` is supported or we can implement it in renderer if we had access.
        // For now, let's just set a property that GraphVis *might* use.
        // If not, we can't easily do it without renderer changes.
        // But wait, `GraphCanvas` has `config`.
        // We can't access `GraphCanvas` config easily.

        // Let's assume `showLabel` works for now as it's a common property.
        if (!config.edgeLabelVisible) {
          // If we hide it, maybe set name to empty string?
          // But we need to restore it.
          // Let's use `_originalName` pattern if needed.
          if (!newLine._originalName) newLine._originalName = newLine.name;
          newLine.name = '';
        } else {
          if (newLine._originalName) newLine.name = newLine._originalName;
        }

        return newLine;
      });

      editor.schema.setData({ nodes: newNodes, lines: newLines });
      editor.schema.format();
      editor.graph.line.update();

      if (viewMode === '3d') {
        threeViewRef.current?.applyOverview(layout);
      } else {
        sketchViewRef.current?.applyOverview(layout);
      }
    },
    [sketchModel.editor, layout, viewMode],
  );

  const handleShowPath = useCallback(
    (pathData: any) => {
      if (viewMode === '3d') {
        threeViewRef.current?.highlightPath(pathData);
      } else {
        sketchViewRef.current?.highlightPath(pathData);
      }
    },
    [viewMode],
  );

  // 下拉多选的“全选”选项生成器
  const buildAllOptions = (opts: { value: string; label: string }[]) => [{ value: '__ALL__', label: '全选' }, ...opts];
  // 处理多选选择结果，支持“全选”语义，并兼容 antd v5 与旧版 API
  const handleMultiSelectChange = (
    path: (string | number)[],
    allOpts: { value: string; label: string }[],
    values: string[],
  ) => {
    let v = values || [];
    if (v.includes('__ALL__')) {
      v = allOpts.map((o) => o.value);
    }
    if ((form as any).setFieldValue) {
      (form as any).setFieldValue(path, v);
    } else {
      const current = form.getFieldsValue(true);
      const assignDeep = (obj: any, p: (string | number)[], val: any) => {
        let cur = obj;
        for (let i = 0; i < p.length - 1; i++) {
          const key = p[i];
          if (cur[key] == null) cur[key] = typeof p[i + 1] === 'number' ? [] : {};
          cur = cur[key];
        }
        cur[p[p.length - 1]] = val;
      };
      assignDeep(current, path, v);
      form.setFieldsValue(current);
    }
  };
  const removeTagGroup = (idx: number) => {
    setTagGroups((prev) => prev.filter((_, i) => i !== idx));
    const groups = form.getFieldValue(['tag', 'groups']) || [];
    const nextGroups = (Array.isArray(groups) ? groups : []).filter((_: any, i: number) => i !== idx);
    form.setFieldsValue({ tag: { groups: nextGroups } });
  };

  // 页面埋点：记录进入搜索页
  useEffect(() => {
    trackPageView('/explore');
  }, []);

  // 页面卸载：清理编辑器与 3D 资源
  useEffect(() => {
    return () => {
      sketchModel.destroy();
      destroy3D();
    };
  }, []);

  // 文档级点击与右键事件：用于点击空白区域关闭菜单
  useEffect(() => {
    if (!menu.visible) return;
    const onDocClick = (e: MouseEvent) => {
      const el = menuRef.current;
      if (!el || !el.contains(e.target as Node)) {
        setMenu({ visible: false, x: 0, y: 0 });
      }
    };
    const onDocCtx = (e: MouseEvent) => {
      const el = menuRef.current;
      if (!el || !el.contains(e.target as Node)) {
        setMenu({ visible: false, x: 0, y: 0 });
      }
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('contextmenu', onDocCtx);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('contextmenu', onDocCtx);
    };
  }, [menu.visible]);

  // 悬浮面板状态：关闭时重置表单与标签选择状态
  useEffect(() => {
    if (!hoverType) {
      setTagGroups([{ category: [], level1: [], level2: [] }]);
      setActiveTab('vid');
    }
  }, [hoverType]);

  const { message } = App.useApp();

  // 空数据占位：无数据时注入一个中型示例图，包含孤立点、聚合点、共享边及层次结构等多种拓扑情况
  const loadFakeGraph = useCallback(async () => {
    const editor = sketchModel.editor;
    if (!editor) return;
    const count = 20;
    const nodes = Array.from({ length: count }).map((_, i) => {
      const uuid = uuidv4();
      return {
        uuid,
        type: ISchemaEnum.Tag,
        name: `${intl.get('common.tag')}${i + 1}`,
        x: 120 + (i % 5) * 200 + Math.random() * 50,
        y: 120 + Math.floor(i / 5) * 150 + Math.random() * 50,
        width: NODE_RADIUS * 2,
        height: NODE_RADIUS * 2,
        fill: COLOR_LIST[0].fill,
        strokeColor: COLOR_LIST[0].strokeColor,
        properties: [],
        invalid: false,
      };
    });

    const lines: any[] = [];

    // 1. 中心辐射结构 (Star Topology): 节点 4 作为中心，连接到 5-10
    const centerNode = nodes[4];
    for (let i = 5; i <= 10; i++) {
      lines.push({
        uuid: uuidv4(),
        type: ISchemaEnum.Edge,
        from: centerNode.uuid,
        to: nodes[i].uuid,
        name: `serve`,
        style: LINE_STYLE,
        arrowStyle: ARROW_STYLE,
        properties: [],
        invalid: false,
      });
    }

    // 2. 层次结构与共享边 (DAG Topology): 节点 11-15 之间建立无环连接
    // 11 -> 12 -> 13
    // 11 -> 14, 12 -> 14 (共享同一个目标节点 14)
    // 14 -> 15
    const g = nodes.slice(11, 16);
    const commonLines = [
      { from: g[0], to: g[1], name: 'follow' },
      { from: g[1], to: g[2], name: 'follow' },
      { from: g[0], to: g[3], name: 'manage' },
      { from: g[1], to: g[3], name: 'manage' },
      { from: g[3], to: g[4], name: 'link' },
    ];

    commonLines.forEach((l) => {
      lines.push({
        uuid: uuidv4(),
        type: ISchemaEnum.Edge,
        from: l.from.uuid,
        to: l.to.uuid,
        name: l.name,
        style: LINE_STYLE,
        arrowStyle: ARROW_STYLE,
        properties: [],
        invalid: false,
      });
    });

    // 3. 链式结构: 节点 16-19 简单串联
    for (let i = 16; i < 19; i++) {
      lines.push({
        uuid: uuidv4(),
        type: ISchemaEnum.Edge,
        from: nodes[i].uuid,
        to: nodes[i + 1].uuid,
        name: 'connect',
        style: LINE_STYLE,
        arrowStyle: ARROW_STYLE,
        properties: [],
        invalid: false,
      });
    }

    // 注：节点 0, 1, 2, 3 保持孤立状态 (没有连线)

    makeLineSort(lines as any);
    await editor.schema.setData({ nodes, lines });
    editor.schema.format();
    editor.graph.line.update();
    editor.controller.autoFit();
    setDataVersion((v) => v + 1);
  }, [sketchModel.editor]);

  const fetchGraphData = useCallback(
    async (graphName: string, limit = 1000) => {
      setLoading(true);
      try {
        const res = await getVerticesFromGraph({
          graphName,
          limit,
          searchStatus: 0,
        });

        if (res.code === 200 && res.data?.data) {
          const { vertices = [], edges = [] } = res.data.data;
          const editor = sketchModel.editor;
          if (!editor) return;

          const nodes = vertices.map((v: any, i: number) => ({
            uuid: v.vid,
            type: ISchemaEnum.Tag,
            name: v.properties?.name || v.vid,
            x: 100 + (i % 10) * 150 + Math.random() * 50,
            y: 100 + Math.floor(i / 10) * 150 + Math.random() * 50,
            width: NODE_RADIUS * 2,
            height: NODE_RADIUS * 2,
            fill: COLOR_LIST[0].fill,
            strokeColor: COLOR_LIST[0].strokeColor,
            properties: v.properties,
            invalid: false,
          }));

          const lines = edges.map((e: any) => ({
            uuid: uuidv4(),
            type: ISchemaEnum.Edge,
            from: e.src,
            to: e.dst,
            name: e.type,
            style: LINE_STYLE,
            arrowStyle: ARROW_STYLE,
            properties: e.properties,
            invalid: false,
          }));

          makeLineSort(lines);
          await editor.schema.setData({ nodes, lines });
          editor.schema.format();
          editor.graph.line.update();
          editor.controller.autoFit();
          setDataVersion((v) => v + 1);
          setHasData(nodes.length > 0 || lines.length > 0);
        }
      } catch (error) {
        console.error('Fetch graph data failed:', error);
        message.error(intl.get('common.requestError'));
      } finally {
        setLoading(false);
      }
    },
    [sketchModel.editor, intl],
  );

  useEffect(() => {
    const checkInit = async () => {
      if (selectedSpace && selectedSpace !== 'demo' && sketchModel.editor && !initialLoadRef.current) {
        initialLoadRef.current = true;
        setLimitModalVisible(true);
      }
    };
    checkInit();
  }, [selectedSpace, sketchModel.editor]);

  useEffect(() => {
    const editor = sketchModel.editor;
    if (editor) {
      const data = editor.schema.getData();
      setHasData(data.nodes.length > 0 || data.lines.length > 0);
    } else {
      setHasData(false);
    }
  }, [dataVersion, sketchModel.editor]);

  // 操作保存：以 nodeSearch 为例，将 VID 文本转换为节点并生成简单连线
  const onSaveOperation = useCallback(
    async (type: OperationType, values: Record<string, any>) => {
      const editor = sketchModel.editor;
      if (!editor) return;
      if (type === 'nodeSearch') {
        const text: string = values?.vid?.list || '';
        const vids = text
          .split(/\r?\n|,|\s+/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (vids.length) {
          const nodes = vids.map((name, i) => {
            const uuid = uuidv4();
            return {
              uuid,
              type: ISchemaEnum.Tag,
              name,
              x: 120 + (i % 6) * 160,
              y: 120 + Math.floor(i / 6) * 140,
              width: NODE_RADIUS * 2,
              height: NODE_RADIUS * 2,
              fill: COLOR_LIST[0].fill,
              strokeColor: COLOR_LIST[0].strokeColor,
              properties: [],
              invalid: false,
            };
          });
          const lines = nodes.slice(1).map((n, i) => ({
            uuid: uuidv4(),
            type: ISchemaEnum.Edge,
            from: nodes[i].uuid,
            to: n.uuid,
            name: `${intl.get('common.edge')}${i + 1}`,
            style: LINE_STYLE,
            arrowStyle: ARROW_STYLE,
            properties: [],
            invalid: false,
          }));
          makeLineSort(lines as any);
          await editor.schema.setData({ nodes, lines });
          editor.schema.format();
          editor.graph.line.update();
          editor.controller.autoFit();
          setDataVersion((v) => v + 1);
          message.success(intl.get('common.success'));
          return;
        }
      } else if (type === 'nodeExpand') {
        const { expand } = values;
        const expandModel = expand.model;
        let societyDTO: any = {};

        // 映射参数到 DTO
        if (expandModel === 'collision') {
          // 碰撞分析模型 type=2
          societyDTO = {
            type: 2,
            radio: 1,
            fx: 0,
            skipSwitch: 0,
            skipDegree: 0,
            capacity: expand.maxCompute || 10000000,
            limit: expand.maxDisplay || 10,
            topDegree: '',
            maxDegree: 10000,
            alpha: 100,
            top: 10,
            leachValue: 0.6,
            direction: '',
            labels: [], // 这里需要根据边类型选择来填充，目前 expand.edgeType 可能是 undefined 或 array
            properties: [],
            source: expand.vids || [],
            stepsList: Array.from({ length: expand.depth || 1 }).map(() => ({
              direction: 'BOTH',
              lineCheck: [],
              checkAll: true,
              isIndeterminate: true,
              labels: [], // 需要填充
              maxDegree: 10000,
              top: 100,
              radio: '1',
              sample: 100,
            })),
          };
        } else if (expandModel === 'expansion') {
          // 扩线分析模型 type=1
          societyDTO = {
            type: 1,
            radio: 1,
            fx: 0,
            skipSwitch: 0,
            skipDegree: 0,
            capacity: expand.maxVisit || 10000000,
            limit: 10,
            topDegree: '',
            maxDegree: 10000,
            alpha: expand.probability || 100,
            top: 10,
            leachValue: expand.filterRatio || 0.03,
            direction: '',
            labels: [],
            properties: [],
            source: expand.vids || [],
            stepsList: Array.from({ length: expand.depth || 1 }).map(() => ({
              direction: 'BOTH',
              lineCheck: [],
              checkAll: true,
              isIndeterminate: true,
              labels: [],
              maxDegree: 10000,
              top: 100,
              radio: '1',
              sample: 100,
            })),
          };
        } else if (expandModel === 'recommendation') {
          // 亲密度分析模型 type=3
          societyDTO = {
            type: 3,
            radio: 1,
            fx: 0,
            skipSwitch: 0,
            skipDegree: 0,
            capacity: expand.maxCompute || 10000000,
            limit: expand.maxDisplay || 10,
            topDegree: '',
            maxDegree: expand.maxAdjacency || 10000,
            alpha: 100,
            top: 10,
            leachValue: expand.filterRatio || 0.03,
            direction: expand.direction === 'all' ? 'BOTH' : expand.direction?.toUpperCase() || 'BOTH',
            labels: expand.edgeType ? (Array.isArray(expand.edgeType) ? expand.edgeType : [expand.edgeType]) : [],
            properties: [],
            source: expand.vids || [],
            stepsList: [
              {
                direction: expand.direction === 'all' ? 'BOTH' : expand.direction?.toUpperCase() || 'BOTH',
                labels: expand.edgeType ? (Array.isArray(expand.edgeType) ? expand.edgeType : [expand.edgeType]) : [],
                maxDegree: null,
                sample: null,
                top: null,
              },
            ],
            propertiesValue: 'PhoneNumber', // 示例值，可能需要从 UI 获取
          };
        }

        try {
          const res = await getSocietyInfo(selectedSpace, {
            ...societyDTO,
            graphName: selectedSpace,
          });

          if (res.code === 200 && res.data?.data) {
            const { vertices = [], edges = [] } = res.data.data;
            const editor = sketchModel.editor;
            if (editor) {
              // 1. Get current data
              const currentData = editor.schema.getData();

              // 4. Merge data
              // We need to merge existing nodes that were NOT in the result (to keep context)
              // plus the nodes from result (some might be existing, some new)

              const mergedNodes = [...currentData.nodes];
              const mergedNodesIds = new Set(mergedNodes.map((n: any) => n.uuid));

              vertices.forEach((v: any) => {
                if (!mergedNodesIds.has(v.vid)) {
                  mergedNodes.push({
                    uuid: v.vid,
                    type: ISchemaEnum.Tag,
                    name: v.vid,
                    x: 100 + Math.random() * 100,
                    y: 100 + Math.random() * 100,
                    width: NODE_RADIUS * 2,
                    height: NODE_RADIUS * 2,
                    // Use COLOR_LIST[1] for new nodes to distinguish
                    fill: COLOR_LIST[1].fill,
                    strokeColor: COLOR_LIST[1].strokeColor,
                    properties: v.properties,
                    invalid: false,
                  });
                  mergedNodesIds.add(v.vid);
                } else {
                  // Existing node found in result: update its color
                  const node = mergedNodes.find((n) => n.uuid === v.vid);
                  if (node) {
                    node.fill = COLOR_LIST[1].fill;
                    node.strokeColor = COLOR_LIST[1].strokeColor;
                  }
                }
              });

              // Same for edges
              const mergedLines = [...currentData.lines];
              const existingEdgeKeys = new Set(mergedLines.map((l: any) => `${l.from}-${l.to}-${l.name}`));

              edges.forEach((e: any) => {
                const key = `${e.src}-${e.dst}-${e.type}`;
                if (!existingEdgeKeys.has(key)) {
                  mergedLines.push({
                    uuid: uuidv4(),
                    type: ISchemaEnum.Edge,
                    from: e.src,
                    to: e.dst,
                    name: e.type,
                    style: LINE_STYLE,
                    arrowStyle: ARROW_STYLE,
                    properties: e.properties,
                    invalid: false,
                  });
                  existingEdgeKeys.add(key);
                }
              });

              makeLineSort(mergedLines);
              await editor.schema.setData({ nodes: mergedNodes, lines: mergedLines });
              editor.schema.format();
              editor.graph.line.update();
              editor.controller.autoFit();
              setDataVersion((v) => v + 1);
              setHasData(mergedNodes.length > 0 || mergedLines.length > 0);
              setHoverType(null);

              if (expandModel === 'recommendation') {
                // For recommendation model, show the result in a table
                setRecommendationData(vertices);
                // Assuming single source for now as per typical usage, or list them
                const sources = expand.vids || [];
                setRecommendationSource(sources.join(', '));
                setRecommendationModalVisible(true);
              }

              message.success(intl.get('common.success'));
              return;
            }
          }
        } catch (error) {
          console.error('Node expand failed:', error);
          message.error('拓展失败');
        }
      } else if (type === 'pathQuery') {
        const pathValues = values.path;
        if (pathValues.type === 'full') {
          try {
            const res = await findFullPath(selectedSpace, {
              capacity: pathValues.maxCompute || 10000000,
              direction: pathValues.direction === 'all' ? 'BOTH' : pathValues.direction?.toUpperCase() || 'BOTH',
              labels: pathValues.edges || [],
              limit: pathValues.maxDisplay || 10,
              maxDegree: pathValues.maxAdjacent || 0,
              maxDepth: pathValues.steps || 1,
              properties: [],
              skipDegree: pathValues.vertexDiscard ? 1 : 0,
              sources: pathValues.source,
              targets: pathValues.target,
            });

            if (res.code === 200 && res.data) {
              setPathListData(res.data);
              setPathListModalVisible(true);
              setHoverType(null);
              return;
            }
          } catch (error) {
            console.error('Find full path failed:', error);
          }
        } else {
          // 非循环路径
          try {
            const res = await findNonCyclicalPath(selectedSpace, {
              capacity: pathValues.maxCompute || 10000000,
              direction: pathValues.direction === 'all' ? 'BOTH' : pathValues.direction?.toUpperCase() || 'BOTH',
              labels: pathValues.edges ? [pathValues.edges] : [], // 单选，包装成数组
              limit: pathValues.maxDisplay || 10,
              maxDegree: pathValues.maxAdjacent || 0,
              maxDepth: pathValues.steps || 1,
              sources: pathValues.source,
            });

            if (res.code === 200 && res.data?.data) {
              const { vertices = [], edges = [] } = res.data.data;
              const editor = sketchModel.editor;
              if (editor) {
                const nodes = vertices.map((v: any, i: number) => ({
                  uuid: v.vid,
                  type: ISchemaEnum.Tag,
                  name: v.vid,
                  x: 100 + (i % 10) * 150 + Math.random() * 50,
                  y: 100 + Math.floor(i / 10) * 150 + Math.random() * 50,
                  width: NODE_RADIUS * 2,
                  height: NODE_RADIUS * 2,
                  fill: COLOR_LIST[0].fill,
                  strokeColor: COLOR_LIST[0].strokeColor,
                  properties: v.properties,
                  invalid: false,
                }));

                const lines = edges.map((e: any) => ({
                  uuid: uuidv4(),
                  type: ISchemaEnum.Edge,
                  from: e.src,
                  to: e.dst,
                  name: e.type,
                  style: LINE_STYLE,
                  arrowStyle: ARROW_STYLE,
                  properties: e.properties,
                  invalid: false,
                }));

                makeLineSort(lines);
                await editor.schema.setData({ nodes, lines });
                editor.schema.format();
                editor.graph.line.update();
                editor.controller.autoFit();
                setDataVersion((v) => v + 1);
                setHasData(nodes.length > 0 || lines.length > 0);
                setHoverType(null);
                message.success(intl.get('common.success'));
                return;
              }
            }
          } catch (error) {
            console.error('Find non cyclical path failed:', error);
          }
        }
      }
      message.success(intl.get('common.success'));
    },
    [viewMode, selectedSpace, intl],
  );

  const operations = useMemo(
    () => [
      { key: 'nodeSearch', label: intl.get('search.nodeSearch'), icon: 'icon-nav-query2' },
      { key: 'nodeFilter', label: intl.get('search.nodeFilter'), icon: 'icon-nav-filter' },
      { key: 'nodeExpand', label: intl.get('search.nodeExpand'), icon: 'icon-nav-expand' },
      { key: 'neighborNetwork', label: intl.get('search.neighborNetwork'), icon: 'icon-nav-commonNeighbor' },
      { key: 'pathQuery', label: intl.get('search.pathQuery'), icon: 'icon-nav-findPath' },
      { key: 'propertyQuery', label: intl.get('search.propertyQuery'), icon: 'icon-nav-propertyView' },
      { key: 'graphAlgo', label: intl.get('search.graphAlgo'), icon: 'icon-nav-graphCalculation' },
      { key: 'graphSpace', label: intl.get('common.currentSpace'), icon: 'icon-nav-graphSpace' },
      // { key: 'edgePropCalc', label: 'Edge Property', icon: 'icon-nav-propertyCalculation' },
      // { key: 'snapshot', label: 'Snapshot', icon: 'icon-snapshot-history' },
    ],
    [intl],
  );

  const handleZoomIn = () => {
    if (viewMode === '3d') {
      threeViewRef.current?.zoomIn();
    } else {
      sketchViewRef.current?.zoomIn();
    }
  };

  const handleZoomOut = () => {
    if (viewMode === '3d') {
      threeViewRef.current?.zoomOut();
    } else {
      sketchViewRef.current?.zoomOut();
    }
  };

  const handleFitView = () => {
    if (viewMode === '3d') {
      threeViewRef.current?.fitView();
    } else {
      sketchModel.editor?.controller?.autoFit();
    }
  };

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  // 析构 3D 实例，避免资源泄露
  const destroy3D = useCallback(() => {
    const inst = threeInstanceRef.current;
    if (inst && inst._destructor) {
      inst._destructor();
      threeInstanceRef.current = null;
    }
  }, []);

  // 视图切换：2D/3D 模式切换并做必要的初始化与自适应
  const onViewChange = useCallback(
    (val: string | number) => {
      const v = (val as string).toLowerCase() as '2d' | '3d';
      setViewMode(v);
      setIsOverview(() => false);
      if (v === '3d') {
        destroy3D();
        sketchViewRef.current?.applyNormal();
        threeViewRef.current?.applyNormal();
        message.success(intl.get('search.view3d'));
      } else {
        destroy3D();
        setLayout('circle');
        sketchViewRef.current?.applyNormal();
        threeViewRef.current?.applyNormal();
        sketchModel.editor?.controller?.autoFit();
        message.success(intl.get('search.view2d'));
      }
    },
    [intl, destroy3D],
  );

  // 概览切换：按当前模式应用对应概览布局或恢复普通布局
  const onOverview = useCallback(
    (params?: { maxNodes: number; maxEdges: number }) => {
      setIsOverview((prev) => {
        // If params are provided, we are applying/updating the overview
        const next = params ? true : !prev;

        if (viewMode === '3d') {
          if (next) {
            threeViewRef.current?.applyOverview(layout as any, params);
          } else {
            threeViewRef.current?.applyNormal();
          }
        } else {
          if (next) {
            sketchViewRef.current?.applyOverview(layout as any, params);
          } else {
            sketchViewRef.current?.applyNormal();
          }
        }
        return next;
      });
    },
    [viewMode, layout],
  );

  const [selectionStatus, setSelectionStatus] = useState({
    hasSelection: false,
    hasMultiSelection: false,
    selectedNodes: 0,
    selectedEdges: 0,
    canUndo: false,
    canRedo: false,
    isClustered: false,
  });

  const handleSelectionChange = useCallback(() => {
    if (viewMode === '3d' && threeViewRef.current) {
      const status = threeViewRef.current.getSelectionStatus();
      setSelectionStatus((prev) => ({
        ...prev,
        hasSelection: status.hasSelection,
        selectedNodes: status.selectedNodes,
        selectedEdges: status.selectedEdges,
      }));
    } else if (sketchViewRef.current) {
      setSelectionStatus(sketchViewRef.current.getSelectionStatus());
    }
  }, [viewMode]);

  const handleSetNodeSizeByWeight = useCallback(() => {
    sketchViewRef.current?.setNodeSizeByWeight();
  }, []);
  const handleResetNodeSize = useCallback(() => {
    sketchViewRef.current?.resetNodeSize();
  }, []);
  const handleEdgeClustering = useCallback(() => sketchViewRef.current?.clusterEdges(), []);
  const handleCancelEdgeClustering = useCallback(() => sketchViewRef.current?.cancelClusterEdges(), []);
  const handleIsolatedVertex = useCallback(() => sketchViewRef.current?.highlightIsolated(), []);
  const handleHangEdge = useCallback(() => sketchViewRef.current?.highlightHangEdges(), []);
  const handleCycleDetection = useCallback(() => sketchViewRef.current?.highlightCycles(), []);
  const handleNStepDetection = useCallback((params: any) => sketchViewRef.current?.nStepDetection(params), []);
  const handleEdgeClusteringSelected = useCallback(() => sketchViewRef.current?.clusterEdgesSelected(), []);
  const handleCancelEdgeClusteringSelected = useCallback(() => sketchViewRef.current?.cancelClusterEdgesSelected(), []);
  const handleHideSelected = useCallback(() => {
    if (viewMode === '3d') {
      // ThreeView currently doesn't have hideSelected, but we can add it later if needed
    } else {
      sketchViewRef.current?.hideSelected();
    }
  }, [viewMode]);
  const handleHideOthers = useCallback(() => {
    if (viewMode === '3d') {
      threeViewRef.current?.hideOthers();
    } else {
      sketchViewRef.current?.hideOthers();
    }
  }, [viewMode]);
  const handleUndo = useCallback(() => sketchViewRef.current?.undo(), []);
  const handleRedo = useCallback(() => sketchViewRef.current?.redo(), []);
  const handleSearch = useCallback((val: string) => sketchViewRef.current?.search(val), []);
  const handleSnapshot = useCallback(
    (name: string, remark: string) => sketchViewRef.current?.snapshot(name, remark),
    [],
  );
  const handleExport = useCallback((type: 'csv' | 'png') => sketchViewRef.current?.exportData(type), []);

  const handleReheat = useCallback(() => {
    if (viewMode === '3d') {
      threeViewRef.current?.reheat();
    }
  }, [viewMode]);

  const handleGetThumbnail = useCallback(async () => {
    if (viewMode === '2d' && sketchViewRef.current) {
      return sketchViewRef.current.getThumbnail();
    }
    return Promise.resolve('');
  }, [viewMode]);

  if (!selectedSpace) {
    return null;
  }

  return (
    <div className={styles.searchPage}>
      <OperationSidebar
        operations={operations}
        onClick={(t) => {
          if (t === 'graphSpace') {
            history.push('/search');
            return;
          }
          setHoverType(t);
        }}
        disabled={!hasData || viewMode === '3d'}
      />

      {hoverType && (
        <HoverPanel
          hoverType={hoverType}
          currentLabel={operations.find((i) => i.key === hoverType)?.label || ''}
          form={form}
          intl={intl}
          onSave={(t, values) => onSaveOperation(t, values)}
          onCancel={() => {
            try {
              form.resetFields();
            } catch (e) {
              // ignore
            }
            setHoverType(null);
            setTagGroups([{ category: [], level1: [], level2: [] }]);
            setActiveTab('vid');
          }}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          tagGroups={tagGroups}
          setTagGroups={setTagGroups}
          buildAllOptions={buildAllOptions}
          handleMultiSelectChange={handleMultiSelectChange}
          removeTagGroup={removeTagGroup}
          sketchModel={sketchModel}
          filterRules={filterRules}
          setFilterRules={setFilterRules}
          selectionStatus={selectionStatus}
          graphName={selectedSpace}
        />
      )}

      <div className={styles.rightColumn}>
        <SearchToolbar
          intl={intl}
          viewMode={viewMode}
          layout={layout}
          onViewChange={onViewChange}
          onOverview={onOverview}
          onReheat={handleReheat}
          onLayoutChange={(val) => {
            setLayout(val);
            if (viewMode === '3d') {
              threeViewRef.current?.applyOverview(val);
            } else {
              sketchViewRef.current?.applyOverview(val);
            }
          }}
          disabled={!hasData}
          onSetNodeSizeByWeight={handleSetNodeSizeByWeight}
          onResetNodeSize={handleResetNodeSize}
          onEdgeClustering={handleEdgeClustering}
          onCancelEdgeClustering={handleCancelEdgeClustering}
          onIsolatedVertex={handleIsolatedVertex}
          onHangEdge={handleHangEdge}
          onCycleDetection={handleCycleDetection}
          onNStepDetection={handleNStepDetection}
          onEdgeClusteringSelected={handleEdgeClusteringSelected}
          onCancelEdgeClusteringSelected={handleCancelEdgeClusteringSelected}
          onHideSelected={handleHideSelected}
          onHideOthers={handleHideOthers}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onSearch={handleSearch}
          onSnapshot={handleSnapshot}
          onExport={handleExport}
          quality={quality}
          onQualityChange={setQuality}
          hasSelection={selectionStatus.hasSelection}
          hasMultiSelection={selectionStatus.hasMultiSelection}
          canUndo={selectionStatus.canUndo}
          canRedo={selectionStatus.canRedo}
        />

        <GraphCanvas
          loading={loading}
          viewMode={viewMode}
          hasData={hasData}
          onQuickStart={loadFakeGraph}
          selectionStatus={selectionStatus}
          editorRef={editorRef}
          overlayRef={overlayRef}
          threeRef={threeRef}
          menu={menu}
          menuRef={menuRef}
          onExpand={() => {
            setHoverType('nodeExpand');
            setMenu({ visible: false, x: 0, y: 0 });
          }}
          onCommonNeighbor={() => {
            setHoverType('neighborNetwork');
            setMenu({ visible: false, x: 0, y: 0 });
          }}
          onFindPath={() => {
            setHoverType('pathQuery');
            setMenu({ visible: false, x: 0, y: 0 });
          }}
          onNodeStyle={() => {
            const t = menu.target;
            if (t?.type !== 'node') return;
            const editor = sketchModel.editor;
            if (!editor) return;
            const data = editor.schema.getData();
            const targetId = t.data.uuid || t.data.id;
            const node = (data.nodes || []).find((n: any) => n.uuid === targetId);
            if (node) {
              setCurrentNodeStyle({
                uuid: node.uuid,
                fill: (node.fill as string) || COLOR_LIST[0].fill,
                strokeColor: (node.strokeColor as string) || COLOR_LIST[0].strokeColor,
                width: (node.width as number) || NODE_RADIUS * 2,
              });
              setNodeStyleVisible(true);
            }
            setMenu({ visible: false, x: 0, y: 0 });
          }}
          onViewProperty={() => {
            const t = menu.target;
            setPropertyTarget(t);
            setPropertyVisible(true);
            setMenu({ visible: false, x: 0, y: 0 });
          }}
          onInvertSelection={() => {
            const t = menu.target;
            sketchViewRef.current?.invertSelection(t);
            setMenu({ visible: false, x: 0, y: 0 });
          }}
        />
        <SketchView
          ref={sketchViewRef}
          editorRef={editorRef}
          overlayRef={overlayRef}
          sketchModel={sketchModel}
          onContextMenu={(x, y, target) => setMenu({ visible: true, x, y, target })}
          dataVersion={dataVersion}
          onSelectionChange={handleSelectionChange}
        />
        <ThreeView
          ref={threeViewRef}
          threeRef={threeRef}
          sketchModel={sketchModel}
          viewMode={viewMode}
          quality={quality}
          dataVersion={dataVersion}
          onReady={(inst) => {
            threeInstanceRef.current = inst;
          }}
          onNodeRightClick={(node, ev) => {
            const rect2 = threeRef.current!.getBoundingClientRect();
            setMenu({
              visible: true,
              x: (ev as any).clientX - rect2.left,
              y: (ev as any).clientY - rect2.top,
              target: { type: 'node', data: node },
            });
          }}
        />

        <CanvasToolbar
          layout={layout}
          viewMode={viewMode}
          disabled={!hasData}
          onLayoutChange={(val) => {
            setLayout(val);
            if (viewMode === '3d') {
              threeViewRef.current?.applyOverview(val);
            } else {
              sketchViewRef.current?.applyOverview(val);
            }
          }}
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onFitView={handleFitView}
          onFullscreen={handleFullscreen}
          onGetThumbnail={handleGetThumbnail}
          onConfig={handleConfig}
        />

        <ConfigModal
          visible={configModalVisible}
          onCancel={() => setConfigModalVisible(false)}
          onApply={applyVizConfig}
          initialValues={vizConfig}
          attributes={attributes}
        />

        <RecommendationModal
          visible={recommendationModalVisible}
          onCancel={() => setRecommendationModalVisible(false)}
          data={recommendationData}
          sourceNode={recommendationSource}
        />

        <SchemaPanel
          data={sketchModel.editor?.schema?.getData?.() || ({ nodes: [], lines: [] } as any)}
          onTagClick={(tag) => {
            if (viewMode === '3d') {
              threeViewRef.current?.selectByTag(tag);
            } else {
              sketchViewRef.current?.selectByTag(tag);
            }
          }}
          onEdgeClick={(type) => {
            if (viewMode === '3d') {
              threeViewRef.current?.selectByEdgeType(type);
            } else {
              sketchViewRef.current?.selectByEdgeType(type);
            }
          }}
          graphName={selectedSpace}
        />
      </div>
      <Drawer
        title={intl.get('common.property')}
        placement="right"
        onClose={() => setPropertyVisible(false)}
        open={propertyVisible}
        width={360}
        mask={false}
        className={styles.propertyDrawer}
      >
        <div className={styles.propertyContent}>
          {propertyTarget ? (
            <>
              <div className={styles.propertyHeader}>
                <span className={styles.typeTag}>{propertyTarget.type === 'node' ? 'TAG' : 'EDGE'}</span>
                <span className={styles.displayName}>{getDisplayName(propertyTarget.data)}</span>
              </div>
              <div className={styles.propertySection}>
                <div className={styles.sectionTitle}>属性详情</div>
                <div className={styles.propertyList}>
                  {Object.entries(propertyTarget.data?.properties || {}).length > 0 ? (
                    Object.entries(propertyTarget.data?.properties || {}).map(([key, value]) => (
                      <div key={key} className={styles.propertyItem}>
                        <div className={styles.propKey}>{key}</div>
                        <div className={styles.propValue}>{String(value)}</div>
                      </div>
                    ))
                  ) : (
                    <div className={styles.emptyProperty}>暂无属性数据</div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className={styles.propertySection}>
              <div className={styles.sectionTitle}>图谱统计</div>
              <div className={styles.propertyList}>
                <div className={styles.propertyItem}>
                  <div className={styles.propKey}>节点数量</div>
                  <div className={styles.propValue}>{sketchModel.editor?.schema?.getData()?.nodes?.length || 0}</div>
                </div>
                <div className={styles.propertyItem}>
                  <div className={styles.propKey}>边数量</div>
                  <div className={styles.propValue}>{sketchModel.editor?.schema?.getData()?.lines?.length || 0}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </Drawer>
      <Modal
        title={intl.get('common.nodeStyle') || '节点样式'}
        open={nodeStyleVisible}
        onCancel={() => setNodeStyleVisible(false)}
        footer={null}
        width={360}
      >
        {currentNodeStyle && (
          <div style={{ padding: '8px 0' }}>
            <div className={styles.blockTitle} style={{ marginBottom: 12 }}>
              颜色
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
              {COLOR_LIST.map((c, i) => (
                <div
                  key={i}
                  style={{
                    width: 32,
                    height: 32,
                    backgroundColor: c.fill,
                    border: `2px solid ${c.strokeColor}`,
                    borderRadius: '50%',
                    cursor: 'pointer',
                    transform: currentNodeStyle.fill === c.fill ? 'scale(1.1)' : 'scale(1)',
                    boxShadow: currentNodeStyle.fill === c.fill ? `0 0 0 2px ${c.strokeColor}` : 'none',
                    transition: 'all 0.2s',
                  }}
                  onClick={async () => {
                    const editor = sketchModel.editor;
                    if (!editor) return;
                    const data = editor.schema.getData();
                    const nodes = (data.nodes || []).map((n: any) => {
                      if (n.uuid === currentNodeStyle.uuid) {
                        return { ...n, fill: c.fill, strokeColor: c.strokeColor };
                      }
                      return n;
                    });
                    const lines = (data.lines || []).map((l: any) => ({
                      ...l,
                      from: l.from?.uuid || l.from?.id || l.from,
                      to: l.to?.uuid || l.to?.id || l.to,
                    }));
                    await editor.schema.setData({ nodes, lines });
                    setCurrentNodeStyle((prev) =>
                      prev ? { ...prev, fill: c.fill, strokeColor: c.strokeColor } : null,
                    );
                    setDataVersion((v) => v + 1);
                  }}
                />
              ))}
            </div>

            <Divider style={{ margin: '12px 0 24px' }} />

            <div className={styles.blockTitle} style={{ marginBottom: 4 }}>
              大小 ({Math.round(currentNodeStyle.width / 2)})
            </div>
            <Slider
              min={10}
              max={100}
              value={currentNodeStyle.width / 2}
              onChange={async (val) => {
                const editor = sketchModel.editor;
                if (!editor) return;
                const newWidth = val * 2;
                const data = editor.schema.getData();
                const nodes = (data.nodes || []).map((n: any) => {
                  if (n.uuid === currentNodeStyle.uuid) {
                    return { ...n, width: newWidth, height: newWidth };
                  }
                  return n;
                });
                const lines = (data.lines || []).map((l: any) => ({
                  ...l,
                  from: l.from?.uuid || l.from?.id || l.from,
                  to: l.to?.uuid || l.to?.id || l.to,
                }));
                await editor.schema.setData({ nodes, lines });
                setCurrentNodeStyle((prev) => (prev ? { ...prev, width: newWidth } : null));
                setDataVersion((v) => v + 1);
              }}
            />
          </div>
        )}
      </Modal>
      <PathListModal
        visible={pathListModalVisible}
        data={pathListData}
        onCancel={() => setPathListModalVisible(false)}
        onShowPath={handleShowPath}
      />
      <Modal
        title="选择显示数据量"
        open={limitModalVisible}
        onOk={() => {
          setLimitModalVisible(false);
          fetchGraphData(selectedSpace, dataLimit);
        }}
        onCancel={() => setLimitModalVisible(false)}
        okText="确定"
        cancelText="取消"
        width={480}
      >
        <div className={styles.limitModalDesc}>请选择需要加载的数据量，数据量越大加载时间越长。</div>
        <Radio.Group
          onChange={(e) => {
            if (e.target.value === 'custom') {
              setIsCustomLimit(true);
              // Do not reset dataLimit immediately when selecting custom
            } else {
              setIsCustomLimit(false);
              setDataLimit(e.target.value);
            }
          }}
          value={isCustomLimit ? 'custom' : dataLimit}
          className={styles.limitRadioGroup}
        >
          <Radio.Button value={100}>100条</Radio.Button>
          <Radio.Button value={500}>500条</Radio.Button>
          <Radio.Button value={1000}>1000条</Radio.Button>
          <Radio.Button value={5000}>5000条</Radio.Button>
          <Radio.Button value={100000}>10万条</Radio.Button>
          <Radio.Button value={200000}>20万条</Radio.Button>
          <Radio.Button value={500000}>50万条</Radio.Button>
          <Radio.Button value="custom">自定义</Radio.Button>
        </Radio.Group>
        {isCustomLimit && (
          <div className={styles.customInputWrapper}>
            <span>自定义数量:</span>
            <InputNumber
              value={dataLimit === 1000 && isCustomLimit ? undefined : dataLimit}
              onChange={(val) => {
                if (val) setDataLimit(val as number);
              }}
              style={{ width: '100%', flex: 1 }}
              placeholder="请输入数量"
              min={1}
            />
          </div>
        )}
      </Modal>
    </div>
  );
};

export default observer(ExplorePage);
