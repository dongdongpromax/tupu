import { lazy } from 'react';
import Setting from '../Setting';

const Schema = lazy(() => import('@app/pages/Schema'));
const Console = lazy(() => import('@app/pages/Console'));
const SpaceCreate = lazy(() => import('@app/pages/Schema/SpaceCreate'));
const SchemaConfig = lazy(() => import('@app/pages/Schema/SchemaConfig'));
const Import = lazy(() => import('@app/pages/Import'));
const TaskCreate = lazy(() => import('@app/pages/Import/TaskCreate'));
const SketchModeling = lazy(() => import('@app/pages/SketchModeling'));
const Welcome = lazy(() => import('@app/pages/Welcome'));
const SchemaMerged = lazy(() => import('@app/pages/SchemaMerged/index'));
const Search = lazy(() => import('@app/pages/Search/index.tsx'));
const Explore = lazy(() => import('@app/pages/Explore/index.tsx'));

export const RoutesList = [
  {
    path: '/schema-merged',
    component: SchemaMerged,
    exact: true,
  },
  {
    path: '/schema',
    component: Schema,
    exact: true,
  },
  {
    path: '/console',
    component: Console,
    exact: true,
  },
  {
    path: '/schema/space/create',
    component: SpaceCreate,
    exact: true,
  },
  {
    path: '/schema/:type?/:action?/:module?',
    component: SchemaConfig,
  },
  {
    path: '/import/create',
    component: TaskCreate,
    exact: true,
  },
  {
    path: '/import/edit/:id',
    component: TaskCreate,
    exact: true,
  },
  {
    path: '/import/:type?',
    component: Import,
  },
  {
    path: '/sketch',
    component: SketchModeling,
    exact: true,
  },
  {
    path: '/welcome',
    component: Welcome,
    exact: true,
  },
  {
    path: '/setting',
    component: Setting,
    exact: true,
  },
  {
    path: '/search',
    component: Search,
    exact: true,
  },
  {
    path: '/search/graph/:graphName',
    component: Explore,
    exact: true,
  },
];

export const MENU_LIST = [
  {
    key: 'welcome',
    path: '/welcome',
    track: {
      category: 'navigation',
      action: 'view_welcome',
      label: 'from_navigation',
    },
    icon: 'icon-studio-nav-console',
    intlKey: 'doc.welcome',
  },
  {
    key: 'schema-merged',
    path: '/schema-merged',
    track: {
      category: 'navigation',
      action: 'view_schema_merged',
      label: 'from_navigation',
    },
    icon: 'icon-studio-nav-schema',
    intlKey: 'common.schema',
  },
  {
    key: 'import',
    path: '/import/tasks',
    track: {
      category: 'navigation',
      action: 'view_import',
      label: 'from_navigation',
    },
    icon: 'icon-studio-nav-import',
    intlKey: 'common.import',
  },
  {
    key: 'console',
    path: '/console',
    track: {
      category: 'navigation',
      action: 'view_console',
      label: 'from_navigation',
    },
    icon: 'icon-studio-nav-console',
    intlKey: 'common.console',
  },
  {
    key: 'search',
    path: '/search',
    track: {
      category: 'navigation',
      action: 'view_search',
      label: 'from_navigation',
    },
    icon: 'icon-studio-nav-console',
    intlKey: 'common.search',
  },
];
