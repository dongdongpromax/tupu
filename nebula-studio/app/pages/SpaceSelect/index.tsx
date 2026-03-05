import React, { useEffect, useState } from 'react';
import { Spin, Empty, Button, Row, Col, Tag } from 'antd';
import { observer } from 'mobx-react-lite';
import { useStore } from '@app/stores';
import { useI18n } from '@vesoft-inc/i18n';
import { useHistory } from 'react-router-dom';
import { ArrowRightOutlined, DatabaseOutlined, ApartmentOutlined } from '@ant-design/icons';
import axios from 'axios';
import cls from 'classnames';
import styles from './index.module.less';

interface IProps {
  onSelect: (space: string) => void;
}

const SpaceSelect: React.FC<IProps> = ({ onSelect }) => {
  const { schema } = useStore();
  const { intl } = useI18n();
  const history = useHistory();
  const [loading, setLoading] = useState(false);
  const [spaces, setSpaces] = useState<string[]>([]);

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
        setSpaces(spaceList.sort());
      } else {
        // Fallback to original method
        const { code, data } = await schema.getSpaces();
        if (code === 0) {
          const spaceList = data?.sort() || [];
          if (spaceList.length === 0) {
            setSpaces(['demo']);
          } else {
            setSpaces(spaceList);
          }
        } else {
          setSpaces(['demo']);
        }
      }
    } catch (error) {
      console.error('Failed to fetch graphs from /data/getQuery, falling back to schema.getSpaces', error);
      const { code, data } = await schema.getSpaces();
      if (code === 0) {
        const spaceList = data?.sort() || [];
        if (spaceList.length === 0) {
          setSpaces(['demo']);
        } else {
          setSpaces(spaceList);
        }
      } else {
        setSpaces(['demo']);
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
            <div className={styles.header}>{intl.get('console.selectSpace')}</div>
            {spaces.length > 0 ? (
              <Row className={styles.moduleIntro} gutter={[24, 24]}>
                {spaces.map((item) => (
                  <Col xs={24} sm={12} md={8} lg={8} xl={6} key={item}>
                    <div className={cls(styles.moduleItem, styles.withCover)} onClick={() => onSelect(item)}>
                      <div className={styles.coverWrapper}>
                        <div
                          className={styles.cover}
                          style={{
                            backgroundImage: `url(${process.env.CDN_PATH || '/'}images/welcome/basketballplayer.png)`,
                          }}
                        />
                      </div>
                      <div className={styles.withCoverContent}>
                        <div className={styles.contentHeader}>
                          <div className={styles.tagWrapper}>
                            <Tag color="blue" style={{ borderRadius: '4px', border: 'none', fontWeight: 600 }}>
                              {item === 'demo' ? 'Demo' : 'Space'}
                            </Tag>
                          </div>
                          <div className={styles.infoWrapper}>
                            <span>
                              <ApartmentOutlined style={{ marginRight: 6, color: '#1d39c4' }} />
                              {intl.get('import.edgeText')}
                              <strong>-</strong>
                            </span>
                            <span>
                              <DatabaseOutlined style={{ marginRight: 6, color: '#1d39c4' }} />
                              {intl.get('import.vertexText')}
                              <strong>-</strong>
                            </span>
                          </div>
                        </div>
                        <div className={styles.contentTitle}>{item === 'demo' ? intl.get('welcome.demos') : item}</div>
                        <div className={styles.contentDescription}>
                          <span className={styles.descInner}>
                            {item === 'demo' ? intl.get('doc.basketballplayerIntro') : intl.get('console.selectSpace')}
                          </span>
                        </div>
                        <div className={styles.contentFooter}>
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
