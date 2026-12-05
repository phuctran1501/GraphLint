# Tài Liệu Kiến Trúc Hệ Thống (System Architecture Document)

*Tài liệu mô tả cấu trúc kỹ thuật tổng thể, ranh giới module và hợp đồng Electron IPC của **GraphLint** (Cấp 2 — MVP).*

---

## 1. Phong Cách Kiến Trúc Đã Chọn (Architectural Style)
- **Kiến trúc áp dụng**: **Modular Monolith kết hợp Clean Architecture** bên trong ứng dụng Desktop Electron (Renderer UI / Preload Bridge / Main Process + Worker Thread Analysis Engine).
- **Lý do lựa chọn**:
  - Tách biệt rõ ràng giao diện hiển thị (React + Cytoscape.js ở Renderer), lớp điều phối hệ điều hành/CSDL (Main Process) và lõi phân tích AST nặng CPU (Node.js Worker Thread) để giao diện luôn phản hồi mượt.
  - Áp dụng Dependency Inversion với `LanguageParserPort` giúp MVP dùng TypeScript Compiler API phân tích chính xác TS/JS và dễ dàng gắn thêm Tree-sitter adapter ở Phase 2 mà không sửa đổi `GraphBuilder`, `CycleDetector` hay `ImpactAnalyzer`.

---

## 2. Sơ Đồ Kiến Trúc & Luồng Xử Lý

### 2.1. Sơ đồ phân tầng & tiến trình Electron

```mermaid
flowchart TB
    subgraph Renderer ["Electron Renderer Process (React + TypeScript)"]
        UI["GraphCanvasUI (Cytoscape.js)"]
        Inspector["Inspector & Rule/Diff Panels"]
        UIState["Client Store / View Filters"]
        UI --- Inspector
        UI --- UIState
    end

    subgraph Preload ["Electron Preload (Sandbox)"]
        Bridge["contextBridge ('graphlint' API)"]
    end

    subgraph Main ["Electron Main Process (Node.js / TypeScript)"]
        IPC["IPC Handlers & Input Validator"]
        WM["WorkspaceManager"]
        RE["RuleEngine"]
        SR["SnapshotRepository"]
        ES["ExportService"]
        IPC --> WM
        IPC --> RE
        IPC --> SR
        IPC --> ES
    end

    subgraph Worker ["Analysis Worker Thread"]
        Engine["AnalysisEngine"]
        Port["LanguageParserPort"]
        TSAdapter["TypeScriptParserAdapter"]
        GB["GraphBuilder"]
        CD["CycleDetector (Tarjan SCC)"]
        IA["ImpactAnalyzer"]
        Engine --> Port
        Port -.->|"implements"| TSAdapter
        Engine --> GB
        Engine --> CD
        Engine --> IA
    end

    subgraph LocalEnv ["Tài Nguyên Cục Bộ"]
        FS[("Hệ thống tệp dự án (Read-only)")]
        DB[("MongoDB (graphlint)")]
    end

    Renderer -->|"Typed IPC Invoke/Event"| Bridge
    Bridge --> IPC
    IPC -->|"Dispatch scan job"| Worker
    TSAdapter -->|"Read AST (Read-only)"| FS
    SR -->|"Persist / Query"| DB
    WM -->|"Persist / Query"| DB
    RE -->|"Persist / Query"| DB
    ES -->|"Write PNG/SVG/JSON"| FS
```

### 2.2. Nguyên tắc phụ thuộc (Dependency Rule)
- **Domain Core (`AnalysisEngine`, `GraphBuilder`, `CycleDetector`, `ImpactAnalyzer`, `RuleEngine`)**: Không phụ thuộc trực tiếp vào Electron API hay MongoDB driver; chỉ làm việc với các đối tượng miền thuần TypeScript (`GraphNode`, `GraphEdge`, `CircularDependency`, `ImpactResult`, `RuleViolation`).
- **Adapters & Infrastructure (`TypeScriptParserAdapter`, `SnapshotRepository`, `ExportService`)**: Thực thi các cổng giao tiếp (Ports) của Domain Core để tương tác với hệ thống tệp cục bộ hoặc MongoDB.

### 2.3. Sơ đồ tuần tự luồng phân tích & lưu Snapshot

```mermaid
sequenceDiagram
    actor Dev as Lập trình viên
    participant UI as Renderer (React + Cytoscape)
    participant Preload as Preload Bridge
    participant Main as Main IPC Handler
    participant Worker as Analysis Worker Thread
    participant Repo as SnapshotRepository (MongoDB)

    Dev->>UI: Bấm "Phân tích dự án"
    UI->>Preload: window.graphlint.analysis.start(workspaceId)
    Preload->>Main: ipcRenderer.invoke("analysis:start", { workspaceId })
    Main->>Main: Kiểm tra khóa quét (tránh ERR_SCAN_IN_PROGRESS)
    Main->>Worker: Gửi job { rootPath, ignorePatterns, rules }
    loop Theo từng lô tệp nguồn
        Worker-->>Main: progress { scannedFiles, totalFiles, currentFile }
        Main-->>UI: event "analysis:progress"
    end
    Worker-->>Main: Kết quả { nodes, edges, cycles, violations, parseErrors, summary }
    Main->>Repo: Lưu vào "snapshots" và "snapshot_graphs"
    Repo-->>Main: Trả về snapshotId
    Main-->>UI: IpcResult<{ snapshot, graph }>
    UI->>UI: Render đồ thị Cytoscape.js & tô sáng Cycle (#EF4444)
```

---

## 3. Ranh Giới Module & Miền Nghiệp Vụ (Module Boundaries)

| Module / Thành Phần | Tiến Trình Chạy | Trách Nhiệm Nghiệp Vụ | Dữ Liệu Sở Hữu / Xử Lý | Cách Giao Tiếp |
| :--- | :--- | :--- | :--- | :--- |
| `WorkspaceManager` | Main Process | Mở hộp thoại chọn thư mục, chuẩn hóa `rootPath`, nạp `tsconfig.json`, quản lý `ignorePatterns`. | Collection `workspaces` | IPC `workspace:*` + Repository |
| `AnalysisEngine` | Worker Thread | Quét file theo `LanguageParserPort`, dựng đồ thị `GraphBuilder`, phát hiện chu trình `CycleDetector`, tính `ImpactAnalyzer`. | `GraphNode`, `GraphEdge`, `CircularDependency`, `ImpactResult`, `ParseErrorItem` | Worker `postMessage` / `parentPort` |
| `RuleEngine` | Main / Worker | Kiểm tra cú pháp glob (`fromPattern`, `toPattern`) và đối chiếu các cạnh phụ thuộc để sinh `RuleViolation`. | Collection `lint_rules`, `RuleViolation` | IPC `rules:*` + Direct Call |
| `SnapshotRepository` | Main Process | Lưu và truy vấn tách biệt metadata `snapshots` và dữ liệu đồ thị `snapshot_graphs`, tính toán `SnapshotDiff`. | Collections `snapshots`, `snapshot_graphs` | MongoDB Driver (Repository Port) |
| `ExportService` | Main Process | Mở Save Dialog và ghi ảnh `PNG`/`SVG` hoặc báo cáo `JSON` ra đĩa. | `ExportPayload` | IPC `export:*` + Node `fs/promises` |
| `GraphCanvasUI` | Renderer Process | Render bản đồ phụ thuộc Cytoscape.js, drill-down Hàm/Class, lọc node/edge, tô sáng vòng lặp & phạm vi ảnh hưởng. | UI State, bộ lọc hiển thị | `window.graphlint.*` (ContextBridge) |

---

## 4. Hợp Đồng Giao Tiếp Electron IPC (IPC Contract)

Mọi lời gọi từ Renderer sang Main đều trả về phong bì chuẩn `IpcResult<T>`:

```typescript
export type IpcResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: GraphLintErrorCode; message: string; details?: unknown } };
```

### 4.1. Danh sách kênh IPC chuẩn (`ipcMain.handle` / `webContents.send`)

| Kênh IPC | Hướng | Payload Đầu Vào (Request) | Dữ Liệu Đầu Ra (`data` khi `ok: true`) | Mã Lỗi Có Thể Trả Về |
| :--- | :--- | :--- | :--- | :--- |
| `workspace:selectDir` | Renderer -> Main | `void` | `{ canceled: boolean; rootPath?: string }` | `ERR_INVALID_PATH` |
| `workspace:open` | Renderer -> Main | `{ rootPath: string; ignorePatterns?: string[] }` | `{ workspace: WorkspaceDoc; latestSnapshot?: SnapshotSummary }` | `ERR_WORKSPACE_NOT_FOUND`, `ERR_INVALID_PATH`, `ERR_DB_CONNECTION` |
| `workspace:list` | Renderer -> Main | `void` | `{ workspaces: WorkspaceDoc[] }` | `ERR_DB_CONNECTION` |
| `workspace:updateConfig` | Renderer -> Main | `{ workspaceId: string; ignorePatterns: string[] }` | `{ workspace: WorkspaceDoc }` | `ERR_WORKSPACE_NOT_FOUND`, `ERR_DB_CONNECTION` |
| `analysis:start` | Renderer -> Main | `{ workspaceId: string; saveSnapshot?: boolean }` | `{ snapshot: SnapshotDoc; graph: SnapshotGraphDoc }` | `ERR_WORKSPACE_NOT_FOUND`, `ERR_SCAN_IN_PROGRESS`, `ERR_PARSE_FAILED`, `ERR_DB_CONNECTION` |
| `analysis:progress` | Main -> Renderer | *(Event)* | `{ workspaceId: string; phase: "scanning" \| "graphing" \| "cycles" \| "rules"; processed: number; total: number; currentFile?: string }` | `-` |
| `analysis:drilldown` | Renderer -> Main | `{ workspaceId: string; filePath: string }` | `{ filePath: string; symbols: SymbolNode[]; internalEdges: SymbolEdge[] }` | `ERR_WORKSPACE_NOT_FOUND`, `ERR_PATH_TRAVERSAL`, `ERR_INVALID_PATH`, `ERR_PARSE_FAILED` |
| `analysis:impact` | Renderer -> Main | `{ snapshotId: string; targetNodeIds: string[]; maxDepth?: number }` | `ImpactResult` | `ERR_SNAPSHOT_NOT_FOUND`, `ERR_DB_CONNECTION` |
| `rules:list` | Renderer -> Main | `{ workspaceId: string }` | `{ rules: LintRuleDoc[] }` | `ERR_WORKSPACE_NOT_FOUND`, `ERR_DB_CONNECTION` |
| `rules:upsert` | Renderer -> Main | `{ workspaceId: string; ruleId?: string; name: string; fromPattern: string; toPattern: string; severity: "error" \| "warning"; enabled: boolean }` | `{ rule: LintRuleDoc }` | `ERR_WORKSPACE_NOT_FOUND`, `ERR_INVALID_RULE_PATTERN`, `ERR_DB_CONNECTION` |
| `rules:delete` | Renderer -> Main | `{ workspaceId: string; ruleId: string }` | `{ deleted: boolean }` | `ERR_WORKSPACE_NOT_FOUND`, `ERR_DB_CONNECTION` |
| `snapshot:list` | Renderer -> Main | `{ workspaceId: string; limit?: number }` | `{ snapshots: SnapshotSummary[] }` | `ERR_WORKSPACE_NOT_FOUND`, `ERR_DB_CONNECTION` |
| `snapshot:get` | Renderer -> Main | `{ snapshotId: string }` | `{ snapshot: SnapshotDoc; graph: SnapshotGraphDoc }` | `ERR_SNAPSHOT_NOT_FOUND`, `ERR_DB_CONNECTION` |
| `snapshot:diff` | Renderer -> Main | `{ baseSnapshotId: string; targetSnapshotId: string }` | `SnapshotDiff` | `ERR_SNAPSHOT_NOT_FOUND`, `ERR_DB_CONNECTION` |
| `export:graphImage` | Renderer -> Main | `{ format: "png" \| "svg"; content: string; defaultFileName: string }` | `{ filePath: string }` | `ERR_EXPORT_CANCELED`, `ERR_EXPORT_WRITE_FAILED` |
| `export:reportJson` | Renderer -> Main | `{ snapshotId: string; defaultFileName: string }` | `{ filePath: string }` | `ERR_SNAPSHOT_NOT_FOUND`, `ERR_EXPORT_CANCELED`, `ERR_EXPORT_WRITE_FAILED` |

### 4.2. Kiểu dữ liệu cốt lõi dùng chung (Shared Domain Types)

```typescript
export interface GraphNode {
  id: string;               // Đường dẫn tương đối chuẩn POSIX tính từ rootPath
  label: string;            // Tên tệp hoặc module ngắn gọn
  directory: string;        // Thư mục cha dùng cho gom nhóm Cytoscape
  extension: ".ts" | ".tsx" | ".js" | ".jsx";
  loc: number;              // Số dòng mã nguồn
  inDegree: number;         // Số tệp phụ thuộc vào node này
  outDegree: number;        // Số tệp node này import
  inCycle: boolean;         // Thuộc ít nhất một vòng lặp phụ thuộc
}

export interface GraphEdge {
  id: string;
  source: string;           // ID node nguồn
  target: string;           // ID node đích
  kind: "import" | "type-import" | "require" | "dynamic-import";
  specifiers: string[];     // Danh sách tên symbol được import
  inCycle: boolean;
  violatedRuleIds: string[];
}

export interface CircularDependency {
  id: string;
  nodes: string[];          // Ví dụ: ["src/a.ts", "src/b.ts", "src/a.ts"]
  length: number;
}

export interface ImpactResult {
  targetNodeIds: string[];
  maxDepth: number;
  riskLevel: "low" | "medium" | "high";
  totalImpactedFiles: number;
  impactedNodes: Array<{
    nodeId: string;
    depth: number;
    viaPath: string[];
  }>;
}

export interface RuleViolation {
  ruleId: string;
  ruleName: string;
  severity: "error" | "warning";
  source: string;
  target: string;
  message: string;
}

export interface ParseErrorItem {
  filePath: string;
  line?: number;
  column?: number;
  message: string;
}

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
```

### 4.3. Bảng mã lỗi chuẩn (`GraphLintErrorCode`)

| Mã Lỗi | Ý Nghĩa | Cách Xử Lý Đề Xuất |
| :--- | :--- | :--- |
| `ERR_WORKSPACE_NOT_FOUND` | Không tìm thấy workspace hoặc thư mục gốc đã bị xóa/di chuyển. | Thông báo trên UI và cho phép chọn lại đường dẫn. |
| `ERR_INVALID_PATH` | Đường dẫn truyền vào không phải thư mục hợp lệ hoặc thiếu quyền đọc. | Hiển thị lỗi ngay dưới ô chọn thư mục. |
| `ERR_PATH_TRAVERSAL` | Đường dẫn yêu cầu nằm ngoài `rootPath` của workspace. | Từ chối thao tác đọc file và ghi log cảnh báo nội bộ. |
| `ERR_SCAN_IN_PROGRESS` | Workspace hiện đang chạy một tiến trình quét chưa kết thúc. | Vô hiệu hóa nút quét trùng lặp và hiển thị thanh tiến độ hiện tại. |
| `ERR_PARSE_FAILED` | Không thể khởi tạo trình phân tích AST hoặc tệp đơn lẻ không đọc được. | Ghi chi tiết vào `parseErrors` hoặc báo lỗi rõ trên UI. |
| `ERR_DB_CONNECTION` | Không kết nối được tới MongoDB theo `MONGODB_URI`. | Hướng dẫn kiểm tra dịch vụ MongoDB (`docker compose up -d`); giữ nguyên trạng thái tạm trên UI. |
| `ERR_SNAPSHOT_NOT_FOUND` | Không tìm thấy `snapshotId` hoặc `snapshot_graphs` tương ứng. | Làm mới danh sách snapshot và thông báo cho người dùng. |
| `ERR_INVALID_RULE_PATTERN` | Mẫu glob `fromPattern` hoặc `toPattern` rỗng hoặc sai cú pháp. | Chặn lưu luật và tô đỏ ô nhập biểu mẫu. |
| `ERR_EXPORT_CANCELED` | Người dùng tự đóng hộp thoại lưu tệp xuất. | Không coi là lỗi hệ thống, giữ nguyên màn hình hiện tại. |
| `ERR_EXPORT_WRITE_FAILED` | Không thể ghi tệp PNG/SVG/JSON ra ổ đĩa (thiếu quyền hoặc hết dung lượng). | Hiển thị thông báo lỗi ghi tệp kèm đường dẫn đích. |

---

## 5. Cơ Chế Bảo Mật & Cô Lập Desktop (Electron Security Architecture)
- **Sandbox Renderer nghiêm ngặt**: Bắt buộc cấu hình `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` cho mọi `BrowserWindow`.
- **Whitelist API qua Preload**: Renderer chỉ được gọi các hàm định nghĩa tường minh qua `contextBridge.exposeInMainWorld("graphlint", ...)`; không phơi bày `ipcRenderer` thô hay module `fs` ra giao diện.
- **Xác thực mọi đầu vào IPC**: Main Process kiểm tra schema đầu vào ở mọi `ipcMain.handle` và xác minh mọi đường dẫn bằng `path.resolve(rootPath, relativePath)` phải bắt đầu bằng `rootPath` để chặn Path Traversal.
- **Quyền đọc tối thiểu (Read-only)**: Quá trình quét mã nguồn chỉ dùng thao tác đọc, không thực thi mã nguồn của dự án đích (không `require` hay `eval` mã người dùng; chỉ parse AST tĩnh).
- **Bảo mật dữ liệu cấu hình**: Chuỗi kết nối `MONGODB_URI` nằm trong `.env` cục bộ, không ghi cứng vào mã nguồn và được rà soát bằng Gitleaks trong CI.
