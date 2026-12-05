# Bản Khế Ước Tác Vụ — TASK-007

---

## 1. Thông Tin Chung (General Information)

- **Mã tác vụ (Task ID)**: `TASK-007`
- **Tên tác vụ (Task Title)**: `Hiện thực SnapshotRepository (tách snapshots & snapshot_graphs) và giao diện Diff (US-006)`
- **Người phụ trách**: `Fullstack`
- **Độ ưu tiên (Priority)**: `P1 (Nên có)` | **Story Points**: `5`
- **Thời điểm khởi tạo**: `2026-12-05`

---

## 2. Mục Tiêu Tác Vụ (Objective)

Hiện thực `SnapshotRepository` lưu tách metadata/cảnh báo vào `snapshots` và dữ liệu hình học vào `snapshot_graphs` theo `ADR-0002`, xây dựng thuật toán so sánh `SnapshotDiff` giữa 2 lần quét, mở các kênh IPC `snapshot:list`, `snapshot:get`, `snapshot:diff` và hoàn thiện giao diện lịch sử & Diff (`US-006`).

---

## 3. Ngữ Cảnh & Tài Liệu Tham Chiếu (Context & References)

- User Story: `US-006` trong `docs/requirements/user-stories-template.md`
- Hợp đồng IPC `snapshot:*` & `SnapshotDiff`: `docs/architecture/system-architecture.md`
- Schema & Index `snapshots` / `snapshot_graphs`: `docs/database/database-design.md`
- Quyết định kiến trúc: `docs/dev-logs/adr/0002-mongodb-snapshot-split-storage.md`
- Tiêu chuẩn mã nguồn: `docs/standards/coding-standards.md`

---

## 4. Phạm Vi Cho Phép (In Scope)

- `src/main/db/SnapshotRepository.ts` (lưu tách 2 collection, cleanup nếu ghi lỗi một phần, truy vấn lịch sử nhẹ)
- `src/main/analysis/SnapshotDiffCalculator.ts` (tính `addedNodes`, `removedNodes`, `addedEdges`, `removedEdges`, `newCycles`, `resolvedCycles`, `newViolations`, `resolvedViolations`)
- `src/main/ipc/snapshotHandlers.ts`, `src/preload/**`
- `src/renderer/components/snapshots/**` (danh sách lịch sử snapshot, chọn cặp S1/S2 xem Diff và nạp lại đồ thị cũ lên canvas)
- `tests/unit/snapshots/**`

---

## 5. Phạm Vi Nghiêm Cấm Can Thiệp (Out of Scope)

- Không gộp `nodes[]`/`edges[]` trở lại vào collection `snapshots` (trái với `ADR-0002`)
- Không thay đổi cấu trúc collection `workspaces` hay `lint_rules`

---

## 6. Ràng Buộc Kỹ Thuật (Technical Constraints)

1. **Quy chuẩn Git**: Rà diff sạch theo `docs/standards/git-workflow-and-commit.md`. Không chạy `git commit` hoặc `git push`.
2. **Quy chuẩn chú thích**: Viết hoàn toàn bằng tiếng Việt, tuyệt đối không dùng dấu ngoặc đơn `()` và không dùng icon.
3. **Chống mất dữ liệu tạm khi lỗi DB**: Theo `US-006`, khi MongoDB mất kết nối (`ERR_DB_CONNECTION`), báo lỗi kèm hướng dẫn kiểm tra `MONGODB_URI` / `docker compose up -d` và giữ nguyên kết quả quét đang mở trên RAM của Renderer UI.
4. **Kiểm tra tồn tại**: Nếu `baseSnapshotId` hoặc `targetSnapshotId` không tìm thấy, trả về `ERR_SNAPSHOT_NOT_FOUND`.

---

## 7. Tiêu Chí Nghiệm Thu (Acceptance Criteria)

- [ ] AC-01: Lưu snapshot mới ghi đúng metadata (`summary`, `cycles`, `violations`, `parseErrors`) vào `snapshots` và `nodes`/`edges` vào `snapshot_graphs` với `schemaVersion: 1`.
- [ ] AC-02: `snapshot:list` chỉ đọc từ `snapshots` theo chỉ mục `idx_snapshots_workspace_created` mà không tải nặng `snapshot_graphs`.
- [ ] AC-03: `snapshot:diff` trả về `SnapshotDiff` chính xác cho mọi thay đổi node, edge, cycle mới/đã gỡ và vi phạm mới/đã gỡ.
- [ ] AC-04: Giao diện Lịch sử & Diff cho phép chọn 2 snapshot để đối chiếu trực quan và mở lại snapshot cũ lên Cytoscape.js Canvas; giữ nguyên trạng thái UI nếu mất kết nối MongoDB.
- [ ] AC-05: Unit Test cho `SnapshotDiffCalculator` và `SnapshotRepository` đạt `PASS`.

---

## 8. Lệnh Kiểm Chứng Thực Tế (Verification Commands)

- Kiểm tra kiểu dữ liệu: `npm run typecheck`
- Kiểm tra linter: `npm run lint`
- Chạy kiểm thử: `npm test`
- Build ứng dụng: `npm run build`

---

## 9. Báo Cáo Nghiệm Thu Dựa Trên Bằng Chứng (Evidence-Based Completion Report)

| Hạng mục kiểm tra | Trạng thái (PASS / FAIL / NOT RUN) | Bằng chứng thực thi |
| :--- | :--- | :--- |
| Typecheck, Lint & Build | `[Trạng thái]` | `[Lệnh và kết quả thực tế]` |
| Unit Test `SnapshotDiff` & Repository | `[Trạng thái]` | `[Số test case đạt/trượt]` |
| Kiểm tra xử lý ngoại lệ `ERR_DB_CONNECTION` | `[Trạng thái]` | `[Kết quả xác nhận]` |
