import React, { useState, useEffect } from 'react';
import { Tabs, Input } from 'antd';
import Icon from '@app/components/Icon';
import { getEdgeTypesComparison } from '../utils/service';
import styles from '../index.module.less';

interface Props {
  data: {
    nodes: any[];
    lines: any[];
  };
  onTagClick?: (tag: string) => void;
  onEdgeClick?: (type: string) => void;
  viewMode?: string;
  graphName?: string;
}

const SchemaPanel: React.FC<Props> = ({ data, onTagClick, onEdgeClick, graphName }) => {
  const [collapsed, setCollapsed] = useState(true);
  const [activeTab, setActiveTab] = useState('tag');
  const [edgeTypeMapping, setEdgeTypeMapping] = useState<Record<string, string>>({});

  useEffect(() => {
    if (graphName && !collapsed && activeTab === 'edge') {
      getEdgeTypesComparison(graphName).then((res) => {
        if (res.code === 200 && Array.isArray(res.data)) {
          const mapping: Record<string, string> = {};
          res.data.forEach((item: { localName: string; remoteName: string }) => {
            mapping[item.remoteName] = item.localName;
          });
          setEdgeTypeMapping(mapping);
        }
      });
    }
  }, [graphName, collapsed, activeTab]);

  // Group nodes by tag (using color as proxy for tag/style if tag name not available,
  // but usually nodes have 'tag' property or we group by name if it's a schema summary)
  // For this mock/demo, we'll assume nodes have a 'tag' or 'name' that represents their type.
  // In real Nebula Studio, node style is determined by tag.

  const tagGroups = React.useMemo(() => {
    const groups: Record<string, { color: string; count: number }> = {};
    (data.nodes || []).forEach((node) => {
      const tag = node.tag || node.name || 'default';
      if (!groups[tag]) {
        groups[tag] = { color: node.fill || '#ccc', count: 0 };
      }
      groups[tag].count++;
    });
    return Object.entries(groups).map(([name, info]) => ({ name, ...info }));
  }, [data.nodes]);

  const edgeGroups = React.useMemo(() => {
    const groups: Record<string, { count: number }> = {};
    (data.lines || []).forEach((edge) => {
      const type = edge.type || edge.name || 'default';
      if (!groups[type]) {
        groups[type] = { count: 0 };
      }
      groups[type].count++;
    });
    return Object.entries(groups).map(([name, info]) => ({ name, ...info }));
  }, [data.lines]);

  return (
    <>
      <div
        className={`${styles.schemaPanelToggle} ${collapsed ? styles.schemaPanelToggleCollapsed : ''}`}
        onClick={() => setCollapsed(!collapsed)}
        title={collapsed ? '展开统计' : '收起统计'}
      >
        <Icon type={collapsed ? 'icon-list-left' : 'icon-list-right'} />
      </div>
      <div className={`${styles.schemaPanel} ${collapsed ? styles.schemaPanelHidden : ''}`}>
        <div className={styles.schemaPanelHeader}>
          <span style={{ fontWeight: 500, fontSize: 14 }}>图模型统计</span>
        </div>
        <div className={styles.schemaContent}>
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={[
              {
                key: 'tag',
                label: 'Tag',
                children: (
                  <div className={styles.tabContent}>
                    <Input
                      placeholder="Search Tag"
                      prefix={<Icon type="icon-list-filter" />}
                      className={styles.searchInput}
                    />
                    <div className={styles.itemList}>
                      {tagGroups.map((group) => (
                        <div
                          key={group.name}
                          className={styles.schemaRow}
                          onClick={() => onTagClick?.(group.name)}
                          style={{ cursor: 'pointer' }}
                        >
                          <div className={styles.schemaItemSum}>
                            <div className={styles.schemaInfo}>
                              <div className={styles.schemaInfoLeft}>
                                <div className={styles.btnNodeStyleSet}>
                                  <span>
                                    <div className={styles.colorGroup}>
                                      <span className={styles.circle} style={{ backgroundColor: group.color }} />
                                    </div>
                                  </span>
                                </div>
                                <span className={styles.title}>{group.name}</span>
                              </div>
                              <div className={styles.schemaInfoBtns}>
                                <span className={styles.count}>{group.count}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ),
              },
              {
                key: 'edge',
                label: 'Edge',
                children: (
                  <div className={styles.tabContent}>
                    <Input
                      placeholder="Search Edge"
                      prefix={<Icon type="icon-list-filter" />}
                      className={styles.searchInput}
                    />
                    <div className={styles.itemList}>
                      {edgeGroups.map((group) => (
                        <div
                          key={group.name}
                          className={styles.schemaRow}
                          onClick={() => onEdgeClick?.(group.name)}
                          style={{ cursor: 'pointer' }}
                        >
                          <div className={styles.schemaItemSum}>
                            <div className={styles.schemaInfo}>
                              <div className={styles.edgeContent}>
                                <span className={styles.edgeStyle} />
                                <span title={group.name}>
                                  {edgeTypeMapping[group.name]
                                    ? `${edgeTypeMapping[group.name]} (${group.name})`
                                    : group.name}
                                </span>
                              </div>
                              <span className={styles.count}>{group.count}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>
    </>
  );
};

export default SchemaPanel;
