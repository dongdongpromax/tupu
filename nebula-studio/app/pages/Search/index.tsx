// Search 页面：承载搜索与分析视图的主入口，负责：
// - 左侧操作栏（OperationSidebar）
// - 顶部工具栏（SearchToolbar）
// - 画布容器（GraphCanvas），以及 2D/3D 视图（SketchView/ThreeView）的初始化与切换
// - 右键菜单与详情展示、仅显示/隐藏选中、下载图片等通用操作
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Form, App } from 'antd';
import { useI18n } from '@vesoft-inc/i18n';
import { useStore } from '@app/stores';
import { trackPageView } from '@app/utils/stat';
import styles from './index.module.less';
import { ISchemaEnum } from '@app/interfaces/schema';
import { makeLineSort, NODE_RADIUS, COLOR_LIST, LINE_STYLE, ARROW_STYLE } from '@app/config/sketch';
import { v4 as uuidv4 } from 'uuid';
import OperationSidebar from './components/OperationSidebar';
import HoverPanel from './components/HoverPanel';
import SearchToolbar from './components/SearchToolbar';
import GraphCanvas, { MenuState } from './components/GraphCanvas';
import SketchView, { SketchViewHandle } from './components/SketchView';
import ThreeView, { ThreeViewHandle } from './components/ThreeView';
import { getDisplayName } from './utils/display';

export type OperationType =
  | 'start'
  | 'nodeSearch'
  | 'nodeFilter'
  | 'nodeExpand'
  | 'neighborNetwork'
  | 'pathQuery'
  | 'propertyQuery'
  | 'graphAlgo'
  | 'listPanel';

const SearchPage: React.FC = () => {
  const { intl } = useI18n();
  const { sketchModel } = useStore();
  const editorRef = useRef<HTMLDivElement>(null);
  const threeRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const threeInstanceRef = useRef<any>(null);
  // 右键菜单状态管理：控制菜单显隐、位置与目标对象（节点/边）
  const [menu, setMenu] = useState<MenuState>({
    visible: false,
    x: 0,
    y: 0,
  });
  const menuRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<'2d' | '3d' | 'overview'>('2d');
  const [, setIsOverview] = useState<boolean>(false);
  const [dataVersion, setDataVersion] = useState<number>(0);
  const [layout, setLayout] = useState<string>('circle');
  const sketchViewRef = useRef<SketchViewHandle>(null);
  const threeViewRef = useRef<ThreeViewHandle>(null);
  const [hoverType, setHoverType] = useState<OperationType | null>(null);
  const [activeTab, setActiveTab] = useState<'vid' | 'tag' | 'subgraph'>('vid');
  const [tagGroups, setTagGroups] = useState<{ category: string[]; level1: string[]; level2: string[] }[]>([
    { category: [], level1: [], level2: [] },
  ]);
  const [filterRules, setFilterRules] = useState<{ enabled: boolean }[]>([{ enabled: true }]);
  const [form] = Form.useForm();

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
    trackPageView('/search');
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
  const { modal } = App.useApp();

  // 空数据占位：无数据时注入一个小型示例图并自适应
  const loadFakeGraph = useCallback(async () => {
    const editor = sketchModel.editor;
    if (!editor) return;
    const count = 6;
    const nodes = Array.from({ length: count }).map((_, i) => {
      const uuid = uuidv4();
      return {
        uuid,
        type: ISchemaEnum.Tag,
        name: `${intl.get('common.tag')}${i + 1}`,
        x: 120 + (i % 3) * 220,
        y: 120 + Math.floor(i / 3) * 160,
        width: NODE_RADIUS * 2,
        height: NODE_RADIUS * 2,
        fill: COLOR_LIST[i % COLOR_LIST.length].fill,
        strokeColor: COLOR_LIST[i % COLOR_LIST.length].strokeColor,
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
    await editor.schema.format();
    editor.graph.line.update();
    editor.controller.autoFit();
    setDataVersion((v) => v + 1);
  }, [sketchModel.editor]);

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
              fill: COLOR_LIST[i % COLOR_LIST.length].fill,
              strokeColor: COLOR_LIST[i % COLOR_LIST.length].strokeColor,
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
          await editor.schema.format();
          editor.graph.line.update();
          editor.controller.autoFit();
          setDataVersion((v) => v + 1);
          message.success(intl.get('common.success'));
          return;
        }
      }
      message.success(intl.get('common.success'));
    },
    [viewMode],
  );

  const operations = useMemo(
    () => [
      { key: 'start', label: intl.get('search.start'), icon: 'icon-studio-btn-play' },
      { key: 'nodeSearch', label: intl.get('search.nodeSearch'), icon: 'icon-Thumbnail-treeView' },
      { key: 'nodeFilter', label: intl.get('search.nodeFilter'), icon: 'icon-nav-filter' },
      { key: 'nodeExpand', label: intl.get('search.nodeExpand'), icon: 'icon-studio-console-zoomin' },
      { key: 'neighborNetwork', label: intl.get('search.neighborNetwork'), icon: 'icon-vesoft-sitemap-outline' },
      { key: 'pathQuery', label: intl.get('search.pathQuery'), icon: 'icon-Thumbnail-treeView' },
      { key: 'propertyQuery', label: intl.get('search.propertyQuery'), icon: 'icon-studio-console-table' },
      { key: 'graphAlgo', label: intl.get('search.graphAlgo'), icon: 'icon-studio-console-graph' },
      { key: 'listPanel', label: intl.get('search.listPanel'), icon: 'icon-studio-console-logs' },
    ],
    [intl],
  );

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
  const onOverview = useCallback(() => {
    setIsOverview((prev) => {
      const next = !prev;
      if (viewMode === '3d') {
        if (next) {
          threeViewRef.current?.applyOverview(layout as any);
        } else {
          threeViewRef.current?.applyNormal();
        }
      } else {
        if (next) {
          sketchViewRef.current?.applyOverview(layout as any);
        } else {
          sketchViewRef.current?.applyNormal();
        }
      }
      return next;
    });
  }, [viewMode, layout]);

  return (
    <div className={styles.searchPage}>
      <OperationSidebar operations={operations} onHover={(t) => setHoverType(t)} />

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
            } catch {}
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
        />
      )}

      <div className={styles.rightColumn}>
        <SearchToolbar
          intl={intl}
          viewMode={viewMode}
          layout={layout}
          onViewChange={onViewChange}
          onOverview={onOverview}
          onLayoutChange={(val) => {
            setLayout(val);
            if (viewMode === '3d') {
              threeViewRef.current?.applyOverview(val);
            } else {
              sketchViewRef.current?.applyOverview(val);
            }
          }}
        />

        <GraphCanvas
          viewMode={viewMode}
          editorRef={editorRef}
          overlayRef={overlayRef}
          threeRef={threeRef}
          menu={menu}
          menuRef={menuRef}
          onViewDetail={() => {
            const t = menu.target;
            const data = t?.data || {};
            const d = sketchModel.editor?.schema?.getData?.() || { nodes: [], lines: [] };
            const displayName = getDisplayName(data);
            modal.info({
              title: '查看详情',
              content: (
                <div>
                  {t ? (
                    <>
                      <div>类型: {t?.type}</div>
                      <div>名称: {displayName}</div>
                    </>
                  ) : (
                    <>
                      <div>节点: {d.nodes.length}</div>
                      <div>边: {d.lines.length}</div>
                    </>
                  )}
                </div>
              ),
            });
            setMenu({ visible: false, x: 0, y: 0 });
          }}
          onShowOnlySelected={() => {
            sketchViewRef.current?.showOnlySelected?.(menu.target);
            setMenu({ visible: false, x: 0, y: 0 });
          }}
          onHideSelected={() => {
            sketchViewRef.current?.hideSelected?.(menu.target);
            setMenu({ visible: false, x: 0, y: 0 });
          }}
          onDownloadImage={() => {
            sketchViewRef.current?.downloadImage?.();
            setMenu({ visible: false, x: 0, y: 0 });
          }}
        />
        <SketchView
          ref={sketchViewRef}
          editorRef={editorRef}
          overlayRef={overlayRef}
          sketchModel={sketchModel}
          onEmptyData={loadFakeGraph}
          onContextMenu={(x, y, target) => setMenu({ visible: true, x, y, target })}
          dataVersion={dataVersion}
        />
        <ThreeView
          ref={threeViewRef}
          threeRef={threeRef}
          sketchModel={sketchModel}
          viewMode={viewMode}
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
      </div>
    </div>
  );
};

export default observer(SearchPage);
