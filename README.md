# 📑 CV Application Tracker (Quản lý Tiến độ Apply CV)

Một ứng dụng web nhỏ gọn, hiện đại thiết kế dạng **Bảng tính (Spreadsheet Table View)** giúp theo dõi, phân loại và cập nhật tiến độ nộp CV ứng tuyển công ty. 

Dự án được xây dựng bằng **NodeJS**, cơ sở dữ liệu **SQLite**, đóng gói bằng **Docker Compose** và tích hợp **GitHub Actions CI/CD** tự động deploy lên máy chủ **aaPanel**.

---

## 🌟 Tính Năng Nổi Bật

- 📊 **Giao diện dạng bảng tính (Spreadsheet View)**: Nhập nhanh dữ liệu theo hàng trực tiếp trên bảng hoặc dùng Modal.
- 🎨 **Phân loại Trạng thái theo Màu sắc**:
  - 🟡 **Đã nộp CV (Applied)**: Màu Cyan/Vàng
  - 🟣 **Phỏng vấn (Interview Scheduled)**: Màu Tím/Hổ phách (có hiệu ứng nhấp nháy)
  - 🟢 **Nhận Offer (Offered)**: Màu Xanh lá tươi
  - 🔴 **Bị từ chối (Rejected)**: Màu Đỏ Coral
  - ⚪ **Đã hủy / Rút CV (Withdrawn)**: Màu Ghi
- ⚡ **Chỉnh sửa trạng thái trực tiếp (Inline Edit)**: Thay đổi status ngay tại dropdown trên từng dòng dữ liệu.
- 🔍 **Lọc & Tìm kiếm mạnh mẽ**: Filter 1-click theo Trạng thái, Tìm kiếm theo tên Công ty, Vị trí hoặc Ghi chú.
- 📈 **Thống kê tổng quan**: Đếm số lượng CV, số buổi phỏng vấn, số Offer...
- 📤 **Xuất/Nhập dữ liệu (Export/Import)**: Hỗ trợ xuất file CSV để lưu trữ và nhập lại dữ liệu bất kỳ lúc nào.
- 💾 **Lưu trữ dữ liệu SQLite persistent**: Dữ liệu SQLite được lưu vào thư mục `data/` an toàn qua Volume Mount của Docker.

---

## 🚀 1. Hướng Dẫn Khởi Chạy Local (Không Dùng Docker)

### Yêu cầu:
- Node.js (phiên bản 18.x trở lên)
- npm

### Các bước:
```bash
# 1. Cài đặt các gói phụ thuộc
npm install

# 2. Chạy ứng dụng ở chế độ Development
npm run dev

# Hoặc chạy chế độ Production
npm start
```
Truy cập trình duyệt tại: `http://localhost:3667`

---

## 🐳 2. Hướng Dẫn Khởi Chạy Bằng Docker Compose

```bash
# 1. Build và khởi chạy container ở chế độ background
docker compose up -d --build

# 2. Kiểm tra log ứng dụng
docker compose logs -f

# 3. Dừng container
docker compose down
```
Ứng dụng sẽ hoạt động tại địa chỉ: `http://localhost:3667` (dữ liệu được lưu tại `./data/cv_tracker.db`).

---

## 🌐 3. Hướng Dẫn Deploy Lên aaPanel & Cấu Hình GitHub Actions CI/CD

### Bước 1: Chuẩn bị trên máy chủ aaPanel
1. Đăng nhập vào bảng quản trị **aaPanel**.
2. Vào mục **App Store** -> Cài đặt **Docker** (Docker Manager).
3. Mở **Terminal** trên aaPanel hoặc SSH vào server, tạo thư mục chứa dự án và clone repository:
   ```bash
   mkdir -p /www/wwwroot/cv-tracker
   cd /www/wwwroot/cv-tracker
   git clone <URL-REPO-GITHUB-CUA-BAN>.git .
   ```
4. Chạy ứng dụng lần đầu bằng Docker Compose:
   ```bash
   docker compose up -d --build
   ```

### Bước 2: Cấu hình Reverse Proxy trên aaPanel (Tùy chọn Domain/SSL)
1. Trên aaPanel, vào mục **Website** -> **Add site**.
2. Nhập Domain của bạn (ví dụ: `cv.yourdomain.com`).
3. Sau khi tạo site, nhấn vào tên Site -> Chọn mục **Reverse Proxy** -> **Add reverse proxy**:
   - **Proxy Name**: `cv-tracker`
   - **Target URL**: `http://127.0.0.1:3667`
4. Bây giờ bạn có thể truy cập qua Domain và bật SSL (HTTPS) miễn phí Let's Encrypt ngay trên aaPanel.

### Bước 3: Cấu hình GitHub Secrets để CI/CD tự động Deploy
Trên repository GitHub của bạn:
1. Vào **Settings** -> **Secrets and variables** -> **Actions** -> Chọn **New repository secret**.
2. Thêm các Secret sau:
   - `SSH_HOST`: IP máy chủ aaPanel của bạn.
   - `SSH_USER`: Username SSH (ví dụ: `root`).
   - `SSH_KEY`: Private Key SSH của máy chủ (hoặc cài mật khẩu SSH).
   - `SSH_PORT`: Cổng SSH (Mặc định `22`).
   - `TARGET_DIR`: Thư mục lưu trên server (`/www/wwwroot/cv-tracker`).

Mỗi khi bạn `git push` code lên nhánh `main` hoặc `master`, GitHub Actions sẽ tự động SSH vào server aaPanel, kéo code mới nhất và tự động rebuild container Docker!

---

## 🛠️ Cấu Trúc Mã Nguồn Dự Án

```
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Actions Workflow CI/CD
├── public/                     # Giao diện Frontend Single Page App
│   ├── css/
│   │   └── style.css           # Styling bảng tính, hiệu ứng, màu sắc trạng thái
│   ├── js/
│   │   └── app.js              # Xử lý logic API, render bảng tính, inline edit, filter
│   └── index.html              # Trang giao diện chính
├── src/
│   ├── db.js                   # Kết nối SQLite & Tự động tạo Table / Seed dữ liệu mẫu
│   ├── routes.js               # RESTful API Endpoints (/api/applications, /api/stats)
│   └── server.js               # Điểm khởi chạy máy chủ Express
├── data/                       # Dữ liệu SQLite (Persistent Volume)
├── Dockerfile                  # Cấu hình Docker Image
├── docker-compose.yml          # Cấu hình Docker Compose Service
└── package.json
```

---

## 📄 Giấy Phép
Dự án được phát hành dưới giấy phép MIT License.
