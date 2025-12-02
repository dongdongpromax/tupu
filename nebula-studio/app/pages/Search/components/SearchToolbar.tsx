import React, { useState } from 'react';
import { Button, Segmented, Tooltip, App, Input, Select, Popover, InputNumber, Checkbox, Space } from 'antd';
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

  if (viewMode === '3d') {
    return (
      <div className={styles.header}>
        <div className={styles.toolBar} style={{ flexShrink: 0 }}>
          <div className={styles.toolGroup}>
            <span className={styles.toolLabel}>{intl.get('search.mode')}</span>
            <Segmented
              className={styles['search-header']}
              options={[
                { label: '2D', value: '2D' },
                { label: '3D', value: '3D' },
              ]}
              onChange={onViewChange}
              value="3D"
            />
          </div>
          <div className={styles.groupDivider} />
        </div>

        <div className={`${styles.toolBar} ${styles.toolGroupsScrollable}`}>
           <div className={styles.toolGroup}>
              <span className={styles.toolLabel}>{intl.get('search.overview')}</span>
              <Popover
                  placement="bottom"
                  content={
                    <div className={styles.layoutList}>
                       <div className={styles.layoutItem} onClick={onOverview}>BirdView</div>
                    </div>
                  }
              >
                 <Button className={styles.birdViewBtn}>
                    <Icon type="icon-topbar-BirdView" />
                    <Icon type="icon-list-down" style={{ fontSize: 10, marginLeft: 4 }} />
                 </Button>
              </Popover>
           </div>
           <div className={styles.groupDivider} />
           
           <div className={styles.toolGroup}>
             <span className={styles.toolLabel}>画质</span>
             <Select 
               size="small"
               defaultValue="normal"
               style={{ width: 80 }}
               options={[
                 { label: '普通', value: 'normal' },
                 { label: '高清', value: 'high' }
               ]}
               onChange={(val) => {
                 message.info(`Switched to ${val} quality`);
               }}
             />
           </div>
           
           <Button type="link" onClick={onReheat} style={{ color: '#2f3a4a' }}>
             重新受力
           </Button>
           
           <Tooltip title="View 3D Info">
             <Button type="text" onClick={() => message.info('View 3D Info')}>
               <Icon type="icon-image-icon12" style={{ fontSize: 18 }} />
             </Button>
           </Tooltip>
        </div>
        
        <div className={`${styles.toolBar} ${styles.toolRight}`}>
          <div className={styles.btnsOperation}>
            <Input 
              prefix={<Icon type="icon-canvas-search" />} 
              placeholder="请输入VID或节点属性值查询"
              className={styles.canvasSearchInput}
              style={{ width: 220 }}
            />
            <Tooltip title={intl.get('search.export')}>
              <Button>
                <Icon type={'icon-console-export'} />
              </Button>
            </Tooltip>
          </div>
        </div>
      </div>
    );
  }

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
    <div className={styles.header}>
      {/* Fixed View Mode Section */}
      <div className={styles.toolBar} style={{ flexShrink: 0 }}>
        <div className={styles.toolGroup}>
          <span className={styles.toolLabel}>{intl.get('search.mode')}</span>
          <Segmented
            className={styles['search-header']}
            options={[
              { label: '2D', value: '2D' },
              { label: '3D', value: '3D' },
            ]}
            onChange={onViewChange}
            value={viewMode === '3d' ? '3D' : '2D'}
          />
        </div>
        <div className={styles.groupDivider} />
      </div>

      {/* Scrollable Tools Section */}
      <div className={`${styles.toolBar} ${styles.toolGroupsScrollable}`}>
        <div className={styles.toolGroup}>
          <span className={styles.toolLabel}>{intl.get('search.overview')}</span>
          <Tooltip title={intl.get('search.overview')}>
            <Button disabled>
              <Icon type={'icon-topbar-BirdView'} />
            </Button>
          </Tooltip>
        </div>
        <div className={styles.groupDivider} />

        <div className={styles.toolGroup}>
          <span className={styles.toolLabel}>{intl.get('search.auto')}</span>
          <Tooltip title="根据出入度权重动态调整点大小">
            <Button onClick={onSetNodeSizeByWeight}>
              <Icon type={'icon-topbar-autoSize'} />
            </Button>
          </Tooltip>
          <Tooltip title="重置点的大小">
            <Button onClick={onResetNodeSize}>
              <Icon type={'icon-topbar-resetSize'} />
            </Button>
          </Tooltip>
          <Tooltip title="边聚合">
            <Button onClick={onEdgeClustering}>
              <Icon type={'icon-topbar-autoEdgeClustering'} />
            </Button>
          </Tooltip>
          <Tooltip title="取消边聚合">
            <Button onClick={onCancelEdgeClustering}>
              <Icon type={'icon-topbar-cancelAutoEdgeClustering'} />
            </Button>
          </Tooltip>
        </div>
        <div className={styles.groupDivider} />

        <div className={styles.toolGroup}>
          <span className={styles.toolLabel}>{intl.get('search.monitor')}</span>
          <Tooltip title="孤立点">
            <Button onClick={onIsolatedVertex}>
              <Icon type={'icon-topbar-isolatedVertex'} />
            </Button>
          </Tooltip>
          <Tooltip title="悬边">
            <Button onClick={onHangEdge}>
              <Icon type={'icon-topbar-hangEdge'} />
            </Button>
          </Tooltip>
          <Tooltip title="环检测">
            <Button onClick={onCycleDetection}>
              <Icon type={'icon-topbar-circle'} />
            </Button>
          </Tooltip>
          <Popover
            content={renderNStepContent()}
            title="N步节点检测"
            trigger="click"
            open={nStepOpen}
            onOpenChange={setNStepOpen}
          >
            <Tooltip title="N步节点检测">
              <Button disabled={!hasSelection}>
                <Icon type={'icon-topbar-relations'} />
              </Button>
            </Tooltip>
          </Popover>
        </div>
        <div className={styles.groupDivider} />

        <div className={styles.toolGroup}>
          <span className={styles.toolLabel}>{intl.get('search.aggregation')}</span>
          <Tooltip title="选择性边聚合">
            <Button disabled={!hasMultiSelection} onClick={onEdgeClusteringSelected}>
              <Icon type={'icon-topbar-edgeClustering'} />
            </Button>
          </Tooltip>
          <Tooltip title="节点取消边聚合">
            <Button disabled={!hasSelection} onClick={onCancelEdgeClusteringSelected}>
              <Icon type={'icon-topbar-cancelEdgeClustering'} />
            </Button>
          </Tooltip>
        </div>
        <div className={styles.groupDivider} />

        <div className={styles.toolGroup}>
          <span className={styles.toolLabel}>{intl.get('search.edit')}</span>
          <Tooltip title="隐藏">
            <Button disabled={!hasSelection} onClick={onHideSelected}>
              <Icon type={'icon-nav-miss'} />
            </Button>
          </Tooltip>
          <Tooltip title="隐藏其他">
            <Button disabled={!hasSelection} onClick={onHideOthers}>
              <Icon type={'icon-nav-missReverse'} />
            </Button>
          </Tooltip>
          <Tooltip title="撤回">
            <Button disabled={!canUndo} onClick={onUndo}>
              <Icon type={'icon-nav-Revoke'} />
            </Button>
          </Tooltip>
          <Tooltip title="重做">
            <Button disabled={!canRedo} onClick={onRedo}>
              <Icon type={'icon-nav-Redo'} />
            </Button>
          </Tooltip>
        </div>
      </div>

      <div className={`${styles.toolBar} ${styles.toolRight}`}>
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
            <Button>
              <Icon type={'icon-graph-snapshot'} />
            </Button>
          </Tooltip>
        </Popover>
        <Popover
          content={
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <Button type="text" onClick={() => onExport('csv')}>导出CSV</Button>
              <Button type="text" onClick={() => onExport('png')}>导出PNG</Button>
            </div>
          }
          trigger="hover"
        >
          <Button>
            <Icon type={'icon-console-export'} />
          </Button>
        </Popover>
      </div>
    </div>
  );
};

export default SearchToolbar;
