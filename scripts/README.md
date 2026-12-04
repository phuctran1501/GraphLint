# Script của dự án

## Kiểm chứng template

Cần Node.js 22 trở lên và Git để chạy các kiểm tra quy chuẩn của kho mã nguồn.

```text
node scripts/doctor.mjs
node scripts/check-markdown-links.mjs
actionlint
gitleaks git --config .gitleaks.toml --redact --no-banner .
```

Template CI chạy các kiểm tra liên kết nội bộ, cú pháp workflow và bí mật trong lịch sử Git. Đặt `Secret scan`, `Workflow lint` và cả hai job `Template checks` thành kiểm tra bắt buộc trong ruleset GitHub sau khi chúng chạy lần đầu. Gitleaks dùng tập quy tắc mặc định. Ngoại lệ hiện tại chỉ khớp dấu vết của giá trị JWT giữ chỗ trong lịch sử của `.env.example`.

## CI cho dự án kế thừa

Khi [stack đã được duyệt](../docs/techs/decision-checklist.md) và có mã ứng dụng, thêm workflow `.github/workflows/application-ci.yml`. Ghim phiên bản runtime theo dự án, cài từ lockfile nếu stack hỗ trợ, rồi chạy lint, typecheck, test và build theo lệnh thực tế. Thêm các job ứng dụng vào danh sách kiểm tra bắt buộc sau lần chạy đầu. Tài liệu bàn giao ghi `NOT RUN` cho bước chưa có lệnh hoặc chưa được chạy.
