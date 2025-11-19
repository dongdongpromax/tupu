import { useState } from 'react';
import { Tabs } from 'antd';
import { useI18n } from '@vesoft-inc/i18n';
import styles from './index.module.less';
import Schema from '@app/pages/Schema';
import SketchModeling from '@app/pages/SketchModeling';

const SchemaMerged = () => {
  const { intl } = useI18n();
  const [activeKey, setActiveKey] = useState<string>('schema');
  return (
    <div className={styles.schemaMerged}>
      <Tabs
        activeKey={activeKey}
        onChange={setActiveKey}
        items={[
          {
            key: 'schema',
            label: intl.get('common.schema'),
            children: <Schema />,
          },
          {
            key: 'sketch',
            label: intl.get('common.sketch'),
            children: <SketchModeling />,
          },
        ]}
      />
    </div>
  );
};

export default SchemaMerged;
