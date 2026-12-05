# 02 - Lộ Trình Phát Triển & Phạm Vi MVP (Roadmap & MVP Scope)

*Tài liệu định hình phạm vi sản phẩm khả thi tối thiểu (MVP — Cấp 2) và lộ trình phát triển tiếp theo cho GraphLint.*

---

## 1. Định Nghĩa Phạm Vi MVP (Phase 1 - MVP Scope)

### Những gì PHẢI CÓ (Must Have - In Scope)
- [ ] **Quản lý Workspace cục bộ**: Mở trực tiếp thư mục dự án trên máy tính, tự nhận diện `tsconfig.json` (path aliases) và hỗ trợ cấu hình `ignorePatterns`.
- [ ] **Phân tích AST & Bản đồ đồ thị (TS/JS)**: Quét `.ts`, `.tsx`, `.js`, `.jsx` qua TypeScript Compiler API trên Worker Thread; hiển thị đồ thị File & Module bằng Cytoscape.js kèm Drill-down cấp Hàm/Class khi chọn node.
- [ ] **Cảnh báo Circular Dependency**: Tự động phát hiện mọi chu trình phụ thuộc và tô sáng đường vòng lặp màu đỏ (`#EF4444`) kèm danh sách chi tiết trong Inspector.
- [ ] **Dự đoán phạm vi ảnh hưởng (Impact Analysis)**: Chọn một hoặc nhiều file/symbol mục tiêu để tính tập phụ thuộc ngược trực tiếp/gián tiếp theo độ sâu cấu hình, phân loại rủi ro (`low`, `medium`, `high`) và tô sáng màu hổ phách (`#F59E0B`).
- [ ] **Architecture Lint Rules**: Khai báo các luật cấm phụ thuộc theo mẫu glob (`fromPattern` -> `toPattern`, mức `error` / `warning`) và liệt kê danh sách cạnh vi phạm.
- [ ] **Lịch sử Snapshot & So sánh Diff (MongoDB)**: Lưu kết quả mỗi lần quét vào MongoDB và so sánh sự thay đổi (thêm/xóa node, edge, cycle mới/đã gỡ, vi phạm mới) giữa 2 snapshot.
- [ ] **Xuất đồ thị & báo cáo**: Xuất ảnh đồ thị (`PNG`, `SVG`) và báo cáo phân tích cấu trúc (`JSON`).

### Những gì KHÔNG LÀM trong MVP (Out of Scope)
- [ ] **Theo dõi thay đổi tự động (File Watcher)**: Tự động quét lại theo thời gian thực khi người dùng lưu file ngoài IDE (dời sang Phase 2).
- [ ] **Đa ngôn ngữ qua Tree-sitter**: Hỗ trợ phân tích Python, Go, Java, Rust (dời sang Phase 2 thông qua `LanguageParserPort`).
- [ ] **CLI / CI Quality Gate & Tích hợp IDE**: Chạy headless trên CI để chặn PR vi phạm luật kiến trúc, extension VS Code (dời sang Phase 3).
- [ ] **Đồng bộ đám mây / Đa người dùng**: Chia sẻ workspace qua server từ xa và phân quyền RBAC (không nằm trong định hướng cục bộ của MVP).

---

## 2. Lộ Trình Phát Hành (Product Release Roadmap)

```mermaid
flowchart LR
    A["Phase 1: MVP TS/JS<br/>(Tháng 1-3)<br/>Electron + Cytoscape + MongoDB"] --> B["Phase 2: Đa Ngôn Ngữ<br/>(Mở rộng)<br/>File Watcher + Tree-sitter"]
    B --> C["Phase 3: Tự Động Hóa CI<br/>(Tích hợp)<br/>Headless CLI + IDE Extension"]
```

### Chi tiết các giai đoạn:
1. **Phase 1 (MVP — Cấp 2)**:
   - Thời gian dự kiến: 1–3 tháng.
   - Mục tiêu: Hoàn thiện toàn bộ luồng phân tích tĩnh TS/JS cục bộ, phát hiện Circular Dependency, Impact Analysis, Architecture Lint Rules, lưu lịch sử Snapshot trong MongoDB và xuất báo cáo PNG/SVG/JSON.
2. **Phase 2 (Mở rộng đa ngôn ngữ & Real-time)**:
   - Mục tiêu: Tích hợp File Watcher quét gia tăng (incremental scan) khi file thay đổi và bổ sung adapter Tree-sitter cho Python/Go/Rust thông qua `LanguageParserPort`.
3. **Phase 3 (CI Quality Gate & Hệ sinh thái)**:
   - Mục tiêu: Đóng gói CLI kiểm tra Architecture Lint & Circular Dependency trên GitHub Actions và tích hợp xem cảnh báo trực tiếp trong IDE.
