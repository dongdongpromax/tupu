import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Form, message } from 'antd';
import { useI18n } from '@vesoft-inc/i18n';
import { useStore } from '@app/stores';
import { trackPageView } from '@app/utils/stat';
import styles from './index.module.less';
import { ISchemaEnum } from '@app/interfaces/schema';
import { v4 as uuidv4 } from 'uuid';
import OperationSidebar from './components/OperationSidebar';
import HoverPanel from './components/HoverPanel';
import SearchToolbar from './components/SearchToolbar';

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
  const [_, setViewMode] = useState<'2d' | '3d' | 'overview'>('2d');
  const [hoverType, setHoverType] = useState<OperationType | null>(null);
  const [activeTab, setActiveTab] = useState<'vid' | 'tag' | 'subgraph'>('vid');
  const [tagGroups, setTagGroups] = useState<{ category: string[]; level1: string[]; level2: string[] }[]>([
    { category: [], level1: [], level2: [] },
  ]);
  const [filterRules, setFilterRules] = useState<{ enabled: boolean }[]>([{ enabled: true }]);
  const [form] = Form.useForm();

  const buildAllOptions = (opts: { value: string; label: string }[]) => [{ value: '__ALL__', label: '全选' }, ...opts];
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

  useEffect(() => {
    trackPageView('/search');
  }, []);

  const initEditor = useCallback(async () => {
    if (!editorRef.current) return;
    await sketchModel.initEditor({ container: editorRef.current as any });
    const tryRender = () => {
      const rect = editorRef.current?.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0) {
        loadFakeGraph();
      } else {
        setTimeout(tryRender, 50);
      }
    };
    requestAnimationFrame(tryRender);
  }, [editorRef.current]);

  useEffect(() => {
    initEditor();
    return () => {
      sketchModel.destroy();
    };
  }, []);

  useEffect(() => {
    if (!hoverType) {
      setTagGroups([{ category: [], level1: [], level2: [] }]);
      setActiveTab('vid');
    }
  }, [hoverType]);

  const loadFakeGraph = useCallback(() => {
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
        width: 50,
        height: 50,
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
      properties: [],
      invalid: false,
    }));
    editor.schema.setInitData({ nodes, lines });
    editor.controller.autoFit();
  }, [sketchModel.editor]);

  const onSaveOperation = useCallback(
    (_type: OperationType, _values: Record<string, any>) => {
      // 使用不同操作类型的参数，模拟不同的图渲染效果
      loadFakeGraph();
      message.success(intl.get('common.success'));
    },
    [loadFakeGraph],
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

  const onViewChange = useCallback((val: string | number) => {
    const v = (val as string).toLowerCase() as '2d' | '3d';
    setViewMode(v);
    if (v === '3d') {
      message.info('3D View is under preparation');
    } else {
      sketchModel.editor?.controller?.autoFit();
    }
  }, []);

  const onOverview = useCallback(() => {
    setViewMode('overview');
    sketchModel.editor?.controller?.autoFit();
  }, []);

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
        <SearchToolbar intl={intl} onViewChange={onViewChange} onOverview={onOverview} />

        <div className={styles.canvas}>
          <div id="searchSketchContainer" ref={editorRef} />
        </div>
      </div>
    </div>
  );
};

export default observer(SearchPage);
