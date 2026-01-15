import { Suspense, useEffect, useMemo, useState } from 'react';
import { Layout, Spin, Menu, Tooltip, Button } from 'antd';
import { MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons';
import { Link, useLocation } from 'react-router-dom';
import { Redirect, Route, Switch } from 'react-router-dom';
import { shouldAlwaysShowWelcome } from '@app/pages/Welcome';
import ErrorBoundary from '@app/components/ErrorBoundary';
import { MENU_LIST, RoutesList } from './routes';
import './index.less';

import Header from './Header';
import Icon from '@app/components/Icon';
import logo from '@app/static/images/etuo2.png';
import { useI18n } from '@vesoft-inc/i18n';
import llm from '@app/stores/llm';
const { Content, Sider } = Layout;

const MainPage = () => {
  const redirectPath = shouldAlwaysShowWelcome() ? '/welcome' : '/console';
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    llm.fetchConfig();
  }, []);
  return (
    <Layout className="nebulaStudioLayout">
      <Sider
        width={220}
        collapsedWidth={64}
        collapsed={collapsed}
        theme="light"
        className="studioSider"
        style={{ background: '#001529' }}
      >
        <div className="siderContent">
          <Link
            to="/welcome"
            className="siderLogo"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            {/* <img src={logo} alt="logo" height={32} /> */}
            <img src={logo} alt="logo" width={140} />
          </Link>
          <SidebarMenu />
        </div>
        <div className="siderFooter">
          <Tooltip title={collapsed ? '展开菜单' : '缩小菜单'}>
            <Button className="siderFooterBtn" onClick={() => setCollapsed(!collapsed)}>
              {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            </Button>
          </Tooltip>
        </div>
      </Sider>
      <Layout className="studioRightLayout">
        <Header />
        <Layout className="studioInnerLayout">
          <ErrorBoundary>
            <Switch>
              {RoutesList.map((route) => (
                <Route
                  path={route.path}
                  render={() => (
                    <>
                      <Suspense fallback={<Spin style={{ marginTop: 32 }} />}>
                        <Content className="studioContent">
                          <Route component={route.component} />
                        </Content>
                      </Suspense>
                    </>
                  )}
                  key={route.path}
                  exact={route.exact}
                />
              ))}
              <Redirect from="/" to={{ pathname: redirectPath, search: location.search }} />
            </Switch>
          </ErrorBoundary>
        </Layout>
      </Layout>
    </Layout>
  );
};

const SidebarMenu = () => {
  const { pathname } = useLocation();
  const [activeKey, setActiveKey] = useState<string>('');
  const { intl, currentLocale } = useI18n();
  useEffect(() => {
    const current = pathname.split('/')[1];
    setActiveKey(current);
  }, [pathname]);
  const items = useMemo(
    () =>
      MENU_LIST.map((item) => ({
        key: item.key,
        label: <Link to={item.path}>{intl.get(item.intlKey)}</Link>,
        icon: <Icon type={item.icon} />,
      })),
    [currentLocale],
  );
  return <Menu mode="inline" theme="dark" className="studioMenu" selectedKeys={[activeKey]} items={items} />;
};
export default MainPage;
