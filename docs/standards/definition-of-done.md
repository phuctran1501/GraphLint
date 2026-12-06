# Tiêu Chuẩn Hoàn Thành (Definition of Done - DoD)

Một Task hoặc Pull Request đạt **DONE** khi đáp ứng đầy đủ tiêu chí nghiệm thu của Issue/Task Contract và tất cả các hạng mục kiểm chứng bắt buộc dưới đây.

---

## 1. Về Mặt Mã Nguồn (Code Quality)
- [x] Mã nguồn tuân thủ [coding-standards.md](coding-standards.md): giữ SOLID, KISS, DRY và Early Return.
- [x] Hàm trong `src/**` không vượt quá `50` dòng không tính dòng trống/chú thích (cưỡng chế tự động qua `max-lines-per-function` trong [eslint.config.mjs](../../eslint.config.mjs)).
- [x] Không nuốt lỗi âm thầm (cưỡng chế `no-empty` và xử lý lỗi qua bộ ghi nhật ký có cấu trúc JSON tại `src/main/logger.ts`), không để Magic Numbers rời rạc.
- [x] Toàn bộ chú thích trong mã nguồn và kiểm thử viết bằng tiếng Việt, không dùng dấu ngoặc đơn `()` và không dùng icon.
- [x] Đã chạy linter (`npm run lint`) và static typecheck (`npm run typecheck`) đạt `PASS` không lỗi hay cảnh báo.

---

## 2. Về Mặt Kiểm Thử (Testing & Verification)
- [x] Tất cả Unit Test và Integration Test hiện có đều đạt 100% (`npm test` và `npm run test:coverage`).
- [x] Tên ca kiểm thử tuân thủ mẫu `should_<kết_quả_mong_đợi>_when_<hành_động_hoặc_điều_kiện>` và chia 3 phần AAA (`Chuẩn bị` -> `Hành động` -> `Khẳng định`) theo [qa-strategy-and-test-plan.md](qa-strategy-and-test-plan.md).
- [x] Đã đo độ bao phủ thực tế bằng `npm run test:coverage` đạt ngưỡng tối thiểu `80%` trên toàn bộ mã nguồn thuộc phạm vi kiểm thử, bao gồm các trường hợp biên, null/rỗng và lỗi kết nối.

---

## 3. Về Mặt Bảo Mật & Hiệu Năng (Security & Performance)
- [x] Đã rà soát đầy đủ mục áp dụng trong [security-checklist.md](security-checklist.md) và giao vai trò `security-reviewer` kiểm tra độc lập khi sửa IPC, đường dẫn, MongoDB hoặc CI.
- [x] Không có truy vấn CSDL gây nghẽn hay thiếu chỉ mục; giữ nguyên 6 chỉ mục chuẩn trong [database-design.md](../database/database-design.md).

---

## 4. Về Mặt Tài Liệu & Hồ Sơ Tiến Độ (Documentation & Tracking)
- [x] Cập nhật hợp đồng IPC / kiến trúc tại [system-architecture.md](../architecture/system-architecture.md) hoặc CSDL tại [database-design.md](../database/database-design.md) nếu có thay đổi thực tế (hoặc xác nhận không lệch thiết kế).
- [x] Ghi ADR mới tại [docs/dev-logs/adr/](../dev-logs/adr/) nếu phát sinh quyết định kỹ thuật quan trọng ngoài các ADR hiện có.
- [x] Tích `[x]` các tiêu chí nghiệm thu (`AC`) và điền **Mục 9 — Báo Cáo Nghiệm Thu Dựa Trên Bằng Chứng** trong tệp `docs/task/task-XXX-*.md` tương ứng.
- [x] Cập nhật trạng thái trong [task-breakdown-wbs.md](../task/task-breakdown-wbs.md) và [sprint-backlog-template.md](../task/sprint-backlog-template.md), đồng thời ghi nhật ký công việc tại `docs/dev-logs/` theo [mẫu nhật ký](../dev-logs/daily-log-template.md).

---

## 5. Về Mặt Bằng Chứng Nghiệm Thu (Evidence-Based Verification)
- [x] Chạy thực tế `npm run lint`, `npm run typecheck`, `npm run test:coverage`, `npm run build`, `node scripts/doctor.mjs` và `node scripts/check-markdown-links.mjs` **sau lần chỉnh sửa cuối cùng**.
- [x] Ghi rõ `PASS`, `FAIL` hoặc `NOT RUN` kèm đầu ra thực tế (số test đạt, tỷ lệ coverage `%`, danh sách bundle build). Tuyệt đối không suy diễn kết quả chưa chạy.
