# Cấu Trúc Phân Rã Công Việc (Work Breakdown Structure - WBS)

Tài liệu phân rã phạm vi **GraphLint (MVP — Cấp 2)** từ Epic xuống các Task Contract kỹ thuật.

---

## 1. Nguyên Tắc Phân Rã (WBS Rules)
- **Quy tắc 100%**: Tổng các nhiệm vụ con phải bao hàm `100%` phạm vi `US-001` đến `US-007` trong MVP, không thừa, không thiếu.
- **Khóa phạm vi qua Task Contract**: Trước khi triển khai bất kỳ mã nào, người thực hiện hoặc trợ lý AI đọc đúng file Task Contract tương ứng trong `docs/task/`.

---

## 2. Bảng Phân Rã Công Việc Tổng Thể

| WBS ID | Giai Đoạn / Epic | Mã Nhiệm Vụ | Tên Nhiệm Vụ Kỹ Thuật | Vai Trò Phụ Trách | Trạng Thái |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `1.1` | **Thiết Kế & Đặc Tả** | `DESIGN-01` | Chốt Tech Stack, MongoDB, Electron & dọn template tại [decision-checklist.md](../techs/decision-checklist.md) | Tech Lead / User | Hoàn thành |
| `1.2` | | `DESIGN-02` | Viết Tầm nhìn, Lộ trình, PRD & User Stories tại [prd-template.md](../requirements/prd-template.md) | Architect / Product | Hoàn thành |
| `1.3` | | `DESIGN-03` | Thiết kế kiến trúc Electron IPC, MongoDB & ADR tại [system-architecture.md](../architecture/system-architecture.md) | Architect | Hoàn thành |
| `1.4` | | `DESIGN-04` | Thiết kế Wireframe 3 khung IDE, Cytoscape Visual Language & Tokens tại [user-journey-and-wireframes.md](../ui-ux/user-journey-and-wireframes.md) | UI/UX Designer | Hoàn thành |
| `2.1` | **Hạ Tầng & Lưu Trữ Cục Bộ** | [`TASK-001`](task-001-electron-scaffold.md) | Khởi tạo khung `npm + electron-vite + TypeScript + React + Vitest`, Design Tokens & Application CI | DevOps / Fullstack | Hoàn thành |
| `2.2` | | [`TASK-002`](task-002-mongodb-workspace.md) | Kết nối MongoDB (4 collections + 6 indexes) & `WorkspaceManager` (`workspace:*` — `US-001`) | Backend | Hoàn thành (chờ merge PR) |
| `3.1` | **Lõi Phân Tích AST & Đồ Thị** | [`TASK-003`](task-003-analysis-worker-ast.md) | `AnalysisEngine` Worker Thread (`LanguageParserPort`, `TypeScriptParserAdapter`, `GraphBuilder`, `analysis:progress`, `analysis:drilldown` — `US-002`) | Developer (Core) | Chờ xử lý |
| `3.2` | | [`TASK-004`](task-004-cycle-impact-engine.md) | `CycleDetector` (Tarjan SCC) & `ImpactAnalyzer` (`maxDepth 1..10`) kèm Unit Test `>= 80%` (`US-003`, `US-004`) | Developer / QA | Chờ xử lý |
| `4.1` | **Giao Diện IDE & Tính Năng MVP** | [`TASK-005`](task-005-ide-layout-cytoscape-ui.md) | Bố cục 3 khung IDE Dark-first/Light Mode, Cytoscape.js Canvas, `Ctrl+K`, Inspector (`US-001..004`) | Frontend / UI-UX | Chờ xử lý |
| `4.2` | | [`TASK-006`](task-006-architecture-lint-rules.md) | `RuleEngine` (`lint_rules`, kiểm tra glob, `RuleViolation`) & UI Architecture Lint (`US-005`) | Fullstack | Chờ xử lý |
| `4.3` | | [`TASK-007`](task-007-snapshot-history-diff.md) | `SnapshotRepository` (tách `snapshots` & `snapshot_graphs`, tính `SnapshotDiff`) & UI Lịch sử/Diff (`US-006`) | Fullstack | Chờ xử lý |
| `4.4` | | [`TASK-008`](task-008-export-integration-dod.md) | `ExportService` (PNG/SVG/JSON — `US-007`), kiểm thử tích hợp end-to-end & rà soát DoD | Fullstack / QA | Chờ xử lý |
