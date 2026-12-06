---
name: verify-dod-and-pr
description: >-
  Cổng kiểm định chất lượng cuối cùng theo Definition of Done (DoD) và
  Evidence-Based Completion: kiểm tra phạm vi Git diff, tuân thủ toàn bộ quy
  chuẩn trong docs/standards/, thực thi build/lint/typecheck/coverage lấy log
  thực tế, rà soát bảo mật, cập nhật hồ sơ tiến độ/dev-logs và xuất gợi ý Git
  commit cùng nội dung Pull Request. Sử dụng sau khi hoàn tất lập trình/sửa lỗi,
  trước khi báo cáo hoàn thành, hoặc khi người dùng yêu cầu kiểm tra DoD,
  review code, chuẩn bị commit/PR.
---

# Kiểm Chứng DoD, Bằng Chứng Thực Thi & Bàn Giao PR

Quy trình bắt buộc trước khi kết thúc mọi tác vụ thay đổi mã nguồn hoặc cấu hình, đảm bảo tuân thủ trọn vẹn `AGENTS.md` và toàn bộ thư mục `docs/standards/`.

## Khi Nào Sử Dụng

- Ngay sau khi viết xong mã nguồn tính năng, bản sửa lỗi, cấu hình hạ tầng hoặc bài kiểm thử.
- Người dùng gọi `/verify-dod-and-pr` hoặc yêu cầu *"kiểm tra DoD"*, *"review lại những gì vừa làm"*, *"gợi ý commit"*, *"chuẩn bị mở Pull Request"*.

## Quy Trình Thực Hiện

### Bước 1: Kiểm toán Phạm vi Git & Quy chuẩn Mã nguồn (`coding-standards.md`)
1. Chạy `git status --short` và `git diff` để rà soát toàn bộ tệp thay đổi:
   - Không sửa nhầm tệp thuộc vùng `Out-of-Scope` của Task Contract / Issue.
   - Không có tệp `.env`, chứng chỉ hoặc dữ liệu chỉ mục `.codegraph/codegraph.db*` lọt vào vùng theo dõi Git.
2. Quét tuân thủ [coding-standards.md](../../../docs/standards/coding-standards.md):
   - Toàn bộ dòng chú thích mới hoặc chỉnh sửa viết hoàn toàn bằng tiếng Việt, **không chứa dấu ngoặc đơn `()`** và **không chứa icon/emoji**.
   - Hàm trong `src/**` không vượt quá 50 dòng (`max-lines-per-function`), không để `catch` rỗng nuốt lỗi (`no-empty`), không rải Magic Numbers và sử dụng Structured JSON Logger thay vì log thô làm lộ thông tin nhạy cảm.

### Bước 2: Thực thi Build, Linter, Typecheck & Coverage thực tế (`qa-strategy-and-test-plan.md`)
1. Xác nhận tên ca kiểm thử mới/sửa tuân thủ `should_<kết_quả_mong_đợi>_when_<hành_động_hoặc_điều_kiện>` và cấu trúc AAA (`Chuẩn bị` -> `Hành động` -> `Khẳng định`).
2. Chạy thực tế các lệnh kiểm tra sau lần chỉnh sửa cuối cùng:
   - `npm run lint` (bao gồm `max-lines-per-function <= 50` và `no-empty`)
   - `npm run typecheck`
   - `npm run test:coverage` (đạt 100% test và vượt ngưỡng coverage `>= 80%`)
   - `npm run build`
   - `node scripts/doctor.mjs` và `node scripts/check-markdown-links.mjs`
3. Nếu phát hiện lỗi hoặc coverage chưa đạt, sửa triệt để và chạy lại toàn bộ lệnh trước khi sang bước tiếp theo. Nếu bước nào không chạy được, ghi rõ `NOT RUN` kèm lý do thực tế.

### Bước 3: Rà soát Bảo mật Độc lập (`security-checklist.md`)
1. Đối chiếu từng mục liên quan trong [security-checklist.md](../../../docs/standards/security-checklist.md).
2. Với thay đổi liên quan Electron Main/Preload, IPC, đường dẫn hệ thống tệp, MongoDB/CSDL, phân tích AST hoặc CI/CD, bắt buộc gọi subagent `security-reviewer` rà soát độc lập và khắc phục mọi phát hiện `CRITICAL`/`WARNING` trước khi chốt.

### Bước 4: Cập nhật Hồ sơ Tiến độ, Bằng chứng & Nhật ký (`definition-of-done.md`)
1. Tích `[x]` các mục `AC` đã đạt và điền đầy đủ bảng **Mục 9 — Báo Cáo Nghiệm Thu Dựa Trên Bằng Chứng** vào tệp `docs/task/task-XXX-*.md` của tác vụ vừa làm.
2. Cập nhật trạng thái tương ứng trong [task-breakdown-wbs.md](../../../docs/task/task-breakdown-wbs.md) và [sprint-backlog-template.md](../../../docs/task/sprint-backlog-template.md); cập nhật bảng test trong [qa-strategy-and-test-plan.md](../../../docs/standards/qa-strategy-and-test-plan.md) và [security-checklist.md](../../../docs/standards/security-checklist.md) nếu có tiêu chí mới đạt.
3. Tạo hoặc cập nhật nhật ký phát triển trong `docs/dev-logs/` theo [daily-log-template.md](../../../docs/dev-logs/daily-log-template.md). Nếu sửa đổi hợp đồng IPC/DB/kiến trúc, cập nhật tài liệu `docs/architecture/` hoặc `docs/database/` và kiểm tra lại `node scripts/check-markdown-links.mjs`.

### Bước 5: Xuất Báo cáo Bằng chứng & Gợi ý Commit / PR
1. Trình bày bảng tổng kết nghiệm thu rõ ràng:

| Hạng mục kiểm chứng | Trạng thái (`PASS` / `FAIL` / `NOT RUN`) | Bằng chứng thực thi |
| :--- | :--- | :--- |
| Quét quy chuẩn chú thích, hàm `<= 50` dòng & `.env` | `...` | Kết quả rà soát `git status` và quét chú thích |
| Linter & Static Typecheck | `...` | Lệnh `npm run lint`, `npm run typecheck` và kết quả |
| Build mã nguồn | `...` | Lệnh `npm run build` và danh sách bundle đầu ra |
| Unit / Integration Tests & Coverage | `...` | Số bài test vượt qua và tỷ lệ `%` thực tế từ `npm run test:coverage` |
| Rà soát bảo mật & Cập nhật `docs/` | `...` | Kết quả `security-reviewer`, `check-markdown-links` và hồ sơ `docs/task/`, `docs/dev-logs/` |

2. Đưa ra **gợi ý câu lệnh `git add` và `git commit`** chuẩn Conventional Commits bám sát [git-workflow-and-commit.md](../../../docs/standards/git-workflow-and-commit.md), kèm khung nội dung PR theo [pull_request_template.md](../../../.github/pull_request_template.md) (có `Closes #<số_issue>` nếu thực hiện theo Issue).
3. **Quy tắc bất khả xâm phạm**: TUYỆT ĐỐI KHÔNG tự ý chạy lệnh `git commit` hoặc `git push`.
