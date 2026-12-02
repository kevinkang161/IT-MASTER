import { CodeChallenge, CodeLanguage } from "@/types/code-lab";
import { DEFAULT_SCHOOL_SQL_SEED } from "@/lib/code-runners";

export const CODE_CHALLENGES: CodeChallenge[] = [
  {
    id: "code-10-binary",
    lessonSlug: "he-nhi-phan-va-bieu-dien-du-lieu",
    grade: 10,
    language: "python",
    title: "Đổi số thập phân sang hệ nhị phân",
    description:
      "Luyện tập chuyển đổi số nguyên dương n sang biểu diễn nhị phân và đếm số bit 1 trong chuỗi nhị phân đó.",
    instructions: [
      "Đọc một số nguyên n từ bàn phím bằng hàm int(input()).",
      "Chuyển n sang chuỗi nhị phân bằng hàm bin(n)[2:] (bỏ tiền tố '0b').",
      "In ra đúng định dạng: 'Nhi phan: <chuoi>' và dòng thứ 2: 'So bit 1: <so_luong>'.",
    ],
    defaultStdin: "13",
    referenceCode: `n = int(input())
nhi_phan = bin(n)[2:]
so_bit_1 = nhi_phan.count("1")

print(f"Nhi phan: {nhi_phan}")
print(f"So bit 1: {so_bit_1}")`,
    starterCode: `# Nhập số nguyên dương n từ dữ liệu đầu vào (stdin)
n = int(input())

# TODO: Đổi n sang nhị phân (bỏ tiền tố '0b') và đếm số bit 1
nhi_phan = ""
so_bit_1 = 0

print(f"Nhi phan: {nhi_phan}")
print(f"So bit 1: {so_bit_1}")`,
    testCases: [
      {
        id: "tc-bin-1",
        label: "Test 1: n = 13 (1101)",
        stdin: "13",
        expectedOutput: "Nhi phan: 1101\nSo bit 1: 3",
      },
      {
        id: "tc-bin-2",
        label: "Test 2: n = 8 (1000)",
        stdin: "8",
        expectedOutput: "Nhi phan: 1000\nSo bit 1: 1",
      },
      {
        id: "tc-bin-3",
        label: "Test 3: n = 255 (11111111)",
        stdin: "255",
        expectedOutput: "Nhi phan: 11111111\nSo bit 1: 8",
      },
    ],
    hint: "Trong Python, bin(13) trả về '0b1101'. Cắt lát [2:] để bỏ '0b', sau đó dùng .count('1') để đếm số lượng ký tự '1'.",
    xpReward: 25,
  },
  {
    id: "code-10-if-else",
    lessonSlug: "lap-trinh-python-can-ban",
    grade: 10,
    language: "python",
    title: "Xếp loại học lực với if - elif - else",
    description:
      "Tự viết lại chương trình nhập điểm trung bình và phân loại học lực theo thang chuẩn THPT.",
    instructions: [
      "Đọc điểm trung bình dạng số thực bằng float(input()).",
      "Nếu >= 8.0 in 'Học lực: Giỏi', >= 6.5 in 'Học lực: Khá', >= 5.0 in 'Học lực: Trung bình', ngược lại in 'Học lực: Chưa đạt'.",
      "Thử thay đổi dữ liệu đầu vào (stdin) để kiểm tra cả 4 trường hợp.",
    ],
    defaultStdin: "8.5",
    referenceCode: `diem_tb = float(input("Nhập điểm trung bình môn Tin học: "))

if diem_tb >= 8.0:
    xep_loai = "Giỏi"
elif diem_tb >= 6.5:
    xep_loai = "Khá"
elif diem_tb >= 5.0:
    xep_loai = "Trung bình"
else:
    xep_loai = "Chưa đạt"

print(f"Học lực: {xep_loai}")`,
    starterCode: `diem_tb = float(input("Nhập điểm trung bình môn Tin học: "))

# TODO: Dùng cấu trúc if - elif - else để xác định xep_loai
xep_loai = ""

print(f"Học lực: {xep_loai}")`,
    testCases: [
      {
        id: "tc-if-1",
        label: "Test 1: Điểm 8.5 -> Giỏi",
        stdin: "8.5",
        expectedOutput: "Học lực: Giỏi",
      },
      {
        id: "tc-if-2",
        label: "Test 2: Điểm 7.0 -> Khá",
        stdin: "7.0",
        expectedOutput: "Học lực: Khá",
      },
      {
        id: "tc-if-3",
        label: "Test 3: Điểm 5.5 -> Trung bình",
        stdin: "5.5",
        expectedOutput: "Học lực: Trung bình",
      },
      {
        id: "tc-if-4",
        label: "Test 4: Điểm 4.2 -> Chưa đạt",
        stdin: "4.2",
        expectedOutput: "Học lực: Chưa đạt",
      },
    ],
    hint: "Kiểm tra điều kiện từ cao xuống thấp: >= 8.0, rồi elif >= 6.5, elif >= 5.0, cuối cùng else.",
    xpReward: 30,
  },
  {
    id: "code-10-loop-list",
    lessonSlug: "cau-truc-lap-danh-sach-xau-python",
    grade: 10,
    language: "python",
    title: "Xử lý xâu ký tự & Danh sách (split, max)",
    description:
      "Thực hành tách xâu thành danh sách các từ, đếm số từ và tìm từ có độ dài lớn nhất trong câu.",
    instructions: [
      "Đọc một câu từ đầu vào input().",
      "Dùng phương thức .split() để tách câu thành danh sách các từ.",
      "In ra dòng 1: 'So tu: <so_luong>' và dòng 2: 'Tu dai nhat: <tu_dai_nhat>'.",
    ],
    defaultStdin: "Hoc sinh THPT on thi Tin hoc",
    referenceCode: `cau = input()
tu_danh_sach = cau.split()
tu_dai_nhat = max(tu_danh_sach, key=len)

print(f"So tu: {len(tu_danh_sach)}")
print(f"Tu dai nhat: {tu_dai_nhat}")`,
    starterCode: `cau = input()

# TODO: Tách câu thành danh sách từ và tìm từ dài nhất
tu_danh_sach = []
tu_dai_nhat = ""

print(f"So tu: {len(tu_danh_sach)}")
print(f"Tu dai nhat: {tu_dai_nhat}")`,
    testCases: [
      {
        id: "tc-str-1",
        label: "Test 1: Câu mẫu chuẩn",
        stdin: "Hoc sinh THPT on thi Tin hoc",
        expectedOutput: "So tu: 7\nTu dai nhat: sinh",
      },
      {
        id: "tc-str-2",
        label: "Test 2: Câu có từ dài nổi bật",
        stdin: "Lap trinh Python rat thu vi",
        expectedOutput: "So tu: 6\nTu dai nhat: Python",
      },
    ],
    hint: "cau.split() tự động tách theo khoảng trắng. Hàm max(danh_sach, key=len) trả về phần tử có độ dài lớn nhất.",
    xpReward: 30,
  },
  {
    id: "code-10-func",
    lessonSlug: "ham-va-kiem-thu-chuong-trinh-python",
    grade: 10,
    language: "python",
    title: "Định nghĩa hàm giải phương trình bậc nhất",
    description:
      "Viết hàm giai_pt_bac_1(a, b) xử lý đầy đủ cả 3 trường hợp nghiệm: vô số nghiệm, vô nghiệm và nghiệm duy nhất.",
    instructions: [
      "Hoàn thiện hàm def giai_pt_bac_1(a, b) trả về chuỗi kết quả.",
      "Nếu a == 0 và b == 0: trả về 'Phương trình vô số nghiệm'.",
      "Nếu a == 0 và b != 0: trả về 'Phương trình vô nghiệm'.",
      "Nếu a != 0: tính x = -b / a và trả về f'Nghiệm x = {x:.2f}'.",
    ],
    defaultStdin: "",
    referenceCode: `def giai_pt_bac_1(a, b):
    if a == 0:
        if b == 0:
            return "Phương trình vô số nghiệm"
        else:
            return "Phương trình vô nghiệm"
    else:
        x = -b / a
        return f"Nghiệm x = {x:.2f}"

print(giai_pt_bac_1(2, -4))
print(giai_pt_bac_1(0, 5))`,
    starterCode: `def giai_pt_bac_1(a, b):
    # TODO: Xử lý 3 trường hợp của ax + b = 0
    return ""

print(giai_pt_bac_1(2, -4))
print(giai_pt_bac_1(0, 5))`,
    testCases: [
      {
        id: "tc-fn-1",
        label: "Test 1: 2x - 4 = 0 -> x = 2.00",
        pythonTestCode: "print('CHECK1:', giai_pt_bac_1(2, -4))",
        expectedOutput: "CHECK1: Nghiệm x = 2.00",
      },
      {
        id: "tc-fn-2",
        label: "Test 2: 0x + 5 = 0 -> Vô nghiệm",
        pythonTestCode: "print('CHECK2:', giai_pt_bac_1(0, 5))",
        expectedOutput: "CHECK2: Phương trình vô nghiệm",
      },
      {
        id: "tc-fn-3",
        label: "Test 3: 0x + 0 = 0 -> Vô số nghiệm",
        pythonTestCode: "print('CHECK3:', giai_pt_bac_1(0, 0))",
        expectedOutput: "CHECK3: Phương trình vô số nghiệm",
      },
    ],
    hint: "Chú ý nhánh a == 0 phải kiểm tra tiếp b == 0 để tránh phép chia cho 0 (ZeroDivisionError).",
    xpReward: 35,
  },
  {
    id: "code-11-sql-ddl",
    lessonSlug: "co-so-du-lieu-quan-he-khoa-chinh",
    grade: 11,
    language: "sql",
    title: "Tạo bảng có Khóa chính & Khóa ngoại trong SQL",
    description:
      "Thực hành DDL tạo bảng MonHoc (Khóa chính) và KetQua (Khóa ngoại tham chiếu HocSinh & MonHoc), chèn dữ liệu và truy vấn.",
    instructions: [
      "CSDL đã có sẵn bảng HocSinh (MaHS, HoTen, DiemTB, MaLop).",
      "Tạo bảng MonHoc(MaMon VARCHAR(10) PRIMARY KEY, TenMon VARCHAR(50) NOT NULL).",
      "Chèn ít nhất 2 môn học vào bảng MonHoc rồi chạy SELECT * FROM MonHoc;",
    ],
    sqlSeed: DEFAULT_SCHOOL_SQL_SEED,
    referenceCode: `CREATE TABLE MonHoc (
    MaMon VARCHAR(10) PRIMARY KEY,
    TenMon VARCHAR(50) NOT NULL
);

INSERT INTO MonHoc (MaMon, TenMon) VALUES
    ('TIN11', 'Tin học 11'),
    ('TOAN11', 'Toán học 11');

SELECT MaMon, TenMon FROM MonHoc ORDER BY MaMon ASC;`,
    starterCode: `-- CSDL đã có sẵn bảng Lop, HocSinh, PhongBan, NhanVien
-- TODO: Tạo bảng MonHoc có Khóa chính MaMon, thêm 2 dòng rồi SELECT ra kết quả
CREATE TABLE MonHoc (
    MaMon VARCHAR(10) PRIMARY KEY,
    TenMon VARCHAR(50) NOT NULL
);

-- Viết tiếp INSERT INTO và SELECT bên dưới:
`,
    testCases: [
      {
        id: "tc-ddl-1",
        label: "Kiểm tra bảng MonHoc có cột MaMon, TenMon và >= 2 bản ghi",
        expectedSql: {
          minRows: 2,
          requiredColumns: ["MaMon", "TenMon"],
        },
      },
    ],
    hint: "Dùng INSERT INTO MonHoc (MaMon, TenMon) VALUES ('TIN11', 'Tin học 11'), ('TOAN11', 'Toán học 11'); rồi SELECT MaMon, TenMon FROM MonHoc;",
    xpReward: 30,
  },
  {
    id: "code-11-sql-join",
    lessonSlug: "ngon-ngu-truy-van-sql-nang-cao",
    grade: 11,
    language: "sql",
    title: "Truy vấn INNER JOIN & Lọc học sinh Giỏi",
    description:
      "Kết hợp bảng HocSinh và bảng Lop để lấy danh sách học sinh có điểm trung bình >= 8.0 sắp xếp giảm dần.",
    instructions: [
      "Bảng HocSinh(MaHS, HoTen, NgaySinh, DiemTB, MaLop) và Lop(MaLop, TenLop, SiSo) đã được nạp sẵn.",
      "Chọn 4 cột: MaHS, HoTen, DiemTB, TenLop.",
      "Dùng INNER JOIN Lop l ON hs.MaLop = l.MaLop, lọc WHERE hs.DiemTB >= 8.0 và ORDER BY hs.DiemTB DESC.",
    ],
    sqlSeed: DEFAULT_SCHOOL_SQL_SEED,
    referenceCode: `SELECT hs.MaHS, hs.HoTen, hs.DiemTB, l.TenLop
FROM HocSinh hs
INNER JOIN Lop l ON hs.MaLop = l.MaLop
WHERE hs.DiemTB >= 8.0
ORDER BY hs.DiemTB DESC;`,
    starterCode: `-- Bảng sẵn có: HocSinh(MaHS, HoTen, DiemTB, MaLop) và Lop(MaLop, TenLop)
-- TODO: Viết câu lệnh SELECT kết nối 2 bảng lọc DiemTB >= 8.0 giảm dần
SELECT hs.MaHS, hs.HoTen, hs.DiemTB, l.TenLop
FROM HocSinh hs
`,
    testCases: [
      {
        id: "tc-join-1",
        label: "Đủ 4 cột MaHS, HoTen, DiemTB, TenLop & đúng 4 học sinh >= 8.0",
        expectedSql: {
          exactRows: 4,
          requiredColumns: ["MaHS", "HoTen", "DiemTB", "TenLop"],
          mustContainValue: "Phạm Thảo Vy",
        },
      },
    ],
    hint: "INNER JOIN Lop l ON hs.MaLop = l.MaLop WHERE hs.DiemTB >= 8.0 ORDER BY hs.DiemTB DESC;",
    xpReward: 35,
  },
  {
    id: "code-11-binary-search",
    lessonSlug: "thuat-toan-tim-kiem-sap-xep-do-phuc-tap",
    grade: 11,
    language: "python",
    title: "Cài đặt thuật toán Tìm kiếm nhị phân O(log n)",
    description:
      "Viết hàm binary_search(a, k) trả về chỉ số của phần tử k trong mảng đã sắp xếp tăng dần a (hoặc -1 nếu không có).",
    instructions: [
      "Khởi tạo left = 0 và right = len(a) - 1.",
      "Trong vòng lặp while left <= right: tính mid = (left + right) // 2.",
      "So sánh a[mid] với k để trả về mid hoặc thu hẹp left / right. Trả về -1 nếu không tìm thấy.",
    ],
    defaultStdin: "",
    referenceCode: `def binary_search(a, k):
    left = 0
    right = len(a) - 1

    while left <= right:
        mid = (left + right) // 2
        if a[mid] == k:
            return mid
        elif a[mid] < k:
            left = mid + 1
        else:
            right = mid - 1

    return -1

mang = [2, 5, 8, 12, 16, 23, 38, 56]
print("Vị trí của 23:", binary_search(mang, 23))
print("Vị trí của 10:", binary_search(mang, 10))`,
    starterCode: `def binary_search(a, k):
    left = 0
    right = len(a) - 1

    # TODO: Viết vòng lặp while tìm kiếm nhị phân
    return -1

mang = [2, 5, 8, 12, 16, 23, 38, 56]
print("Vị trí của 23:", binary_search(mang, 23))
print("Vị trí của 10:", binary_search(mang, 10))`,
    testCases: [
      {
        id: "tc-bs-1",
        label: "Test 1: Tìm phần tử có trong mảng (23 -> index 5)",
        pythonTestCode: "print('BS1:', binary_search([2, 5, 8, 12, 16, 23, 38, 56], 23))",
        expectedOutput: "BS1: 5",
      },
      {
        id: "tc-bs-2",
        label: "Test 2: Tìm phần tử đầu mảng (2 -> index 0)",
        pythonTestCode: "print('BS2:', binary_search([2, 5, 8, 12, 16, 23, 38, 56], 2))",
        expectedOutput: "BS2: 0",
      },
      {
        id: "tc-bs-3",
        label: "Test 3: Phần tử không tồn tại (10 -> -1)",
        pythonTestCode: "print('BS3:', binary_search([2, 5, 8, 12, 16, 23, 38, 56], 10))",
        expectedOutput: "BS3: -1",
      },
    ],
    hint: "Nếu a[mid] < k thì gán left = mid + 1; ngược lại gán right = mid - 1.",
    xpReward: 40,
  },
  {
    id: "code-12-css-box",
    lessonSlug: "thiet-ke-web-html5-css3-box-model",
    grade: 12,
    language: "html",
    title: "Thiết kế thẻ Box Model bằng HTML5 & CSS3",
    description:
      "Tạo một thẻ học tập bằng HTML/CSS áp dụng đầy đủ padding, border, margin và box-sizing: border-box với bản xem trước trực quan.",
    instructions: [
      "Tạo thẻ <div class=\"box-hoc-tap\"> chứa tiêu đề <h3> và đoạn mô tả <p>.",
      "Định nghĩa CSS cho .box-hoc-tap với các thuộc tính: padding, border, margin, border-radius và box-sizing: border-box.",
      "Quan sát khung xem trước bên phải thay đổi ngay khi bạn sửa mã CSS!",
    ],
    referenceCode: `<style>
  .box-hoc-tap {
    width: 320px;
    background: linear-gradient(135deg, #eef2ff, #ecfeff);
    padding: 20px;
    border: 2px solid #4f46e5;
    border-radius: 12px;
    margin: 20px auto;
    box-sizing: border-box;
    color: #0b1224;
  }
  .box-hoc-tap h3 {
    margin: 0 0 8px 0;
    color: #4f46e5;
  }
  .box-hoc-tap p {
    margin: 0;
    font-size: 14px;
    color: #475569;
  }
</style>

<div class="box-hoc-tap">
  <h3>Thẻ học tập Tin học 12</h3>
  <p>Minh họa CSS Box Model: Content, Padding, Border và Margin.</p>
</div>`,
    starterCode: `<style>
  .box-hoc-tap {
    width: 300px;
    background-color: #eef2ff;
    /* TODO: Thêm padding, border, margin, border-radius và box-sizing: border-box */
  }
</style>

<div class="box-hoc-tap">
  <h3>Thẻ học tập Tin học 12</h3>
  <p>Hãy hoàn thiện CSS Box Model cho khung này.</p>
</div>`,
    testCases: [
      {
        id: "tc-css-1",
        label: "Kiểm tra cấu trúc HTML có thẻ div, h3, p",
        expectedHtml: {
          requiredTags: ["div.box-hoc-tap", "h3", "p"],
          requiredCssProps: ["padding", "border", "margin", "box-sizing"],
        },
      },
    ],
    hint: "Thêm padding: 16px; border: 2px solid #4f46e5; border-radius: 12px; margin: 20px auto; box-sizing: border-box;",
    xpReward: 30,
  },
  {
    id: "code-12-html-form",
    grade: 12,
    language: "html",
    title: "Xây dựng Biểu mẫu (Form) đăng ký ôn thi HTML5",
    description:
      "Tạo trang biểu mẫu HTML5 có tiêu đề <h2>, ô nhập họ tên <input>, danh sách chọn lớp <select> và nút gửi <button>.",
    instructions: [
      "Tạo thẻ <form> chứa nhãn <label> và ô nhập văn bản <input type=\"text\">.",
      "Thêm hộp chọn <select> với các <option> (Lớp 10, Lớp 11, Lớp 12).",
      "Thêm nút <button type=\"submit\">Đăng ký ôn thi</button> và trang trí nhẹ bằng CSS.",
    ],
    referenceCode: `<style>
  .form-card {
    max-width: 360px;
    margin: 12px auto;
    padding: 20px;
    border-radius: 12px;
    border: 1px solid #c7d2fe;
    background: #ffffff;
  }
  .form-card h2 { margin-top: 0; color: #4338ca; font-size: 18px; }
  .form-card label { display: block; font-size: 13px; margin: 10px 0 4px; font-weight: 600; }
  .form-card input, .form-card select {
    width: 100%; padding: 8px 10px; border: 1px solid #cbd5e1;
    border-radius: 8px; box-sizing: border-box;
  }
  .form-card button {
    margin-top: 14px; width: 100%; padding: 10px;
    border: none; border-radius: 8px; color: white; font-weight: 600;
    background: linear-gradient(90deg, #4f46e5, #06b6d4); cursor: pointer;
  }
</style>

<form class="form-card" onsubmit="event.preventDefault(); alert('Đã ghi nhận đăng ký!');">
  <h2>Đăng ký ôn thi Tin học</h2>
  <label for="hoten">Họ và tên:</label>
  <input id="hoten" type="text" placeholder="Nguyễn Văn An" required />

  <label for="khoi">Khối lớp:</label>
  <select id="khoi">
    <option value="10">Lớp 10</option>
    <option value="11">Lớp 11</option>
    <option value="12" selected>Lớp 12</option>
  </select>

  <button type="submit">Đăng ký ôn thi</button>
</form>`,
    starterCode: `<form>
  <h2>Đăng ký ôn thi Tin học</h2>
  <!-- TODO: Thêm <label>, <input type="text">, <select> với <option> và <button> -->
</form>`,
    testCases: [
      {
        id: "tc-form-1",
        label: "Kiểm tra Form có đủ input, select, option và button",
        expectedHtml: {
          requiredTags: ["form", "h2", "input", "select", "option", "button"],
        },
      },
    ],
    hint: "Đặt các thẻ <input type=\"text\" />, <select><option>Lớp 12</option></select> và <button type=\"submit\">Đăng ký</button> bên trong cặp thẻ <form>...</form>.",
    xpReward: 30,
  },
  {
    id: "code-12-python-ml",
    lessonSlug: "hoc-may-khoa-hoc-du-lieu-big-data",
    grade: 12,
    language: "python",
    title: "Phân tích tập dữ liệu điểm thi bằng Python",
    description:
      "Tính điểm trung bình, điểm cao nhất và phân loại số bài đạt chuẩn từ danh sách điểm mẫu (tiền xử lý dữ liệu trong Khoa học dữ liệu).",
    instructions: [
      "Cho hàm phan_tich_diem(ds_diem) nhận vào một danh sách số thực.",
      "Tính trung bình cộng (làm tròn 2 chữ số thập phân), giá trị lớn nhất và số lượng điểm >= 8.0.",
      "Trả về tuple (trung_binh, cao_nhat, so_luong_gioi).",
    ],
    defaultStdin: "",
    referenceCode: `def phan_tich_diem(ds_diem):
    trung_binh = round(sum(ds_diem) / len(ds_diem), 2)
    cao_nhat = max(ds_diem)
    so_gioi = sum(1 for d in ds_diem if d >= 8.0)
    return trung_binh, cao_nhat, so_gioi

mau = [7.5, 8.2, 9.0, 6.8, 8.5, 9.5]
tb, mx, gioi = phan_tich_diem(mau)
print(f"Trung bình: {tb}, Cao nhất: {mx}, Số bài >= 8.0: {gioi}")`,
    starterCode: `def phan_tich_diem(ds_diem):
    # TODO: Tính trung_binh (làm tròn 2 số), cao_nhat và so_gioi (>= 8.0)
    return 0, 0, 0

mau = [7.5, 8.2, 9.0, 6.8, 8.5, 9.5]
tb, mx, gioi = phan_tich_diem(mau)
print(f"Trung bình: {tb}, Cao nhất: {mx}, Số bài >= 8.0: {gioi}")`,
    testCases: [
      {
        id: "tc-ml-1",
        label: "Test 1: Dãy [7.5, 8.2, 9.0, 6.8, 8.5, 9.5]",
        pythonTestCode: "print('ML1:', phan_tich_diem([7.5, 8.2, 9.0, 6.8, 8.5, 9.5]))",
        expectedOutput: "ML1: (8.25, 9.5, 4)",
      },
      {
        id: "tc-ml-2",
        label: "Test 2: Dãy [6.0, 7.0, 8.0]",
        pythonTestCode: "print('ML2:', phan_tich_diem([6.0, 7.0, 8.0]))",
        expectedOutput: "ML2: (7.0, 8.0, 1)",
      },
    ],
    hint: "Dùng sum(ds_diem) / len(ds_diem), max(ds_diem) và biểu thức sum(1 for d in ds_diem if d >= 8.0).",
    xpReward: 35,
  },
];

export const SANDBOX_TEMPLATES: Record<CodeLanguage, { label: string; code: string; stdin: string }> = {
  python: {
    label: "Python 3",
    code: `# Phòng thử nghiệm Python tự do — Nhấn "Chạy code" hoặc Ctrl+Enter
ten = input("Nhập tên của bạn: ")
diem = [8.5, 9.0, 7.8, 9.2]

print(f"Xin chào {ten}!")
print(f"Điểm trung bình: {sum(diem) / len(diem):.2f}")`,
    stdin: "Minh Anh",
  },
  sql: {
    label: "SQL (SQLite)",
    code: `-- CSDL trường học đã nạp sẵn: Lop, HocSinh, PhongBan, NhanVien
-- Bạn có thể SELECT, INSERT, UPDATE, JOIN hoặc CREATE TABLE thoải mái!
SELECT hs.MaHS, hs.HoTen, hs.DiemTB, l.TenLop
FROM HocSinh hs
INNER JOIN Lop l ON hs.MaLop = l.MaLop
ORDER BY hs.DiemTB DESC;`,
    stdin: "",
  },
  html: {
    label: "HTML5 & CSS3",
    code: `<style>
  .the-gioi-thieu {
    max-width: 360px;
    margin: 16px auto;
    padding: 20px;
    border-radius: 14px;
    background: linear-gradient(135deg, #4f46e5, #06b6d4);
    color: white;
    box-shadow: 0 12px 24px -8px rgba(79, 70, 229, 0.45);
  }
  .the-gioi-thieu h2 { margin: 0 0 8px; font-size: 18px; }
  .the-gioi-thieu p { margin: 0; opacity: 0.92; font-size: 14px; }
</style>

<div class="the-gioi-thieu">
  <h2>IT MASTER Code Lab</h2>
  <p>Chỉnh sửa HTML và CSS tại đây để xem thay đổi trực tiếp.</p>
</div>`,
    stdin: "",
  },
};

export function getChallengeByLessonSlug(slug: string): CodeChallenge | undefined {
  return CODE_CHALLENGES.find((c) => c.lessonSlug === slug);
}
