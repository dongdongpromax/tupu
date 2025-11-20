import React, { useEffect, useImperativeHandle, forwardRef, useCallback } from 'react';
import { NODE_RADIUS } from '@app/config/sketch';
import { makeLineSort } from '@app/config/sketch';

export interface SketchViewHandle {
  applyOverview: (type?: string) => void;
  applyNormal: () => void;
}

interface Props {
  editorRef: React.RefObject<HTMLDivElement>;
  sketchModel: any;
  onEmptyData: () => void;
  onContextMenu: (x: number, y: number, target?: any) => void;
}

const SketchView = forwardRef<SketchViewHandle, Props>(({ editorRef, sketchModel, onEmptyData, onContextMenu }, ref) => {
  const applyOverview = useCallback((type?: string) => {
    const editor = sketchModel.editor;
    if (!editor || !editorRef.current) return;
    const data = editor.schema.getData();
    const rect = editorRef.current.getBoundingClientRect();
    let nodes: any[] = [];
    const list = data.nodes || [];
    if ((type || 'circle') === 'grid') {
      const n = list.length || 1;
      const cols = Math.ceil(Math.sqrt(n));
      const rows = Math.ceil(n / cols);
      const cw = rect.width / cols;
      const ch = rect.height / rows;
      nodes = list.map((n: any, i: number) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = col * cw + cw / 2 - (n.width || NODE_RADIUS * 2) / 2;
        const y = row * ch + ch / 2 - (n.height || NODE_RADIUS * 2) / 2;
        return { ...n, x, y };
      });
    } else if (type === 'hierarchy') {
      const n = list.length || 1;
      const levels = Math.min(4, Math.ceil(Math.sqrt(n)));
      const per = Math.ceil(n / levels);
      const spacingY = Math.max(120, rect.height / (levels + 1));
      const spacingX = Math.max(120, rect.width / (per + 1));
      nodes = list.map((n: any, i: number) => {
        const level = Math.floor(i / per);
        const idx = i % per;
        const x = spacingX * (idx + 1) - (n.width || NODE_RADIUS * 2) / 2;
        const y = spacingY * (level + 1) - (n.height || NODE_RADIUS * 2) / 2;
        return { ...n, x, y };
      });
    } else {
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const radius = Math.max(80, Math.min(cx, cy) - 40);
      nodes = list.map((n: any, i: number, arr: any[]) => {
        const angle = (2 * Math.PI * i) / Math.max(arr.length, 1);
        return { ...n, x: cx + radius * Math.cos(angle) - (n.width || NODE_RADIUS * 2) / 2, y: cy + radius * Math.sin(angle) - (n.height || NODE_RADIUS * 2) / 2 };
      });
    }
    const lines = data.lines || [];
    makeLineSort(lines as any);
    editor.schema.setData({ nodes, lines });
    editor.graph.line.update();
    editor.controller.autoFit();
  }, [sketchModel.editor, editorRef.current]);

  const applyNormal = useCallback(() => {
    const editor = sketchModel.editor;
    if (!editor) return;
    editor.schema.format();
    editor.graph.line.update();
    editor.controller.autoFit();
  }, [sketchModel.editor]);

  useImperativeHandle(ref, () => ({ applyOverview, applyNormal }), [applyOverview, applyNormal]);
  useEffect(() => {
    let onContext: any = null;
    let canceled = false;
    const waitAndInit = () => {
      if (canceled) return;
      const el = editorRef.current;
      if (!el) {
        setTimeout(waitAndInit, 50);
        return;
      }
      const doInit = async () => {
        await sketchModel.initEditor({ container: el as any, options: { dom: el as any, mode: 'view' } });
        if (canceled) return;
        onContext = (e: MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          const rect = el.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          const data = sketchModel.editor?.schema?.getData?.();
          let target = undefined as any;
          const nodes = (data?.nodes || []) as any[];
          for (let i = nodes.length - 1; i >= 0; i--) {
            const n = nodes[i];
            const nx = n.x || 0;
            const ny = n.y || 0;
            const w = n.width || NODE_RADIUS * 2;
            const h = n.height || NODE_RADIUS * 2;
            if (x >= nx && x <= nx + w && y >= ny && y <= ny + h) {
              target = { type: 'node', data: n };
              break;
            }
          }
          if (target) {
            onContextMenu(x, y, target);
          }
        };
        el.addEventListener('contextmenu', onContext as any);
        const tryRender = () => {
          const rect = el.getBoundingClientRect();
          if (rect && rect.width > 0 && rect.height > 0) {
            const data = sketchModel.editor?.schema?.getData?.();
            if (!data?.nodes?.length && !data?.lines?.length) {
              onEmptyData();
            }
          } else {
            setTimeout(tryRender, 50);
          }
        };
        requestAnimationFrame(tryRender);
      };
      doInit();
    };
    waitAndInit();
    return () => {
      canceled = true;
      const el = editorRef.current;
      if (el && onContext) {
        el.removeEventListener('contextmenu', onContext as any);
      }
    };
  }, []);
  return null;
});

export default SketchView;