// HoverPanel：悬浮操作面板容器
// 职责：
// - 承载各类操作的表单与选项（节点搜索、过滤、扩展、邻居网络、路径查询等）
// - 提供保存/取消操作入口，并与外层状态联动
import React from 'react';
import { Button } from 'antd';
import styles from '../index.module.less';
import type { OperationType } from '../index';
import NodeSearchPanel from '../panels/NodeSearchPanel';
import NodeFilterPanel from '../panels/NodeFilterPanel';
import NodeExpandPanel from '../panels/NodeExpandPanel';
import NeighborNetworkPanel from '../panels/NeighborNetworkPanel';
import PathQueryPanel from '../panels/PathQueryPanel';
import GraphAlgoPanel from '../panels/GraphAlgoPanel';
import PropertyQueryPanel from '../panels/PropertyQueryPanel';

const HoverPanel: React.FC<{
  hoverType: OperationType;
  currentLabel: string;
  form: any;
  intl: any;
  onSave: (type: OperationType, values: Record<string, any>) => void;
  onCancel: () => void;
  activeTab: 'vid' | 'tag' | 'subgraph';
  setActiveTab: (tab: 'vid' | 'tag' | 'subgraph') => void;
  tagGroups: { category: string[]; level1: string[]; level2: string[] }[];
  setTagGroups: (updater: any) => void;
  buildAllOptions: (opts: { value: string; label: string }[]) => { value: string; label: string }[];
  handleMultiSelectChange: (
    path: (string | number)[],
    allOpts: { value: string; label: string }[],
    values: string[],
  ) => void;
  removeTagGroup: (idx: number) => void;
  sketchModel: any;
  filterRules: { enabled: boolean }[];
  setFilterRules: (updater: any) => void;
  selectionStatus: any;
  graphName?: string;
}> = ({
  hoverType,
  currentLabel,
  form,
  intl,
  onSave,
  onCancel,
  activeTab,
  setActiveTab,
  tagGroups,
  setTagGroups,
  buildAllOptions,
  handleMultiSelectChange,
  removeTagGroup,
  sketchModel,
  filterRules,
  setFilterRules,
  selectionStatus,
  graphName,
}) => {
  return (
    <div className={styles.hoverPanel} style={{ pointerEvents: 'auto' }}>
      <div className={styles.hoverPanelTitle}>{currentLabel}</div>
      {hoverType === 'nodeSearch' ? (
        <>
          <div className={styles.hoverPanelBody}>
            <NodeSearchPanel
              form={form}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              tagGroups={tagGroups}
              setTagGroups={setTagGroups}
              buildAllOptions={buildAllOptions}
              handleMultiSelectChange={handleMultiSelectChange}
              removeTagGroup={removeTagGroup}
              sketchModel={sketchModel}
              intl={intl}
              graphName={graphName}
            />
          </div>
          <div className={styles.hoverPanelFooter}>
            <Button onClick={onCancel}>取消</Button>
            <Button
              type="primary"
              onClick={() => {
                form
                  .validateFields()
                  .then((values: Record<string, any>) => onSave(hoverType, values))
                  .catch(() => {});
              }}
            >
              确定
            </Button>
          </div>
        </>
      ) : hoverType === 'nodeFilter' ? (
        <>
          <div className={styles.hoverPanelBody}>
            <NodeFilterPanel
              form={form}
              filterRules={filterRules}
              setFilterRules={setFilterRules}
              sketchModel={sketchModel}
            />
          </div>
          <div className={styles.hoverPanelFooter}>
            <Button onClick={onCancel}>取消</Button>
            <Button
              type="primary"
              onClick={() => {
                form
                  .validateFields()
                  .then((values: Record<string, any>) => onSave(hoverType, values))
                  .catch(() => {});
              }}
            >
              确定
            </Button>
          </div>
        </>
      ) : hoverType === 'nodeExpand' ? (
        <>
          <div className={styles.hoverPanelBody}>
            <NodeExpandPanel form={form} graphName={graphName} />
          </div>
          <div className={styles.hoverPanelFooter}>
            <Button onClick={onCancel}>取消</Button>
            <Button
              type="primary"
              onClick={() => {
                form
                  .validateFields()
                  .then((values: Record<string, any>) => onSave(hoverType, values))
                  .catch(() => {});
              }}
            >
              确定
            </Button>
          </div>
        </>
      ) : hoverType === 'neighborNetwork' ? (
        <>
          <div className={styles.hoverPanelBody}>
            <NeighborNetworkPanel form={form} />
          </div>
          <div className={styles.hoverPanelFooter}>
            <Button onClick={onCancel}>取消</Button>
            <Button
              type="primary"
              onClick={() => {
                form
                  .validateFields()
                  .then((values: Record<string, any>) => onSave(hoverType, values))
                  .catch(() => {});
              }}
            >
              确定
            </Button>
          </div>
        </>
      ) : hoverType === 'pathQuery' ? (
        <>
          <div className={styles.hoverPanelBody}>
            <PathQueryPanel form={form} graphName={graphName} />
          </div>
          <div className={styles.hoverPanelFooter}>
            <Button onClick={onCancel}>取消</Button>
            <Button
              type="primary"
              onClick={() => {
                form
                  .validateFields()
                  .then((values: Record<string, any>) => onSave(hoverType, values))
                  .catch(() => {});
              }}
            >
              确定
            </Button>
          </div>
        </>
      ) : hoverType === 'graphAlgo' ? (
        <div className={styles.hoverPanelBody}>
          <GraphAlgoPanel onCancel={onCancel} isClustered={selectionStatus.isClustered} />
        </div>
      ) : hoverType === 'propertyQuery' ? (
        <>
          <div className={styles.hoverPanelBody}>
            <PropertyQueryPanel
              form={form}
              intl={intl}
              isClustered={selectionStatus.isClustered}
              sketchModel={sketchModel}
            />
          </div>
          <div className={styles.hoverPanelFooter}>
            <Button onClick={onCancel}>取消</Button>
            <Button
              type="primary"
              disabled={!selectionStatus.isClustered}
              onClick={() => {
                form
                  .validateFields()
                  .then((values: Record<string, any>) => onSave(hoverType, values))
                  .catch(() => {});
              }}
            >
              确定
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className={styles.hoverPanelBody}>
            <PropertyQueryPanel form={form} intl={intl} isClustered={selectionStatus.isClustered} />
          </div>
          <div className={styles.hoverPanelFooter}>
            <Button onClick={onCancel}>取消</Button>
            <Button
              type="primary"
              disabled={!selectionStatus.isClustered}
              onClick={() => {
                form
                  .validateFields()
                  .then((values: Record<string, any>) => onSave(hoverType, values))
                  .catch(() => {});
              }}
            >
              确定
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

export default HoverPanel;
