# Khai Báo Bảng Mã Thiết Kế (Design Tokens Template)

> **DÀNH CHO DESIGNER / USER / TECH LEAD**:  
> Bảng mã thiết kế chính thức của **GraphLint** theo định hướng **Technical Dark-first** (hỗ trợ Light Mode). AI Agent dùng bảng này để sinh CSS variables / Tailwind config.

---

## 1. Bảng Màu Thương Hiệu & Giao Diện (Color Palette)

### 1.1. Dark Mode (Mặc định)

| Loại Màu | Tên Token | Mã Hex | Mục Đích Sử Dụng |
| :--- | :--- | :--- | :--- |
| **Primary Accent** | `--color-primary` | `#22D3EE` | Nút chính, node đang chọn, viền focus, chỉ báo tương tác |
| **Primary Hover** | `--color-primary-hover` | `#06B6D4` | Trạng thái hover của nút chính và liên kết |
| **Secondary** | `--color-secondary` | `#94A3B8` | Nút phụ, biểu tượng điều hướng, thành phần thứ cấp |
| **Background** | `--color-bg-base` | `#0B0F17` | Nền tổng thể và nền canvas đồ thị |
| **Surface** | `--color-bg-surface` | `#131A26` | Nền sidebar, panel inspector, thanh công cụ |
| **Surface Elevated** | `--color-bg-elevated` | `#1A2332` | Nền modal, command palette, tooltip trên đồ thị |
| **Border** | `--color-border` | `#243044` | Viền mảnh 1px phân tách panel và khối dữ liệu |
| **Text Primary** | `--color-text-main` | `#F1F5F9` | Văn bản chính, tiêu đề, tên file/module |
| **Text Muted** | `--color-text-muted` | `#94A3B8` | Chữ phụ, đường dẫn phụ trợ, chú thích metric |
| **Success** | `--color-success` | `#22C55E` | Trạng thái không có vòng lặp, phân tích hoàn tất |
| **Warning (Impact)** | `--color-warning` | `#F59E0B` | Cảnh báo phạm vi ảnh hưởng (Impact Radius) mức trung bình/cao |
| **Danger (Cycle)** | `--color-danger` | `#EF4444` | Cảnh báo Circular Dependency, lỗi phân tích cú pháp |

### 1.2. Light Mode (Hỗ trợ chuyển đổi)

| Loại Màu | Tên Token | Mã Hex | Mục Đích Sử Dụng |
| :--- | :--- | :--- | :--- |
| **Primary Accent** | `--color-primary` | `#0891B2` | Nút chính, node đang chọn, viền focus trên nền sáng |
| **Primary Hover** | `--color-primary-hover` | `#0E7490` | Trạng thái hover của nút chính |
| **Secondary** | `--color-secondary` | `#475569` | Nút phụ, biểu tượng điều hướng |
| **Background** | `--color-bg-base` | `#F8FAFC` | Nền tổng thể và nền canvas đồ thị |
| **Surface** | `--color-bg-surface` | `#FFFFFF` | Nền sidebar, panel inspector |
| **Surface Elevated** | `--color-bg-elevated` | `#F1F5F9` | Nền popover, tooltip |
| **Border** | `--color-border` | `#CBD5E1` | Viền mảnh 1px phân tách vùng |
| **Text Primary** | `--color-text-main` | `#0F172A` | Văn bản chính, tiêu đề |
| **Text Muted** | `--color-text-muted` | `#475569` | Chữ phụ, chú thích metric |
| **Success** | `--color-success` | `#16A34A` | Trạng thái an toàn |
| **Warning (Impact)** | `--color-warning` | `#D97706` | Cảnh báo phạm vi ảnh hưởng |
| **Danger (Cycle)** | `--color-danger` | `#DC2626` | Cảnh báo Circular Dependency |

---

## 2. Kiểu Chữ (Typography)
- **Font Gia Đình (Font Family - Primary)**: `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif`
- **Font Gia Đình (Monospace / Code)**: `'JetBrains Mono', 'Fira Code', monospace`
- **Cỡ chữ chuẩn (Font Sizes)**:
  - `text-xs`: `0.75rem (12px)` — Nhãn thống kê, badge
  - `text-sm`: `0.8125rem (13px)` — Tên file/hàm trong cây thư mục và node đồ thị
  - `text-base`: `0.9375rem (15px)` — Nội dung mô tả và điều hướng mặc định
  - `text-lg`: `1.125rem (18px)` — Tiêu đề nhóm thông tin
  - `text-xl`: `1.25rem (20px)` — Tiêu đề panel (H2)
  - `text-2xl`: `1.75rem (28px)` — Tiêu đề khu vực chính (H1)
  - `text-3xl`: `2.5rem (40px)` — Display ở màn hình chào

---

## 3. Khoảng Cách & Bo Góc (Spacing & Border Radius)
- **Bo góc (Border Radius)**:
  - `--radius-sm`: `4px` (Badge, tag file, nút công cụ nhỏ)
  - `--radius-md`: `6px` (Nút bấm, input tìm kiếm, node card)
  - `--radius-lg`: `10px` (Modal, Command Palette)
  - `--radius-full`: `9999px` (Pill trạng thái)
- **Khoảng cách cơ sở**: Hệ số `4px` (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`).

---

## 4. Chế Độ Tối (Dark Mode Support)
- Dự án có hỗ trợ Dark Mode không?: `Có (Technical Dark-first — mặc định bật Dark Mode)`
- Phương thức kích hoạt: `class="dark"` trên thẻ `html`, mặc định gắn `dark` khi khởi tạo và cho phép người dùng chuyển đổi thủ công sang Light Mode.
