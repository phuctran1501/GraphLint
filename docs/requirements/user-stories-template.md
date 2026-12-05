# Danh Sách User Stories & Tiêu Chí Chấp Nhận (Acceptance Criteria)

Tài liệu này quản lý danh sách User Stories cho **GraphLint (MVP)** theo chuẩn **INVEST** và tiêu chí nghiệm thu **Gherkin (`Cho rằng - Khi - Thì`)**.

---

### `US-001`: Mở và quản lý Workspace cục bộ
- **Là (As a)**: Lập trình viên
- **Tôi muốn (I want to)**: Chọn trực tiếp một thư mục dự án TypeScript/JavaScript trên máy tính để mở dưới dạng Workspace trong GraphLint
- **Để (So that)**: Tôi có thể lưu cấu hình đường dẫn, bộ lọc thư mục bỏ qua (`ignorePatterns`) và bắt đầu phân tích mã nguồn ngay lập tức
- **Mức ưu tiên**: P0 | **Story Points ước tính**: 3

#### Tiêu chí chấp nhận (Acceptance Criteria - Gherkin):
```gherkin
Kịch bản 1: Mở thư mục dự án hợp lệ thành công
  Cho rằng: Người dùng đang ở màn hình chào hoặc thanh chọn Workspace của GraphLint
  Khi: Người dùng chọn một thư mục hợp lệ chứa mã nguồn TypeScript/JavaScript tại "D:/projects/demo-app"
  Và: Thư mục có quyền đọc và MongoDB đang hoạt động
  Thì: Hệ thống tạo hoặc tải bản ghi Workspace tương ứng trong collection "workspaces"
  Và: Tự động áp dụng "ignorePatterns" mặc định (node_modules, .git, dist, build) cùng cấu hình "tsconfig.json" nếu tồn tại

Kịch bản 2: Từ chối đường dẫn không tồn tại hoặc không có quyền đọc
  Cho rằng: Người dùng nhập hoặc chọn lại một đường dẫn thư mục không còn tồn tại trên ổ đĩa
  Khi: Hệ thống thực hiện kiểm tra thư mục qua kênh "workspace:open"
  Thì: Hệ thống trả về lỗi có mã "ERR_WORKSPACE_NOT_FOUND" hoặc "ERR_INVALID_PATH"
  Và: Hiển thị thông báo lỗi cụ thể dưới ô nhập đường dẫn, không tạo bản ghi Workspace lỗi
```

---

### `US-002`: Vẽ bản đồ phụ thuộc File/Module và Drill-down Hàm/Class
- **Là (As a)**: Lập trình viên
- **Tôi muốn (I want to)**: Tự động quét dự án để xem bản đồ phụ thuộc giữa các file/module trên đồ thị tương tác và mở rộng xuống cấp Hàm/Class khi bấm vào một node
- **Để (So that)**: Tôi nắm rõ cấu trúc gọi chéo giữa các thành phần trước khi chỉnh sửa
- **Mức ưu tiên**: P0 | **Story Points ước tính**: 8

#### Tiêu chí chấp nhận (Acceptance Criteria - Gherkin):
```gherkin
Kịch bản 1: Quét thành công dự án và hiển thị đồ thị trên Cytoscape.js
  Cho rằng: Workspace "demo-app" đã được mở hợp lệ
  Khi: Người dùng bấm nút "Phân tích dự án"
  Thì: Analysis Engine chạy trên Worker Thread và gửi tiến trình qua kênh "analysis:progress" mà không làm đơ giao diện
  Và: Khi hoàn tất, Canvas hiển thị các "GraphNode" (file/module) và "GraphEdge" (import/export/require) đầy đủ
  Và: Ký tự đường dẫn và metric sử dụng phông chữ "JetBrains Mono" trên nền Dark-first

Kịch bản 2: Drill-down cấp Hàm và Class khi chọn một node tệp
  Cho rằng: Bản đồ phụ thuộc cấp File/Module đã hiển thị trên Canvas
  Khi: Người dùng bấm vào node tệp "src/services/orderService.ts" và chọn chế độ xem chi tiết symbol
  Thì: Inspector và phần mở rộng đồ thị hiển thị danh sách các hàm và class được khai báo/export trong tệp cùng liên kết phụ thuộc nội bộ hoặc liên tệp

Kịch bản 3: Tiếp tục hoàn thành khi có tệp bị lỗi cú pháp
  Cho rằng: Dự án chứa 1 tệp bị lỗi cú pháp TypeScript nghiêm trọng và 49 tệp hợp lệ
  Khi: Quá trình quét chạy xong
  Thì: Đồ thị vẫn được dựng cho 49 tệp hợp lệ
  Và: Tệp lỗi cú pháp được liệt kê trong mục "parseErrors" kèm tên tệp và thông báo lỗi
```

---

### `US-003`: Phát hiện và cảnh báo Circular Dependency
- **Là (As a)**: Tech Lead / Lập trình viên
- **Tôi muốn (I want to)**: Hệ thống tự động phát hiện toàn bộ vòng lặp phụ thuộc giữa các file/module và tô sáng chuỗi vòng lặp trên bản đồ
- **Để (So that)**: Tôi xử lý triệt để các điểm nút gây lỗi circular import hoặc khó bảo trì
- **Mức ưu tiên**: P0 | **Story Points ước tính**: 5

#### Tiêu chí chấp nhận (Acceptance Criteria - Gherkin):
```gherkin
Kịch bản 1: Phát hiện và tô sáng vòng lặp phụ thuộc
  Cho rằng: Tệp A import tệp B, tệp B import tệp C và tệp C import ngược lại tệp A
  Khi: Hệ thống hoàn tất bước "CycleDetector" sau khi dựng đồ thị
  Thì: Hệ thống ghi nhận một đối tượng "CircularDependency" chứa chuỗi ["A", "B", "C", "A"]
  Và: Inspector hiển thị danh sách vòng lặp kèm badge cảnh báo màu đỏ "#EF4444"
  Và: Khi người dùng chọn vòng lặp trong danh sách, các node và cạnh thuộc chu trình đó được tô sáng trên Cytoscape.js

Kịch bản 2: Trạng thái sạch khi không có vòng lặp
  Cho rằng: Dự án là đồ thị có hướng không chu trình (DAG)
  Khi: Hệ thống hoàn tất bước phát hiện vòng lặp
  Thì: Số lượng "cycleCount" trong kết quả là 0
  Và: Inspector hiển thị trạng thái an toàn với màu "#22C55E"
```

---

### `US-004`: Dự đoán phạm vi ảnh hưởng trước khi sửa code (Impact Analysis)
- **Là (As a)**: Lập trình viên
- **Tôi muốn (I want to)**: Chọn một file hoặc hàm/class sắp chỉnh sửa để xem toàn bộ phạm vi phụ thuộc ngược trực tiếp và gián tiếp theo độ sâu
- **Để (So that)**: Tôi ước lượng đúng rủi ro và biết cần kiểm thử lại những module nào sau khi sửa
- **Mức ưu tiên**: P0 | **Story Points ước tính**: 5

#### Tiêu chí chấp nhận (Acceptance Criteria - Gherkin):
```gherkin
Kịch bản 1: Tính toán phạm vi ảnh hưởng nhiều tầng
  Cho rằng: Đồ thị hiện tại có "C" phụ thuộc vào "B" (độ sâu 1) và "D" phụ thuộc vào "C" (độ sâu 2)
  Khi: Người dùng chọn node "B" làm mục tiêu Impact Analysis với độ sâu tối đa là 3
  Thì: Hệ thống trả về "ImpactResult" gồm danh sách node bị ảnh hưởng ("C" ở depth 1, "D" ở depth 2), tổng số file tác động và mức rủi ro ("low" | "medium" | "high")
  Và: Các node và cạnh nằm trong vùng tác động được tô sáng màu hổ phách "#F59E0B" trên Canvas

Kịch bản 2: Giới hạn độ sâu và xử lý an toàn khi đi qua vòng lặp
  Cho rằng: Node mục tiêu nằm trong một vòng lặp phụ thuộc A <-> B
  Khi: Người dùng chạy Impact Analysis với độ sâu vượt quá giới hạn hoặc mặc định là 3
  Thì: Thuật toán không bị lặp vô hạn (visited set) và chuẩn hóa độ sâu trong khoảng hợp lệ từ 1 đến 10
```

---

### `US-005`: Thiết lập và kiểm tra Architecture Lint Rules
- **Là (As a)**: Tech Lead
- **Tôi muốn (I want to)**: Khai báo các luật cấm phụ thuộc giữa các tầng hoặc thư mục theo mẫu glob và xem ngay danh sách cạnh vi phạm
- **Để (So that)**: Nhóm duy trì đúng ranh giới kiến trúc đã thống nhất
- **Mức ưu tiên**: P1 | **Story Points ước tính**: 5

#### Tiêu chí chấp nhận (Acceptance Criteria - Gherkin):
```gherkin
Kịch bản 1: Tạo luật kiến trúc và phát hiện vi phạm
  Cho rằng: Workspace đang mở có các tệp trong "src/domain/**" và "src/infrastructure/**"
  Khi: Tech Lead tạo luật mới "Cấm domain gọi infrastructure" với "fromPattern: src/domain/**" và "toPattern: src/infrastructure/**", mức độ "error"
  Và: Tệp "src/domain/user.ts" đang import "src/infrastructure/mongoClient.ts"
  Thì: Hệ thống lưu luật vào collection "lint_rules" và trả về danh sách "RuleViolation" chứa cạnh vi phạm đó
  Và: Cạnh vi phạm được gắn cờ và hiển thị trong tab Architecture Lint của Inspector

Kịch bản 2: Từ chối biểu thức glob rỗng hoặc không hợp lệ
  Cho rằng: Người dùng mở biểu mẫu tạo luật kiến trúc
  Khi: Người dùng bỏ trống "fromPattern" hoặc nhập cú pháp glob sai định dạng
  Thì: Hệ thống trả về mã lỗi "ERR_INVALID_RULE_PATTERN"
  Và: Hiển thị thông báo lỗi ngay dưới ô nhập liệu, không lưu luật vào MongoDB
```

---

### `US-006`: Lưu lịch sử Snapshot trong MongoDB và so sánh Diff
- **Là (As a)**: Tech Lead / Lập trình viên
- **Tôi muốn (I want to)**: Lưu trữ các bản snapshot kết quả quét vào MongoDB và so sánh sự khác biệt giữa 2 lần quét bất kỳ
- **Để (So that)**: Tôi theo dõi được kiến trúc đang cải thiện hay xuất hiện thêm vòng lặp và vi phạm mới theo thời gian
- **Mức ưu tiên**: P1 | **Story Points ước tính**: 5

#### Tiêu chí chấp nhận (Acceptance Criteria - Gherkin):
```gherkin
Kịch bản 1: Lưu snapshot và so sánh Diff giữa 2 lần quét
  Cho rằng: Workspace đã có Snapshot S1 (100 nodes, 2 cycles) và vừa quét xong Snapshot S2 (105 nodes, 1 cycle)
  Khi: Người dùng chọn S1 (gốc) và S2 (đích) rồi bấm "So sánh Snapshot"
  Thì: Hệ thống trả về đối tượng "SnapshotDiff" liệt kê chính xác số node thêm/bớt, cạnh thêm/bớt, vòng lặp mới phát sinh hoặc đã được giải quyết, và thay đổi số lượng vi phạm luật kiến trúc

Kịch bản 2: Báo lỗi rõ ràng khi mất kết nối MongoDB
  Cho rằng: Dịch vụ MongoDB cục bộ chưa được khởi động hoặc ngừng chạy
  Khi: Người dùng thực hiện lưu hoặc tải lịch sử Snapshot
  Thì: Hệ thống trả về mã lỗi "ERR_DB_CONNECTION" với thông điệp hướng dẫn kiểm tra "MONGODB_URI" / "docker compose up -d"
  Và: Kết quả phân tích hiện tại trên bộ nhớ tạm của giao diện vẫn được giữ nguyên để người dùng không mất dữ liệu đang xem
```

---

### `US-007`: Xuất bản đồ đồ thị (PNG/SVG) và báo cáo phân tích (JSON)
- **Là (As a)**: Lập trình viên / Tech Lead
- **Tôi muốn (I want to)**: Xuất khung đồ thị đang xem thành ảnh PNG/SVG hoặc xuất dữ liệu phân tích đầy đủ ra tệp JSON
- **Để (So that)**: Tôi đính kèm vào tài liệu thiết kế, Pull Request hoặc chia sẻ với đồng đội
- **Mức ưu tiên**: P1 | **Story Points ước tính**: 3

#### Tiêu chí chấp nhận (Acceptance Criteria - Gherkin):
```gherkin
Kịch bản 1: Xuất đồ thị ra ảnh PNG hoặc SVG thành công
  Cho rằng: Canvas Cytoscape.js đang hiển thị đồ thị hợp lệ
  Khi: Người dùng chọn "Xuất ảnh" với định dạng PNG (hoặc SVG) và xác nhận vị trí lưu qua hộp thoại hệ thống
  Thì: Hệ thống ghi tệp ảnh đúng đường dẫn người dùng chọn và thông báo hoàn tất kèm đường dẫn tệp

Kịch bản 2: Xử lý khi người dùng hủy hộp thoại lưu tệp
  Cho rằng: Người dùng vừa bấm "Xuất báo cáo JSON"
  Khi: Hộp thoại chọn tệp mở ra và người dùng bấm "Cancel"
  Thì: Hệ thống trả về trạng thái hủy an toàn ("ERR_EXPORT_CANCELED") và không hiển thị thông báo lỗi hỏng hệ thống
```
