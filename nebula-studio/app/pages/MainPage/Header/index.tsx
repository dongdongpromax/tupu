import { Layout } from 'antd';
import { observer } from 'mobx-react-lite';
import { useStore } from '@app/stores';
import HelpMenu from './HelpMenu';
import styles from './index.module.less';
const { Header } = Layout;

const PageHeader = () => {
  const {
    global: { username, host },
  } = useStore();

  return (
    <Header className={styles.studioHeader}>
      {host && username ? (
        <>
          <HelpMenu />
        </>
      ) : (
        <HelpMenu />
      )}
    </Header>
  );
};

export default observer(PageHeader);
