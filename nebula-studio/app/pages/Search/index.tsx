import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import {
  Button,
  Form,
  Input,
  InputNumber,
  message,
  Segmented,
  Tooltip,
  Tabs,
  Select,
  Upload,
  Checkbox,
  Radio,
} from 'antd';
import { useI18n } from '@vesoft-inc/i18n';
import { useStore } from '@app/stores';
import { trackPageView } from '@app/utils/stat';
import styles from './index.module.less';
import { ISchemaEnum } from '@app/interfaces/schema';
import { v4 as uuidv4 } from 'uuid';
import Icon from '@app/components/Icon';

type OperationType =
  | 'start'
  | 'nodeFilter'
  | 'nodeExpand'
  | 'neighborNetwork'
  | 'pathQuery'
  | 'propertyQuery'
  | 'graphAlgo'
  | 'listPanel';

const OperationItem: React.FC<{
  type: OperationType;
  label: string;
  icon: string;
  onHover: (type: OperationType) => void;
}> = ({ type, label, icon, onHover }) => {
  return (
    <Tooltip title={label} placement="right">
      <div className={styles.operationItem} onMouseEnter={() => onHover(type)}>
        <Icon type={icon} className={styles.operationIcon} />
      </div>
    </Tooltip>
  );
};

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
    loadFakeGraph();
  }, [editorRef.current]);

  useEffect(() => {
    initEditor();
    return () => {
      sketchModel.destroy();
    };
  }, []);

  useEffect(() => {
    if (!hoverType) {
      form.resetFields();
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
    // <div className={styles.searchPage} onMouseLeave={() => setHoverType(null)}></div>
    <div className={styles.searchPage}>
      <div className={styles.leftColumn}>
        {operations.map((op) => (
          <OperationItem
            key={op.key}
            type={op.key as OperationType}
            label={op.label}
            icon={op.icon}
            onHover={(t) => setHoverType(t)}
          />
        ))}
      </div>

      {hoverType && (
        <div className={styles.hoverPanel}>
          <div className={styles.hoverPanelTitle}>{operations.find((i) => i.key === hoverType)?.label}</div>
          {hoverType === 'nodeFilter' ? (
            <Form form={form} layout="vertical" className={styles.searchTabs}>
              <Tabs activeKey={activeTab} onChange={(k) => setActiveTab(k as any)}>
                <Tabs.TabPane tab="VID 查询" key="vid">
                  <Form.Item name={['vid', 'list']} label="请输入 VID">
                    <Input.TextArea rows={4} placeholder="请输入 VID" />
                  </Form.Item>
                  <div className={styles.actionRow}>
                    <Button
                      onClick={() => {
                        const data = sketchModel.editor?.schema?.getData?.();
                        const vids = (data?.nodes || [])
                          .slice(0, 10)
                          .map((n: any) => n.name)
                          .join('\n');
                        form.setFieldsValue({ vid: { list: vids } });
                        message.success('已填充示例 VID');
                      }}
                    >
                      随机导入
                    </Button>
                    <Upload
                      beforeUpload={(file) => {
                        const reader = new FileReader();
                        reader.onload = () => {
                          form.setFieldsValue({ vid: { list: String(reader.result || '') } });
                          message.success('文件已载入');
                        };
                        reader.readAsText(file);
                        return false;
                      }}
                      showUploadList={false}
                    >
                      <Button>文件导入</Button>
                    </Upload>
                  </div>
                </Tabs.TabPane>
                <Tabs.TabPane tab="标签查询" key="tag">
                  <div className={styles.actionRowTop}>
                    <Button onClick={() => setTagGroups((prev) => [...prev, { category: [], level1: [], level2: [] }])}>新增</Button>
                  </div>
                  {tagGroups.map((g, idx) => {
                    const nodeOptions = (sketchModel.editor?.schema?.getData?.()?.nodes || []).map((n: any) => ({
                      value: n.name,
                      label: n.name,
                    }));
                    const optionsWithAll = buildAllOptions(nodeOptions);
                    return (
                      <div key={idx} className={styles.tagGroupRow}>
                        <Form.Item name={['tag', 'groups', idx, 'category']} rules={[{ required: true }]}> 
                          <Select
                            mode="multiple"
                            placeholder="请选择标签分类"
                            options={optionsWithAll}
                            maxTagCount={1}
                            maxTagPlaceholder={(omitted) => `+${omitted.length}`}
                            onChange={(vals) => handleMultiSelectChange(['tag', 'groups', idx, 'category'], nodeOptions, vals as string[])}
                            style={{ width: '100%' }}
                          />
                        </Form.Item>
                        <Form.Item name={['tag', 'groups', idx, 'level1']} rules={[{ required: true }]}> 
                          <Select
                            mode="multiple"
                            placeholder="请选择一级标签"
                            options={optionsWithAll}
                            maxTagCount={1}
                            maxTagPlaceholder={(omitted) => `+${omitted.length}`}
                            onChange={(vals) => handleMultiSelectChange(['tag', 'groups', idx, 'level1'], nodeOptions, vals as string[])}
                            style={{ width: '100%' }}
                          />
                        </Form.Item>
                        <Form.Item name={['tag', 'groups', idx, 'level2']} rules={[{ required: true }]}> 
                          <Select
                            mode="multiple"
                            placeholder="请选择二级标签"
                            options={optionsWithAll}
                            maxTagCount={1}
                            maxTagPlaceholder={(omitted) => `+${omitted.length}`}
                            onChange={(vals) => handleMultiSelectChange(['tag', 'groups', idx, 'level2'], nodeOptions, vals as string[])}
                            style={{ width: '100%' }}
                          />
                        </Form.Item>
                        <div className={styles.tagGroupRowActions}>
                          <Button danger size="small" disabled={tagGroups.length <= 1} onClick={() => removeTagGroup(idx)}>删除</Button>
                        </div>
                      </div>
                    );
                  })}
                  <Form.Item name={['tag', 'limit']} label="结果数量限制" rules={[{ required: true }]}> 
                    <InputNumber min={1} max={1000} style={{ width: '100%' }} />
                  </Form.Item>
                </Tabs.TabPane>
                <Tabs.TabPane tab="子图查询" key="subgraph">
                  <Form.Item name={['sub', 'vids']} label="VID" rules={[{ required: true }]}>
                    <Select mode="tags" placeholder="请输入 VID，回车生成标签" style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item name={['sub', 'step']} label="步数" rules={[{ required: true }]}>
                    <InputNumber min={1} max={10} style={{ width: '100%' }} />
                  </Form.Item>
                  <Form.Item label="边类型" name={['sub', 'edges']} rules={[{ required: true }]}>
                    <div className={styles.edgeBox}>
                      <Checkbox.Group
                        options={(sketchModel.editor?.schema?.getData?.()?.lines || []).map((l: any) => ({
                          label: l.name,
                          value: l.name,
                        }))}
                        style={{ width: '100%' }}
                      />
                    </div>
                  </Form.Item>
                  <Form.Item label="方向" name={['sub', 'direction']} rules={[{ required: true }]}>
                    <Radio.Group>
                      <Radio value="all">全部</Radio>
                      <Radio value="out">正向</Radio>
                      <Radio value="in">反向</Radio>
                    </Radio.Group>
                  </Form.Item>
                </Tabs.TabPane>
              </Tabs>
              <div className={styles.hoverPanelFooter}>
                <Button onClick={() => setHoverType(null)}>取消</Button>
                <Button
                  type="primary"
                  onClick={() => {
                    form
                      .validateFields()
                      .then((values) => onSaveOperation(hoverType, values))
                      .catch(() => {});
                  }}
                >
                  确定
                </Button>
              </div>
            </Form>
          ) : (
            <Form layout="vertical">
              <Form.Item name="keyword" label={intl.get('common.keyword')}>
                <Input placeholder={intl.get('common.keyword')} />
              </Form.Item>
              <Form.Item name="limit" label="Limit" initialValue={10}>
                <InputNumber min={1} max={100} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="depth" label="Depth" initialValue={2}>
                <InputNumber min={1} max={5} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="source" label="Source VID">
                <Input placeholder="Enter source vid" />
              </Form.Item>
              <Form.Item name="target" label="Target VID">
                <Input placeholder="Enter target vid" />
              </Form.Item>
              <Form.Item name="weight" label="Weight">
                <InputNumber min={0} max={1000} style={{ width: '100%' }} />
              </Form.Item>
            </Form>
          )}
        </div>
      )}

      <div className={styles.rightColumn}>
        <div className={styles.header}>
          <div className={styles.toolBar}>
            <div className={styles.toolGroup}>
              <span className={styles.toolLabel}>{intl.get('search.mode')}</span>
              <Segmented
                className={styles['search-header']}
                options={[
                  { label: '2D', value: '2D' },
                  { label: '3D', value: '3D' },
                ]}
                onChange={onViewChange}
                defaultValue={'2D'}
              />
            </div>
            <div className={styles.groupDivider} />
            <div className={styles.toolGroup}>
              <span className={styles.toolLabel}>{intl.get('search.overview')}</span>
              <Tooltip title={intl.get('search.overview')}>
                <Button
                  onClick={() => {
                    onOverview();
                    message.info(intl.get('search.overview'));
                  }}
                >
                  <Icon type={'icon-Thumbnail-treeView'} />
                </Button>
              </Tooltip>
            </div>
            <div className={styles.groupDivider} />
            <div className={styles.toolGroup}>
              <span className={styles.toolLabel}>{intl.get('search.weight')}</span>
              <Tooltip title={intl.get('search.weightIn')}>
                <Button onClick={() => message.info(intl.get('search.weightIn'))}>
                  <Icon type={'icon-studio-console-zoomin'} />
                </Button>
              </Tooltip>
              <Tooltip title={intl.get('search.weightOut')}>
                <Button onClick={() => message.info(intl.get('search.weightOut'))}>
                  <Icon type={'icon-studio-console-zoomout'} />
                </Button>
              </Tooltip>
            </div>
            <div className={styles.groupDivider} />
            <div className={styles.toolGroup}>
              <span className={styles.toolLabel}>{intl.get('search.monitor')}</span>
              <Tooltip title={intl.get('common.log')}>
                <Button onClick={() => message.info(intl.get('common.log'))}>
                  <Icon type={'icon-studio-console-logs'} />
                </Button>
              </Tooltip>
              <Tooltip title={intl.get('common.table')}>
                <Button onClick={() => message.info(intl.get('common.table'))}>
                  <Icon type={'icon-studio-console-table'} />
                </Button>
              </Tooltip>
              <Tooltip title={intl.get('common.graph')}>
                <Button onClick={() => message.info(intl.get('common.graph'))}>
                  <Icon type={'icon-studio-console-graph'} />
                </Button>
              </Tooltip>
            </div>
            <div className={styles.groupDivider} />
            <div className={styles.toolGroup}>
              <span className={styles.toolLabel}>{intl.get('search.edit')}</span>
              <Tooltip title={intl.get('search.edit')}>
                <Button onClick={() => message.info(intl.get('search.edit'))}>
                  <Icon type={'icon-studio-btn-edit'} />
                </Button>
              </Tooltip>
              <Tooltip title={intl.get('search.save')}>
                <Button onClick={() => message.success(intl.get('search.save'))}>
                  <Icon type={'icon-studio-btn-save'} />
                </Button>
              </Tooltip>
              <Tooltip title={intl.get('common.prev')}>
                <Button onClick={() => message.info(intl.get('common.prev'))}>
                  <Icon type={'icon-list-up'} />
                </Button>
              </Tooltip>
              <Tooltip title={intl.get('common.continue')}>
                <Button onClick={() => message.info(intl.get('common.continue'))}>
                  <Icon type={'icon-list-down'} />
                </Button>
              </Tooltip>
            </div>
          </div>
        </div>

        <div className={styles.canvas}>
          <div id="searchSketchContainer" ref={editorRef} />
        </div>
      </div>
    </div>
  );
};

export default observer(SearchPage);
