# Bản Khế Ước Tác Vụ — TASK-008

---

## 1. Thông Tin Chung (General Information)

- **Mã tác vụ (Task ID)**: `TASK-008`
- **Tên tác vụ (Task Title)**: `Hiện thực ExportService (PNG/SVG/JSON), kiểm thử tích hợp MVP và rà soát DoD (US-007)`
- **Người phụ trách**: `Fullstack / QA`
- **Độ ưu tiên (Priority)**: `P1 (Nên có)` | **Story Points**: `3`
- **Thời điểm khởi tạo**: `2026-12-05`

---

## 2. Mục Tiêu Tác Vụ (Objective)

Hoàn thiện `ExportService` qua kênh IPC `export:graphImage` (`PNG`/`SVG`) và `export:reportJson` (`JSON`) đáp ứng `US-007`, viết bộ kiểm thử tích hợp luồng chính toàn ứng dụng (mở workspace -> quét AST -> phát hiện cycle -> impact -> rule lint -> snapshot diff -> export) và thực hiện rà soát tổng thể theo Definition of Done và Security Checklist trước khi chốt MVP.

---

## 3. Ngữ Cảnh & Tài Liệu Tham Chiếu (Context & References)

- User Story: `US-007` trong `docs/requirements/user-stories-template.md`
- Hợp đồng IPC `export:*`: `docs/architecture/system-architecture.md`
- Chiến lược kiểm thử & DoD: `docs/standards/qa-strategy-and-test-plan.md`, `docs/standards/definition-of-done.md`
- Rà soát bảo mật: `docs/standards/security-checklist.md`

---

## 4. Phạm Vi Cho Phép (In Scope)

- `src/main/export/ExportService.ts`, `src/main/ipc/exportHandlers.ts`, `src/preload/**`
- `src/renderer/components/export/**` (menu xuất PNG/SVG/JSON trên Top Command Bar)
- `tests/integration/**` (kiểm thử end-to-end luồng phân tích & export trên dự án TS/JS fixture)

---

## 5. Phạm Vi Nghiêm Cấm Can Thiệp (Out of Scope)

- Không thêm tính năng Phase 2 (File Watcher, Tree-sitter đa ngôn ngữ, CLI/CI Gate)
- Không chạy `git commit` hoặc `git push`

---

## 6. Ràng Buộc Kỹ Thuật (Technical Constraints)

1. **Quy chuẩn Git**: Rà diff sạch theo `docs/standards/git-workflow-and-commit.md`. Không chạy `git commit` hoặc `git push`.
2. **Quy chuẩn chú thích**: Viết hoàn toàn bằng tiếng Việt, tuyệt đối không dùng dấu ngoặc đơn `()` và không dùng icon.
3. **Xử lý hộp thoại lưu tệp**: Khi người dùng đóng Save Dialog, trả về `ERR_EXPORT_CANCELED` an toàn mà không báo lỗi hỏng hệ thống; khi ghi đĩa thất bại, trả về `ERR_EXPORT_WRITE_FAILED` kèm thông điệp rõ ràng.
4. **Kiểm chứng bằng chứng thực tế**: Chạy trọn bộ kiểm thử, lint, typecheck, build và cập nhật bảng bằng chứng trước khi kết thúc MVP.

---

## 7. Tiêu Chí Nghiệm Thu (Acceptance Criteria)

- [ ] AC-01: Xuất được khung nhìn đồ thị Cytoscape.js thành tệp `.png` hoặc `.svg` qua Save Dialog tại đường dẫn người dùng chọn.
- [ ] AC-02: Xuất được báo cáo `.json` chứa đầy đủ metadata snapshot, `summary`, `nodes`, `edges`, `cycles`, `violations` và `parseErrors`.
- [ ] AC-03: Hủy hộp thoại trả về `ERR_EXPORT_CANCELED` an toàn; lỗi ghi đĩa trả về `ERR_EXPORT_WRITE_FAILED`.
- [ ] AC-04: Bộ kiểm thử tích hợp luồng chính trên dự án TS/JS mẫu chạy `PASS`.
- [ ] AC-05: Rà soát xong `definition-of-done.md` và `security-checklist.md` không còn lỗi nghiêm trọng.

---

## 8. Lệnh Kiểm Chứng Thực Tế (Verification Commands)

- Kiểm tra kiểu dữ liệu: `npm run typecheck`
- Kiểm tra linter: `npm run lint`
- Chạy toàn bộ test + coverage: `npm test`
- Build ứng dụng: `npm run build`
- Kiểm tra liên kết tài liệu: `node scripts/check-markdown-links.mjs`

---

## 9. Báo Cáo Nghiệm Thu Dựa Trên Bằng Chứng (Evidence-Based Completion Report)

| Hạng mục kiểm tra | Trạng thái (PASS / FAIL / NOT RUN) | Bằng chứng thực thi |
| :--- | :--- | :--- |
| Typecheck, Lint & Build | `[Trạng thái]` | `[Lệnh và kết quả thực tế]` |
| Unit + Integration Test | `[Trạng thái]` | `[Số test case đạt/trượt]` |
| Kiểm tra liên kết & DoD / Security Checklist | `[Trạng thái]` | `[Kết quả rà soát cuối cùng]` |
