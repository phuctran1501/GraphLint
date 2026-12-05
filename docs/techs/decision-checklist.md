# Bảng Khảo Sát & Chốt Quyết Định Công Nghệ (Tech Stack Decision Checklist)

> **DÀNH CHO NGƯỜI DÙNG & TECH LEAD**:  
> Ghi lựa chọn đã được phê duyệt và dùng bảng này làm căn cứ để triển khai mã, CI/CD và kiểm thử.

---

## 0. Quy Mô Dự Án (Tailoring Tier)
- [ ] **Cấp 1 — Cá nhân / Hackathon (1–2 tuần)**: Chỉ dùng `decision-checklist.md`, `prd-template.md`, `task-contract-template.md`.
- [x] **Cấp 2 — Đồ án nhóm / MVP (1–3 tháng)**: Dùng đầy đủ PRD, `system-architecture.md`, `database-design.md`, `DESIGN.md`, `design-tokens-template.md`, GitHub Issues / Task Contract và Definition of Done.
- [ ] **Cấp 3 — Doanh nghiệp / Sản phẩm lớn**: Bổ sung ADR đầy đủ, RBAC Matrix, NFR, QA Strategy toàn diện.

---

## 1. Kiến Trúc Tổng Thể (Overall Architecture)
- [x] **Monolithic**: Desktop App cục bộ theo kiến trúc **Electron Main / Preload / Renderer** (Modular Monolith) kết hợp module phân tích AST và đồ thị phụ thuộc chạy nội bộ trên máy người dùng.
- [ ] **Microservices**: Đa dịch vụ độc lập.
- [ ] **Serverless / Edge**: Không áp dụng.

---

## 2. Lựa Chọn Core Engine & Main Process
- [x] **TypeScript / Node.js**: Electron Main Process + Node.js Static Analysis Engine (`TypeScript Compiler API` trên Worker Thread; quản lý gói bằng **npm** và build với **electron-vite** + **Vitest**).
- [ ] **Python**: Không chọn.
- [ ] **Golang**: Không chọn.
- [ ] **C# / .NET**: Không chọn.
- [ ] **Rust**: Không chọn.

---

## 3. Lựa Chọn Frontend (Renderer UI)
- [x] **React / TypeScript**: Giao diện Desktop trên Electron Renderer (trực quan hóa đồ thị phụ thuộc tương tác bằng **Cytoscape.js**, cảnh báo vòng lặp và bảng tác động thay đổi).
- [ ] **Vue / Nuxt.js**: Không chọn.
- [ ] **Svelte / SvelteKit**: Không chọn.
- [ ] **Mobile**: Không chọn.
- [ ] **Chỉ làm API/Backend**: Không chọn.

---

## 4. Lựa Chọn Cơ Sở Dữ Liệu & Lưu Trữ (Database & Storage)
- [ ] **Relational DB (SQL)**: Không chọn.
- [x] **NoSQL / Document**: **MongoDB** (lưu trữ cấu hình workspace, snapshot đồ thị phụ thuộc, lịch sử quét và kết quả phân tích phạm vi ảnh hưởng).
- [ ] **Caching & In-memory**: Không dùng dịch vụ cache ngoài trong MVP.
- [ ] **Object Storage**: Không chọn.
- [ ] **Message Queue / Event Stream**: Không chọn.

---

## 5. Môi Trường Triển Khai & DevOps (Deployment & Hosting)
- [x] **Containerization**: Docker & Docker Compose (chạy **MongoDB** phục vụ phát triển và kiểm thử cục bộ).
- [ ] **Cloud Provider**: Không áp dụng cho ứng dụng phân tích mã nguồn cục bộ.
- [ ] **PaaS / Serverless**: Không áp dụng.
- [x] **CI/CD Platform**: GitHub Actions (Template CI hiện có; bổ sung Application CI khi có mã ứng dụng).

---

## 6. Xác Nhận Của Tech Lead
- **Ngày phê duyệt**: `2026-12-05`
- **Người phê duyệt**: `Chủ dự án`
- **Ghi chú bổ sung**: `GraphLint là công cụ Desktop cho lập trình viên mở trực tiếp thư mục dự án trên máy tính để tự động vẽ bản đồ phụ thuộc giữa các file, hàm và module; cảnh báo sớm Circular Dependency và dự đoán phạm vi ảnh hưởng trước khi sửa code. Build tooling: npm + electron-vite (Vite + TypeScript + React + Vitest) + Cytoscape.js.`
