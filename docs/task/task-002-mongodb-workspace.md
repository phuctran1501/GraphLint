# Bản Khế Ước Tác Vụ — TASK-002

---

## 1. Thông Tin Chung (General Information)

- **Mã tác vụ (Task ID)**: `TASK-002`
- **Tên tác vụ (Task Title)**: `Kết nối MongoDB (4 collections + 6 indexes) và hiện thực WorkspaceManager (US-001)`
- **Người phụ trách**: `Backend`
- **Độ ưu tiên (Priority)**: `P0 (Bắt buộc)` | **Story Points**: `3`
- **Thời điểm khởi tạo**: `2026-12-05`

---

## 2. Mục Tiêu Tác Vụ (Objective)

Thiết lập lớp kết nối MongoDB cục bộ theo `MONGODB_URI`, khởi tạo 4 collections cùng 6 chỉ mục chuẩn trong `database-design.md`, và hiện thực `WorkspaceManager` cùng 4 kênh IPC `workspace:selectDir`, `workspace:open`, `workspace:list`, `workspace:updateConfig` đáp ứng trọn vẹn `US-001`.

---

## 3. Ngữ Cảnh & Tài Liệu Tham Chiếu (Context & References)

- User Story: `US-001` trong `docs/requirements/user-stories-template.md`
- Quy tắc nghiệp vụ: `BR-001`, `BR-002`, `BR-003` trong `docs/requirements/prd-template.md`
- Hợp đồng IPC & bảo mật đường dẫn: `docs/architecture/system-architecture.md`
- Thiết kế collections & indexes: `docs/database/database-design.md`
- Tiêu chuẩn mã nguồn: `docs/standards/coding-standards.md`

---

## 4. Phạm Vi Cho Phép (In Scope)

- `package.json`, `package-lock.json` (chỉ thêm driver `mongodb` và `zod` nếu cần validation)
- `src/main/db/**` (kết nối MongoDB, hàm `ensureIndexes`, xử lý lỗi `ERR_DB_CONNECTION`)
- `src/main/workspace/**` (`WorkspaceManager`, chuẩn hóa đường dẫn, phát hiện `tsconfig.json`, áp dụng `ignorePatterns` mặc định, chống Path Traversal)
- `src/main/ipc/workspaceHandlers.ts`, `src/preload/**` (mở API `window.graphlint.workspace.*`)
- `tests/unit/workspace/**` và `tests/integration/db/**`

---

## 5. Phạm Vi Nghiêm Cấm Can Thiệp (Out of Scope)

- Không thay đổi cấu hình `docker-compose.yml` hay `.env` thực tế
- Không hiện thực AST parser hay giao diện đồ thị Cytoscape.js trong tác vụ này
- Không ghi sửa bất kỳ tệp nào bên trong thư mục dự án mục tiêu người dùng mở (`BR-002`)

---

## 6. Ràng Buộc Kỹ Thuật (Technical Constraints)

1. **Quy chuẩn Git**: Rà diff sạch theo `docs/standards/git-workflow-and-commit.md`. Không chạy `git commit` hoặc `git push`.
2. **Quy chuẩn chú thích**: Viết hoàn toàn bằng tiếng Việt, tuyệt đối không dùng dấu ngoặc đơn `()` và không dùng icon.
3. **An toàn đường dẫn**: Mọi đường dẫn đầu vào phải qua `path.resolve` và kiểm tra quyền đọc thư mục; từ chối truy cập ngoài `rootPath` với mã `ERR_PATH_TRAVERSAL`.
4. **Định kiểu tĩnh**: Không dùng `any`; mọi kênh IPC trả về `IpcResult<T>`.

---

## 7. Tiêu Chí Nghiệm Thu (Acceptance Criteria)

- [x] AC-01: Kết nối MongoDB qua `MONGODB_URI`, khởi tạo thành công 6 chỉ mục (`ux_workspaces_root_path`, `idx_workspaces_updated`, `idx_lint_rules_workspace_enabled`, `idx_snapshots_workspace_created`, `ux_snapshot_graphs_snapshot`, `idx_snapshot_graphs_workspace`).
- [x] AC-02: Mở thư mục hợp lệ qua `workspace:selectDir` / `workspace:open` tạo hoặc cập nhật bản ghi trong `workspaces`, tự động gán `ignorePatterns` mặc định (`node_modules`, `.git`, `dist`, `build`, `coverage`, `.next`) và nhận diện `tsconfigPath` nếu có `tsconfig.json`.
- [x] AC-03: Đường dẫn không tồn tại hoặc không phải thư mục trả về `IpcResult` lỗi với mã `ERR_WORKSPACE_NOT_FOUND` hoặc `ERR_INVALID_PATH`; đường dẫn vượt ngoài `rootPath` trả về `ERR_PATH_TRAVERSAL`.
- [x] AC-04: Khi MongoDB không chạy, trả về lỗi có mã `ERR_DB_CONNECTION` kèm thông điệp hướng dẫn kiểm tra `MONGODB_URI` / `docker compose up -d` mà không làm sập ứng dụng.
- [x] AC-05: Unit Test bao phủ toàn bộ trường hợp hợp lệ và biên đạt `PASS`.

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
| Typecheck & Lint | `PASS` | `npm run typecheck` và `npm run lint` (bao gồm `max-lines-per-function <= 50`, `no-empty`) thoát mã `0` |
| Unit & DB Index Test | `PASS` | `npm run test:coverage`: `5/5` file, `29/29` test đạt (gồm tích hợp MongoDB cục bộ 4 collections + 6 indexes và toàn bộ ca biên/hồi quy); độ bao phủ `87.12%` Lines/Stmts, `80.72%` Branch, `91.30%` Funcs |
| Rà soát bảo mật Path Traversal | `PASS` | `security-reviewer` đánh giá 0 `CRITICAL`; toàn bộ 5 `WARNING` đã sửa và xác minh trong `pathSecurity.test.ts`, `workspaceManager.test.ts`, `mongodb.test.ts` |
