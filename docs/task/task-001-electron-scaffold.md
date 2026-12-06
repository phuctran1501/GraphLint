# Bản Khế Ước Tác Vụ — TASK-001

---

## 1. Thông Tin Chung (General Information)

- **Mã tác vụ (Task ID)**: `TASK-001`
- **Tên tác vụ (Task Title)**: `Khởi tạo khung Electron + TypeScript + React (electron-vite), Design Tokens và Application CI`
- **Người phụ trách**: `DevOps / Fullstack`
- **Độ ưu tiên (Priority)**: `P0 (Bắt buộc)` | **Story Points**: `3`
- **Thời điểm khởi tạo**: `2026-12-05`

---

## 2. Mục Tiêu Tác Vụ (Objective)

Thiết lập khung dự án **GraphLint** bằng `npm` và `electron-vite` (TypeScript, React, Vitest, ESLint) với cấu trúc tiến trình tách biệt (`src/main`, `src/preload`, `src/renderer`, `src/shared`, `src/worker`). Nạp sẵn bảng CSS Design Tokens Dark-first/Light Mode và bổ sung workflow `.github/workflows/application-ci.yml`.

---

## 3. Ngữ Cảnh & Tài Liệu Tham Chiếu (Context & References)

- Quyết định công nghệ: `docs/techs/decision-checklist.md`
- Kiến trúc hệ thống & bảo mật Electron: `docs/architecture/system-architecture.md`
- Thiết kế UI & Design Tokens: `docs/ui-ux/DESIGN.md`, `docs/ui-ux/design-tokens-template.md`
- Quy chuẩn mã nguồn & CI: `docs/standards/coding-standards.md`, `scripts/README.md`

---

## 4. Phạm Vi Cho Phép (In Scope)

- `package.json`, `package-lock.json`, `electron.vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `tsconfig.web.json`, `eslint.config.*`, `vitest.config.ts`
- `src/main/**` (cấu hình `BrowserWindow` với sandbox, đọc `.env` hợp lệ)
- `src/preload/**` (`contextBridge.exposeInMainWorld('graphlint', ...)` rỗng có kiểu an toàn)
- `src/renderer/**` (React shell, file `tokens.css` áp dụng biến CSS từ `design-tokens-template.md`, font `Plus Jakarta Sans` & `JetBrains Mono`)
- `src/shared/**` (`IpcResult<T>`, `GraphLintErrorCode`, các interface miền dùng chung)
- `src/worker/**` (placeholder Worker Entrypoint)
- `.github/workflows/application-ci.yml`

---

## 5. Phạm Vi Nghiêm Cấm Can Thiệp (Out of Scope)

- Không xóa hoặc sửa `.github/workflows/ci.yml` (Template CI)
- Không tự ý thêm các gói phân tích AST, MongoDB driver hay Cytoscape.js nếu chưa thuộc `TASK-002..005` (chỉ cài bộ khung Electron, React, TypeScript, Vite, ESLint, Vitest và các plugin build tương ứng)
- Không hiện thực logic quét AST hay kết nối MongoDB trong tác vụ này

---

## 6. Ràng Buộc Kỹ Thuật (Technical Constraints)

1. **Quy chuẩn Git**: Bàn giao diff sạch theo `docs/standards/git-workflow-and-commit.md`. Không tự chạy `git commit` hoặc `git push`.
2. **Quy chuẩn chú thích**: Mọi chú thích trong `.ts`, `.tsx`, `.css`, `.yml` phải viết hoàn toàn bằng tiếng Việt, tuyệt đối không dùng dấu ngoặc đơn `()` và không dùng icon.
3. **Bảo mật Electron**: Bắt buộc cấu hình `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` trên `BrowserWindow`; không dùng kiểu `any`.
4. **Kiểm tra gói phụ thuộc**: Hỏi xác nhận hoặc bám sát danh sách gói khung `electron`, `electron-vite`, `react`, `react-dom`, `typescript`, `vitest`, `eslint` trước khi chạy `npm install`.

---

## 7. Tiêu Chí Nghiệm Thu (Acceptance Criteria)

- [x] AC-01: Cấu trúc thư mục `src/main`, `src/preload`, `src/renderer`, `src/shared`, `src/worker` khớp với kiến trúc trong `system-architecture.md`.
- [x] AC-02: Cửa sổ Electron khởi chạy được trong chế độ dev, bật mặc định `html.dark` theo `design-tokens-template.md` và đảm bảo `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- [x] AC-03: `src/shared/` xuất đầy đủ các kiểu `IpcResult<T>`, `GraphLintErrorCode`, `GraphNode`, `GraphEdge`, `CircularDependency`, `ImpactResult`, `RuleViolation`, `ParseErrorItem`, `SnapshotDiff`.
- [x] AC-04: Có sẵn `.github/workflows/application-ci.yml` chạy `npm ci`, `npm run lint`, `npm run typecheck`, `npm test` và `npm run build`.
- [x] AC-05: Tất cả lệnh `lint`, `typecheck`, `test`, `build` và `check-markdown-links` đều chạy thành công (`PASS`).

---

## 8. Lệnh Kiểm Chứng Thực Tế (Verification Commands)

- Kiểm tra kiểu dữ liệu: `npm run typecheck`
- Kiểm tra linter: `npm run lint`
- Chạy kiểm thử: `npm test`
- Build ứng dụng: `npm run build`
- Kiểm tra liên kết tài liệu: `node scripts/check-markdown-links.mjs`

---

## 9. Báo Cáo Nghiệm Thu Dựa Trên Bằng Chứng (Evidence-Based Completion Report)

| Hạng mục kiểm tra | Trạng thái (PASS / FAIL / NOT RUN) | Bằng chứng thực thi |
| :--- | :--- | :--- |
| Typecheck & Lint (`npm run typecheck`, `npm run lint`) | `PASS` | Đã merge PR `#9`; kiểm chứng lại sau chuẩn hóa `eslint.config.mjs` thoát mã `0` |
| Unit Test (`npm test`) | `PASS` | `tests/unit/scaffold.test.ts` đạt `4/4` test cases |
| Build (`npm run build`) | `PASS` | `electron-vite build` biên dịch đủ bundle `out/main/`, `out/preload/`, `out/renderer/` |
| Rà soát bảo mật Electron & chú thích | `PASS` | `security-reviewer` xác nhận sandbox, CSP, navigation guards và 0 dấu `()` trong chú thích |
