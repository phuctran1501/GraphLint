# Hành Trình Người Dùng & Khung Giao Diện (User Journey & Wireframes)

_Đặc tả luồng trải nghiệm, bố cục 3 khung kiểu IDE, ngôn ngữ thị giác Cytoscape.js và kiểm toán trợ năng WCAG 2.1 AA cho **GraphLint**._

---

## 1. Bản Đồ Hành Trình Người Dùng (User Journey Flow)

```mermaid
flowchart TD
    Start(["Mở ứng dụng GraphLint"]) --> CheckRecent{"Đã có Workspace gần đây?"}
    CheckRecent -->|"Chưa"| Welcome["Màn hình chào: Chọn thư mục cục bộ"]
    CheckRecent -->|"Có"| OpenWorkspace["Mở Workspace & nạp Snapshot gần nhất"]
    Welcome --> SelectDir["Gọi workspace:selectDir & workspace:open"]
    SelectDir --> RunScan["Chạy phân tích AST trên Worker Thread"]
    OpenWorkspace -->|"Bấm Phân tích dự án"| RunScan
    RunScan -->|"analysis:progress"| Canvas["Hiển thị bản đồ phụ thuộc Cytoscape.js"]
    Canvas --> FlowDrill["Chọn Node -> Drill-down Hàm/Class"]
    Canvas --> FlowCycle["Tab Cycles -> Tô sáng vòng lặp #EF4444"]
    Canvas --> FlowImpact["Chọn Node mục tiêu -> Impact Analysis #F59E0B"]
    Canvas --> FlowRules["Tab Rules & Snapshots -> Kiểm tra vi phạm / Diff"]
    FlowDrill --> Export["Xuất PNG / SVG / JSON"]
    FlowCycle --> Export
    FlowImpact --> Export
    FlowRules --> Export
```

---

## 2. Bố Cục Wireframe 3 Khung Kiểu IDE (Desktop >= 1280px)

Cấu trúc DOM sử dụng thẻ ngữ nghĩa rõ ràng: `<header>` (Top Command Bar), `<aside aria-label="Điều hướng Workspace">` (Left Sidebar), `<main>` (Center Cytoscape Canvas), `<aside aria-label="Chi tiết phân tích">` (Right Inspector) và `<footer>` (Status Bar).

```text
+---------------------------------------------------------------------------------------------------+
| <header> Top Command Bar (48px)                                                                   |
| [GraphLint] [Workspace: demo-app v] [Phân tích dự án (Primary)] [Tìm symbol/file Ctrl+K] [Theme] [Xuất v] |
+--------------------+-------------------------------------------------------+----------------------+
| <aside> Left       | <main> Center Cytoscape.js Canvas (flex: 1)           | <aside> Right        |
| Sidebar (260px)    |                                                       | Inspector (340px)    |
| [Thu gọn 48px]     |   +-------------------+        +-----------------+    | [Node][Cycles][Impact][Lint]
|                    |   | src/services/     |        | src/domain/     |    |                      |
| Tab Cây thư mục:   |   |  orderService.ts  |=======>|  order.ts       |    | Node: orderService.ts|
| v src/             |   +-------------------+  (Đỏ)  +-----------------+    | LOC: 184 | In: 6 | Out: 4
|   > domain/        |            ^                            |             |                      |
|   > services/      |            +----------------------------+             | [Drill-down Hàm/Class]
|   > infra/         |                                                       | [Dự đoán Impact]     |
|                    |   [Thanh công cụ đáy canvas: Dagre | CoSE | Fit |     |   Độ sâu: [ 3 ] (1-10)|
| Tab Rules / History|    Chỉ hiện Cycles | Chỉ hiện Impact | Gom thư mục]   |   Rủi ro: HIGH (12)  |
+--------------------+-------------------------------------------------------+----------------------+
| <footer> Status Bar (28px): 142 Nodes | 286 Edges | 2 Cycles (#EF4444) | 1 Lint Error | MongoDB: OK |
+---------------------------------------------------------------------------------------------------+
```

### Quy chuẩn bố cục & phân tầng (Anti-AI Tells)

- **Không lồng card nhiều cấp**: Các panel (`Left Sidebar`, `Canvas`, `Right Inspector`) phân tách trực tiếp bằng đường viền mảnh `1px solid var(--color-border)` thay vì bọc nhiều lớp box-shadow.
- **Kích thước vùng chạm & khả năng thu gọn**: Khi màn hình thu hẹp (`1024px–1279px`), Left Sidebar tự thu gọn về thanh icon `48px` và Right Inspector chuyển thành ngăn kéo phủ có thể đóng bằng `Escape`. Các nút công cụ đảm bảo vùng bấm tối thiểu `32x32px` trên desktop và `44x44px` ở chế độ chạm/thu hẹp.
- **Thanh tìm kiếm & đường dẫn dùng Monospace**: Mọi đường dẫn tệp (`src/services/orderService.ts`), tên hàm/class và số đếm metric sử dụng `JetBrains Mono` với `text-overflow: ellipsis` + tooltip đầy đủ khi hover hoặc focus.

---

## 3. Ngôn Ngữ Thị Giác Đồ Thị Cytoscape.js

| Trạng Thái Phần Tử                 | Kiểu Hình & Màu Sắc (Dark / Light)                                                                         | Mục Đích Nhận Diện                                    |
| :--------------------------------- | :--------------------------------------------------------------------------------------------------------- | :---------------------------------------------------- |
| **Node File thông thường**         | Hình chữ nhật bo góc `6px`, nền `--graph-node-bg`, viền `1px` `--graph-node-border`                        | Tệp `.ts`, `.tsx`, `.js`, `.jsx` độc lập              |
| **Compound Node (Module/Thư mục)** | Khung bao nền `--graph-module-bg`, viền `1px dashed` `--color-border`, nhãn thư mục góc trên trái          | Gom cụm theo thư mục để chống rối đồ thị              |
| **Node đang chọn**                 | Viền `2px solid` `--graph-node-selected` (`#22D3EE` / `#0E7490`)                                           | Tâm điểm xem Inspector và Drill-down                  |
| **Circular Dependency**            | Cạnh màu `--graph-edge-cycle` (`#EF4444` / `#DC2626`), độ dày `2.5px`, mũi tên đậm, node liên quan viền đỏ | Nhận diện ngay vòng lặp phụ thuộc                     |
| **Impact Analysis**                | Node/cạnh màu `--graph-edge-impact` (`#F59E0B` / `#155E75`); độ đậm viền giảm nhẹ từ depth `1` -> `3+`     | Phân biệt tác động trực tiếp và gián tiếp             |
| **Vi phạm Lint Rule**              | Cạnh nét đứt màu `--graph-edge-violation` (`#F87171` / `#B91C1C`) kèm badge lỗi trong Inspector            | Cảnh báo import vượt ranh giới tầng                   |
| **Phần tử ngoài vùng lọc**         | Giảm độ mờ xuống `--graph-dim-opacity` (`0.18`)                                                            | Giúp lập trình viên tập trung vào chuỗi đang điều tra |

### Chiến lược chống quá tải đồ thị lớn (`>= 1.000` node)

- Mặc định bật chế độ gom cụm cấp thư mục (`directory`) và ẩn nhãn node phụ khi mức thu phóng (`zoom`) nhỏ hơn `0.45`; chỉ hiện nhãn đầy đủ khi zoom vào hoặc hover/focus.
- Hỗ trợ chuyển nhanh bộ lọc: `Tất cả` / `Chỉ vòng lặp` / `Chỉ vùng Impact` / `Chỉ cạnh vi phạm`.

---

## 4. Ma Trận 5 Trạng Thái Giao Diện (UI State Matrix)

| Khu Vực                             | Default                                                                                            | Loading                                                                                                                        | Empty                                                                                                | Error                                                                                                                        | Ideal / Overflow                                                                                 |
| :---------------------------------- | :------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------- |
| **Workspace & Canvas**              | Hiển thị bản đồ Cytoscape.js và thanh công cụ đáy                                                  | Overlay tiến độ không khóa cuộn kèm thanh phần trăm theo `analysis:progress` (`scanning` -> `graphing` -> `cycles` -> `rules`) | Màn hình chào chọn thư mục cục bộ với nút CTA `Chọn thư mục dự án` và danh sách workspace mở gần đây | Banner lỗi có nút `Chọn lại thư mục` hoặc `Thử quét lại` kèm mã lỗi chuẩn                                                    | Thanh công cụ gom cụm thư mục, thu gọn nhãn khi zoom out, giữ `>= 30 FPS`                        |
| **Circular Dependencies Tab**       | Danh sách các chu trình kèm độ dài và nút `Tô sáng trên đồ thị`                                    | Skeleton 3 dòng khớp chiều cao item                                                                                            | Trạng thái an toàn màu `--color-success`: `Không phát hiện vòng lặp phụ thuộc`                       | Thông báo khi quét gián đoạn hoặc có `parseErrors` liên quan                                                                 | Tên file dài dùng `text-ellipsis` từ đầu đường dẫn; danh sách cuộn ảo hoặc cuộn mượt trong panel |
| **Impact Analysis Tab**             | Form chọn `maxDepth` từ `1..10`, badge rủi ro `low`/`medium`/`high` và cây file tác động theo tầng | Skeleton danh sách phụ thuộc ngược                                                                                             | Hướng dẫn ngắn: `Chọn một node trên bản đồ để dự đoán phạm vi ảnh hưởng`                             | Báo lỗi giới hạn hoặc mất snapshot kèm nút `Chạy lại`                                                                        | Gom nhóm kết quả theo `depth 1`, `depth 2`, `depth 3+` đóng/mở từng tầng                         |
| **Architecture Lint & History Tab** | Bảng luật glob (`fromPattern` -> `toPattern`), danh sách vi phạm và lịch sử snapshot               | Skeleton bảng dữ liệu                                                                                                          | Nút CTA `Tạo luật kiến trúc đầu tiên` hoặc `Lưu Snapshot đầu tiên`                                   | Thông báo `ERR_DB_CONNECTION` kèm hướng dẫn kiểm tra `MONGODB_URI` / `docker compose up -d`; giữ nguyên dữ liệu tạm trên RAM | Bảng giữ cố định tiêu đề cột, thông báo `ERR_INVALID_RULE_PATTERN` hiển thị ngay dưới ô nhập     |

---

## 5. Kiểm Toán Tiếp Cận (WCAG 2.1 AA) & Điều Hướng Bàn Phím

### 5.1. Kiểm toán tỷ lệ tương phản màu sắc

- **Dark Mode**: Chữ chính `#F1F5F9` trên `#0B0F17` đạt `~16.9:1` và trên `#131A26` đạt `~14.8:1`; chữ phụ `#94A3B8` trên `#131A26` đạt `~6.7:1`; chữ `#06202A` trên nút Primary `#22D3EE` đạt `~10.4:1` — đều vượt chuẩn `4.5:1`.
- **Light Mode**: Chữ chính `#0F172A` trên `#FFFFFF` đạt `~17.8:1`; chữ phụ `#475569` trên `#FFFFFF` đạt `~7.5:1`; chữ `#FFFFFF` trên nút Primary `#0E7490` đạt `~5.3:1`; màu trạng thái `#15803D` (`>= 5.1:1`), `#155E75` (`>= 5.0:1`), `#DC2626` (`~4.83:1`) trên nền `#FFFFFF` — đều vượt chuẩn `4.5:1`.

### 5.2. Phím tắt chuẩn IDE & Quy tắc ARIA

| Phím Tắt       | Hành Động                                      | Quy Chuẩn Trợ Năng Bắt Buộc                                                                |
| :------------- | :--------------------------------------------- | :----------------------------------------------------------------------------------------- |
| `Ctrl+O`       | Mở hộp thoại chọn thư mục dự án                | Mọi nút chỉ có icon bắt buộc có `aria-label` tiếng Việt rõ nghĩa                           |
| `Ctrl+K`       | Mở thanh tìm kiếm nhanh file / hàm / class     | Quản lý focus vào ô input; đóng và trả focus lại phần tử trước bằng `Escape`               |
| `Ctrl+Shift+R` | Chạy lại phân tích workspace hiện tại          | Vùng tiến trình dùng `aria-live="polite"` để đọc trạng thái theo pha                       |
| `F`            | Căn giữa toàn bộ đồ thị vừa khung nhìn (`Fit`) | Tab/Shift+Tab đi qua toàn bộ điều khiển với viền `:focus-visible` bằng `var(--focus-ring)` |
| `Escape`       | Bỏ lọc tô sáng / đóng Inspector hoặc Modal     | Khôi phục trạng thái đồ thị đầy đủ và trả focus hợp lý                                     |
