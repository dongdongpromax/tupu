/**
 * 获取对象的通用显示名称
 * 优先级：properties.label -> label -> name -> id
 * 适用于 GraphVis 节点/边对象以及内部编辑器数据
 */
export const getDisplayName = (obj: any): string => {
  if (!obj) return '';
  const p = (obj as any).properties || {};
  return (p as any).label || (obj as any).label || (obj as any).name || (obj as any).id || '';
};