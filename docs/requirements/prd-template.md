# Tài Liệu Yêu Cầu Sản Phẩm (Product Requirement Document - PRD)

**Mã Dự Án**: `GRAPHLINT`  
**Tên Dự Án**: `GraphLint — Trình Phân Tích Kiến Trúc & Phụ Thuộc Mã Nguồn Cục Bộ`  
**Người phụ trách (Product Owner / Tech Lead)**: `Chủ dự án`  
**Ngày cập nhật**: `2026-12-04`  
**Trạng thái**: `In Review`

---

## 1. Bối Cảnh & Mục Tiêu (Context & Objectives)
- **Bối cảnh kinh doanh**: Trong các dự án phần mềm TypeScript/JavaScript phát triển liên tục, sự phụ thuộc giữa các file, hàm và module nhanh chóng trở nên chằng chịt. Lập trình viên thường phải đọc thủ công nhiều file để đoán tác động trước khi sửa code, dễ dẫn đến vòng lặp phụ thuộc (Circular Dependency) và vi phạm ranh giới tầng kiến trúc.
- **Mục tiêu thành công**:
  - Xây dựng ứng dụng Desktop Electron hoạt động hoàn toàn cục bộ trên máy lập trình viên, hỗ trợ chọn thư mục dự án TS/JS bất kỳ để dựng bản đồ phụ thuộc trong `< 5 giây` đối với codebase quy mô ~1.000 file.
  - Phát hiện chính xác `100%` vòng lặp phụ thuộc tĩnh và dự đoán tập file/symbol chịu tác động trước khi sửa mã.
  - Lưu trữ lịch sử snapshot trên MongoDB cục bộ để theo dõi xu hướng sạch/rối của kiến trúc và xuất báo cáo trực quan.

---

## 2. Yêu Cầu Chức Năng (Functional Requirements)

| Mã Yêu Cầu | Tên Chức Năng | Mô Tả Nghiệp Vụ | Mức Ưu Tiên | Thành Phần Đảm Nhận |
| :--- | :--- | :--- | :--- | :--- |
| `FR-001` | Quản lý Workspace cục bộ | Mở hộp thoại chọn thư mục dự án trên máy tính, xác thực đường dẫn, tự động nạp `tsconfig.json` (nếu có), quản lý `ignorePatterns` và lưu cấu hình workspace vào MongoDB. | P0 (Bắt buộc) | Main Process (`WorkspaceManager`) + Renderer UI |
| `FR-002` | Quét AST & Bản đồ đồ thị phụ thuộc | Phân tích các tệp `.ts`, `.tsx`, `.js`, `.jsx` trên Worker Thread; dựng đồ thị `GraphNode` / `GraphEdge` cấp File & Module trên Cytoscape.js và cho phép Drill-down xem các Hàm/Class bên trong khi chọn node. | P0 (Bắt buộc) | Analysis Engine (`TypeScriptParserAdapter`, `GraphBuilder`) + `GraphCanvasUI` |
| `FR-003` | Cảnh báo Circular Dependency | Chạy thuật toán tìm thành phần liên thông mạnh (Tarjan SCC) và trích xuất chu trình; hiển thị danh sách vòng lặp và tô sáng đường phụ thuộc màu đỏ (`#EF4444`) trên canvas. | P0 (Bắt buộc) | Analysis Engine (`CycleDetector`) + Inspector UI |
| `FR-004` | Dự đoán phạm vi ảnh hưởng (Impact Analysis) | Khi người dùng chọn một hoặc nhiều node/symbol mục tiêu và nhập độ sâu (`depth`), tính toán đồ thị phụ thuộc ngược (reverse dependencies), gán mức rủi ro (`low`, `medium`, `high`) và tô sáng màu hổ phách (`#F59E0B`). | P0 (Bắt buộc) | Analysis Engine (`ImpactAnalyzer`) + Inspector UI |
| `FR-005` | Architecture Lint Rules | Cho phép tạo, bật/tắt và xóa các luật kiến trúc dạng `fromPattern -> toPattern` (cấm phụ thuộc chéo tầng/module, mức `error` hoặc `warning`); tự động đối chiếu cạnh đồ thị và liệt kê `RuleViolation`. | P1 (Nên có) | `RuleEngine` + MongoDB (`lint_rules`) |
| `FR-006` | Lưu Snapshot & So sánh Diff | Tự động hoặc chủ động lưu kết quả quét thành Snapshot trong MongoDB; xem danh sách lịch sử và so sánh Diff giữa 2 snapshot (node thêm/xóa, cạnh mới/mất, cycle mới/đã xử lý, vi phạm mới). | P1 (Nên có) | `SnapshotRepository` + Diff Panel |
| `FR-007` | Xuất đồ thị & báo cáo | Xuất khung nhìn đồ thị hiện tại thành ảnh `PNG` hoặc `SVG`, và xuất toàn bộ kết quả phân tích (nodes, edges, cycles, violations, summary) thành tệp `JSON`. | P1 (Nên có) | `ExportService` + Renderer UI |

---

## 3. Quy Tắc Nghiệp Vụ Cốt Lõi (Business Rules)
1. **BR-001 (Loại trừ thư mục hệ thống mặc định)**: Mọi workspace khi quét mặc định bỏ qua `node_modules`, `.git`, `dist`, `build`, `coverage` và `.next`, trừ khi người dùng cấu hình ghi đè hợp lệ trong `ignorePatterns`.
2. **BR-002 (Chỉ đọc, bất biến mã nguồn đích)**: GraphLint chỉ mở tệp trong thư mục dự án mục tiêu ở chế độ chỉ đọc (`read-only`), tuyệt đối không tạo, sửa hay xóa bất kỳ tệp mã nguồn nào trong thư mục được phân tích.
3. **BR-003 (Chống thoát phạm vi Workspace - Path Traversal)**: Mọi đường dẫn tệp truy xuất để đọc AST hoặc drill-down symbol phải được chuẩn hóa (`path.resolve`) và kiểm tra nằm hoàn toàn bên trong `rootPath` của workspace.
4. **BR-004 (Cách ly lỗi cú pháp từng tệp)**: Nếu một tệp nguồn gặp lỗi cú pháp nghiêm trọng khiến AST không phân giải được đầy đủ, tiến trình quét không được dừng đột ngột; tệp đó được ghi nhận vào danh sách `parseErrors` của snapshot kèm thông báo dòng/cột.
5. **BR-005 (Khóa quét đồng thời trên cùng Workspace)**: Tại một thời điểm, mỗi `workspaceId` chỉ cho phép tối đa một tiến trình phân tích đang chạy; yêu cầu quét trùng lặp phải bị từ chối với mã `ERR_SCAN_IN_PROGRESS`.
6. **BR-006 (Giới hạn độ sâu Impact Analysis)**: Độ sâu lan truyền mặc định khi dự đoán phạm vi ảnh hưởng là `3`, giá trị hợp lệ nằm trong khoảng `1` đến `10` nhằm đảm bảo thuật toán duyệt đồ thị ổn định với các đồ thị có chu trình.

---

## 4. Giả Định & Rủi Ro (Assumptions & Risks)
- **Giả định (Assumptions)**:
  - Máy tính người dùng cài đặt môi trường hỗ trợ Electron Desktop (Windows/macOS/Linux) và có kết nối tới MongoDB cục bộ theo biến `MONGODB_URI` (qua `docker compose up -d` hoặc dịch vụ MongoDB cài sẵn).
  - Dự án mục tiêu viết bằng TypeScript hoặc JavaScript chuẩn ES/CommonJS.
- **Rủi ro kỹ thuật (Technical Risks)**:
  - *Treo giao diện khi quét codebase lớn*: Quét đồng bộ trên Main Process làm đứng IPC và UI -> **Giải pháp**: Đẩy toàn bộ AST parsing và thuật toán đồ thị vào Node.js `Worker Thread` và gửi tiến độ (`analysis:progress`) về UI.
  - *Đồ thị quá dày gây rối mắt (Hairball graph)*: Dự án có hàng nghìn cạnh import -> **Giải pháp**: Mặc định hiển thị nhóm/cấp File & Module, hỗ trợ ẩn/hiện theo thư mục, thu gọn cụm và lọc theo cycle hoặc phạm vi ảnh hưởng.
  - *Vượt giới hạn BSON 16MB của MongoDB khi lưu lịch sử*: Một snapshot của codebase lớn chứa nhiều `nodes`/`edges` -> **Giải pháp**: Tách metadata/cảnh báo (`snapshots`) khỏi dữ liệu đồ thị (`snapshot_graphs`) và chỉ tải đồ thị khi người dùng mở xem hoặc so sánh.
- **Rủi ro sản phẩm**:
  - *Import động (`import(variable)`) hoặc alias phức tạp*: Phân tích tĩnh không suy luận được biểu thức động hoàn toàn -> **Giải pháp**: Đánh dấu cạnh không phân giải được vào danh sách cảnh báo tĩnh thay vì đoán sai.
