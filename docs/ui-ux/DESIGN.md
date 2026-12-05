# Bản Đặc Tả Ngôn Ngữ Thiết Kế (Impeccable DESIGN.md)

*Dùng bản đặc tả này để giữ bản sắc thương hiệu và giao diện nhất quán cho GraphLint khi thiết kế, triển khai và rà soát.*

---

## 1. Bản Sắc & Tính Cách Thương Hiệu (Brand Personality & Tone)
- **Tên dự án**: `GraphLint`
- **Ngữ điệu & Cảm xúc (Voice & Tone)**: `Chuyên nghiệp, đậm chất kỹ thuật kiểu IDE, tối giản, tương phản cao, tập trung tối đa vào khả năng đọc đồ thị phụ thuộc lớn và nhận diện cảnh báo vòng lặp trực quan.`
- **Nguyên tắc thẩm mỹ**:
  - **Technical Dark-first**: Giao diện ưu tiên nền tối sâu nhằm giảm mỏi mắt khi phân tích đồ thị lớn nhiều giờ liên tục, đồng thời hỗ trợ chuyển sang Light Mode có độ tương phản rõ ràng.
  - **Chống lối mòn thiết kế AI sáo rỗng**: Không dùng nền tím/xanh gradient tràn lan, không lồng card trong card nhiều lớp; phân cấp vùng làm việc bằng vách ngăn mảnh 1px và khoảng thở hợp lý.
  - **Ngữ nghĩa hóa màu cảnh báo**: Màu sắc trên canvas đồ thị phục vụ thông tin kỹ thuật — Cyan nhấn node/luồng đang chọn, Đỏ cho Circular Dependency, Hổ phách cho phạm vi ảnh hưởng (Impact Radius).

---

## 2. Thang Đo Kiểu Chữ (Typographic Hierarchy)
- **Phông chữ tiêu đề (Heading Font)**: `Plus Jakarta Sans`
- **Phông chữ nội dung (Body Font)**: `Plus Jakarta Sans`
- **Phông chữ mã nguồn & ký hiệu đồ thị (Code Font)**: `JetBrains Mono` (dùng cho đường dẫn file, tên hàm/module, số dòng, metric độ phức tạp)
- **Tỷ lệ bước nhảy kích cỡ (Scale)**:
  - Display: `2.5rem / 40px` — Tiêu đề màn hình chào / chọn workspace
  - H1: `1.75rem / 28px` — Tiêu đề khu vực phân tích chính
  - H2: `1.25rem / 20px` — Tiêu đề panel chi tiết, danh sách cảnh báo
  - Body: `0.9375rem / 15px` — Khoảng cách dòng `1.55` cho văn bản điều hướng và mô tả
  - Code / Node Label: `0.8125rem / 13px` — `JetBrains Mono` sắc nét trên canvas và inspector
  - Caption: `0.75rem / 12px` — Nhãn phụ trợ, thống kê số node/edge

---

## 3. Ý Đồ Bảng Màu & Ánh Sáng (Palette Intent & Elevation)
*Tham chiếu mã màu cụ thể tại [design-tokens-template.md](design-tokens-template.md)*
- **Màu nền chủ đạo**:
  - **Dark Mode (mặc định)**: Nền chính `#0B0F17`, nền bề mặt panel/sidebar `#131A26`, nền nổi popover/modal `#1A2332`, viền mảnh `#243044`, chữ chính `#F1F5F9`.
  - **Light Mode (tùy chọn)**: Nền chính `#F8FAFC`, nền bề mặt `#FFFFFF`, viền mảnh `#CBD5E1`, chữ chính `#0F172A`.
- **Độ sâu thị giác (Elevation & Shadow)**:
  - Dùng viền mỏng `1px` sắc nét làm ranh giới chính giữa canvas đồ thị, thanh công cụ và panel inspector.
  - Chỉ dùng bóng đổ nhẹ ở các lớp nổi (Modal, Command Palette, Tooltip node).

---

## 4. Chữ Ký Thành Phần Giao Diện (Component Signatures)
- **Nút bấm chính (Primary Button)**:
  - Bo góc `6px`, nền nhấn Cyan (`#22D3EE` trên nền tối với chữ `#06202A`), độ tương phản cao, hiệu ứng hover thay đổi độ sáng nhẹ.
- **Bản đồ đồ thị & Panel Inspector**:
  - Bố cục chia khung kiểu IDE (Sidebar cây thư mục/module, Canvas đồ thị trung tâm chiếm đa số diện tích, Inspector bên phải hiển thị vòng lặp và danh sách file bị ảnh hưởng).
  - Các cạnh đồ thị (Edges) phân biệt rõ nét thường, nét đứt phụ thuộc gián tiếp, và nét đỏ đậm kèm mũi tên cảnh báo cho Circular Dependency.
- **Biểu mẫu & Bộ lọc (Inputs & Filters)**:
  - Ô tìm kiếm ký hiệu/đường dẫn dùng `JetBrains Mono`, viền focus `#22D3EE` đạt chuẩn tương phản WCAG 2.1 AA.
  - Thông báo lỗi hoặc cảnh báo phân tích hiển thị rõ nguyên nhân và đường dẫn tệp gây lỗi.

---

## 5. Kiểm Toán Impeccable & Ngôn Ngữ Đồ Thị
- **Bản đồ hành trình, Wireframe 3 khung IDE và Ma trận 5 trạng thái**: Xem chi tiết tại [user-journey-and-wireframes.md](user-journey-and-wireframes.md).
- **Chống lối mòn thiết kế (Anti-AI Tells)**: Không lồng card quá 2 cấp, phân tách vùng bằng viền mảnh `1px`, không dùng gradient sáo rỗng, mọi màu trạng thái trên Cytoscape.js dùng đúng token trong [design-tokens-template.md](design-tokens-template.md).
- **Chuẩn tiếp cận (WCAG 2.1 AA)**: Tỷ lệ tương phản chữ thường `>= 4.5:1` ở cả Dark Mode và Light Mode; điều hướng bàn phím đầy đủ (`Ctrl+O`, `Ctrl+K`, `Ctrl+Shift+R`, `F`, `Escape`, `Tab`) với `:focus-visible` rõ nét.

