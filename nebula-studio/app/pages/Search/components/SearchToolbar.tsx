import React, { useState } from 'react';
import { Button, Segmented, Tooltip, App, Input, Popover, InputNumber, Checkbox, Space, Divider } from 'antd';
import Icon from '@app/components/Icon';
import styles from '../index.module.less';

const SearchToolbar: React.FC<{
  intl: any;
  viewMode: '2d' | '3d' | 'overview';
  layout: string;
  onViewChange: (val: string | number) => void;
  onOverview: () => void;
  onLayoutChange: (val: string) => void;
  onReheat?: () => void;
  onSetNodeSizeByWeight: () => void;
  onResetNodeSize: () => void;
  onEdgeClustering: () => void;
  onCancelEdgeClustering: () => void;
  onIsolatedVertex: () => void;
  onHangEdge: () => void;
  onCycleDetection: () => void;
  onNStepDetection: (params: { showPath: boolean; steps: number }) => void;
  onEdgeClusteringSelected: () => void;
  onCancelEdgeClusteringSelected: () => void;
  onHideSelected: () => void;
  onHideOthers: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSearch: (value: string) => void;
  onSnapshot: (name: string, remark: string) => void;
  onExport: (type: 'csv' | 'png') => void;
  onToggleParticles: (enable: boolean) => void;
  particlesEnabled: boolean;
  hasSelection: boolean;
  hasMultiSelection: boolean;
  canUndo: boolean;
  canRedo: boolean;
}> = ({ 
  intl, 
  viewMode, 
  onViewChange, 
  onOverview, 
  onReheat,
  onSetNodeSizeByWeight,
  onResetNodeSize,
  onEdgeClustering,
  onCancelEdgeClustering,
  onIsolatedVertex,
  onHangEdge,
  onCycleDetection,
  onNStepDetection,
  onEdgeClusteringSelected,
  onCancelEdgeClusteringSelected,
  onHideSelected,
  onHideOthers,
  onUndo,
  onRedo,
  onSearch,
  onSnapshot,
  onExport,
  onToggleParticles,
  particlesEnabled,
  hasSelection,
  hasMultiSelection,
  canUndo,
  canRedo
}) => {
  const { message } = App.useApp();
  const [nStepOpen, setNStepOpen] = useState(false);
  const [nStepParams, setNStepParams] = useState({ showPath: false, steps: 1 });
  const [snapshotOpen, setSnapshotOpen] = useState(false);
  const [snapshotParams, setSnapshotParams] = useState({ name: '', remark: '' });
  const [searchValue, setSearchValue] = useState('');

  const renderNStepContent = () => (
    <div style={{ padding: 8, width: 200 }}>
      <Space direction="vertical" style={{ width: '100%' }}>
        <Checkbox 
          checked={nStepParams.showPath}
          onChange={e => setNStepParams({ ...nStepParams, showPath: e.target.checked })}
        >
          显示路径
        </Checkbox>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>步数:</span>
          <InputNumber 
            min={1} 
            max={10} 
            value={nStepParams.steps} 
            onChange={val => setNStepParams({ ...nStepParams, steps: val || 1 })} 
            size="small"
          />
        </div>
        <Button 
          type="primary" 
          size="small" 
          block 
          onClick={() => {
            onNStepDetection(nStepParams);
            setNStepOpen(false);
          }}
        >
          运行
        </Button>
      </Space>
    </div>
  );

  const renderSnapshotContent = () => (
    <div style={{ padding: 8, width: 250 }}>
      <Space direction="vertical" style={{ width: '100%' }}>
        <Input 
          placeholder="快照名称" 
          value={snapshotParams.name}
          onChange={e => setSnapshotParams({ ...snapshotParams, name: e.target.value })}
        />
        <Input.TextArea 
          placeholder="备注" 
          value={snapshotParams.remark}
          onChange={e => setSnapshotParams({ ...snapshotParams, remark: e.target.value })}
        />
        <Button 
          type="primary" 
          block 
          onClick={() => {
            if (!snapshotParams.name) return message.warning('请输入快照名称');
            onSnapshot(snapshotParams.name, snapshotParams.remark);
            setSnapshotOpen(false);
            setSnapshotParams({ name: '', remark: '' });
          }}
        >
          提交
        </Button>
      </Space>
    </div>
  );

  return (
    <div className={styles.header} style={{ minHeight: 60 }}>
      <div className={styles.toolGroupsScrollable} style={{ display: 'flex', alignItems: 'center', overflowX: 'auto', height: '100%' }}>
        <Space split={<Divider type="vertical" style={{ height: 24 }} />}>
          {/* Mode Selection */}
          <div className={styles.toolGroup}>
            <span className={styles.toolLabel}>{intl.get('search.mode')}</span>
            <Segmented
              options={[
                { label: '2D', value: '2D' },
                { label: '3D', value: '3D' },
              ]}
              onChange={(val) => onViewChange(val === '2D' ? '2d' : '3d')}
              value={viewMode === '3d' ? '3D' : '2D'}
            />
          </div>

          {/* Layout & View Controls */}
          <div className={styles.toolGroup}>
            <span className={styles.toolLabel}>{intl.get('search.overview')}</span>
            <Tooltip title="全局概览 (Fit View)">
              <Button icon={<Icon type="icon-topbar-BirdView" />} onClick={onOverview} disabled={viewMode === '2d'} />
            </Tooltip>
            {viewMode === '3d' && (
              <Button type="link" onClick={onReheat} style={{ color: '#2f3a4a', padding: 0 }}>
                重新受力
              </Button>
            )}
          </div>

          {viewMode !== '3d' && (
            <>
              {/* Graph Styling (Auto Size, Edge Clustering) */}
              <div className={styles.toolGroup}>
                <span className={styles.toolLabel}>{intl.get('search.auto')}</span>
                <Space.Compact>
                  <Tooltip title="根据出入度权重动态调整点大小">
                    <Button icon={<Icon type="icon-topbar-autoSize" />} onClick={onSetNodeSizeByWeight} />
                  </Tooltip>
                  <Tooltip title="重置点的大小">
                    <Button icon={<Icon type="icon-topbar-resetSize" />} onClick={onResetNodeSize} />
                  </Tooltip>
                </Space.Compact>
                <Space.Compact>
                  <Tooltip title="边聚合">
                    <Button icon={<Icon type="icon-topbar-autoEdgeClustering" />} onClick={onEdgeClustering} />
                  </Tooltip>
                  <Tooltip title="取消边聚合">
                    <Button icon={<Icon type="icon-topbar-cancelAutoEdgeClustering" />} onClick={onCancelEdgeClustering} />
                  </Tooltip>
                </Space.Compact>
                <Space.Compact>
                  <Tooltip title="显示选中边流向特效">
                    <Button 
                      type={particlesEnabled ? 'primary' : 'default'} 
                      icon={<Icon type="icon-nav-findPath" />} 
                      onClick={() => onToggleParticles(!particlesEnabled)} 
                    />
                  </Tooltip>
                </Space.Compact>
              </div>

              {/* Graph Analysis */}
              <div className={styles.toolGroup}>
                <span className={styles.toolLabel}>{intl.get('search.monitor')}</span>
                <Space.Compact>
                  <Tooltip title="孤立点">
                    <Button icon={<Icon type="icon-topbar-isolatedVertex" />} onClick={onIsolatedVertex} />
                  </Tooltip>
                  <Tooltip title="悬边">
                    <Button icon={<Icon type="icon-topbar-hangEdge" />} onClick={onHangEdge} />
                  </Tooltip>
                  <Tooltip title="环检测">
                    <Button icon={<Icon type="icon-topbar-circle" />} onClick={onCycleDetection} />
                  </Tooltip>
                  <Popover
                    content={renderNStepContent()}
                    title="N步节点检测"
                    trigger="click"
                    open={nStepOpen}
                    onOpenChange={setNStepOpen}
                  >
                    <Tooltip title="N步节点检测">
                      <Button disabled={!hasSelection} icon={<Icon type="icon-topbar-relations" />} />
                    </Tooltip>
                  </Popover>
                </Space.Compact>
              </div>

              {/* Aggregation (Selection Based) */}
              <div className={styles.toolGroup}>
                <span className={styles.toolLabel}>{intl.get('search.aggregation')}</span>
                <Space.Compact>
                  <Tooltip title="选择性边聚合">
                    <Button disabled={!hasMultiSelection} onClick={onEdgeClusteringSelected} icon={<Icon type="icon-topbar-edgeClustering" />} />
                  </Tooltip>
                  <Tooltip title="节点取消边聚合">
                    <Button disabled={!hasSelection} onClick={onCancelEdgeClusteringSelected} icon={<Icon type="icon-topbar-cancelEdgeClustering" />} />
                  </Tooltip>
                </Space.Compact>
              </div>

              {/* Editing (Hide/Undo/Redo) */}
              <div className={styles.toolGroup}>
                <span className={styles.toolLabel}>{intl.get('search.edit')}</span>
                <Space.Compact>
                  <Tooltip title="隐藏">
                    <Button disabled={!hasSelection} onClick={onHideSelected} icon={<Icon type="icon-nav-miss" />} />
                  </Tooltip>
                  <Tooltip title="隐藏其他">
                    <Button disabled={!hasSelection} onClick={onHideOthers} icon={<Icon type="icon-nav-missReverse" />} />
                  </Tooltip>
                </Space.Compact>
                <Space.Compact>
                  <Tooltip title="撤回">
                    <Button disabled={!canUndo} onClick={onUndo} icon={<Icon type="icon-nav-Revoke" />} />
                  </Tooltip>
                  <Tooltip title="重做">
                    <Button disabled={!canRedo} onClick={onRedo} icon={<Icon type="icon-nav-Redo" />} />
                  </Tooltip>
                </Space.Compact>
              </div>
            </>
          )}
        </Space>
      </div>

      {/* Right Side Tools */}
      <div className={styles.toolRight}>
        <Space>
          <Input 
            prefix={<Icon type="icon-canvas-search" />} 
            placeholder="请输入VID或节点属性值查询"
            style={{ width: 200 }}
            value={searchValue}
            onChange={e => setSearchValue(e.target.value)}
            onPressEnter={() => onSearch(searchValue)}
          />
          <Popover
            content={renderSnapshotContent()}
            title="快照"
            trigger="click"
            open={snapshotOpen}
            onOpenChange={setSnapshotOpen}
          >
            <Tooltip title="快照">
              <Button icon={<Icon type="icon-graph-snapshot" />} />
            </Tooltip>
          </Popover>
          <Popover
            content={
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <Button type="text" onClick={() => onExport('csv')}>导出CSV</Button>
                <Button type="text" onClick={() => onExport('png')}>导出PNG</Button>
              </div>
            }
            trigger="click"
          >
            <Button icon={<Icon type="icon-console-export" />} />
          </Popover>
        </Space>
      </div>
    </div>
  );
};

export default SearchToolbar;
