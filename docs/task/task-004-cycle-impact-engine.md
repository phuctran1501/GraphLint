# Bản Khế Ước Tác Vụ — TASK-004

---

## 1. Thông Tin Chung (General Information)

- **Mã tác vụ (Task ID)**: `TASK-004`
- **Tên tác vụ (Task Title)**: `Hiện thực CycleDetector (Tarjan SCC) và ImpactAnalyzer (maxDepth 1..10) kèm Unit Test (US-003, US-004)`
- **Người phụ trách**: `Developer / QA`
- **Độ ưu tiên (Priority)**: `P0 (Bắt buộc)` | **Story Points**: `5`
- **Thời điểm khởi tạo**: `2026-12-05`

---

## 2. Mục Tiêu Tác Vụ (Objective)

Xây dựng hai bộ phân tích đồ thị cốt lõi: `CycleDetector` phát hiện chính xác mọi vòng lặp phụ thuộc (`CircularDependency`) và gắn cờ `inCycle` trên node/edge, cùng `ImpactAnalyzer` tính toán phạm vi ảnh hưởng ngược trực tiếp/gián tiếp qua kênh `analysis:impact` với mức rủi ro `low | medium | high` (`US-003`, `US-004`).

---

## 3. Ngữ Cảnh & Tài Liệu Tham Chiếu (Context & References)

- User Stories: `US-003`, `US-004` trong `docs/requirements/user-stories-template.md`
- Quy tắc nghiệp vụ: `BR-006` trong `docs/requirements/prd-template.md`
- Kiểu dữ liệu & hợp đồng IPC `analysis:impact`: `docs/architecture/system-architecture.md`
- Chiến lược kiểm thử: `docs/standards/qa-strategy-and-test-plan.md`, `docs/standards/definition-of-done.md`

---

## 4. Phạm Vi Cho Phép (In Scope)

- `src/worker/graph/CycleDetector.ts` (thuật toán Tarjan SCC + trích xuất chu trình sơ cấp)
- `src/worker/graph/ImpactAnalyzer.ts` (duyệt BFS ngược theo độ sâu, an toàn vòng lặp)
- `src/worker/**` (tích hợp `CycleDetector` vào pipeline kết thúc quét)
- `src/main/ipc/analysisHandlers.ts`, `src/preload/**` (mở kênh `analysis:impact`)
- `tests/unit/graph/**` (Unit Test đầy đủ các kịch bản DAG, tự phụ thuộc, vòng lặp lồng nhau, giới hạn `maxDepth`)

---

## 5. Phạm Vi Nghiêm Cấm Can Thiệp (Out of Scope)

- Không thay đổi logic AST parser TS/JS của `TASK-003`
- Không sửa giao diện Renderer UI (thuộc `TASK-005`)

---

## 6. Ràng Buộc Kỹ Thuật (Technical Constraints)

1. **Quy chuẩn Git**: Rà diff sạch theo `docs/standards/git-workflow-and-commit.md`. Không chạy `git commit` hoặc `git push`.
2. **Quy chuẩn chú thích**: Viết hoàn toàn bằng tiếng Việt, tuyệt đối không dùng dấu ngoặc đơn `()` và không dùng icon.
3. **An toàn thuật toán**: `ImpactAnalyzer` phải dùng `visited set` để không lặp vô hạn trên đồ thị có chu trình, và chuẩn hóa `maxDepth` về khoảng `1..10` (mặc định `3` theo `BR-006`).
4. **Ngưỡng độ bao phủ Domain**: Theo `definition-of-done.md`, đạt tối thiểu `80%` test coverage cho `CycleDetector` và `ImpactAnalyzer`.

---

## 7. Tiêu Chí Nghiệm Thu (Acceptance Criteria)

- [ ] AC-01: Đồ thị có chu trình `A -> B -> C -> A` được phát hiện thành `CircularDependency` với chuỗi node chính xác và đánh dấu `inCycle = true` trên mọi node và cạnh thuộc chu trình.
- [ ] AC-02: Đồ thị DAG (không chu trình) trả về danh sách `cycles` rỗng và mọi node/edge có `inCycle = false`.
- [ ] AC-03: `ImpactAnalyzer` trả về `ImpactResult` gồm `targetNodeIds`, `maxDepth`, `riskLevel` (`low` | `medium` | `high`), `totalImpactedFiles` và `impactedNodes` kèm `depth` và `viaPath`.
- [ ] AC-04: Khi `targetNodeIds` nằm trong vòng lặp hoặc truyền `maxDepth` ngoài khoảng `1..10` (vd `0`, `-1`, `99`), thuật toán chuẩn hóa an toàn và không treo.
- [ ] AC-05: Unit Test chạy bằng Vitest đạt `PASS` với độ bao phủ `>= 80%` cho tầng đồ thị.

---

## 8. Lệnh Kiểm Chứng Thực Tế (Verification Commands)

- Kiểm tra kiểu dữ liệu: `npm run typecheck`
- Kiểm tra linter: `npm run lint`
- Chạy kiểm thử kèm coverage: `npx vitest run --coverage`

---

## 9. Báo Cáo Nghiệm Thu Dựa Trên Bằng Chứng (Evidence-Based Completion Report)

| Hạng mục kiểm tra | Trạng thái (PASS / FAIL / NOT RUN) | Bằng chứng thực thi |
| :--- | :--- | :--- |
| Typecheck & Lint | `[Trạng thái]` | `[Lệnh và kết quả thực tế]` |
| Unit Test & Coverage (`>= 80%`) | `[Trạng thái]` | `[Tỷ lệ coverage và số test pass]` |
| Kiểm tra kịch bản biên (`BR-006`, self-loop, nested cycles) | `[Trạng thái]` | `[Các ca test đã chạy]` |
