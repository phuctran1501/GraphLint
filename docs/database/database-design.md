# Thiết Kế Cơ Sở Dữ Liệu MongoDB (Database Design Guide)

*Tài liệu quy chuẩn thiết kế các Document Collections, chỉ mục (Indexes) và chiến lược quản lý schema trên **MongoDB** cho **GraphLint (MVP)**.*

---

## 1. Quy Chuẩn Đặt Tên & Cấu Trúc Document (Naming Conventions)
- **Tên Database**: `graphlint` (cấu hình qua biến môi trường `MONGO_DB` / `MONGODB_URI`).
- **Tên Collection**: Danh từ số nhiều dạng `snake_case`: `workspaces`, `lint_rules`, `snapshots`, `snapshot_graphs`.
- **Tên Trường (Fields)**: Dạng `camelCase` đồng bộ 1-1 với kiểu dữ liệu TypeScript trong `system-architecture.md`.
- **Khóa chính & Tham chiếu**:
  - `_id`: `ObjectId` chuẩn MongoDB.
  - Tham chiếu giữa các collection dùng `ObjectId` (`workspaceId`, `snapshotId`).
- **Trường Audit & Versioning**:
  - `schemaVersion`: Số nguyên (`1` cho phiên bản MVP hiện tại).
  - `createdAt`, `updatedAt`: `Date` chuẩn UTC ISO-8601.

---

## 2. Sơ Đồ Quan Hệ Collections (ERD)

```mermaid
erDiagram
    workspaces ||--o{ lint_rules : "has"
    workspaces ||--o{ snapshots : "owns"
    snapshots ||--|| snapshot_graphs : "stores_graph_in"

    workspaces {
        ObjectId _id PK
        string name
        string rootPath UK
        string[] ignorePatterns
        string tsconfigPath
        Date lastScannedAt
    }

    lint_rules {
        ObjectId _id PK
        ObjectId workspaceId FK
        string name
        string fromPattern
        string toPattern
        string severity
        boolean enabled
    }

    snapshots {
        ObjectId _id PK
        ObjectId workspaceId FK
        int schemaVersion
        object summary
        array cycles
        array violations
        array parseErrors
        Date createdAt
    }

    snapshot_graphs {
        ObjectId _id PK
        ObjectId snapshotId FK
        ObjectId workspaceId FK
        array nodes
        array edges
    }
```

---

## 3. Từ Điển Dữ Liệu (Collection Dictionary)

### 3.1. Collection: `workspaces` (Quản lý dự án cục bộ đã mở)
| Tên Trường | Kiểu Dữ Liệu | Ràng Buộc | Mô Tả Ý Nghĩa |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK, NOT NULL | Định danh duy nhất của workspace |
| `schemaVersion` | `number` | NOT NULL, DEFAULT `1` | Phiên bản cấu trúc document |
| `name` | `string` | NOT NULL | Tên thư mục dự án hiển thị trên UI |
| `rootPath` | `string` | UNIQUE, NOT NULL | Đường dẫn tuyệt đối đã chuẩn hóa trên máy cục bộ |
| `ignorePatterns` | `string[]` | NOT NULL | Danh sách glob loại trừ khi quét (`node_modules`, `.git`, `dist`, `build`, ...) |
| `tsconfigPath` | `string \| null` | NULL | Đường dẫn tương đối tới `tsconfig.json` nếu tìm thấy |
| `lastScannedAt` | `Date \| null` | NULL | Thời điểm chạy phân tích thành công gần nhất |
| `createdAt` | `Date` | NOT NULL | Thời điểm tạo bản ghi |
| `updatedAt` | `Date` | NOT NULL | Thời điểm cập nhật gần nhất |

---

### 3.2. Collection: `lint_rules` (Luật kiến trúc cấm phụ thuộc)
| Tên Trường | Kiểu Dữ Liệu | Ràng Buộc | Mô Tả Ý Nghĩa |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK, NOT NULL | Định danh luật |
| `schemaVersion` | `number` | NOT NULL, DEFAULT `1` | Phiên bản cấu trúc document |
| `workspaceId` | `ObjectId` | FK -> `workspaces._id`, NOT NULL | Workspace áp dụng luật |
| `name` | `string` | NOT NULL | Tên mô tả ngắn gọn của luật |
| `fromPattern` | `string` | NOT NULL | Mẫu glob tệp nguồn, ví dụ `src/domain/**` |
| `toPattern` | `string` | NOT NULL | Mẫu glob tệp đích bị cấm import, ví dụ `src/infrastructure/**` |
| `severity` | `"error" \| "warning"` | NOT NULL | Mức độ nghiêm trọng khi vi phạm |
| `enabled` | `boolean` | NOT NULL, DEFAULT `true` | Trạng thái bật/tắt luật |
| `createdAt` | `Date` | NOT NULL | Thời điểm tạo |
| `updatedAt` | `Date` | NOT NULL | Thời điểm cập nhật |

---

### 3.3. Collection: `snapshots` (Metadata, tóm tắt, vòng lặp và vi phạm từng lần quét)
| Tên Trường | Kiểu Dữ Liệu | Ràng Buộc | Mô Tả Ý Nghĩa |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK, NOT NULL | Định danh snapshot |
| `schemaVersion` | `number` | NOT NULL, DEFAULT `1` | Phiên bản cấu trúc document |
| `workspaceId` | `ObjectId` | FK -> `workspaces._id`, NOT NULL | Workspace được quét |
| `durationMs` | `number` | NOT NULL | Thời gian thực thi quét trên Worker Thread tính bằng ms |
| `summary` | `SnapshotSummary` | NOT NULL | `{ nodeCount, edgeCount, cycleCount, violationCount, parseErrorCount }` |
| `cycles` | `CircularDependency[]` | NOT NULL | Danh sách các vòng lặp phát hiện được (`id`, `nodes`, `length`) |
| `violations` | `RuleViolation[]` | NOT NULL | Danh sách cạnh vi phạm `lint_rules` (`ruleId`, `ruleName`, `severity`, `source`, `target`, `message`) |
| `parseErrors` | `ParseErrorItem[]` | NOT NULL | Danh sách tệp lỗi cú pháp (`filePath`, `line`, `column`, `message`) |
| `createdAt` | `Date` | NOT NULL | Thời điểm hoàn tất snapshot |

---

### 3.4. Collection: `snapshot_graphs` (Dữ liệu nút và cạnh đồ thị tách riêng)
| Tên Trường | Kiểu Dữ Liệu | Ràng Buộc | Mô Tả Ý Nghĩa |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK, NOT NULL | Định danh document đồ thị |
| `schemaVersion` | `number` | NOT NULL, DEFAULT `1` | Phiên bản cấu trúc document |
| `snapshotId` | `ObjectId` | UNIQUE, FK -> `snapshots._id`, NOT NULL | Snapshot sở hữu đồ thị này |
| `workspaceId` | `ObjectId` | FK -> `workspaces._id`, NOT NULL | Hỗ trợ dọn dẹp theo workspace |
| `nodes` | `GraphNode[]` | NOT NULL | Mảng nút (`id`, `label`, `directory`, `extension`, `loc`, `inDegree`, `outDegree`, `inCycle`) |
| `edges` | `GraphEdge[]` | NOT NULL | Mảng cạnh (`id`, `source`, `target`, `kind`, `specifiers`, `inCycle`, `violatedRuleIds`) |
| `createdAt` | `Date` | NOT NULL | Thời điểm lưu |

> **Lưu ý hiệu năng**: Việc tách `snapshot_graphs` ra khỏi `snapshots` giúp danh sách lịch sử (`snapshot:list`) tải nhanh tức thì mà không phải truyền tải hàng nghìn node/edge qua IPC, đồng thời giảm nguy cơ chạm ngưỡng kích thước document BSON 16MB khi lưu nhiều báo cáo phân tích.

---

## 4. Chiến Lược Đánh Chỉ Mục (Indexing Strategy)

| Collection | Tên Chỉ Mục | Định Nghĩa Index | Mục Đích |
| :--- | :--- | :--- | :--- |
| `workspaces` | `ux_workspaces_root_path` | `{ rootPath: 1 }` (`unique: true`) | Đảm bảo mỗi thư mục dự án chỉ có 1 workspace duy nhất |
| `workspaces` | `idx_workspaces_updated` | `{ updatedAt: -1 }` | Sắp xếp danh sách workspace mở gần đây |
| `lint_rules` | `idx_lint_rules_workspace_enabled` | `{ workspaceId: 1, enabled: 1 }` | Nạp nhanh toàn bộ luật đang bật khi chạy quét |
| `snapshots` | `idx_snapshots_workspace_created` | `{ workspaceId: 1, createdAt: -1 }` | Truy vấn lịch sử snapshot theo thứ tự mới nhất trước |
| `snapshot_graphs` | `ux_snapshot_graphs_snapshot` | `{ snapshotId: 1 }` (`unique: true`) | Truy xuất đồ thị O(log N) theo `snapshotId` |
| `snapshot_graphs` | `idx_snapshot_graphs_workspace` | `{ workspaceId: 1 }` | Xóa hàng loạt đồ thị khi người dùng xóa workspace |

---

## 5. Chiến Lược Quản Lý Schema & Di Trú (Schema Validation & Evolution)
- **Kiểm tra dữ liệu tầng Repository**: Sử dụng schema validation (TypeScript + Zod) trước khi ghi xuống MongoDB và gắn kèm MongoDB JSON Schema Validator ở mức collection khi khởi tạo index.
- **Tiến hóa Schema an toàn**: Mọi document đều lưu `schemaVersion`. Khi nâng cấp cấu trúc ở phiên bản mới, tầng `SnapshotRepository` thực hiện upcast nhẹ khi đọc document cũ và cung cấp script migration một chiều có kiểm tra idempotency.
