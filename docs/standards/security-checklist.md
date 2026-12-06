# Danh Mục Rà Soát Bảo Mật Ứng Dụng (Application Security Checklist)

*Tài liệu rà soát bảo mật chuẩn hóa cho kiến trúc **GraphLint** (Electron Desktop + MongoDB Cục Bộ + Phân Tích AST Chỉ Đọc), dựa trên OWASP Top 10 và Electron Security Best Practices.*

---

## 1. Cô Lập & Biên Bảo Mật Electron Desktop (Electron Process Isolation)
- [x] Cấu hình `BrowserWindow` bật nghiêm ngặt `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true` tại [window.ts](../../src/main/window.ts). *(Đã kiểm chứng `TASK-001`)*
- [x] Whitelist API qua `contextBridge.exposeInMainWorld('graphlint', ...)` tại [preload/index.ts](../../src/preload/index.ts); không phơi bày `ipcRenderer` thô hay module `fs`, loại bỏ `IpcRendererEvent` trước khi chuyển vào callback. *(Đã kiểm chứng `TASK-001`)*
- [x] Chặn mở cửa sổ mới (`setWindowOpenHandler(() => ({ action: 'deny' }))`), siết chặt `will-navigate` và `will-redirect` theo chính xác dev origin hoặc tệp HTML build của ứng dụng, đồng thời từ chối mọi permission (`setPermissionCheckHandler` và `setPermissionRequestHandler`) tại [main/index.ts](../../src/main/index.ts). *(Đã kiểm chứng `TASK-001`–`TASK-002`)*
- [x] Thiết lập `Content-Security-Policy` chặt tại [renderer/index.html](../../src/renderer/index.html) (`default-src 'self'; script-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'`). *(Đã kiểm chứng `TASK-001`)*
- [x] Xác minh `event.sender` và `event.senderFrame` thuộc đúng `BrowserWindow` chính trên các kênh IPC đã triển khai tại [workspaceHandlers.ts](../../src/main/ipc/workspaceHandlers.ts). *(Đã kiểm chứng `TASK-002`; áp dụng bắt buộc cho các handler mới tại `TASK-003..008`)*

---

## 2. Kiểm Soát Đầu Vào, Đường Dẫn & Chống NoSQL Injection
- [x] Xác thực mọi payload IPC đầu vào ở Main Process bằng `Zod` schema có giới hạn kích thước và định dạng chặt tại [schemas.ts](../../src/main/workspace/schemas.ts). *(Đã kiểm chứng `TASK-002`; áp dụng cho `TASK-003..008`)*
- [x] Chống thoát phạm vi thư mục Workspace (`BR-003` — Path Traversal & Symlink Escape): kiểm tra ký tự null, chuẩn hóa `path.resolve` + `path.relative` và đối chiếu đường dẫn thực `realpath` tại [pathSecurity.ts](../../src/main/workspace/pathSecurity.ts). *(Đã kiểm chứng `TASK-002`)*
- [x] Bất biến chỉ đọc trên thư mục dự án đích (`BR-002`): chỉ dùng `stat`, `access(..., R_OK)`, `realpath` ở tầng đọc; tuyệt đối không ghi/sửa/xóa mã nguồn người dùng và không `eval`/`require` tệp đích. *(Đã kiểm chứng `TASK-002`; tiếp tục khóa ở `TASK-003`)*
- [x] Chống NoSQL / BSON Injection trên MongoDB: kiểm tra `ObjectId.isValid` trước khi truy vấn và không nhận toán tử `$` thô từ Renderer tại [repository.ts](../../src/main/workspace/repository.ts). *(Đã kiểm chứng `TASK-002`; tiếp tục áp dụng cho `RuleEngine` & `SnapshotRepository` tại `TASK-006..007`)*
- [ ] Làm sạch và kiểm tra độ dài tối đa của `glob` pattern trước khi đối chiếu luật `RuleEngine` (tránh ReDoS ở `TASK-006`) và kiểm tra đường dẫn hộp thoại xuất tệp `PNG`/`SVG`/`JSON` (ở `TASK-008`). *(Áp dụng khi triển khai `TASK-006`, `TASK-008`)*

---

## 3. Quản Lý Bí Mật, Nhật Ký & Hạ Tầng CI (Secrets, Logging & CI)
- [x] Không lưu cứng mật khẩu, API key hay chuỗi kết nối có tài khoản trong mã nguồn; tệp `.env` và `.codegraph/codegraph.db*` nằm trong [.gitignore](../../.gitignore). *(Đã kiểm chứng)*
- [x] Che toàn bộ tài khoản/mật khẩu trong `MONGODB_URI` (`sanitizeMongoUri` và `redactMongoCredentialsInText` tại [errors.ts](../../src/main/db/errors.ts)) trước khi đưa vào `IpcResult` hoặc nhật ký JSON tại [logger.ts](../../src/main/logger.ts). *(Đã kiểm chứng `TASK-002`)*
- [x] Tự động quét rò rỉ bí mật (Gitleaks) và kiểm tra chất lượng ứng dụng qua GitHub Actions tại [ci.yml](../../.github/workflows/ci.yml) và [application-ci.yml](../../.github/workflows/application-ci.yml). *(Đã thiết lập)*
