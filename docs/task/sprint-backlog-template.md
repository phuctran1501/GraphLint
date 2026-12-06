# Bảng Kế Hoạch Sprint (Sprint Backlog)

**Dự án**: `GraphLint (MVP — Cấp 2)`  
**Mục tiêu MVP**: Hoàn thiện ứng dụng Desktop Electron + React + Cytoscape.js + MongoDB phân tích phụ thuộc TS/JS, cảnh báo Circular Dependency, dự đoán Impact Analysis, Architecture Lint Rules, lưu Snapshot Diff và xuất PNG/SVG/JSON.

---

## Sprint 01 — Nền Tảng Core MVP (P0)

**Mục tiêu Sprint 01**: Dựng xong bộ khung ứng dụng Electron, kết nối MongoDB, chạy quét AST trên Worker Thread, phát hiện Circular Dependency/Impact Analysis và hiển thị đồ thị Cytoscape.js trên giao diện 3 khung IDE.

| Mã Task | Tiêu Đề Nhiệm Vụ | User Story | Phụ Trách | Điểm (SP) | Ước Lượng | Trạng Thái |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| [`TASK-001`](task-001-electron-scaffold.md) | Khởi tạo khung `npm + electron-vite + React + Vitest` & Application CI | Hạ tầng | DevOps / Fullstack | 3 | 3h | ✅ DONE |
| [`TASK-002`](task-002-mongodb-workspace.md) | Kết nối MongoDB & `WorkspaceManager` (`workspace:*`) | `US-001` | Backend | 3 | 3h | 🟣 IN REVIEW |
| [`TASK-003`](task-003-analysis-worker-ast.md) | `AnalysisEngine` Worker Thread (`TypeScriptParserAdapter`, `GraphBuilder`, Drill-down) | `US-002` | Developer | 8 | 8h | ⚪ TODO |
| [`TASK-004`](task-004-cycle-impact-engine.md) | `CycleDetector` (Tarjan SCC) & `ImpactAnalyzer` kèm Unit Test `>= 80%` | `US-003`, `US-004` | Developer / QA | 5 | 5h | ⚪ TODO |
| [`TASK-005`](task-005-ide-layout-cytoscape-ui.md) | Giao diện 3 khung IDE Dark-first, Cytoscape.js Canvas & Inspector | `US-001..004` | Frontend / UI-UX | 8 | 8h | ⚪ TODO |

---

## Sprint 02 — Rules, Snapshot Diff & Đóng Gói MVP (P1)

**Mục tiêu Sprint 02**: Hoàn thiện Architecture Lint Rules, lịch sử Snapshot & Diff trên MongoDB, xuất báo cáo PNG/SVG/JSON và vượt qua cổng kiểm định Definition of Done.

| Mã Task | Tiêu Đề Nhiệm Vụ | User Story | Phụ Trách | Điểm (SP) | Ước Lượng | Trạng Thái |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| [`TASK-006`](task-006-architecture-lint-rules.md) | `RuleEngine` & giao diện quản lý Architecture Lint Rules | `US-005` | Fullstack | 5 | 4h | ⚪ TODO |
| [`TASK-007`](task-007-snapshot-history-diff.md) | `SnapshotRepository` & giao diện lịch sử / so sánh `SnapshotDiff` | `US-006` | Fullstack | 5 | 5h | ⚪ TODO |
| [`TASK-008`](task-008-export-integration-dod.md) | `ExportService` (PNG/SVG/JSON), kiểm thử tích hợp & rà soát DoD | `US-007` | Fullstack / QA | 3 | 4h | ⚪ TODO |

---

*Quy ước trạng thái*:
- ⚪ `TODO`: Chưa bắt đầu
- 🟡 `IN PROGRESS`: Đang thực hiện
- 🟣 `IN REVIEW`: Đang chờ Reviewer duyệt PR
- 🧪 `TESTING`: Đang chạy bộ kiểm thử
- ✅ `DONE`: Đã đạt Definition of Done (DoD) và merge vào branch chính
- 🛑 `BLOCKED`: Đang bị nghẽn (ghi rõ lý do vào `docs/dev-logs/`)
