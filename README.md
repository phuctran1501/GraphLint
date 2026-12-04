# GraphLint

**GraphLint** là trình Phân tích Kiến trúc & Phụ thuộc Mã nguồn Cục bộ (**Codebase Dependency & Architecture Analyzer**) dạng Desktop App. Công cụ cho phép lập trình viên mở trực tiếp thư mục dự án trên máy tính để tự động vẽ bản đồ phụ thuộc giữa các file, hàm và module; cảnh báo sớm vòng lặp phụ thuộc (**Circular Dependency**) và dự đoán phạm vi ảnh hưởng trước khi sửa code.

## Công nghệ đã chốt (Cấp 2 — MVP)

- **Desktop Shell & Analysis Engine**: Electron + TypeScript / Node.js
- **Giao diện (Renderer UI)**: React + TypeScript (định hướng **Technical Dark-first**, hỗ trợ Light Mode)
- **Cơ sở dữ liệu**: MongoDB
- **Hạ tầng phát triển**: Docker Compose + GitHub Actions

Chi tiết quyết định và bảng mã thiết kế xem tại [decision-checklist.md](docs/techs/decision-checklist.md), [tech-selection-matrix.md](docs/techs/tech-selection-matrix.md), [DESIGN.md](docs/ui-ux/DESIGN.md) và [design-tokens-template.md](docs/ui-ux/design-tokens-template.md).

## Khởi chạy môi trường cục bộ

1. **Kiểm tra công cụ nền tảng** (Node.js 22 trở lên, Git):
   ```text
   node scripts/doctor.mjs
   ```
2. **Thiết lập biến môi trường**: Sao chép `.env.example` thành `.env` và điều chỉnh nếu cần.
3. **Khởi chạy MongoDB cục bộ**:
   ```text
   docker compose up -d
   ```

## Quy trình chung

1. **Chốt công nghệ và bản sắc UI.** Các lựa chọn đã được ghi nhận tại [checklist công nghệ](docs/techs/decision-checklist.md) và [DESIGN.md](docs/ui-ux/DESIGN.md).
2. **Đặc tả yêu cầu và thiết kế.** Dùng [mẫu PRD](docs/requirements/prd-template.md), [User Stories](docs/requirements/user-stories-template.md), [kiến trúc hệ thống](docs/architecture/system-architecture.md) và [thiết kế CSDL](docs/database/database-design.md).
3. **Giao việc.** Điền [Task Contract](docs/task/task-contract-template.md) hoặc [GitHub Issue](.github/ISSUE_TEMPLATE/) với mục tiêu, phạm vi, tiêu chí nghiệm thu và lệnh kiểm tra.
4. **Triển khai và kiểm thử.** Đọc tài liệu được dẫn trong tác vụ, sửa trong phạm vi và viết kiểm thử bám tiêu chí nghiệm thu. [Quy chuẩn mã nguồn](docs/standards/coding-standards.md)
5. **Kiểm chứng và bàn giao.** Chạy các lệnh kiểm tra, ghi `PASS`, `FAIL` hoặc `NOT RUN` kèm bằng chứng, rồi rà diff theo [Definition of Done](docs/standards/definition-of-done.md). [Mẫu pull request](.github/pull_request_template.md)

### Kiểm tra quy chuẩn & liên kết repo

Chạy tại thư mục gốc bằng Node.js 22 trở lên. Xem chi tiết trong [hướng dẫn kiểm chứng](scripts/README.md#kiểm-chứng-template).

```text
node scripts/doctor.mjs
node scripts/check-markdown-links.mjs
```

Khi dự án đã có mã ứng dụng Electron/React, bổ sung [CI theo stack đã duyệt](scripts/README.md#ci-cho-dự-án-kế-thừa).

## Trợ lý AI tùy chọn

Dùng cùng [AGENTS.md](AGENTS.md) và Task Contract hoặc Issue khi giao việc:

> Đọc `AGENTS.md` và Task Contract hoặc Issue tôi gửi. Làm trong phạm vi đã ghi, chạy các lệnh kiểm chứng có thể chạy và báo kết quả kèm bằng chứng.

Các [skill Markdown](.agents/skills/) và hướng dẫn tích hợp cho [Codex](docs/tooling/codex-workflow.md), [Antigravity](docs/tooling/antigravity-workflow.md) và [Claude Code](docs/tooling/claude-code-workflow.md) có sẵn trong repo.
