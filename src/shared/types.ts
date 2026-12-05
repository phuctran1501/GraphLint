// Tập mã lỗi chuẩn dùng chung giữa Electron Main, Worker và Renderer
export type GraphLintErrorCode =
  | 'ERR_WORKSPACE_NOT_FOUND'
  | 'ERR_INVALID_PATH'
  | 'ERR_PATH_TRAVERSAL'
  | 'ERR_SCAN_IN_PROGRESS'
  | 'ERR_PARSE_FAILED'
  | 'ERR_DB_CONNECTION'
  | 'ERR_SNAPSHOT_NOT_FOUND'
  | 'ERR_INVALID_RULE_PATTERN'
  | 'ERR_EXPORT_CANCELED'
  | 'ERR_EXPORT_WRITE_FAILED';

// Cấu trúc thông tin lỗi chuẩn hóa trong phong bì IPC
export interface IpcError {
  code: GraphLintErrorCode;
  message: string;
  details?: unknown;
}

// Phong bì kết quả chuẩn cho mọi lời gọi IPC từ Renderer sang Main
export type IpcResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: IpcError };

// Hàm tạo kết quả thành công có định kiểu tường minh
export function ok<T>(data: T): IpcResult<T> {
  return { ok: true, data };
}

// Hàm tạo kết quả thất bại kèm mã lỗi chuẩn của GraphLint
export function err<T = never>(
  code: GraphLintErrorCode,
  message: string,
  details?: unknown
): IpcResult<T> {
  return {
    ok: false,
    error: details === undefined ? { code, message } : { code, message, details }
  };
}

// Phần mở rộng tệp nguồn được hỗ trợ trong giai đoạn MVP
export type SupportedExtension = '.ts' | '.tsx' | '.js' | '.jsx';

// Nút đại diện cho tệp hoặc module trên bản đồ phụ thuộc
export interface GraphNode {
  id: string;
  label: string;
  directory: string;
  extension: SupportedExtension;
  loc: number;
  inDegree: number;
  outDegree: number;
  inCycle: boolean;
}

// Loại liên kết phụ thuộc tĩnh giữa hai tệp nguồn
export type GraphEdgeKind = 'import' | 'type-import' | 'require' | 'dynamic-import';

// Cạnh biểu diễn mối phụ thuộc từ tệp nguồn sang tệp đích
export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  kind: GraphEdgeKind;
  specifiers: string[];
  inCycle: boolean;
  violatedRuleIds: string[];
}

// Thông tin một vòng lặp phụ thuộc được phát hiện trong đồ thị
export interface CircularDependency {
  id: string;
  nodes: string[];
  length: number;
}

// Mức độ rủi ro khi phân tích phạm vi ảnh hưởng trước khi sửa mã
export type ImpactRiskLevel = 'low' | 'medium' | 'high';

// Nút chịu tác động trong kết quả dự đoán phạm vi ảnh hưởng
export interface ImpactedNodeItem {
  nodeId: string;
  depth: number;
  viaPath: string[];
}

// Kết quả phân tích phạm vi ảnh hưởng ngược cho một hoặc nhiều nút mục tiêu
export interface ImpactResult {
  targetNodeIds: string[];
  maxDepth: number;
  riskLevel: ImpactRiskLevel;
  totalImpactedFiles: number;
  impactedNodes: ImpactedNodeItem[];
}

// Mức độ nghiêm trọng của luật kiến trúc
export type RuleSeverity = 'error' | 'warning';

// Thông tin một cạnh vi phạm luật cấm phụ thuộc
export interface RuleViolation {
  ruleId: string;
  ruleName: string;
  severity: RuleSeverity;
  source: string;
  target: string;
  message: string;
}

// Thông tin tệp gặp lỗi cú pháp khi phân tích AST
export interface ParseErrorItem {
  filePath: string;
  line?: number;
  column?: number;
  message: string;
}

// Ký hiệu hàm hoặc lớp được trích xuất khi người dùng drill-down vào tệp
export interface SymbolNode {
  id: string;
  name: string;
  kind: 'function' | 'class' | 'method' | 'interface' | 'type' | 'variable';
  exported: boolean;
  line: number;
}

// Liên kết gọi hoặc tham chiếu nội bộ giữa các ký hiệu trong cùng một tệp
export interface SymbolEdge {
  sourceSymbolId: string;
  targetSymbolId: string;
  kind: 'calls' | 'extends' | 'implements' | 'references';
}

// Thống kê tóm tắt của một snapshot phân tích
export interface SnapshotSummary {
  nodeCount: number;
  edgeCount: number;
  cycleCount: number;
  violationCount: number;
  parseErrorCount: number;
}

// Tài liệu mô tả thư mục dự án cục bộ được lưu trong collection workspaces
export interface WorkspaceDoc {
  id: string;
  schemaVersion: number;
  name: string;
  rootPath: string;
  ignorePatterns: string[];
  tsconfigPath: string | null;
  lastScannedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// Tài liệu luật kiến trúc lưu trong collection lint_rules
export interface LintRuleDoc {
  id: string;
  schemaVersion: number;
  workspaceId: string;
  name: string;
  fromPattern: string;
  toPattern: string;
  severity: RuleSeverity;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

// Tài liệu metadata snapshot lưu trong collection snapshots
export interface SnapshotDoc {
  id: string;
  schemaVersion: number;
  workspaceId: string;
  durationMs: number;
  summary: SnapshotSummary;
  cycles: CircularDependency[];
  violations: RuleViolation[];
  parseErrors: ParseErrorItem[];
  createdAt: string;
}

// Dữ liệu nút và cạnh đồ thị tách riêng trong collection snapshot_graphs
export interface SnapshotGraphDoc {
  id: string;
  schemaVersion: number;
  snapshotId: string;
  workspaceId: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  createdAt: string;
}

// Bản tóm tắt nhẹ phục vụ hiển thị danh sách lịch sử snapshot
export interface SnapshotListItem {
  id: string;
  workspaceId: string;
  durationMs: number;
  summary: SnapshotSummary;
  createdAt: string;
}

// Kết quả so sánh sự thay đổi kiến trúc giữa hai snapshot
export interface SnapshotDiff {
  baseSnapshotId: string;
  targetSnapshotId: string;
  addedNodes: string[];
  removedNodes: string[];
  addedEdges: Array<{ source: string; target: string }>;
  removedEdges: Array<{ source: string; target: string }>;
  newCycles: CircularDependency[];
  resolvedCycles: CircularDependency[];
  newViolations: RuleViolation[];
  resolvedViolations: RuleViolation[];
}

// Sự kiện tiến độ được đẩy từ Worker qua Main tới Renderer trong lúc quét
export interface AnalysisProgressEvent {
  workspaceId: string;
  phase: 'scanning' | 'graphing' | 'cycles' | 'rules';
  processed: number;
  total: number;
  currentFile?: string;
}
