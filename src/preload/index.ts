import { contextBridge, ipcRenderer } from 'electron';
import type { IpcRendererEvent } from 'electron';
import { IPC_CHANNELS } from '@shared/ipc';
import type { GraphLintApi } from '@shared/ipc';
import type { AnalysisProgressEvent } from '@shared/types';

// Cầu nối API trắng an toàn chỉ phơi bày các kênh đã khai báo trong hợp đồng IPC
const graphlintApi: GraphLintApi = {
  workspace: {
    selectDir: () => ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_SELECT_DIR),
    open: (input) => ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_OPEN, input),
    list: () => ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_LIST),
    updateConfig: (input) => ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_UPDATE_CONFIG, input)
  },
  analysis: {
    start: (input) => ipcRenderer.invoke(IPC_CHANNELS.ANALYSIS_START, input),
    onProgress: (listener) => {
      const handler = (_event: IpcRendererEvent, payload: AnalysisProgressEvent): void => {
        listener(payload);
      };
      ipcRenderer.on(IPC_CHANNELS.ANALYSIS_PROGRESS, handler);
      return () => {
        ipcRenderer.removeListener(IPC_CHANNELS.ANALYSIS_PROGRESS, handler);
      };
    },
    drilldown: (input) => ipcRenderer.invoke(IPC_CHANNELS.ANALYSIS_DRILLDOWN, input),
    impact: (input) => ipcRenderer.invoke(IPC_CHANNELS.ANALYSIS_IMPACT, input)
  },
  rules: {
    list: (input) => ipcRenderer.invoke(IPC_CHANNELS.RULES_LIST, input),
    upsert: (input) => ipcRenderer.invoke(IPC_CHANNELS.RULES_UPSERT, input),
    delete: (input) => ipcRenderer.invoke(IPC_CHANNELS.RULES_DELETE, input)
  },
  snapshot: {
    list: (input) => ipcRenderer.invoke(IPC_CHANNELS.SNAPSHOT_LIST, input),
    get: (input) => ipcRenderer.invoke(IPC_CHANNELS.SNAPSHOT_GET, input),
    diff: (input) => ipcRenderer.invoke(IPC_CHANNELS.SNAPSHOT_DIFF, input)
  },
  export: {
    graphImage: (input) => ipcRenderer.invoke(IPC_CHANNELS.EXPORT_GRAPH_IMAGE, input),
    reportJson: (input) => ipcRenderer.invoke(IPC_CHANNELS.EXPORT_REPORT_JSON, input)
  }
};

contextBridge.exposeInMainWorld('graphlint', graphlintApi);
