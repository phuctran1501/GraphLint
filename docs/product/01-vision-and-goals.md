# 01 - Tầm Nhìn & Mục Tiêu Sản Phẩm (Product Vision & Goals)

---

## 1. Tuyên Bố Tầm Nhìn (Product Vision Statement)
- **Dành cho ai (Target Customer)**: Lập trình viên TypeScript/JavaScript, kỹ sư phần mềm bảo trì codebase vừa đến lớn và Tech Lead kiểm soát chất lượng kiến trúc.
- **Người đang gặp vấn đề gì (Customer Need/Pain Point)**: Khi sửa đổi một file hoặc hàm trong dự án nhiều tầng, lập trình viên khó hình dung toàn bộ dây chuyền phụ thuộc, dễ vô tình tạo ra vòng lặp phụ thuộc (Circular Dependency) gây lỗi runtime/build hoặc làm hỏng tính năng khác mà không lường trước phạm vi ảnh hưởng.
- **Tên sản phẩm (Product Name)**: `GraphLint`
- **Là loại sản phẩm gì (Product Category)**: Ứng dụng Desktop phân tích kiến trúc & phụ thuộc mã nguồn cục bộ (Local Codebase Dependency & Architecture Analyzer).
- **Cung cấp lợi ích chính gì (Key Benefit / Value Proposition)**: Mở trực tiếp thư mục dự án trên máy tính để tự động phân tích AST, trực quan hóa bản đồ phụ thuộc File/Module kèm drill-down Hàm/Class, cảnh báo sớm Circular Dependency, kiểm tra luật kiến trúc và dự đoán phạm vi ảnh hưởng (Impact Analysis) trước khi sửa code.
- **Khác biệt với đối thủ cạnh tranh ở điểm nào (Differentiator)**: Kết hợp giữa bản đồ đồ thị tương tác Cytoscape.js chuẩn IDE Dark-first, phân tích tác động theo chiều sâu trước khi chỉnh sửa, luật cấm phụ thuộc tùy biến (Architecture Lint Rules) và lưu snapshot lịch sử cục bộ trong MongoDB để so sánh sự thoái hóa kiến trúc theo thời gian — tất cả chạy hoàn toàn offline trên dữ liệu mã nguồn tại máy người dùng.

---

## 2. Chân Dung Người Dùng Mục Tiêu (User Personas)

### Persona 1: Minh — Lập trình viên Fullstack / Frontend
- **Vai trò**: Lập trình viên phát triển tính năng và refactor mã nguồn trên các dự án TypeScript/React/Node.js.
- **Mục tiêu**: Trước khi sửa một module dùng chung hoặc đổi chữ ký hàm, nhìn ra ngay các file/hàm bị ảnh hưởng trực tiếp và gián tiếp để tránh regression.
- **Rào cản hiện tại**: Tìm kiếm bằng text (`grep`) bỏ sót chuỗi phụ thuộc bắc cầu nhiều tầng và không chỉ ra được vòng lặp phụ thuộc ẩn giữa các module.

### Persona 2: Lan — Tech Lead / Code Reviewer
- **Vai trò**: Người chịu trách nhiệm giữ ranh giới kiến trúc (Clean Architecture / Modular Monolith) và kiểm soát nợ kỹ thuật của nhóm.
- **Mục tiêu**: Phát hiện sớm các đường import vi phạm quy tắc phân tầng (ví dụ `domain` gọi ngược vào `infrastructure`), xem lịch sử thay đổi cấu trúc giữa các lần quét và xuất báo cáo khi review.
- **Rào cản hiện tại**: Các công cụ CLI thuần chữ khó trình bày bức tranh tổng thể cho nhóm, thiếu lịch sử đối chiếu trực quan giữa các snapshot.

---

## 3. Mục Tiêu Sản Phẩm & Chỉ Số Đo Lường (Goals & Success Metrics)
| Mục Tiêu | Chỉ Số Đo Lường (KPI / Metric) | Kỳ Vọng (Target) |
| :--- | :--- | :--- |
| Tốc độ phân tích cục bộ | Thời gian quét dự án TS/JS khoảng 1.000 tệp nguồn | `< 5 giây` (không treo UI nhờ Worker Thread) |
| Độ chính xác phát hiện vòng lặp | Tỷ lệ phát hiện các chu trình import/require tĩnh trong TS/JS | `100%` chu trình tĩnh được nhận diện qua Tarjan SCC |
| Độ mượt trực quan hóa đồ thị | Tốc độ khung hình khi pan/zoom đồ thị Cytoscape.js khoảng 1.000 node | `>= 30 FPS` |
| An toàn dữ liệu cục bộ | Tỷ lệ mã nguồn dự án bị chỉnh sửa ngoài ý muốn hoặc gửi ra ngoài | `0%` (chỉ đọc local read-only, không telemetry) |
