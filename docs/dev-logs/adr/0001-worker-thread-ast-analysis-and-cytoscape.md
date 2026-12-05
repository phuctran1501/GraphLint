# Hồ Sơ Quyết Định Kiến Trúc (Architecture Decision Record - ADR)

**Mã ADR**: `ADR-0001`  
**Tiêu đề**: `Phân tích AST TypeScript/JavaScript trên Node.js Worker Thread và trực quan hóa đồ thị bằng Cytoscape.js`  
**Trạng thái**: `Chấp thuận (Accepted)`  
**Ngày quyết định**: `2026-12-04`  
**Người quyết định**: `Chủ dự án`

---

## 1. Bối Cảnh (Context)
GraphLint cần phân tích tĩnh hàng trăm đến hàng nghìn tệp TypeScript/JavaScript cục bộ, giải quyết path aliases từ `tsconfig.json`, chạy thuật toán tìm vòng lặp (Tarjan SCC) và vẽ bản đồ phụ thuộc tương tác trên ứng dụng Electron Desktop. Nếu chạy phân tích AST trực tiếp trên Main Process hoặc Renderer Process, luồng sự kiện UI sẽ bị nghẽn và làm đứng ứng dụng.

---

## 2. Các Phương Án Đã Cân Nhắc (Options Considered)
- **Phương án 1 (AST Parser)**: Dùng biểu thức chính quy (Regex) hoặc parser nhẹ tự viết để trích xuất chuỗi `import`.
  - *Ưu điểm*: Nhanh, ít phụ thuộc.
  - *Nhược điểm*: Dễ sai với comment, multi-line import, re-export (`export * from ...`), và không giải quyết chính xác `tsconfig.json` paths.
- **Phương án 2 (AST Parser)**: Dùng **TypeScript Compiler API (`typescript`) chạy trong Node.js Worker Thread** thông qua giao diện `LanguageParserPort`.
  - *Ưu điểm*: Độ chính xác cao chuẩn trình biên dịch TS/JS, xử lý tốt `tsconfig.json` và trích xuất được cả symbol (hàm/class) phục vụ drill-down; chạy trong Worker Thread nên không chặn UI.
  - *Nhược điểm*: Tốn RAM hơn khi khởi tạo `Program`, nhưng hoàn toàn phù hợp trong Worker Thread tách biệt và có thể gắn thêm Tree-sitter adapter ở Phase 2.
- **Phương án trực quan hóa**: Chọn **Cytoscape.js** thay vì React Flow hay Sigma.js.
  - *Ưu điểm*: Có sẵn các thuật toán đồ thị, layout phân tầng/lực đẩy phong phú, hiệu năng tốt cho vài nghìn phần tử và API chọn/lọc/tô sáng đường đi vòng lặp (`cycles`) trực tiếp.
  - *Nhược điểm*: Cần bọc thành phần React wrapper gọn gàng và tùy biến stylesheet theo bảng màu Dark-first của `DESIGN.md`.

---

## 3. Quyết Định Được Chọn (Decision)
Chọn **TypeScript Compiler API trong Node.js Worker Thread** sau lớp trừu tượng `LanguageParserPort` cho phần lõi phân tích, kết hợp **Cytoscape.js** cho tầng trực quan hóa đồ thị trên React Renderer.

---

## 4. Hệ Quả (Consequences)
- **Tích cực**: Giao diện luôn mượt khi đang quét codebase lớn; độ chính xác của cạnh import/re-export và drill-down hàm/class đạt mức trình biên dịch; dễ mở rộng đa ngôn ngữ về sau.
- **Tiêu cực / Đánh đổi**: Cần quản lý giao tiếp `postMessage` và hủy/khóa job quét trùng (`ERR_SCAN_IN_PROGRESS`) giữa Main Process và Worker Thread; cần viết wrapper React cho Cytoscape.js để đồng bộ state.
- **Việc cần làm tiếp theo**: Định nghĩa hợp đồng `LanguageParserPort` và `AnalysisWorkerMessage` khi bắt đầu triển khai module `AnalysisEngine`.
