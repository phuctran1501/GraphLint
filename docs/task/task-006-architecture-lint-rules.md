# Bản Khế Ước Tác Vụ — TASK-006

---

## 1. Thông Tin Chung (General Information)

- **Mã tác vụ (Task ID)**: `TASK-006`
- **Tên tác vụ (Task Title)**: `Hiện thực RuleEngine và giao diện Architecture Lint Rules (US-005)`
- **Người phụ trách**: `Fullstack`
- **Độ ưu tiên (Priority)**: `P1 (Nên có)` | **Story Points**: `5`
- **Thời điểm khởi tạo**: `2026-12-05`

---

## 2. Mục Tiêu Tác Vụ (Objective)

Xây dựng `RuleEngine` kiểm tra cú pháp glob (`fromPattern` -> `toPattern`) và chấm vi phạm `RuleViolation` trên các cạnh đồ thị, lưu trữ luật trong collection `lint_rules` qua IPC `rules:list`, `rules:upsert`, `rules:delete`, đồng thời hoàn thiện giao diện tạo/bật-tắt/xem vi phạm luật kiến trúc (`US-005`).

---

## 3. Ngữ Cảnh & Tài Liệu Tham Chiếu (Context & References)

- User Story: `US-005` trong `docs/requirements/user-stories-template.md`
- Hợp đồng IPC `rules:*` & `RuleViolation`: `docs/architecture/system-architecture.md`
- Schema collection `lint_rules`: `docs/database/database-design.md`
- Ngôn ngữ thị giác cạnh vi phạm: `docs/ui-ux/user-journey-and-wireframes.md`
- Tiêu chuẩn mã nguồn: `docs/standards/coding-standards.md`

---

## 4. Phạm Vi Cho Phép (In Scope)

- `src/worker/rules/**` hoặc `src/main/rules/**` (`RuleEngine`, validator biểu thức glob `ERR_INVALID_RULE_PATTERN`)
- `src/main/db/RuleRepository.ts`, `src/main/ipc/ruleHandlers.ts`, `src/preload/**`
- `src/renderer/components/rules/**` và cập nhật style cạnh vi phạm (`--graph-edge-violation`, nét đứt) trên Cytoscape.js
- `tests/unit/rules/**`

---

## 5. Phạm Vi Nghiêm Cấm Can Thiệp (Out of Scope)

- Không thay đổi cấu trúc lưu trữ `snapshots` / `snapshot_graphs` (thuộc `TASK-007`)
- Không thay đổi logic AST parser TS/JS của `TASK-003`

---

## 6. Ràng Buộc Kỹ Thuật (Technical Constraints)

1. **Quy chuẩn Git**: Rà diff sạch theo `docs/standards/git-workflow-and-commit.md`. Không chạy `git commit` hoặc `git push`.
2. **Quy chuẩn chú thích**: Viết hoàn toàn bằng tiếng Việt, tuyệt đối không dùng dấu ngoặc đơn `()` và không dùng icon.
3. **Kiểm tra đầu vào nghiêm ngặt**: Mẫu glob rỗng hoặc sai định dạng phải bị từ chối ở cả form UI và Main Process với mã lỗi `ERR_INVALID_RULE_PATTERN`, hiển thị lỗi ngay dưới ô nhập liệu (`DESIGN.md`).

---

## 7. Tiêu Chí Nghiệm Thu (Acceptance Criteria)

- [ ] AC-01: Người dùng tạo, sửa, bật/tắt hoặc xóa luật trong `lint_rules` thông qua `rules:list`, `rules:upsert`, `rules:delete`.
- [ ] AC-02: Khi `fromPattern` hoặc `toPattern` rỗng hoặc không hợp lệ, hệ thống trả về `ERR_INVALID_RULE_PATTERN` và không ghi xuống MongoDB.
- [ ] AC-03: Khi chạy phân tích, `RuleEngine` đối chiếu toàn bộ luật đang bật (`enabled: true`), sinh `RuleViolation` và gắn `violatedRuleIds` lên các `GraphEdge` tương ứng.
- [ ] AC-04: Tab Architecture Lint hiển thị danh sách vi phạm và tô nổi cạnh vi phạm nét đứt trên Cytoscape.js khi được chọn.
- [ ] AC-05: Unit Test cho `RuleEngine` (khớp glob sâu `**`, loại trừ, luật tắt `enabled: false`, pattern lỗi) đạt `PASS`.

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
| Unit Test `RuleEngine` & Validation | `[Trạng thái]` | `[Số test case đạt/trượt]` |
| Kiểm tra UI tab Architecture Lint | `[Trạng thái]` | `[Kết quả xác nhận]` |
