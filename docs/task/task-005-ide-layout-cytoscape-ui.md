# Bản Khế Ước Tác Vụ — TASK-005

---

## 1. Thông Tin Chung (General Information)

- **Mã tác vụ (Task ID)**: `TASK-005`
- **Tên tác vụ (Task Title)**: `Xây dựng giao diện 3 khung IDE Dark-first, Cytoscape.js Canvas và Inspector (US-001..004)`
- **Người phụ trách**: `Frontend / UI-UX`
- **Độ ưu tiên (Priority)**: `P0 (Bắt buộc)` | **Story Points**: `8`
- **Thời điểm khởi tạo**: `2026-12-05`

---

## 2. Mục Tiêu Tác Vụ (Objective)

Hiện thực toàn bộ giao diện người dùng **GraphLint** theo đặc tả `DESIGN.md`, `design-tokens-template.md` và `user-journey-and-wireframes.md`: bố cục 3 khung kiểu IDE (Top Command Bar `48px`, Left Sidebar `260px`/`48px`, Center Cytoscape.js Canvas, Right Inspector `340px`, Status Bar `28px`), hỗ trợ Dark Mode mặc định & Light Mode đạt WCAG 2.1 AA, đủ 5 trạng thái UI và tương tác trực tiếp với `US-001..004`.

---

## 3. Ngữ Cảnh & Tài Liệu Tham Chiếu (Context & References)

- Thiết kế UI/UX & Wireframe: `docs/ui-ux/DESIGN.md`, `docs/ui-ux/design-tokens-template.md`, `docs/ui-ux/user-journey-and-wireframes.md`
- User Stories: `US-001`, `US-002`, `US-003`, `US-004` trong `docs/requirements/user-stories-template.md`
- Hợp đồng IPC & dữ liệu: `docs/architecture/system-architecture.md`
- Quy chuẩn mã nguồn: `docs/standards/coding-standards.md`

---

## 4. Phạm Vi Cho Phép (In Scope)

- `package.json`, `package-lock.json` (thêm `cytoscape`, `cytoscape-dagre`, `@types/cytoscape` và icon library tối giản nếu cần)
- `src/renderer/**` (Top Command Bar, Workspace Switcher, Left Sidebar Tree/Filters, `CytoscapeCanvas`, Right Inspector với tab Chi tiết Node / Drill-down / Circular Dependencies / Impact Analysis, Status Bar, Command Palette `Ctrl+K`, chuyển đổi Dark/Light Mode)
- `tests/unit/renderer/**` (kiểm thử React components và bộ chuyển trạng thái đồ thị)

---

## 5. Phạm Vi Nghiêm Cấm Can Thiệp (Out of Scope)

- Không sửa đổi thuật toán lõi trong `src/worker/` hay Repository trong `src/main/`
- Không dùng màu sắc ngoài `design-tokens-template.md` hoặc lồng card quá 2 cấp (`DESIGN.md`)
- Không cài đặt phần UI chi tiết cho Architecture Lint Rules (`TASK-006`) hay Snapshot Diff (`TASK-007`) ngoài tab giữ chỗ điều hướng

---

## 6. Ràng Buộc Kỹ Thuật (Technical Constraints)

1. **Quy chuẩn Git**: Rà diff sạch theo `docs/standards/git-workflow-and-commit.md`. Không chạy `git commit` hoặc `git push`.
2. **Quy chuẩn chú thích**: Mọi chú thích trong `.tsx`, `.ts`, `.css` phải viết hoàn toàn bằng tiếng Việt, tuyệt đối không dùng dấu ngoặc đơn `()` và không dùng icon.
3. **Chuẩn Impeccable & WCAG 2.1 AA**: Đủ 5 trạng thái (`Default`, `Loading`, `Empty`, `Error`, `Ideal / Overflow`), hỗ trợ phím tắt `Ctrl+O`, `Ctrl+K`, `Ctrl+Shift+R`, `F`, `Escape`, mọi nút chỉ có icon phải có `aria-label` và vùng tiến trình dùng `aria-live="polite"`.
4. **Hiệu năng Canvas**: Gom cụm theo thư mục (`directory`) và ẩn nhãn phụ khi zoom `< 0.45` để giữ mượt `>= 30 FPS`.

---

## 7. Tiêu Chí Nghiệm Thu (Acceptance Criteria)

- [ ] AC-01: Hiển thị đúng bố cục 3 khung kiểu IDE với `Plus Jakarta Sans` + `JetBrains Mono`, mặc định bật `html.dark` và chuyển đổi mượt sang Light Mode.
- [ ] AC-02: Chọn thư mục mở Workspace (`US-001`), kích hoạt phân tích và hiển thị tiến trình `analysis:progress` không treo giao diện (`US-002`).
- [ ] AC-03: Render `GraphNode` / `GraphEdge` trên Cytoscape.js, hỗ trợ layout `Dagre`/`CoSE`, lọc theo thư mục/chu trình/impact và Drill-down cấp Hàm/Class khi chọn node.
- [ ] AC-04: Tô sáng các vòng lặp màu `#EF4444` (`US-003`) và vùng Impact Analysis màu `#F59E0B` kèm độ sâu `1..10` (`US-004`), làm mờ các phần tử ngoài vùng lọc (`--graph-dim-opacity`).
- [ ] AC-05: Xử lý trọn vẹn 5 trạng thái UI (kể cả đường dẫn dài `text-ellipsis`, không có vòng lặp `#22C55E`, lỗi `ERR_WORKSPACE_NOT_FOUND` / `ERR_DB_CONNECTION`) và kiểm thử component đạt `PASS`.

---

## 8. Lệnh Kiểm Chứng Thực Tế (Verification Commands)

- Kiểm tra kiểu dữ liệu: `npm run typecheck`
- Kiểm tra linter: `npm run lint`
- Chạy kiểm thử UI: `npm test`
- Build giao diện: `npm run build`
- Kiểm tra anti-pattern Impeccable (nếu cài đặt): `npx impeccable detect`

---

## 9. Báo Cáo Nghiệm Thu Dựa Trên Bằng Chứng (Evidence-Based Completion Report)

| Hạng mục kiểm tra | Trạng thái (PASS / FAIL / NOT RUN) | Bằng chứng thực thi |
| :--- | :--- | :--- |
| Typecheck, Lint & Build | `[Trạng thái]` | `[Lệnh và kết quả thực tế]` |
| Component Test & 5 trạng thái UI | `[Trạng thái]` | `[Số test case đạt/trượt]` |
| Kiểm toán WCAG 2.1 AA & phím tắt | `[Trạng thái]` | `[Phạm vi đã kiểm tra]` |
