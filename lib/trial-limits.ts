// Representative trial lessons unlocked across all 3 grades (10, 11, 12):
// 2 lessons per grade (1 foundational theory + 1 hands-on coding/SQL/web practice lesson)
export const DEMO_ALLOWED_LESSON_SLUGS = [
  // Khối 10: Lý thuyết nền tảng & Python căn bản
  "thong-tin-du-lieu-thiet-bi-thong-minh",
  "lap-trinh-python-can-ban",
  // Khối 11: CSDL quan hệ & Truy vấn SQL
  "co-so-du-lieu-quan-he-khoa-chinh",
  "ngon-ngu-truy-van-sql-nang-cao",
  // Khối 12: Trí tuệ nhân tạo AI & Thiết kế Web HTML5/CSS3
  "tri-tue-nhan-tao-ai-dac-trung-phan-loai",
  "thiet-ke-web-html5-css3-box-model",
];

export const DEMO_MAX_TRIAL_LESSONS = DEMO_ALLOWED_LESSON_SLUGS.length;

/**
 * Checks if a lesson is unlocked for a given user.
 * - Real registered users have 100% full unlocked access to all lessons.
 * - Demo/sample student accounts unlock 2 representative lessons per grade (10, 11, 12).
 */
export function isLessonUnlockedForUser(lessonSlug: string, isDemo: boolean): boolean {
  if (!isDemo) return true;
  return DEMO_ALLOWED_LESSON_SLUGS.includes(lessonSlug);
}

/**
 * Checks if an exam is unlocked for a given user.
 * - Real registered students can take all exams and practice tests.
 * - Demo accounts can take the first trial exam (Đề số 01).
 */
export function isExamUnlockedForUser(examSlug: string, isDemo: boolean): boolean {
  if (!isDemo) return true;
  return examSlug === "de-thi-thu-tot-nghiep-thpt-tin-hoc-so-01";
}
