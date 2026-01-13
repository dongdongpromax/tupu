import React, { useEffect, useState } from 'react';
import { List, Spin, Empty, Button } from 'antd';
import { CloseOutlined, PlusOutlined } from '@ant-design/icons';
import { observer } from 'mobx-react-lite';
import { useStore } from '@app/stores';
import { useI18n } from '@vesoft-inc/i18n';
import { useHistory } from 'react-router-dom';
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
    setLoading(false);
  };

  const handleClose = () => {
    history.push('/welcome');
  };

  return (
    <div className={styles.spaceSelectPage}>
      <div className={styles.header}>
        <div className={styles.titleLine}>
          <span className={styles.titleText}>{intl.get('common.space')}</span>
          <CloseOutlined className={styles.closeIcon} onClick={handleClose} />
        </div>
      </div>
      <div className={styles.content}>
        <p className={styles.subTitle}>{intl.get('console.selectSpace')}</p>
        {loading ? (
          <div className={styles.loading}>
            <Spin tip="Loading..." />
          </div>
        ) : (
          <div className={styles.listWrapper}>
            {spaces.length > 0 ? (
              <List
                grid={{
                  gutter: 20,
                  xs: 1,
                  sm: 2,
                  md: 3,
                  lg: 4,
                  xl: 5,
                  xxl: 6,
                }}
                dataSource={spaces}
                renderItem={(item) => (
                  <List.Item>
                    <div className={styles.spaceCard} onClick={() => onSelect(item)}>
                      <div className={styles.cardContent}>
                        <PlusOutlined className={styles.plusIcon} />
                        <div className={styles.spaceName}>
                          {item === 'demo' ? intl.get('welcome.demos') : item}
                        </div>
                      </div>
                    </div>
                  </List.Item>
                )}
              />
            ) : (
              <Empty
                description={intl.get('sketch.noData')}
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              >
                <Button type="primary" onClick={() => history.push('/schema-merged')}>
                  {intl.get('schema.createSpace')}
                </Button>
              </Empty>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default observer(SpaceSelect);
