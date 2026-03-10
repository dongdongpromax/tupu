import React, { useState } from 'react';
import { Tooltip, Popover, Spin } from 'antd';
import Icon from '@app/components/Icon';
import styles from '../index.module.less';

interface Props {
  layout: string;
  onLayoutChange: (layout: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitView: () => void;
  onFullscreen: () => void;
  onGetThumbnail: () => Promise<string>;
  onConfig?: () => void;
  viewMode?: string;
  disabled?: boolean;
}

const layouts = [
  { label: '力导向图', value: 'force' },
  { label: '层次图', value: 'dagre' },
  { label: '层次图-水平方向', value: 'dagre-lr' },
  { label: '环形图', value: 'circle' },
  { label: '网格', value: 'grid' },
  { label: '神经网络', value: 'neural' },
  { label: '弹性辐射', value: 'radial' },
];

const CanvasToolbar: React.FC<Props> = ({
  layout,
  onLayoutChange,
  onZoomIn,
  onZoomOut,
  onFitView,
  onFullscreen,
  onGetThumbnail,
  onConfig,
  viewMode,
  disabled,
}) => {
  const [thumbnailUrl, setThumbnailUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);

  if (viewMode === '3d') {
    return null;
  }

  const handleThumbnailVisibleChange = async (visible: boolean) => {
    if (disabled) return;
    if (visible) {
      setLoading(true);
      try {
        const url = await onGetThumbnail();
        setThumbnailUrl(url);
      } catch (error) {
        console.warn('Get thumbnail failed', error);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className={styles.canvasToolbar}>
      <div className={styles.toolbarItem}>
        <Popover
          placement="left"
          trigger={disabled ? [] : 'hover'}
          content={
            <div className={styles.layoutList}>
              {layouts.map((l) => (
                <div
                  key={l.value}
                  className={`${styles.layoutItem} ${layout === l.value ? styles.active : ''}`}
                  onClick={() => {
                    if (disabled) return;
                    onLayoutChange(l.value);
                  }}
                >
                  {l.label}
                </div>
              ))}
            </div>
          }
        >
          <div className={styles.layoutSelect} style={disabled ? { cursor: 'not-allowed', opacity: 0.5 } : undefined}>
            <Icon type="icon-Thumbnail-graphView" className={styles.mainIcon} />
            <Icon type="icon-list-down" className={styles.displayIcon} />
          </div>
        </Popover>
      </div>

      <Tooltip title="全屏" placement="left">
        <div
          className={styles.toolbarItem}
          style={disabled ? { cursor: 'not-allowed', opacity: 0.5 } : undefined}
          onClick={disabled ? undefined : onFullscreen}
        >
          <Icon type="icon-Thumbnail-fullscreen" />
        </div>
      </Tooltip>

      <Tooltip title="放大图表" placement="left">
        <div
          className={styles.toolbarItem}
          style={disabled ? { cursor: 'not-allowed', opacity: 0.5 } : undefined}
          onClick={disabled ? undefined : onZoomIn}
        >
          <Icon type="icon-Thumbnail-zoomin" />
        </div>
      </Tooltip>

      <Tooltip title="缩小图表" placement="left">
        <div
          className={styles.toolbarItem}
          style={disabled ? { cursor: 'not-allowed', opacity: 0.5 } : undefined}
          onClick={disabled ? undefined : onZoomOut}
        >
          <Icon type="icon-Thumbnail-zoomout" />
        </div>
      </Tooltip>

      {onConfig && (
        <Tooltip title="可视化配置" placement="left">
          <div
            className={styles.toolbarItem}
            style={disabled ? { cursor: 'not-allowed', opacity: 0.5 } : undefined}
            onClick={disabled ? undefined : onConfig}
          >
            <Icon type="icon-navbar-setting" />
          </div>
        </Tooltip>
      )}

      <Popover
        placement="left"
        title="缩略图"
        trigger={disabled ? [] : 'hover'}
        onOpenChange={handleThumbnailVisibleChange}
        content={
          <div
            style={{
              width: 200,
              height: 150,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#f0f2f5',
            }}
          >
            {loading ? (
              <Spin />
            ) : thumbnailUrl ? (
              <img
                src={thumbnailUrl}
                alt="Thumbnail"
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
              />
            ) : (
              <span style={{ color: '#999', fontSize: 12 }}>暂无预览</span>
            )}
          </div>
        }
      >
        <div
          className={styles.toolbarItem}
          style={disabled ? { cursor: 'not-allowed', opacity: 0.5 } : undefined}
          onClick={disabled ? undefined : onFitView}
        >
          <Icon type="icon-Thumbnail-pack_up2" />
        </div>
      </Popover>
    </div>
  );
};

export default CanvasToolbar;
