# Chiến Lược Kiểm Thử & Kế Hoạch Đảm Bảo Chất Lượng (QA Strategy & Test Plan)

Tài liệu này định hình chiến lược kiểm thử tự động toàn diện, ngưỡng bao phủ bắt buộc và quy chuẩn viết mã kiểm thử cho **GraphLint**.

---

## 1. Mô Hình Kim Tự Tháp Kiểm Thử (Testing Pyramid)

```text
       / \
      / E2E \       10% - Kiểm thử hành trình người dùng Electron / UI chính
     /───────\
    /  Tích   \     20% - Kiểm thử tích hợp MongoDB, Worker Thread & IPC Handlers
   /   Hợp     \
  /─────────────\
 /   Đơn Vị      \  70% - Kiểm thử đơn vị cô lập Domain, Path Security & Validators
/─────────────────\
```

### Nguyên tắc phân bổ trong GraphLint:
- **Unit Tests (Kiểm thử đơn vị - 70%)**: Chạy bằng **Vitest**, tập trung vào `pathSecurity`, `WorkspaceManager` (với repository in-memory), `logger`, `GraphBuilder`, `CycleDetector`, `ImpactAnalyzer`, `RuleEngine`. Chạy nhanh, cô lập khỏi MongoDB thật.
- **Integration Tests (Kiểm thử tích hợp - 20%)**: Chạy bằng **Vitest** kết nối **MongoDB cục bộ** trên database tạm (`graphlint_test_*` có `dropDatabase()` sau khi chạy) hoặc Worker Thread thật để kiểm tra `$jsonSchema`, 6 chỉ mục, repository và lỗi `ERR_DB_CONNECTION`.
- **End-to-End / Smoke Tests (10%)**: Đóng gói bằng `electron-vite build` và kiểm tra luồng chính khi hoàn tất UI (`TASK-005..008`).

---

## 2. Tiêu Chuẩn Bao Phủ Mã Nguồn (Coverage Thresholds)
Đo thực tế bằng lệnh `npm run test:coverage` sử dụng `@vitest/coverage-v8` (cấu hình trong [vitest.config.ts](../../vitest.config.ts)):
- **Toàn bộ dự án (`src/main/**/*.ts`, `src/shared/**/*.ts`)**: Tối thiểu `80%` (`lines`, `functions`, `statements`) và tối thiểu `70%` `branches`.
- **Tầng Core Domain / Business Logic (`AnalysisEngine`, `CycleDetector`, `ImpactAnalyzer`, `RuleEngine` khi triển khai tại `TASK-003..006`)**: Đạt tối thiểu `80%`–`90%` độ bao phủ.

---

## 3. Ma Trận Kịch Bản Kiểm Thử GraphLint (Test Case Matrix)

| Mã Test | Tên Kịch Bản | Module | Ưu Tiên | Tiền Điều Kiện | Các Bước Thực Hiện | Dữ Liệu Thử Nghiệm | Kết Quả Kỳ Vọng | Trạng Thái |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-SCAFFOLD-001` | Bảo mật Sandbox & 16 kênh IPC | Scaffold | P0 | Đã có `window.ts`, `ipc.ts` | 1. Gọi `createMainWindowOptions`<br>2. Kiểm tra `IPC_CHANNELS` | `preloadPath = '/tmp/preload/index.js'` | `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, đủ 16 kênh duy nhất | `PASS` |
| `TC-WS-001` | Mở workspace hợp lệ & giữ chế độ chỉ đọc | Workspace | P0 | Thư mục tạm chứa `tsconfig.json` | 1. Gọi `openWorkspace`<br>2. So sánh danh sách tệp trước/sau | Thư mục có `tsconfig.json`, `index.ts` | Tạo/cập nhật bản ghi, gán 6 mẫu bỏ qua mặc định, `tsconfigPath = 'tsconfig.json'`, không sửa tệp đích | `PASS` |
| `TC-WS-002` | Chặn Path Traversal & Symlink Escape | PathSecurity | P0 | Có `rootPath` hợp lệ | 1. Gọi `resolvePathInsideWorkspace`<br>2. Gọi `resolveExistingPathInsideWorkspace` | `../secret.txt`, sibling prefix, symlink ngoài | Trả về `ERR_PATH_TRAVERSAL` và ghi log cảnh báo có cấu trúc | `PASS` |
| `TC-DB-001` | Khởi tạo 4 collections & 6 chỉ mục chuẩn | MongoDB | P0 | MongoDB cục bộ đang chạy | 1. Gọi `ensureIndexes(db)` 2 lần<br>2. Kiểm tra `listCollections` & `indexes()` | DB tạm `graphlint_test_*` | Có đủ 4 collections và 6 tên index khớp [database-design.md](../database/database-design.md) | `PASS` |
| `TC-DB-002` | Báo lỗi `ERR_DB_CONNECTION` & che mật khẩu | MongoDB | P0 | Cổng DB không phản hồi / URI sai | 1. Gọi `listWorkspaces` với DB lỗi<br>2. Kiểm tra thông điệp & log | URI chứa `user:secret` hoặc cổng đóng | Trả về `ERR_DB_CONNECTION` không sập app, che mật khẩu thành `***:***` | `PASS` |
| `TC-AST-001` | Quét AST TypeScript trên Worker Thread | Analysis | P0 | Workspace hợp lệ (`TASK-003`) | Chạy `AnalysisEngine` trên dự án mẫu | Dự án mẫu TS/JS có alias | Trả đủ `GraphNode`, `GraphEdge`, bắn sự kiện `analysis:progress` | `TODO` |
| `TC-GRAPH-001` | Phát hiện Circular Dependency & Impact Depth | Graph | P0 | Đồ thị có chu trình (`TASK-004`) | Chạy `CycleDetector` và `ImpactAnalyzer` | Chu trình A -> B -> A, `maxDepth = 3` | Trích xuất đúng `CircularDependency` và tính đúng `ImpactResult` | `TODO` |

---

## 4. Vòng Đời Xử Lý Lỗi Kiểm Thử (Defect Lifecycle)

```mermaid
flowchart LR
    A[Phát Hiện Lỗi] --> B[Mở Issue Bug Report]
    B --> C[Phân Loại Mức Độ Nghiêm Trọng]
    C --> D[Developer Tái Hiện & Vá Lỗi]
    D --> E[QA Chạy Lại Bộ Kiểm Thử]
    E -->|Chưa đạt| D
    E -->|Vượt qua| F[Đóng Issue Bug]
```

---

## 5. Quy Chuẩn Viết Mã Kiểm Thử Dành Cho Kỹ Sư & AI Agent
- Mọi ghi chú hoặc chú thích trong file test phải viết hoàn toàn bằng tiếng Việt, tuyệt đối không dùng dấu ngoặc đơn và không dùng biểu tượng cảm xúc.
- Tên hàm test phải diễn đạt rõ ràng theo cấu trúc: `should_<kết_quả_mong_đợi>_when_<hành_động_hoặc_điều_kiện>`.
- Mỗi ca kiểm thử phải tuân theo cấu trúc AAA: **Arrange (`// Chuẩn bị`) -> Act (`// Hành động`) -> Assert (`// Khẳng định`)**.
