# Phiro — Frontend Engineer Test

Frontend cho catalog nội thất 10.000 sản phẩm, trình xem 360° và theo dõi job chạy lâu, xây trên mock backend của Phiro.

**Demo trực tuyến:** https://phiro-dangphamv.onrender.com

> Demo chạy trên gói free của Render: sau 15 phút không dùng, service sẽ ngủ, nên lần mở đầu có thể mất khoảng 1 phút. Job lưu trong bộ nhớ của API nên mất khi service ngủ; trang Jobs khi đó hiện chúng là "Unknown". Demo build từ nhánh `deploy` (bằng `main` cộng thư viện ảnh và `render.yaml`).

| Catalog | Trình xem 360° | Job |
| --- | --- | --- |
| ![Catalog](docs/screenshots/catalog-desktop.jpg) | ![Product](docs/screenshots/product-desktop.jpg) | ![Jobs](docs/screenshots/jobs-desktop.jpg) |

<p align="center">
  <img src="docs/screenshots/catalog-mobile.jpg" width="200" alt="Catalog trên mobile" />
  <img src="docs/screenshots/product-mobile.jpg" width="200" alt="Trình xem 360° trên mobile" />
  <img src="docs/screenshots/jobs-mobile.jpg" width="200" alt="Job trên mobile" />
</p>

## Điểm nổi bật

- **Đủ mọi yêu cầu + cả 2 điểm cộng:** Dockerfile cho frontend; zoom, pinch, pan và double-tap trên màn cảm ứng.
- **Catalog 10.000 sản phẩm luôn mượt:** chỉ render các hàng đang hiển thị (DOM giữ ~60 card dù đã cuộn hàng nghìn sản phẩm). Quay lại từ trang chi tiết giữ đúng vị trí cuộn.
- **360° xoay được gần như ngay:** 36 frame (~33 MB) được tải thô → mịn, nên kéo xoay được sau vài frame đầu thay vì chờ tải hết. Frame đầu tiên được tải riêng trước: trên 4G chậm, ảnh đầu hiện sau 6.7 s thay vì 15.4 s (đo bằng Playwright, có giới hạn mạng).
- **Job realtime mà không vượt giới hạn backend:** SSE cho job cũ nhất, poll xoay vòng cho phần còn lại, luôn dưới 120 request/phút. Có thời gian còn lại ước tính. Báo "Render completed" dù người dùng đang ở trang khác. Job không bao giờ biến mất hay chạy lùi.
- **Accessibility kiểm chứng tự động:** axe (WCAG 2.1 AA) trên cả 3 trang × 3 viewport. Dùng được hoàn toàn bằng bàn phím và screen reader; tôn trọng `prefers-reduced-motion`.
- **Kiến trúc có ràng buộc:** feature-sliced, ranh giới phụ thuộc được một test kiểm tra; logic cốt lõi là TypeScript thuần, có unit test.
- **Kiểm thử:** 55 unit/component test (Vitest + MSW) và 19 E2E (Playwright, trên backend thật, ở desktop/tablet/mobile). CI GitHub Actions chạy lint, typecheck, test, build và Docker build.
- **Đo được, không chỉ tuyên bố:** Lighthouse 12 trên image Docker (bảng dưới). Accessibility, Best Practices và SEO đạt 100 ở mọi trang.


| Lighthouse (image Docker) | Performance | Accessibility | Best practices | SEO | LCP | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| Catalog, desktop | 99 | 100 | 100 | 100 | 1.0 s | 0 |
| Chi tiết 360°, desktop | 100 | 100 | 100 | 100 | 0.8 s | 0.001 |
| Jobs, desktop | 100 | 100 | 100 | 100 | 0.5 s | 0 |
| Catalog, mobile (4G chậm, CPU ×4) | 92 | 100 | 100 | 100 | 3.0 s | 0 |
| Chi tiết 360°, mobile | 81 | 100 | 100 | 100 | 4.6 s | 0.001 |
| Jobs, mobile | 94 | 100 | 100 | 100 | 2.6 s | 0 |


---

## 1. Yêu cầu

| Công cụ | Phiên bản |
| --- | --- |
| Docker + Docker Compose | Docker Desktop phải **đang chạy** |
| Node.js | ≥ 22 (chỉ cần khi chạy dev/test ngoài Docker) |
| pnpm | không cần cài: mọi lệnh gọi qua `corepack pnpm …` (corepack có sẵn trong Node) để luôn dùng đúng bản đã pin trong `frontend/package.json`, kể cả khi máy đã cài pnpm bản khác |

## 2. Chuẩn bị thư viện ảnh (bắt buộc)

1. Tải ZIP ảnh từ Google Drive trong đề bài.
2. Giải nén vào **thư mục gốc của repo** sao cho tồn tại `./assets/manifest.json` (không phải `./assets/assets/...`).
   `./assets/` đã nằm trong `.gitignore`.

## 3. Chạy nhanh toàn bộ bằng Docker (backend + frontend)

```bash
docker compose up --build -d
```

| URL | Nội dung |
| --- | --- |
| http://localhost:8080 | Frontend (nginx, proxy `/api` và `/img` sang backend) |
| http://localhost:8000/docs | Tài liệu API |

Đổi port: `WEB_PORT=3000 API_PORT=8001 docker compose up --build -d`.

Dừng: `docker compose down`

## 4. Chạy frontend ở chế độ dev

```bash
docker compose up -d api          # 1. backend ở :8000
cd frontend
corepack pnpm install             # 2. đúng bản pnpm đã pin (lần đầu corepack sẽ tải về)
corepack pnpm dev                 # 3. http://localhost:5173
```

Vite proxy `/api` và `/img` sang `http://localhost:8000` (đổi bằng `API_TARGET=http://localhost:8001 corepack pnpm dev`). Frontend và API cùng origin nên không cần CORS và dùng được trực tiếp URL ảnh tương đối mà API trả về.

Dừng: `Ctrl+C` cho `corepack pnpm dev`, rồi `docker compose down` ở thư mục gốc.

## 5. Kiểm thử

Tất cả lệnh chạy trong `frontend/`.

```bash
corepack pnpm install

# Kiểm tra tĩnh
corepack pnpm typecheck
corepack pnpm lint

# Unit + component test (không cần backend: mạng được mock bằng MSW)
corepack pnpm test

# E2E (cần backend thật đang chạy)
docker compose -f ../docker-compose.yml up -d api
corepack pnpm exec playwright install chromium    # lần đầu
corepack pnpm test:e2e                            # tự build + `vite preview` ở :4173
corepack pnpm exec playwright show-report         # xem báo cáo HTML

# E2E trên image Docker của frontend
docker compose -f ../docker-compose.yml up --build -d
E2E_BASE_URL=http://localhost:8080 corepack pnpm test:e2e

# Dọn dẹp
docker compose -f ../docker-compose.yml down
```

| Bộ test | Phủ những gì |
| --- | --- |
| `tests/architecture.test.ts` | ranh giới phụ thuộc giữa các lớp và feature |
| `src/shared/api/http.test.ts` | format lỗi `{"error": …}`, retry 429 theo `Retry-After` |
| `src/features/catalog/api.test.ts` | tham số query, resolve URL ảnh |
| `src/features/catalog/model/columns.test.ts` | số cột theo độ rộng, ≥10 sản phẩm trên màn PC |
| `src/features/catalog/ui/CatalogPage.test.tsx` | grid, tìm kiếm (reset cursor + đồng bộ URL), empty/error state |
| `src/features/product/viewer/viewState.test.ts` | xoay vòng, giới hạn zoom, pan không vượt mép ảnh, zoom giữ nguyên điểm dưới con trỏ/ngón tay |
| `src/features/product/viewer/frames.test.ts` | thứ tự tải frame thô → mịn, tìm frame gần nhất đã tải |
| `src/features/product/ui/ProductPage.test.tsx` | mở trực tiếp bằng URL, xoay bằng phím, 404, nút tạo job disable tới khi backend nhận |
| `src/features/jobs/model/jobsStore.test.ts` | lưu localStorage, progress không lùi, job đã xong không mở lại, giữ job đã xong/hết hạn |
| `src/features/jobs/model/jobSync.test.ts` | giới hạn số SSE stream, poll xoay vòng phần còn lại, đóng stream khi job kết thúc, job bị purge (404) |
| `src/features/jobs/ui/JobsPage.test.tsx` | trạng thái + tiến trình, hủy job có thông báo, 409, lọc, xóa job đã xong, job bị server quên |
| `e2e/a11y.spec.ts` | axe WCAG 2.1 AA trên catalog, trang chi tiết và jobs, ở cả 3 viewport |
| `e2e/app.spec.ts` | trên backend thật ở 3 viewport: ≥10 sản phẩm trên PC → infinite scroll → tìm kiếm → 360° → tạo job → hủy → reload vẫn còn; backend chậm (`?delay=1500`) thì nút vẫn disable tới khi được tiếp nhận; double-tap zoom trên cảm ứng |

## 6. Các trang

| Route | Chức năng |
| --- | --- |
| `/` | Catalog 10.000 sản phẩm: infinite scroll, tìm theo tên (`?q=`), lọc trạng thái (`?status=`), lazy loading |
| `/products/:id` | Trang chi tiết (đường dẫn theo `GET /api/products/{asset_id}/frames`): xoay 360°, zoom, tạo job render |
| `/jobs` | Trạng thái job: Queued / In progress / Completed / Cancelled (+ Failed), thanh tiến trình, hủy job |

## 7. Quyết định kỹ thuật

**Catalog**
- **Cursor pagination đúng hợp đồng API:** `useInfiniteQuery` gửi lại nguyên `next_cursor`; mỗi từ khóa/bộ lọc là một query key riêng nên luôn bắt đầu lại không có cursor. `next_cursor: null` → hết trang.
- **Virtualization theo hàng** (`useWindowVirtualizer`): sau khi cuộn qua hàng nghìn sản phẩm, DOM vẫn chỉ giữ ~60 card. Số cột theo độ rộng (2 → 7) để màn PC phổ biến (1440×900, 1920×1080) thấy trọn ≥10 sản phẩm (có test).
- **Lazy loading:** card chỉ được render khi gần viewport + `loading="lazy"`, `decoding="async"`, có `width/height` để không giật layout; skeleton khi chờ.
- **Tìm kiếm:** debounce 300 ms, đồng bộ lên URL (chia sẻ được, Back giữ nguyên kết quả), kết quả cũ mờ đi trong lúc tải kết quả mới. Phím `/` focus ô tìm kiếm. Quay lại từ trang chi tiết giữ vị trí cuộn (cache + `ScrollRestoration`).

**Trình xem 360°**
- 36 frame PNG 1920 px (~33 MB). Frame được tải **thô → mịn**: 4 mặt (mỗi 90°) → mỗi 30° → phần còn lại, tối đa 3 request song song. Người dùng xoay được ngay sau vài frame; frame chưa có thì hiển thị frame gần nhất đã tải. Ảnh được `decode()` trước khi hiển thị nên không nháy.
- Kéo (chuột/cảm ứng) để xoay, phím ← →, thanh trượt góc, nút Spin (tự quay khi đã tải đủ, tắt nếu `prefers-reduced-motion`).
- **Zoom/pan (điểm cộng):** pinch 2 ngón, double-tap / double-click, Ctrl/⌘ + cuộn (pinch trên trackpad), nút +/−; khi đã zoom thì kéo để pan. `touch-action: pan-y` khi chưa zoom để vẫn cuộn trang dọc trên điện thoại.

**Job chạy lâu**
- Nút "Request render" disable ngay khi bấm (kể cả double-click trước khi React kịp render lại) cho tới khi backend trả `202`; sau đó có toast "Render request received" kèm link tới trang Jobs.
- API không có endpoint liệt kê job và xóa job đã xong sau 10 phút (TTL), nên danh sách job được lưu ở **localStorage** (đồng bộ giữa các tab). Job đã xong/hủy **không tự biến mất**; job bị backend xóa vẫn hiển thị trạng thái cuối với ghi chú.
- **Cập nhật realtime trong giới hạn của backend:** job đang chạy cũ nhất nhận **SSE** (`/events`), tối đa 2 stream cùng lúc (trình duyệt chỉ có ~6 kết nối HTTP/1.1 mỗi origin, cần chừa cho ảnh 360°); các job còn lại được **poll xoay vòng 1 request / 1,5 s** để không vượt **120 request/phút**. Khi stream lỗi, client tự đóng (thay vì để `EventSource` reconnect vô hạn), hỏi trạng thái một lần rồi thử lại sau.
- Trạng thái chỉ đi tiến: progress không lùi, job đã kết thúc không bị response cũ "mở lại" (race giữa SSE, poll và cancel).
- Hủy: nút chuyển "Cancelling…" ngay lập tức, toast "Cancellation received" khi backend xác nhận; xử lý riêng 409 (job đã xong trước) và 404.
- Client tự chờ `Retry-After` và thử lại khi gặp 429.
- Thời gian còn lại ước tính từ tốc độ tiến trình quan sát được, theo đồng hồ của client nên không bị lệch giờ với server.
- Job hoàn tất hoặc thất bại khi người dùng đang ở trang khác thì có toast thông báo. Tiêu đề tab hiện số job đang chạy.
- Nút "Request render" chờ tới khi biết tên sản phẩm (khi mở thẳng link), để job không bao giờ bị lưu dưới dạng id trần.

**Giao diện**
- Bảng màu ấm trung tính (ivory, walnut, sage) và font serif Fraunces + Inter (self-host, không gọi CDN), hợp với thương hiệu nội thất quốc tế; ảnh sản phẩm là trung tâm.
- Responsive mobile / tablet / desktop; hỗ trợ bàn phím, focus ring, `aria-live` cho thông báo, `role="progressbar"`, skip link. Mọi cặp màu chữ/nền đạt tương phản WCAG AA, có test axe tự động.
- Trang chi tiết và trang Jobs là chunk riêng, được tải trước khi trình duyệt rảnh.

## 8. Giới hạn đã biết

- Job chỉ được biết trong trình duyệt đã tạo ra nó, vì API không có endpoint liệt kê job. Mở nhiều tab thì mỗi tab tự đồng bộ, nên số request tăng theo số tab.
- Backend chỉ có frame 1920 px (~950 KB/ảnh), không có bản nhỏ. Thứ tự tải thô → mịn giúp xoay được sớm, nhưng trên mạng chậm vẫn phải tải ~33 MB để có đủ 36 góc. Đây cũng là lý do LCP trang chi tiết trên mobile chỉ đạt 4.6 s. Nếu backend có thêm bản WebP/AVIF nhiều kích cỡ, frontend chỉ cần thêm `srcset`.
- Không có endpoint lấy một sản phẩm theo id. Khi mở thẳng `/products/:id`, tên sản phẩm được tìm bằng `q=<số thứ tự>` (tên luôn kết thúc bằng số đó).

## 9. Kiến trúc

```
frontend/src/
  app/          composition root: router (lazy routes, error boundary), providers, layout, QueryClient
  features/     mỗi feature tự chứa, chỉ lộ ra ngoài qua index.ts
    catalog/      api.ts · types.ts · model/ (hooks: query, URL params, columns) · ui/
    product/      api.ts · types.ts · model/ (useAsset, useProductFrames) · viewer/ · ui/
      viewer/       viewState.ts (reducer + hình học thuần) · useViewerGestures.ts · useFramePreloader.ts · Viewer360.tsx
    jobs/         api.ts · types.ts · model/ (jobsStore, jobSync, JobsProvider, useRequestJob, useCancelJob) · ui/
  shared/       không biết gì về feature: api/http.ts (client, lỗi, 429), ui/ (button, EmptyState, Toaster), hooks/
  config.ts     env + mọi tham số tinh chỉnh (page size, giới hạn SSE, nhịp poll, zoom…)
frontend/tests/architecture.test.ts   kiểm tra ranh giới phụ thuộc mỗi lần chạy test
frontend/e2e/                         Playwright (luồng chức năng + accessibility)
.github/workflows/frontend.yml        CI: lint · typecheck · test · build · docker build
```

**Quy tắc phụ thuộc** (`tests/architecture.test.ts` sẽ fail nếu vi phạm):
- `app → features → shared`, không bao giờ theo chiều ngược lại.
- Một feature chỉ dùng feature khác qua `index.ts` của nó (public API), không import vào bên trong.
- Import trong cùng feature dùng đường dẫn tương đối, import sang lớp hoặc feature khác dùng alias `@/`.

**Tách lớp trong mỗi feature**
- `api.ts`: gọi HTTP và chuẩn hoá dữ liệu ở biên (ví dụ resolve URL ảnh theo `VITE_API_BASE_URL`), cùng query key factory.
- `model/`: state và nghiệp vụ. `jobsStore` và `jobSync` là TypeScript thuần, không phụ thuộc React nên test được độc lập. Các hook như `useRequestJob` / `useCancelJob` gom side effect lại để component chỉ lo hiển thị.
- `ui/`: component trình bày.
- Trình xem 360° tách thành reducer thuần (xoay / zoom / pan, có unit test), hook gesture và component chỉ lo vẽ.

**Mở rộng**
- Thêm trang: tạo `features/<tên>/`, thêm một route `lazy` trong `app/routes.tsx`. Trang chi tiết và trang Jobs là chunk riêng, chỉ tải khi mở.
- Deploy frontend tách khỏi API: đặt `VITE_API_BASE_URL` (xem `frontend/.env.example`). Mặc định là cùng origin qua proxy.
- Đổi tham số vận hành (giới hạn stream, nhịp poll, page size…) ở một chỗ duy nhất: `src/config.ts`.

## 10. Thay đổi so với repo gốc

- Thêm `frontend/`, service `web` trong `docker-compose.yml`, CI `.github/workflows/frontend.yml` và ảnh chụp ở `docs/screenshots/`.
- `.gitignore`: thêm `/assets/` (không commit ~40 MB ảnh) và `!frontend/**/lib/` (mẫu Python của repo gốc bỏ qua mọi thư mục `lib/`).
- `.dockerignore`: thêm `frontend/` để build API không phải gửi `node_modules` vào build context.
- `README.md` gốc đổi tên thành `README_backend.md`. Code backend không đổi.

## 11. Khai báo sử dụng AI và code cũ

- **AI:** Bài làm được thực hiện cùng **Claude Code (Anthropic, model Claude Opus 5.5)** làm trợ lý lập trình: dựng khung dự án, viết code và test, chạy test/trình duyệt để kiểm tra. Mọi thiết kế và quyết định kỹ thuật ở mục 7 đều đã được tôi xem xét và chịu trách nhiệm.
- **Code cũ:** Không sử dụng lại code từ dự án trước.
