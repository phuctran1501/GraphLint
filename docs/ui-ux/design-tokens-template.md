# Khai Báo Bảng Mã Thiết Kế (Design Tokens Template)

> **DÀNH CHO DESIGNER / USER / TECH LEAD**:  
> Bảng mã thiết kế chính thức của **GraphLint** theo định hướng **Technical Dark-first** (hỗ trợ Light Mode), đã hiệu chỉnh độ tương phản đạt chuẩn **WCAG 2.1 AA** (`>= 4.5:1` cho văn bản thường, `>= 3:1` cho thành phần đồ họa).

---

## 1. Bảng Màu Thương Hiệu & Giao Diện (Color Palette)

### 1.1. Dark Mode (Mặc định)

| Loại Màu             | Tên Token               | Mã Hex    | Mục Đích Sử Dụng                                                         |
| :------------------- | :---------------------- | :-------- | :----------------------------------------------------------------------- |
| **Primary Accent**   | `--color-primary`       | `#22D3EE` | Nút chính (chữ `#06202A`), node đang chọn, viền focus, chỉ báo tương tác |
| **Primary Hover**    | `--color-primary-hover` | `#06B6D4` | Trạng thái hover của nút chính và liên kết                               |
| **Secondary**        | `--color-secondary`     | `#94A3B8` | Nút phụ, biểu tượng điều hướng, thành phần thứ cấp                       |
| **Background**       | `--color-bg-base`       | `#0B0F17` | Nền tổng thể và nền canvas đồ thị                                        |
| **Surface**          | `--color-bg-surface`    | `#131A26` | Nền sidebar, panel inspector, thanh công cụ                              |
| **Surface Elevated** | `--color-bg-elevated`   | `#1A2332` | Nền modal, command palette, tooltip trên đồ thị                          |
| **Border**           | `--color-border`        | `#243044` | Viền mảnh 1px phân tách panel và khối dữ liệu                            |
| **Text Primary**     | `--color-text-main`     | `#F1F5F9` | Văn bản chính, tiêu đề, tên file/module                                  |
| **Text Muted**       | `--color-text-muted`    | `#94A3B8` | Chữ phụ, đường dẫn phụ trợ, chú thích metric                             |
| **Success**          | `--color-success`       | `#22C55E` | Trạng thái không có vòng lặp, phân tích hoàn tất                         |
| **Warning (Impact)** | `--color-warning`       | `#F59E0B` | Cảnh báo phạm vi ảnh hưởng (Impact Radius) mức trung bình/cao            |
| **Danger (Cycle)**   | `--color-danger`        | `#EF4444` | Cảnh báo Circular Dependency, lỗi phân tích cú pháp                      |

### 1.2. Light Mode (Hỗ trợ chuyển đổi — Đạt WCAG 2.1 AA)

| Loại Màu             | Tên Token               | Mã Hex    | Mục Đích Sử Dụng                                                   |
| :------------------- | :---------------------- | :-------- | :----------------------------------------------------------------- |
| **Primary Accent**   | `--color-primary`       | `#0E7490` | Nút chính (chữ `#FFFFFF`, tương phản `>= 5.3:1`), node đang chọn   |
| **Primary Hover**    | `--color-primary-hover` | `#155E75` | Trạng thái hover của nút chính                                     |
| **Secondary**        | `--color-secondary`     | `#475569` | Nút phụ, biểu tượng điều hướng                                     |
| **Background**       | `--color-bg-base`       | `#F8FAFC` | Nền tổng thể và nền canvas đồ thị                                  |
| **Surface**          | `--color-bg-surface`    | `#FFFFFF` | Nền sidebar, panel inspector                                       |
| **Surface Elevated** | `--color-bg-elevated`   | `#F1F5F9` | Nền popover, tooltip                                               |
| **Border**           | `--color-border`        | `#CBD5E1` | Viền mảnh 1px phân tách vùng                                       |
| **Text Primary**     | `--color-text-main`     | `#0F172A` | Văn bản chính, tiêu đề                                             |
| **Text Muted**       | `--color-text-muted`    | `#475569` | Chữ phụ, chú thích metric                                          |
| **Success**          | `--color-success`       | `#15803D` | Trạng thái an toàn (tương phản `>= 5.1:1` trên nền trắng)          |
| **Warning (Impact)** | `--color-warning`       | `#155E75` | Cảnh báo phạm vi ảnh hưởng (tương phản `>= 5.0:1` trên nền trắng)  |
| **Danger (Cycle)**   | `--color-danger`        | `#DC2626` | Cảnh báo Circular Dependency (tương phản `~4.83:1` trên nền trắng) |

---

## 2. Tokens Chuyên Biệt Cho Cytoscape.js Canvas & Trợ Năng

| Tên Token                | Giá Trị Dark Mode   | Giá Trị Light Mode  | Mục Đích Sử Dụng                                |
| :----------------------- | :------------------ | :------------------ | :---------------------------------------------- |
| `--graph-node-bg`        | `#1A2332`           | `#FFFFFF`           | Nền node tệp thông thường                       |
| `--graph-node-border`    | `#334155`           | `#94A3B8`           | Viền node tệp thông thường                      |
| `--graph-module-bg`      | `#101724`           | `#EEF2F6`           | Nền compound node gom nhóm thư mục/module       |
| `--graph-node-selected`  | `#22D3EE`           | `#0E7490`           | Viền sáng node đang được chọn hoặc tâm Impact   |
| `--graph-edge-default`   | `#475569`           | `#94A3B8`           | Cạnh `import`/`require` bình thường             |
| `--graph-edge-cycle`     | `#EF4444`           | `#DC2626`           | Cạnh thuộc chu trình Circular Dependency        |
| `--graph-edge-impact`    | `#F59E0B`           | `#155E75`           | Cạnh nằm trong đường lan truyền Impact Analysis |
| `--graph-edge-violation` | `#F87171`           | `#B91C1C`           | Cạnh vi phạm Architecture Lint Rules (nét đứt)  |
| `--graph-dim-opacity`    | `0.18`              | `0.22`              | Độ mờ áp dụng cho node/cạnh ngoài vùng đang lọc |
| `--focus-ring`           | `2px solid #22D3EE` | `2px solid #0E7490` | Viền `:focus-visible` chuẩn bàn phím            |

---

## 3. Kiểu Chữ (Typography)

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

## 4. Khoảng Cách & Bo Góc (Spacing & Border Radius)

- **Bo góc (Border Radius)**:
  - `--radius-sm`: `4px` (Badge, tag file, nút công cụ nhỏ)
  - `--radius-md`: `6px` (Nút bấm, input tìm kiếm, node card)
  - `--radius-lg`: `10px` (Modal, Command Palette)
  - `--radius-full`: `9999px` (Pill trạng thái)
- **Khoảng cách cơ sở**: Hệ số `4px` (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`).

---

## 5. Chế Độ Tối (Dark Mode Support) & Biến CSS Chuẩn

- Dự án có hỗ trợ Dark Mode không?: `Có (Technical Dark-first — mặc định bật Dark Mode)`
- Phương thức kích hoạt: `class="dark"` trên thẻ `html`, mặc định gắn `dark` khi khởi tạo và cho phép người dùng chuyển đổi thủ công sang Light Mode.

```css
/* Khai bao bien giao dien Light Mode mac dinh va Dark Mode cho GraphLint */
:root {
  --color-primary: #0e7490;
  --color-primary-hover: #155e75;
  --color-primary-contrast: #ffffff;
  --color-secondary: #475569;
  --color-bg-base: #f8fafc;
  --color-bg-surface: #ffffff;
  --color-bg-elevated: #f1f5f9;
  --color-border: #cbd5e1;
  --color-text-main: #0f172a;
  --color-text-muted: #475569;
  --color-success: #15803d;
  --color-warning: #155e75;
  --color-danger: #dc2626;
  --graph-node-bg: #ffffff;
  --graph-node-border: #94a3b8;
  --graph-module-bg: #eef2f6;
  --graph-node-selected: #0e7490;
  --graph-edge-default: #94a3b8;
  --graph-edge-cycle: #dc2626;
  --graph-edge-impact: #155e75;
  --graph-edge-violation: #b91c1c;
  --graph-dim-opacity: 0.22;
  --focus-ring: 2px solid #0e7490;
  --font-sans: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
  --font-mono: "JetBrains Mono", "Fira Code", monospace;
}

html.dark {
  --color-primary: #22d3ee;
  --color-primary-hover: #06b6d4;
  --color-primary-contrast: #06202a;
  --color-secondary: #94a3b8;
  --color-bg-base: #0b0f17;
  --color-bg-surface: #131a26;
  --color-bg-elevated: #1a2332;
  --color-border: #243044;
  --color-text-main: #f1f5f9;
  --color-text-muted: #94a3b8;
  --color-success: #22c55e;
  --color-warning: #f59e0b;
  --color-danger: #ef4444;
  --graph-node-bg: #1a2332;
  --graph-node-border: #334155;
  --graph-module-bg: #101724;
  --graph-node-selected: #22d3ee;
  --graph-edge-default: #475569;
  --graph-edge-cycle: #ef4444;
  --graph-edge-impact: #f59e0b;
  --graph-edge-violation: #f87171;
  --graph-dim-opacity: 0.18;
  --focus-ring: 2px solid #22d3ee;
}
```
