import React, { useState } from 'react';
import { Button, Segmented, Tooltip, App, Input, Popover, InputNumber, Checkbox, Space, Divider, Select } from 'antd';
import Icon from '@app/components/Icon';
import styles from '../index.module.less';

const SearchToolbar: React.FC<{
  intl: any;
  viewMode: '2d' | '3d' | 'overview';
  layout: string;
  onViewChange: (val: string | number) => void;
  onOverview: (params?: { maxNodes: number; maxEdges: number }) => void;
  onLayoutChange: (val: string) => void;
  onReheat?: () => void;
  disabled?: boolean;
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
  quality: 'normal' | 'high';
  onQualityChange: (val: 'normal' | 'high') => void;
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
  disabled,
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
  quality,
  onQualityChange,
  hasSelection, 
  hasMultiSelection, 
  canUndo, 
  canRedo,
}) => {
  const { message } = App.useApp();
  const [nStepOpen, setNStepOpen] = useState(false);
  const [nStepParams, setNStepParams] = useState({ showPath: false, steps: 1 });
  const [snapshotOpen, setSnapshotOpen] = useState(false);
  const [snapshotParams, setSnapshotParams] = useState({ name: '', remark: '' });
  const [searchValue, setSearchValue] = useState('');
  const [birdViewOpen, setBirdViewOpen] = useState(false);
  const [birdViewParams, setBirdViewParams] = useState({ maxNodes: 20000, maxEdges: 2000 });

  const renderBirdViewContent = () => (
    <div style={{ padding: 12, width: 240 }}>
      <div style={{ fontWeight: 'bold', marginBottom: 12, fontSize: 16 }}>鸟瞰设置</div>
      <Space direction="vertical" style={{ width: '100%' }} size={16}>
        <div>
          <div style={{ marginBottom: 8 }}>最大节点数</div>
          <InputNumber 
            style={{ width: '100%' }}
            value={birdViewParams.maxNodes}
            min={1}
            disabled={disabled}
            onChange={val => setBirdViewParams({ ...birdViewParams, maxNodes: val || 20000 })}
          />
        </div>
        <div>
          <div style={{ marginBottom: 8 }}>最大边数</div>
          <InputNumber 
            style={{ width: '100%' }}
            value={birdViewParams.maxEdges}
            min={1}
            disabled={disabled}
            onChange={val => setBirdViewParams({ ...birdViewParams, maxEdges: val || 2000 })}
          />
        </div>
        <div style={{ color: '#8c8c8c', fontSize: 12, display: 'flex', alignItems: 'flex-start', gap: 4 }}>
          <span>© 注意：设置过大的最大边数或最大点数可能会导致浏览器崩溃</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button 
            style={{ flex: 1 }}
            disabled={disabled}
            onClick={() => {
              onOverview(); // This will toggle it off if it was on
              setBirdViewOpen(false);
            }}
          >
            取消鸟瞰
          </Button>
          <Button 
            type="primary" 
            style={{ flex: 1 }}
            disabled={disabled}
            onClick={() => {
              onOverview(birdViewParams);
              setBirdViewOpen(false);
            }}
          >
            确认
          </Button>
        </div>
      </Space>
    </div>
  );

  const renderNStepContent = () => (
    <div style={{ padding: 8, width: 200 }}>
      <Space direction="vertical" style={{ width: '100%' }}>
        <Checkbox 
          checked={nStepParams.showPath}
          disabled={disabled}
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
            disabled={disabled}
            onChange={val => setNStepParams({ ...nStepParams, steps: val || 1 })} 
            size="small"
          />
        </div>
        <Button 
          type="primary" 
          size="small" 
          block 
          disabled={disabled}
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
          disabled={disabled}
          onChange={e => setSnapshotParams({ ...snapshotParams, name: e.target.value })}
        />
        <Input.TextArea 
          placeholder="备注" 
          value={snapshotParams.remark}
          disabled={disabled}
          onChange={e => setSnapshotParams({ ...snapshotParams, remark: e.target.value })}
        />
        <Button 
          type="primary" 
          block 
          disabled={disabled}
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
              disabled={disabled}
            />
          </div>

          {/* Layout & View Controls */}
          <div className={styles.toolGroup}>
            <span className={styles.toolLabel}>{intl.get('search.overview')}</span>
            <Popover
              content={renderBirdViewContent()}
              trigger={disabled ? [] : viewMode === '3d' ? 'click' : []}
              open={!disabled && viewMode === '3d' ? birdViewOpen : false}
              onOpenChange={(open) => {
                if (disabled) return;
                setBirdViewOpen(open);
              }}
              placement="bottomLeft"
            >
               <Tooltip title={viewMode === '3d' ? "鸟瞰图 (Overview)" : "鸟瞰图仅在 3D 模式下可用"}>
                 <Button 
                  disabled={disabled || viewMode !== '3d'} 
                   icon={<Icon type="icon-topbar-BirdView" />} 
                 />
               </Tooltip>
             </Popover>
             
             {viewMode === '3d' && (
               <>
                 <span className={styles.toolLabel} style={{ marginLeft: 8 }}>画质:</span>
                 <Select
                   size="small"
                   value={quality}
                   onChange={onQualityChange}
                    disabled={disabled}
                   style={{ width: 80 }}
                   options={[
                     { label: '普通', value: 'normal' },
                     { label: '高清', value: 'high' },
                   ]}
                 />
                <Button type="link" onClick={onReheat} disabled={disabled} style={{ color: '#2f3a4a', padding: 0 }}>
                   重新受力
                 </Button>
               </>
             )}
           </div>

          {viewMode !== '3d' && (
            <>
              {/* Graph Styling (Auto Size, Edge Clustering) */}
              <div className={styles.toolGroup}>
                <span className={styles.toolLabel}>{intl.get('search.auto')}</span>
                <Space.Compact>
                  <Tooltip title={"根据出入度权重动态调整点大小"}>
                    <Button 
                      icon={<Icon type="icon-topbar-autoSize" />} 
                      disabled={disabled}
                      onClick={() => onSetNodeSizeByWeight()} 
                    />
                  </Tooltip>
                  <Tooltip title="重置点的大小">
                    <Button disabled={disabled} icon={<Icon type="icon-topbar-resetSize" />} onClick={onResetNodeSize} />
                  </Tooltip>
                </Space.Compact>
                <Space.Compact>
                  <Tooltip title="边聚合">
                    <Button disabled={disabled} icon={<Icon type="icon-topbar-autoEdgeClustering" />} onClick={onEdgeClustering} />
                  </Tooltip>
                  <Tooltip title="取消边聚合">
                    <Button disabled={disabled} icon={<Icon type="icon-topbar-cancelAutoEdgeClustering" />} onClick={onCancelEdgeClustering} />
                  </Tooltip>
                </Space.Compact>
              </div>

              {/* Graph Analysis */}
              <div className={styles.toolGroup}>
                <span className={styles.toolLabel}>{intl.get('search.monitor')}</span>
                <Space.Compact>
                  <Tooltip title="孤立点">
                    <Button disabled={disabled} icon={<Icon type="icon-topbar-isolatedVertex" />} onClick={onIsolatedVertex} />
                  </Tooltip>
                  <Tooltip title="悬边">
                    <Button disabled={disabled} icon={<Icon type="icon-topbar-hangEdge" />} onClick={onHangEdge} />
                  </Tooltip>
                  <Tooltip title="环检测">
                    <Button disabled={disabled} icon={<Icon type="icon-topbar-circle" />} onClick={onCycleDetection} />
                  </Tooltip>
                  <Popover
                    content={renderNStepContent()}
                    title="N步节点检测"
                    trigger={!disabled && hasSelection ? 'click' : []}
                    open={!disabled && hasSelection ? nStepOpen : false}
                    onOpenChange={(open) => {
                      if (disabled) return;
                      setNStepOpen(open);
                    }}
                  >
                    <Tooltip title="N步节点检测">
                      <Button disabled={disabled || !hasSelection} icon={<Icon type="icon-topbar-relations" />} />
                    </Tooltip>
                  </Popover>
                </Space.Compact>
              </div>

              {/* Aggregation (Selection Based) */}
              <div className={styles.toolGroup}>
                <span className={styles.toolLabel}>{intl.get('search.aggregation')}</span>
                <Space.Compact>
                  <Tooltip title="选择性边聚合">
                    <Button disabled={disabled || !hasMultiSelection} onClick={onEdgeClusteringSelected} icon={<Icon type="icon-topbar-edgeClustering" />} />
                  </Tooltip>
                  <Tooltip title="节点取消边聚合">
                    <Button disabled={disabled || !hasSelection} onClick={onCancelEdgeClusteringSelected} icon={<Icon type="icon-topbar-cancelEdgeClustering" />} />
                  </Tooltip>
                </Space.Compact>
              </div>

              {/* Editing (Hide/Undo/Redo) */}
              <div className={styles.toolGroup}>
                <span className={styles.toolLabel}>{intl.get('search.edit')}</span>
                <Space.Compact>
                  <Tooltip title="隐藏">
                    <Button disabled={disabled || !hasSelection} onClick={onHideSelected} icon={<Icon type="icon-nav-miss" />} />
                  </Tooltip>
                  <Tooltip title="隐藏其他">
                    <Button disabled={disabled || !hasSelection} onClick={onHideOthers} icon={<Icon type="icon-nav-missReverse" />} />
                  </Tooltip>
                </Space.Compact>
                <Space.Compact>
                  <Tooltip title="撤回">
                    <Button disabled={disabled || !canUndo} onClick={onUndo} icon={<Icon type="icon-nav-Revoke" />} />
                  </Tooltip>
                  <Tooltip title="重做">
                    <Button disabled={disabled || !canRedo} onClick={onRedo} icon={<Icon type="icon-nav-Redo" />} />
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
            disabled={disabled}
            onChange={e => setSearchValue(e.target.value)}
            onPressEnter={() => onSearch(searchValue)}
          />
          <Popover
            content={renderSnapshotContent()}
            title="快照"
            trigger={disabled ? [] : 'click'}
            open={!disabled && snapshotOpen}
            onOpenChange={(open) => {
              if (disabled) return;
              setSnapshotOpen(open);
            }}
          >
            <Tooltip title="快照">
              <Button disabled={disabled} icon={<Icon type="icon-graph-snapshot" />} />
            </Tooltip>
          </Popover>
          <Popover
            content={
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <Button type="text" disabled={disabled} onClick={() => onExport('csv')}>导出CSV</Button>
                <Button type="text" disabled={disabled} onClick={() => onExport('png')}>导出PNG</Button>
              </div>
            }
            trigger={disabled ? [] : 'click'}
          >
            <Button disabled={disabled} icon={<Icon type="icon-console-export" />} />
          </Popover>
        </Space>
      </div>
    </div>
  );
};

export default SearchToolbar;
