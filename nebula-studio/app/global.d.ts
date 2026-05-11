declare module '*.svg';
declare module '*.png';
declare module '*.jpg';
declare module '*.jpeg';
declare module '*.gif';
declare module '*.bmp';
declare module '*.tiff';
declare module '*.less';
declare module '@vesoft-inc/icons/lib/NebulaGraph-Explorer/svg-tpl.cjs' {
  const value: string;
  export default value;
}

interface Window {
  gConfig: {
    databaseName: string;
    appInstance: 'single' | 'multi';
  };
  __ngqlRunner__: any;
}
