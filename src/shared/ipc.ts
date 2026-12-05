import type {
  AnalysisProgressEvent,
  ImpactResult,
  IpcResult,
  LintRuleDoc,
  RuleSeverity,
  SnapshotDiff,
  SnapshotDoc,
  SnapshotGraphDoc,
  SnapshotListItem,
  SymbolEdge,
  SymbolNode,
  WorkspaceDoc
} from './types';

// Danh sách 16 kênh IPC chuẩn giữa Renderer và Main Process
export const IPC_CHANNELS = {
  WORKSPACE_SELECT_DIR: 'workspace:selectDir',
  WORKSPACE_OPEN: 'workspace:open',
  WORKSPACE_LIST: 'workspace:list',
  WORKSPACE_UPDATE_CONFIG: 'workspace:updateConfig',
  ANALYSIS_START: 'analysis:start',
  ANALYSIS_PROGRESS: 'analysis:progress',
  ANALYSIS_DRILLDOWN: 'analysis:drilldown',
  ANALYSIS_IMPACT: 'analysis:impact',
  RULES_LIST: 'rules:list',
  RULES_UPSERT: 'rules:upsert',
  RULES_DELETE: 'rules:delete',
  SNAPSHOT_LIST: 'snapshot:list',
  SNAPSHOT_GET: 'snapshot:get',
  SNAPSHOT_DIFF: 'snapshot:diff',
  EXPORT_GRAPH_IMAGE: 'export:graphImage',
  EXPORT_REPORT_JSON: 'export:reportJson'
} as const;

export type IpcChannelName = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];

// Hợp đồng API an toàn được phơi bày qua contextBridge cho giao diện React
export interface GraphLintApi {
  workspace: {
    selectDir: () => Promise<IpcResult<{ canceled: boolean; rootPath?: string }>>;
    open: (input: {
      rootPath: string;
      ignorePatterns?: string[];
    }) => Promise<IpcResult<{ workspace: WorkspaceDoc; latestSnapshot?: SnapshotListItem }>>;
    list: () => Promise<IpcResult<{ workspaces: WorkspaceDoc[] }>>;
    updateConfig: (input: {
      workspaceId: string;
      ignorePatterns: string[];
    }) => Promise<IpcResult<{ workspace: WorkspaceDoc }>>;
  };
  analysis: {
    start: (input: {
      workspaceId: string;
      saveSnapshot?: boolean;
    }) => Promise<IpcResult<{ snapshot: SnapshotDoc; graph: SnapshotGraphDoc }>>;
    onProgress: (listener: (event: AnalysisProgressEvent) => void) => () => void;
    drilldown: (input: {
      workspaceId: string;
      filePath: string;
    }) => Promise<
      IpcResult<{ filePath: string; symbols: SymbolNode[]; internalEdges: SymbolEdge[] }>
    >;
    impact: (input: {
      snapshotId: string;
      targetNodeIds: string[];
      maxDepth?: number;
    }) => Promise<IpcResult<ImpactResult>>;
  };
  rules: {
    list: (input: { workspaceId: string }) => Promise<IpcResult<{ rules: LintRuleDoc[] }>>;
    upsert: (input: {
      workspaceId: string;
      ruleId?: string;
      name: string;
      fromPattern: string;
      toPattern: string;
      severity: RuleSeverity;
      enabled: boolean;
    }) => Promise<IpcResult<{ rule: LintRuleDoc }>>;
    delete: (input: {
      workspaceId: string;
      ruleId: string;
    }) => Promise<IpcResult<{ deleted: boolean }>>;
  };
  snapshot: {
    list: (input: {
      workspaceId: string;
      limit?: number;
    }) => Promise<IpcResult<{ snapshots: SnapshotListItem[] }>>;
    get: (input: {
      snapshotId: string;
    }) => Promise<IpcResult<{ snapshot: SnapshotDoc; graph: SnapshotGraphDoc }>>;
    diff: (input: {
      baseSnapshotId: string;
      targetSnapshotId: string;
    }) => Promise<IpcResult<SnapshotDiff>>;
  };
  export: {
    graphImage: (input: {
      format: 'png' | 'svg';
      content: string;
      defaultFileName: string;
    }) => Promise<IpcResult<{ filePath: string }>>;
    reportJson: (input: {
      snapshotId: string;
      defaultFileName: string;
    }) => Promise<IpcResult<{ filePath: string }>>;
  };
}
