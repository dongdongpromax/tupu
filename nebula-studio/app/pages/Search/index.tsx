// Search 页面：承载搜索与分析视图的主入口，负责：
// - 左侧操作栏（OperationSidebar）
// - 顶部工具栏（SearchToolbar）
// - 画布容器（GraphCanvas），以及 2D/3D 视图（SketchView/ThreeView）的初始化与切换
// - 右键菜单与详情展示、仅显示/隐藏选中、下载图片等通用操作
import { useCallback, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { useHistory } from 'react-router-dom';
import { trackPageView } from '@app/utils/stat';
import SpaceSelect from '../SpaceSelect';

const SearchPage: React.FC = () => {
  const history = useHistory();

  useEffect(() => {
    trackPageView('/search');
  }, []);

  const onSelectSpace = useCallback(
    async (space: string) => {
      history.push(`/search/graph/${space}`);
    },
    [history],
  );

  return <SpaceSelect onSelect={onSelectSpace} />;
};

export default observer(SearchPage);
