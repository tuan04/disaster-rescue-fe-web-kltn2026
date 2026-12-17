# Hệ thống Quản lý & Điều phối Cứu hộ Thiên tai — Web Portal & Admin

> **Smart Crisis Management System (KLTN 2026)** — Ứng dụng Web dành cho **Quản trị viên (Admin)**, **Điều phối viên (Coordinator)** và **Cổng thông tin cộng đồng (Public)**, tích hợp bản đồ GIS trực quan và theo dõi đội cứu hộ theo thời gian thực.

---

## 1. Tính năng chính

### Cổng thông tin công khai (Public)
- **Trang chủ & Giới thiệu:** Thông tin tổng quan về hệ thống và hướng dẫn sử dụng.
- **Bản đồ thiên tai trực tuyến (`MapPage`):** Tra cứu trực quan các điểm cầu cứu (SOS), điểm nguy hiểm (ngập lụt, sạt lở, cây đổ...), điểm an toàn và kho cứu trợ.

### Phân hệ Quản trị & Điều phối (Admin / Coordinator)
- **Bảng điều khiển (`Dashboard`):** Thống kê tổng quan yêu cầu cứu hộ, chiến dịch, đội cứu hộ và tình hình hiện trường theo thời gian thực.
- **Bản đồ điều phối GIS & Tracking:** Theo dõi vị trí các đội cứu hộ trực tuyến qua WebSocket (STOMP), gom cụm điểm bản đồ (`MarkerCluster`) và phân công đội cứu hộ cho từng yêu cầu SOS.
- **Quản lý chiến dịch (`Campaigns`) & Vùng điều phối (`ZoneManagement`):** Tạo/cập nhật chiến dịch, khoanh vùng bản đồ và gán điều phối viên phụ trách từng khu vực.
- **Quản lý đội cứu hộ (`RescueTeams`) & Hồ sơ cứu hộ viên:** Phê duyệt đội, theo dõi thành viên và phạm vi hoạt động của đội.
- **Quản lý kho & vật tư (`Warehouses`, `Items`):** Quản lý danh mục vật tư cứu trợ và tồn kho theo chiến dịch.
- **Quản lý điểm chiến lược (`StrategicPoints`):** Tạo và cập nhật điểm nguy hiểm, điểm an toàn, điểm tập kết, trạm y tế.
- **Xác minh tin từ mạng xã hội (`SocialFeeds`):** Duyệt và chuyển đổi các bài đăng kêu cứu được AI trích xuất từ mạng xã hội thành yêu cầu cứu hộ chính thức.
- **Báo cáo & Thống kê (`Reports`)** và **Quản lý người dùng (`Users`)** (cấp tài khoản Admin/Coordinator, cập nhật thông tin, đổi mật khẩu trực tiếp trên Header).

---

## 2. Công nghệ sử dụng

| Nhóm | Công nghệ |
| :--- | :--- |
| **Core** | React 19, TypeScript 6, Vite 8 |
| **Styling & UI** | Tailwind CSS v4, `react-icons`, `react-hot-toast`, `qrcode.react` |
| **State & Data Fetching** | Redux Toolkit, TanStack React Query v5, Axios |
| **Routing** | React Router DOM v7 |
| **Bản đồ GIS** | Leaflet, React Leaflet v5, MapLibre GL (`@maplibre/maplibre-gl-leaflet`), `leaflet.markercluster`, Goong Maps |
| **Thời gian thực** | STOMP over WebSocket (`@stomp/stompjs`) |
| **Triển khai** | Docker (Multi-stage build + Nginx/Static) |

---

## 3. Cấu trúc dự án

```text
disaster-rescue-fe-web-kltn2026/
├── public/                    # Tài nguyên tĩnh (favicon, logo...)
├── src/
│   ├── assets/                # Hình ảnh, icon bản đồ (ngập sâu, sạt lở, kho, điểm an toàn...)
│   ├── components/            # Các component tái sử dụng
│   │   ├── admin/             # Modal & component nghiệp vụ (AssignRescueModal, ChangePasswordModal...)
│   │   ├── map/               # Bản đồ GIS, MarkerCluster, MapPickerModal, PlaceSearchBox
│   │   └── ui/                # UI primitives (Button, Modal, FormField, Pagination, Header...)
│   ├── contants/              # Hằng số cấu hình & enum trạng thái
│   ├── helpers/               # Các hàm xử lý nghiệp vụ hỗ trợ
│   ├── hooks/                 # Custom hooks (React Query, WebSocket, phân vùng điều phối...)
│   ├── layouts/               # Layout cho trang Public và Admin
│   ├── pages/
│   │   ├── admin/             # Dashboard, Campaigns, RescueTeams, Warehouses, Items,
│   │   │                      # StrategicPoints, ZoneManagement, SocialFeeds, Reports, Users
│   │   ├── auth/              # LoginPage
│   │   └── public/            # Home, About, MapPage
│   ├── services/              # Tầng gọi API (axiosClient, user, dispatch, resource, ...)
│   ├── store/                 # Redux store & slices (auth, UI state)
│   ├── types/                 # Định nghĩa TypeScript interfaces/types
│   └── utils/                 # Tiện ích chung (format ngày giờ, tọa độ, xử lý lỗi...)
├── deploy/                    # Cấu hình triển khai production
├── Dockerfile                 # Đóng gói container production
├── vite.config.ts             # Cấu hình Vite
└── package.json
```

---

## 4. Biến môi trường

Tạo file `.env` ở thư mục gốc của dự án với các biến sau:

```env
VITE_BACKEND_URL=http://localhost:8000
VITE_GOONG_MAP_KEY=your_goong_map_tiles_key
VITE_GOONG_API_KEY=your_goong_rest_api_key
```

- `VITE_BACKEND_URL`: Địa chỉ API Gateway của Backend (mặc định local là `http://localhost:8000`).
- `VITE_GOONG_MAP_KEY`: Key dùng để hiển thị bản đồ nền Goong Maps.
- `VITE_GOONG_API_KEY`: Key dùng cho tìm kiếm địa điểm / geocoding / định tuyến Goong API.

---

## 5. Hướng dẫn cài đặt & chạy

### Yêu cầu môi trường
- **Node.js** `>= 20`
- **npm** `>= 10`

### Cài đặt dependencies
```bash
npm install
```

### Chạy môi trường phát triển (Development)
```bash
npm run dev
```

### Kiểm tra lint & Build Production
```bash
# Kiểm tra ESLint
npm run lint

# Kiểm tra TypeScript và đóng gói production (output tại dist/)
npm run build

# Xem thử bản build production
npm run preview
```

---

## 6. Hệ sinh thái dự án

- **Backend Microservices:** `disaster-rescue-be-kltn2026`
- **Web Admin & Cổng thông tin (Repo này):** `disaster-rescue-fe-web-kltn2026`
- **Mobile App (Người dân & Cứu hộ viên):** `disaster-rescue-fe-mobile-kltn2026`

## 7. Nhóm thực hiện

- **Đề tài:** Khóa luận tốt nghiệp (KLTN 2026) — Khoa Công nghệ Thông tin, Trường Đại học Công nghiệp TP.HCM (IUH)
- **Sinh viên thực hiện:** Hà Thanh Tuấn, Trần Minh Trí
