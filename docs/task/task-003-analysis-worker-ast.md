# Bản Khế Ước Tác Vụ — TASK-003

---

## 1. Thông Tin Chung (General Information)

- **Mã tác vụ (Task ID)**: `TASK-003`
- **Tên tác vụ (Task Title)**: `Hiện thực AnalysisEngine trên Worker Thread, TypeScriptParserAdapter và Drill-down (US-002)`
- **Người phụ trách**: `Developer (Core Engine)`
- **Độ ưu tiên (Priority)**: `P0 (Bắt buộc)` | **Story Points**: `8`
- **Thời điểm khởi tạo**: `2026-12-05`

---

## 2. Mục Tiêu Tác Vụ (Objective)

Xây dựng lõi phân tích tĩnh trên Node.js `Worker Thread` với lớp trừu tượng `LanguageParserPort`, adapter `TypeScriptParserAdapter` dùng TypeScript Compiler API cho tệp `.ts`, `.tsx`, `.js`, `.jsx`, bộ dựng đồ thị `GraphBuilder`, luồng sự kiện tiến độ `analysis:progress` và API drill-down cấp Hàm/Class `analysis:drilldown`.

---

## 3. Ngữ Cảnh & Tài Liệu Tham Chiếu (Context & References)

- User Story: `US-002` trong `docs/requirements/user-stories-template.md`
- Quy tắc nghiệp vụ: `BR-001`, `BR-002`, `BR-003`, `BR-004`, `BR-005` trong `docs/requirements/prd-template.md`
- Hợp đồng IPC & Worker Thread: `docs/architecture/system-architecture.md`
- Quyết định kiến trúc: `docs/dev-logs/adr/0001-worker-thread-ast-analysis-and-cytoscape.md`
- Tiêu chuẩn mã nguồn: `docs/standards/coding-standards.md`

---

## 4. Phạm Vi Cho Phép (In Scope)

- `package.json`, `package-lock.json` (thêm `typescript` runtime dependency nếu chưa ở `dependencies`, cùng tiện ích glob/ignore như `minimatch` hoặc `picomatch`)
- `src/worker/**` (`LanguageParserPort`, `TypeScriptParserAdapter`, `GraphBuilder`, `SymbolExtractor`, worker message dispatcher)
- `src/main/analysis/**` (`AnalysisCoordinator`, khóa tiến trình quét `ERR_SCAN_IN_PROGRESS`, phát sự kiện `analysis:progress`)
- `src/main/ipc/analysisHandlers.ts`, `src/preload/**` (mở `analysis:start`, `analysis:progress`, `analysis:drilldown`)
- `tests/unit/analysis/**` và fixtures mã nguồn TS/JS mẫu

---

## 5. Phạm Vi Nghiêm Cấm Can Thiệp (Out of Scope)

- Không thực thi mã nguồn của dự án đích bằng `require()` hay `eval()` (`system-architecture.md` mục 5)
- Không hiện thực thuật toán `CycleDetector` phức tạp hay `ImpactAnalyzer` (thuộc `TASK-004`)
- Không chỉnh sửa trực tiếp UI Cytoscape.js (thuộc `TASK-005`)

---

## 6. Ràng Buộc Kỹ Thuật (Technical Constraints)

1. **Quy chuẩn Git**: Rà diff sạch theo `docs/standards/git-workflow-and-commit.md`. Không chạy `git commit` hoặc `git push`.
2. **Quy chuẩn chú thích**: Viết hoàn toàn bằng tiếng Việt, tuyệt đối không dùng dấu ngoặc đơn `()` và không dùng icon.
3. **Độc lập Domain**: `LanguageParserPort` và `GraphBuilder` không phụ thuộc Electron hay MongoDB.
4. **Cách ly lỗi & đọc chỉ đọc**: Tệp lỗi cú pháp không làm sập lần quét mà phải ghi vào `parseErrors` (`BR-004`); luôn đọc file ở chế độ read-only và kiểm tra đường dẫn nằm trong `rootPath` khi chạy `analysis:drilldown`.

---

## 7. Tiêu Chí Nghiệm Thu (Acceptance Criteria)

- [ ] AC-01: Quét được tệp `.ts`, `.tsx`, `.js`, `.jsx`, giải quyết `import`, `export ... from`, `type-import`, `require`, `dynamic-import` và `tsconfig.json` path aliases; loại trừ đúng `ignorePatterns`.
- [ ] AC-02: Sinh đầy đủ `GraphNode` (`id`, `label`, `directory`, `extension`, `loc`, `inDegree`, `outDegree`, `inCycle: false`) và `GraphEdge` (`id`, `source`, `target`, `kind`, `specifiers`).
- [ ] AC-03: Chạy trong Worker Thread không chặn Main Process và gửi sự kiện `analysis:progress` theo tiến trình; từ chối quét trùng lặp cùng workspace với `ERR_SCAN_IN_PROGRESS`.
- [ ] AC-04: Khi gặp tệp lỗi cú pháp, vẫn hoàn thành phần còn lại và ghi chính xác `ParseErrorItem` (`filePath`, `line`, `column`, `message`) vào `parseErrors`.
- [ ] AC-05: Kênh `analysis:drilldown` trả về danh sách Hàm/Class (`symbols`) và liên kết nội bộ (`internalEdges`) của tệp được chọn; chặn `ERR_PATH_TRAVERSAL` nếu đường dẫn ngoài workspace.
- [ ] AC-06: Unit Test trên fixture dự án TS/JS mẫu (có alias, barrel file `index.ts`, file lỗi cú pháp, drill-down) đạt `PASS`.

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
| Typecheck & Lint | `[Trạng thái]` | `[Lệnh và kết quả thực tế]` |
| Unit Test AST Parser, GraphBuilder & Drill-down | `[Trạng thái]` | `[Số ca test và độ bao phủ]` |
| Build Worker Thread bundle | `[Trạng thái]` | `[Kết quả npm run build]` |
