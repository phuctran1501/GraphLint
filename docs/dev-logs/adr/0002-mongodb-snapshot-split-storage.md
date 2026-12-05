# Hồ Sơ Quyết Định Kiến Trúc (Architecture Decision Record - ADR)

**Mã ADR**: `ADR-0002`  
**Tiêu đề**: `Tách lưu trữ metadata snapshot (snapshots) và dữ liệu đồ thị (snapshot_graphs) trong MongoDB`  
**Trạng thái**: `Chấp thuận (Accepted)`  
**Ngày quyết định**: `2026-12-04`  
**Người quyết định**: `Chủ dự án`

---

## 1. Bối Cảnh (Context)
GraphLint lưu lịch sử mỗi lần phân tích vào MongoDB để người dùng xem lại danh sách các lần quét cũ và so sánh Diff giữa hai snapshot. Với các codebase lớn, mảng `nodes` và `edges` có kích thước dữ liệu lớn hơn nhiều lần so với thông tin tóm tắt (`summary`), danh sách vòng lặp (`cycles`) và vi phạm (`violations`).

---

## 2. Các Phương Án Đã Cân Nhắc (Options Considered)
- **Phương án 1**: Nhúng toàn bộ `nodes[]` và `edges[]` trực tiếp bên trong document của collection `snapshots`.
  - *Ưu điểm*: Chỉ cần đọc 1 collection khi mở chi tiết một snapshot.
  - *Nhược điểm*: Truy vấn danh sách lịch sử (`snapshot:list`) phải dùng projection cẩn thận nếu không sẽ đọc/truyền tải dữ liệu đồ thị nặng; nếu dự án rất lớn, tổng dung lượng metadata + nodes + edges dễ tiến sát giới hạn 16MB/document của BSON.
- **Phương án 2**: Tách thành 2 collections liên kết 1-1 qua `snapshotId`: `snapshots` (chứa metadata, `summary`, `cycles`, `violations`, `parseErrors`) và `snapshot_graphs` (chứa `nodes[]`, `edges[]`).
  - *Ưu điểm*: Tải danh sách lịch sử cực nhẹ và nhanh; giảm kích thước mỗi document giúp tránh chạm giới hạn BSON; tách biệt ranh giới dữ liệu giữa báo cáo tổng quan và hình học đồ thị.
  - *Nhược điểm*: Khi mở xem một snapshot hoặc chạy Diff cần 2 truy vấn (hoặc `$lookup`) và cần xóa đồng thời `snapshot_graphs` khi dọn dẹp snapshot/workspace.

---

## 3. Quyết Định Được Chọn (Decision)
Áp dụng **Phương án 2**: tách `snapshots` và `snapshot_graphs` với unique index trên `snapshot_graphs.snapshotId`.

---

## 4. Hệ Quả (Consequences)
- **Tích cực**: Bảng lịch sử và so sánh tóm tắt phản hồi nhanh ngay cả khi có hàng chục snapshot; dễ mở rộng lưu thêm cache layout tọa độ node trong `snapshot_graphs` ở các bản sau.
- **Tiêu cực / Đánh đổi**: `SnapshotRepository` phải thực hiện ghi/xóa trên cả 2 collection theo thứ tự nhất quán (hoặc dùng session/cleanup khi ghi lỗi một phần).
- **Việc cần làm tiếp theo**: Đảm bảo `SnapshotRepository` tạo index `ux_snapshot_graphs_snapshot` và xử lý xóa đồng bộ khi xóa workspace hoặc snapshot cũ.
