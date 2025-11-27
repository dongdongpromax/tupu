// SearchToolbar：页面顶部工具栏
// 职责：
// - 控制 2D/3D 模式切换
// - 控制布局选择（依据当前视图模式提供不同的布局项）
// - 触发概览、权重模拟（预留）、监控（预留）、编辑/保存（预留）等操作
import React from 'react';
import { Button, Segmented, Tooltip, App, Select } from 'antd';
import Icon from '@app/components/Icon';
import styles from '../index.module.less';

const SearchToolbar: React.FC<{
  intl: any;
  viewMode: '2d' | '3d' | 'overview';
  layout: string;
  onViewChange: (val: string | number) => void;
  onOverview: () => void;
  onLayoutChange: (val: string) => void;
}> = ({ intl, viewMode, layout, onViewChange, onOverview, onLayoutChange }) => {
  const { message } = App.useApp();
  return (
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
            value={viewMode === '3d' ? '3D' : '2D'}
          />
        </div>
        <div className={styles.groupDivider} />
        <div className={styles.toolGroup}>
          <span className={styles.toolLabel}>{intl.get('search.layout')}</span>
          <Select
            size="small"
            style={{ width: 140 }}
            value={layout}
            onChange={onLayoutChange}
            options={
              viewMode === '3d'
                ? [
                    { label: '球面', value: 'sphere' },
                    { label: '3D网格', value: 'grid3d' },
                  ]
                : [
                    { label: '层级关系图', value: 'hierarchy' },
                    { label: '流程图', value: 'flow' },
                    { label: '弧线关系图', value: 'arc' },
                    { label: 'sankey 桑基图', value: 'sankey' },
                    { label: '径向辐射树图', value: 'radial' },
                    { label: '紧凑树图', value: 'compactTree' },
                    { label: '缩进树图', value: 'indentTree' },
                    { label: '打包树图', value: 'pack' },
                    { label: '组织结构图', value: 'org' },
                    { label: '类思维脑图', value: 'mindMap' },
                    { label: '环形', value: 'circle' },
                    { label: '网格', value: 'grid' },
                    { label: '层次', value: 'hierarchy' },
                  ]
            }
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
              <Icon type={'icon-topbar-autoSize'} />
            </Button>
          </Tooltip>
          <Tooltip title={intl.get('search.weightOut')}>
            <Button onClick={() => message.info(intl.get('search.weightOut'))}>
              <Icon type={'icon-topbar-resetSize'} />
            </Button>
          </Tooltip>
        </div>
        <div className={styles.groupDivider} />
        <div className={styles.toolGroup}>
          <span className={styles.toolLabel}>{intl.get('search.monitor')}</span>
          <Tooltip title={intl.get('common.log')}>
            <Button onClick={() => message.info(intl.get('common.log'))}>
              <Icon type={'icon-topbar-isolatedVertex'} />
            </Button>
          </Tooltip>
          <Tooltip title={intl.get('common.table')}>
            <Button onClick={() => message.info(intl.get('common.table'))}>
              <Icon type={'icon-topbar-edgeClustering'} />
            </Button>
          </Tooltip>
          <Tooltip title={intl.get('common.graph')}>
            <Button onClick={() => message.info(intl.get('common.graph'))}>
              <Icon type={'icon-topbar-circle'} />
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
              <Icon type={'icon-list-left'} />
            </Button>
          </Tooltip>
          <Tooltip title={intl.get('common.continue')}>
            <Button onClick={() => message.info(intl.get('common.continue'))}>
              <Icon type={'icon-list-right'} />
            </Button>
          </Tooltip>
        </div>
      </div>
    </div>
  );
};

export default SearchToolbar;