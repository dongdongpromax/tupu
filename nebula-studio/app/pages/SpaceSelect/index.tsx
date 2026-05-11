import React, { useEffect, useState } from 'react';
import { Spin, Empty, Button, Row, Col, Tag } from 'antd';
import { observer } from 'mobx-react-lite';
import { useStore } from '@app/stores';
import { useI18n } from '@vesoft-inc/i18n';
import { useHistory } from 'react-router-dom';
import { ArrowRightOutlined, DeploymentUnitOutlined } from '@ant-design/icons';
import axios from 'axios';
import cls from 'classnames';
import styles from './index.module.less';

interface IProps {
  onSelect: (space: string) => void;
}

const DEFAULT_SEARCH_SPACES = ['beijing_demo', 'beijing_test'];

const mergeDefaultSpaces = (spaces: string[]) => {
  const uniqueSpaces = new Set([...DEFAULT_SEARCH_SPACES, ...spaces]);
  return Array.from(uniqueSpaces);
};

const SpaceSelect: React.FC<IProps> = ({ onSelect }) => {
  const { schema } = useStore();
  const { intl } = useI18n();
  const history = useHistory();
  const [loading, setLoading] = useState(false);
  const [spaces, setSpaces] = useState<string[]>([]);

  const gradients = [
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    'linear-gradient(135deg, #2af598 0%, #009efd 100%)',
    'linear-gradient(135deg, #6a11cb 0%, #2575fc 100%)',
    'linear-gradient(135deg, #ff9a9e 0%, #fecfef 99%, #fecfef 100%)',
    'linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)',
    'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)',
    'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
    'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
  ];

  useEffect(() => {
    loadSpaces();
  }, []);

  const loadSpaces = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/data/getQuery');
      const data = res.data as any;
      if (res.status === 200 && data?.code === 200) {
        const spaceList = data.data?.graphs || [];
        setSpaces(mergeDefaultSpaces(spaceList).sort());
      } else {
        // Fallback to original method
        const { code, data } = await schema.getSpaces();
        if (code === 0) {
          const spaceList = data?.sort() || [];
          if (spaceList.length === 0) {
            setSpaces(DEFAULT_SEARCH_SPACES);
          } else {
            setSpaces(mergeDefaultSpaces(spaceList).sort());
          }
        } else {
          setSpaces(DEFAULT_SEARCH_SPACES);
        }
      }
    } catch (error) {
      console.error('Failed to fetch graphs from /data/getQuery, falling back to schema.getSpaces', error);
      const { code, data } = await schema.getSpaces();
      if (code === 0) {
        const spaceList = data?.sort() || [];
        if (spaceList.length === 0) {
          setSpaces(DEFAULT_SEARCH_SPACES);
        } else {
          setSpaces(mergeDefaultSpaces(spaceList).sort());
        }
      } else {
        setSpaces(DEFAULT_SEARCH_SPACES);
      }
    }
    setLoading(false);
  };

  return (
    <div className={styles.spaceSelectPage}>
      <div className={styles.header}>
        <div className={styles.titleLine}>
          <span className={styles.titleText}>{intl.get('common.space')}</span>
        </div>
      </div>
      <div className={styles.content}>
        {loading ? (
          <div className={styles.loading}>
            <Spin tip="Loading..." />
          </div>
        ) : (
          <div className={styles.docBox}>
            {spaces.length > 0 ? (
              <Row className={styles.moduleIntro} gutter={[24, 24]}>
                {spaces.map((item, index) => (
                  <Col xs={24} sm={12} md={8} lg={8} xl={6} key={item}>
                    <div className={cls(styles.moduleItem, styles.withCover)} onClick={() => onSelect(item)}>
                      <div className={styles.coverWrapper}>
                        <div
                          className={styles.cover}
                          style={{
                            background: gradients[index % gradients.length],
                          }}
                        >
                          <DeploymentUnitOutlined className={styles.coverIcon} />
                        </div>
                      </div>
                      <div className={styles.withCoverContent}>
                        <div className={styles.contentHeader}>
                          <div className={styles.tagWrapper}>
                            <Tag color="blue" style={{ borderRadius: '4px', border: 'none', fontWeight: 600 }}>
                              {item === 'demo' ? 'Demo' : 'Space'}
                            </Tag>
                          </div>
                        </div>
                        <div className={styles.contentTitle}>{item === 'demo' ? intl.get('welcome.demos') : item}</div>
                        <div className={styles.contentDescription}>
                          <span className={styles.descInner}>
                            {item === 'demo' ? intl.get('doc.basketballplayerIntro') : ''}
                          </span>
                        </div>
                        <div className={styles.contentFooter}>
                          <span className={styles.footerText}>
                            <span className={styles.statusDot} />
                            Status: <span style={{ color: '#262626', fontWeight: 500, marginLeft: 4 }}>Active</span>
                          </span>
                          <div className={styles.actionWrapper}>
                            <Button type="primary" className={styles.action}>
                              {intl.get('common.enter')}
                              <ArrowRightOutlined style={{ marginLeft: 8 }} />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Col>
                ))}
              </Row>
            ) : (
              <div className={styles.emptyWrapper}>
                <Empty
                  description={<span style={{ color: '#8c8c8c', fontSize: '16px' }}>{intl.get('sketch.noData')}</span>}
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                >
                  <Button
                    type="primary"
                    size="large"
                    style={{ borderRadius: '8px', fontWeight: 600, marginTop: '16px' }}
                    onClick={() => history.push('/schema-merged')}
                  >
                    {intl.get('schema.createSpace')}
                  </Button>
                </Empty>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default observer(SpaceSelect);
