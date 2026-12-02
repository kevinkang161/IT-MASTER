import {
  CodeChallenge,
  CodeRunResult,
  SqlTableResult,
  TestCaseResult,
} from "@/types/code-lab";

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    set: (name: string, value: unknown) => void;
  };
}

interface SqlJsDatabase {
  run: (sql: string) => void;
  exec: (sql: string) => { columns: string[]; values: (string | number | null | Uint8Array)[][] }[];
  close: () => void;
}

interface SqlJsStatic {
  Database: new () => SqlJsDatabase;
}

declare global {
  interface Window {
    loadPyodide?: (config?: { indexURL?: string }) => Promise<PyodideInstance>;
    initSqlJs?: (config?: { locateFile?: (file: string) => string }) => Promise<SqlJsStatic>;
    __itmasterPyodidePromise?: Promise<PyodideInstance>;
    __itmasterSqlPromise?: Promise<SqlJsStatic>;
  }
}

const PYODIDE_CDNS = [
  {
    scriptUrl: "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js",
    indexURL: "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/",
  },
  {
    scriptUrl: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js",
    indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/",
  },
];

function loadExternalScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`) as HTMLScriptElement | null;
    if (existing) {
      if (existing.dataset.loaded === "true") {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error(`Không thể tải ${src}`)), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => reject(new Error(`Không thể tải tệp thư viện ${src}`));
    document.head.appendChild(script);
  });
}

/** Lazily load and cache Pyodide WebAssembly Python 3 runtime in the browser. */
export async function getPyodideRuntime(): Promise<PyodideInstance> {
  if (typeof window === "undefined") {
    throw new Error("Trình chạy Python chỉ hoạt động trên trình duyệt.");
  }

  if (window.__itmasterPyodidePromise) {
    return window.__itmasterPyodidePromise;
  }

  window.__itmasterPyodidePromise = (async () => {
    let lastError: unknown = null;
    for (const cdn of PYODIDE_CDNS) {
      try {
        if (!window.loadPyodide) {
          await loadExternalScript(cdn.scriptUrl);
        }
        if (window.loadPyodide) {
          return await window.loadPyodide({ indexURL: cdn.indexURL });
        }
      } catch (err) {
        lastError = err;
      }
    }
    window.__itmasterPyodidePromise = undefined;
    throw lastError instanceof Error
      ? lastError
      : new Error("Không thể khởi tạo trình thông dịch Python.");
  })();

  return window.__itmasterPyodidePromise;
}

/** Lazily load and cache sql.js SQLite WebAssembly engine from local /wasm/. */
export async function getSqlJsRuntime(): Promise<SqlJsStatic> {
  if (typeof window === "undefined") {
    throw new Error("Trình chạy SQL chỉ hoạt động trên trình duyệt.");
  }

  if (window.__itmasterSqlPromise) {
    return window.__itmasterSqlPromise;
  }

  window.__itmasterSqlPromise = (async () => {
    try {
      if (!window.initSqlJs) {
        await loadExternalScript("/wasm/sql-wasm-browser.js");
      }
      if (!window.initSqlJs) {
        throw new Error("Không tìm thấy initSqlJs trong /wasm/sql-wasm-browser.js");
      }
      return await window.initSqlJs({
        locateFile: () => "/wasm/sql-wasm-browser.wasm",
      });
    } catch (err) {
      window.__itmasterSqlPromise = undefined;
      throw err instanceof Error
        ? err
        : new Error("Không thể khởi tạo trình chạy SQL SQLite.");
    }
  })();

  return window.__itmasterSqlPromise;
}

function formatPythonTraceback(rawError: string): string {
  const lines = rawError.split("\n");
  const execIndex = lines.findIndex((line) => line.includes('File "<exec>"'));
  if (execIndex !== -1) {
    return lines.slice(execIndex).join("\n").trim();
  }
  return rawError.trim();
}

/** Execute Python code with custom stdin input() lines and captured stdout/stderr. */
export async function runPythonCode(
  code: string,
  stdin = "",
  options: { echoInput?: boolean; extraTestCode?: string } = {}
): Promise<CodeRunResult> {
  const started = performance.now();
  const echoInput = options.echoInput ?? true;
  const fullCode = options.extraTestCode ? `${code}\n\n${options.extraTestCode}` : code;

  try {
    const pyodide = await getPyodideRuntime();
    const stdinLines = stdin === "" ? [] : stdin.replace(/\r\n/g, "\n").split("\n");

    pyodide.globals.set("__itmaster_code", fullCode);
    pyodide.globals.set("__itmaster_stdin", stdinLines);
    pyodide.globals.set("__itmaster_echo", echoInput);

    const harness = `
import sys, io, builtins, traceback

_out = io.StringIO()
_err = io.StringIO()
_old_out, _old_err = sys.stdout, sys.stderr
_old_input = builtins.input
sys.stdout = _out
sys.stderr = _err

_lines = list(__itmaster_stdin)
_idx = 0
_echo = bool(__itmaster_echo)

def _custom_input(prompt=""):
    global _idx
    if _echo and prompt:
        _out.write(str(prompt))
    if _idx >= len(_lines):
        raise EOFError("Thiếu dữ liệu đầu vào cho input(). Hãy nhập thêm dòng vào ô Dữ liệu đầu vào.")
    val = str(_lines[_idx])
    _idx += 1
    if _echo:
        _out.write(val + "\\n")
    return val

builtins.input = _custom_input
_ok = True

try:
    _ns = {"__name__": "__main__"}
    exec(compile(str(__itmaster_code), "<exec>", "exec"), _ns)
except Exception:
    _ok = False
    _err.write(traceback.format_exc())
finally:
    sys.stdout = _old_out
    sys.stderr = _old_err
    builtins.input = _old_input

(_ok, _out.getvalue(), _err.getvalue())
`;

    const rawResult = (await pyodide.runPythonAsync(harness)) as {
      toJs?: () => [boolean, string, string];
    };
    const [ok, stdout, stderr] =
      rawResult && typeof rawResult.toJs === "function"
        ? rawResult.toJs()
        : [false, "", "Không thể đọc kết quả từ trình thông dịch Python."];

    const durationMs = Math.round(performance.now() - started);

    return {
      success: Boolean(ok),
      stdout: stdout || "",
      stderr: stderr ? formatPythonTraceback(stderr) : undefined,
      durationMs,
    };
  } catch (err) {
    return {
      success: false,
      stdout: "",
      stderr: err instanceof Error ? err.message : "Lỗi chạy Python không xác định.",
      durationMs: Math.round(performance.now() - started),
    };
  }
}

export const DEFAULT_SCHOOL_SQL_SEED = `
CREATE TABLE Lop (
  MaLop VARCHAR(10) PRIMARY KEY,
  TenLop VARCHAR(20) NOT NULL,
  SiSo INT
);

CREATE TABLE HocSinh (
  MaHS INT PRIMARY KEY,
  HoTen VARCHAR(60) NOT NULL,
  NgaySinh VARCHAR(15),
  DiemTB FLOAT,
  MaLop VARCHAR(10),
  FOREIGN KEY (MaLop) REFERENCES Lop(MaLop)
);

CREATE TABLE PhongBan (
  MaPB VARCHAR(10) PRIMARY KEY,
  TenPB VARCHAR(50) NOT NULL
);

CREATE TABLE NhanVien (
  MaNV INT PRIMARY KEY,
  HoTen VARCHAR(50) NOT NULL,
  Luong FLOAT CHECK (Luong > 0),
  MaPB VARCHAR(10),
  FOREIGN KEY (MaPB) REFERENCES PhongBan(MaPB)
);

INSERT INTO Lop VALUES
  ('L10A1', '10A1', 42),
  ('L11A1', '11A1', 40),
  ('L12A1', '12A1', 38);

INSERT INTO HocSinh VALUES
  (101, 'Nguyễn Văn An', '2008-03-15', 8.8, 'L11A1'),
  (102, 'Trần Thị Bình', '2008-07-22', 9.2, 'L11A1'),
  (103, 'Lê Hoàng Cường', '2008-11-04', 7.4, 'L11A1'),
  (104, 'Nguyễn Minh Đức', '2009-01-19', 8.3, 'L10A1'),
  (105, 'Phạm Thảo Vy', '2007-09-08', 9.5, 'L12A1'),
  (106, 'Hoàng Gia Bảo', '2008-05-30', 6.9, 'L10A1');

INSERT INTO PhongBan VALUES
  ('PB01', 'Kỹ thuật phần mềm'),
  ('PB02', 'An ninh mạng'),
  ('PB03', 'Dữ liệu & AI');

INSERT INTO NhanVien VALUES
  (1, 'Đỗ Minh Khoa', 22000000, 'PB01'),
  (2, 'Vũ Ngọc Lan', 25000000, 'PB03'),
  (3, 'Bùi Tuấn Anh', 18500000, 'PB02');
`;

/** Execute SQL against a fresh in-memory SQLite database seeded with sample tables. */
export async function runSqlCode(
  query: string,
  seedSql = DEFAULT_SCHOOL_SQL_SEED
): Promise<CodeRunResult> {
  const started = performance.now();
  const trimmed = query.trim();

  if (!trimmed) {
    return {
      success: false,
      stdout: "",
      stderr: "Vui lòng nhập câu lệnh SQL trước khi chạy.",
      durationMs: 0,
    };
  }

  let db: SqlJsDatabase | null = null;
  try {
    const SQL = await getSqlJsRuntime();
    db = new SQL.Database();
    db.run("PRAGMA foreign_keys = ON;");
    if (seedSql.trim()) {
      db.run(seedSql);
    }

    const rawResults = db.exec(trimmed);
    const sqlTables: SqlTableResult[] = rawResults.map((res) => ({
      columns: res.columns,
      rows: res.values,
    }));

    const totalRows = sqlTables.reduce((sum, t) => sum + t.rows.length, 0);
    const stdout =
      sqlTables.length > 0
        ? `Thực thi thành công ${sqlTables.length} truy vấn — tổng ${totalRows} dòng kết quả.`
        : "Đã thực thi câu lệnh SQL thành công (DDL/DML không trả về bảng dữ liệu).";

    return {
      success: true,
      stdout,
      sqlTables,
      durationMs: Math.round(performance.now() - started),
    };
  } catch (err) {
    return {
      success: false,
      stdout: "",
      stderr: err instanceof Error ? err.message : "Lỗi cú pháp SQL.",
      durationMs: Math.round(performance.now() - started),
    };
  } finally {
    try {
      db?.close();
    } catch {
      // ignore close errors
    }
  }
}

/** Build a complete HTML5 preview document for HTML or CSS-only code. */
export function buildHtmlPreview(code: string, wrapTemplate?: string): string {
  const trimmed = code.trim();
  const looksLikeHtml = /<[a-z][\s\S]*>/i.test(trimmed);

  if (looksLikeHtml) {
    if (/<!doctype|<html/i.test(trimmed)) {
      return trimmed;
    }
    return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 16px; margin: 0; color: #0f172a; background: #ffffff; line-height: 1.5; }
  </style>
</head>
<body>
${trimmed}
</body>
</html>`;
  }

  // CSS-only snippet: inject inside wrapTemplate or a visual demo card
  const bodyHtml =
    wrapTemplate ||
    `<div class="box-hoc-tap">
  <h3 style="margin-top:0;">Khối minh họa Box Model</h3>
  <p style="margin-bottom:0;">Chỉnh sửa thuộc tính CSS để quan sát thay đổi tức thì.</p>
</div>`;

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 16px; margin: 0; color: #0f172a; background: #f8fafc; }
${trimmed}
  </style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

function normalizeText(text: string): string {
  return text.replace(/\r\n/g, "\n").trim();
}

/** Run and grade all test cases for a challenge, returning detailed pass/fail results. */
export async function evaluateCodeChallenge(
  challenge: CodeChallenge,
  userCode: string
): Promise<{ results: TestCaseResult[]; allPassed: boolean; lastRun: CodeRunResult }> {
  const results: TestCaseResult[] = [];
  let lastRun: CodeRunResult = {
    success: true,
    stdout: "",
    durationMs: 0,
  };

  if (challenge.language === "python") {
    for (const tc of challenge.testCases) {
      const run = await runPythonCode(userCode, tc.stdin ?? challenge.defaultStdin ?? "", {
        echoInput: false,
        extraTestCode: tc.pythonTestCode,
      });
      lastRun = run;

      const actual = normalizeText(run.stdout);
      const expected = normalizeText(tc.expectedOutput || "");
      let passed = run.success;

      if (passed && expected) {
        passed = actual === expected || actual.includes(expected);
      }

      results.push({
        id: tc.id,
        label: tc.label,
        passed,
        actualSummary: run.success
          ? actual || "(Không có đầu ra)"
          : `Lỗi: ${run.stderr || "Runtime Error"}`,
        expectedSummary: expected || "Chạy không lỗi & đạt assertion",
      });
    }
  } else if (challenge.language === "sql") {
    for (const tc of challenge.testCases) {
      const run = await runSqlCode(userCode, challenge.sqlSeed || DEFAULT_SCHOOL_SQL_SEED);
      lastRun = run;

      let passed = run.success;
      const tables = run.sqlTables || [];
      const lastTable = tables[tables.length - 1];
      const spec = tc.expectedSql;
      let actualSummary = run.success ? run.stdout : `Lỗi: ${run.stderr}`;
      const expectedParts: string[] = [];

      if (passed && spec) {
        if (!lastTable) {
          passed = false;
          actualSummary = "Chưa có câu lệnh SELECT trả về bảng dữ liệu.";
        } else {
          const colsLower = lastTable.columns.map((c) => c.toLowerCase());
          if (spec.requiredColumns && spec.requiredColumns.length > 0) {
            expectedParts.push(`Cột: ${spec.requiredColumns.join(", ")}`);
            const missing = spec.requiredColumns.filter(
              (col) => !colsLower.includes(col.toLowerCase())
            );
            if (missing.length > 0) {
              passed = false;
            }
          }
          if (typeof spec.exactRows === "number") {
            expectedParts.push(`Đúng ${spec.exactRows} dòng`);
            if (lastTable.rows.length !== spec.exactRows) passed = false;
          }
          if (typeof spec.minRows === "number") {
            expectedParts.push(`Ít nhất ${spec.minRows} dòng`);
            if (lastTable.rows.length < spec.minRows) passed = false;
          }
          if (spec.mustContainValue) {
            expectedParts.push(`Chứa "${spec.mustContainValue}"`);
            const flat = lastTable.rows
              .flat()
              .map((v) => String(v ?? ""))
              .join(" | ");
            if (!flat.toLowerCase().includes(spec.mustContainValue.toLowerCase())) {
              passed = false;
            }
          }
          actualSummary = `Trả về ${lastTable.rows.length} dòng (${lastTable.columns.join(", ")})`;
        }
      }

      results.push({
        id: tc.id,
        label: tc.label,
        passed,
        actualSummary,
        expectedSummary: expectedParts.join(" · ") || "Truy vấn SQL hợp lệ",
      });
    }
  } else {
    const htmlDoc = buildHtmlPreview(userCode, challenge.htmlWrapTemplate);
    lastRun = {
      success: true,
      stdout: "Đã cập nhật bản xem trước HTML/CSS.",
      htmlPreview: htmlDoc,
      durationMs: 2,
    };

    const parsed = new DOMParser().parseFromString(htmlDoc, "text/html");
    const compactCode = userCode.replace(/\s+/g, " ").toLowerCase();
    const bodyText = (parsed.body?.textContent || "").toLowerCase();

    for (const tc of challenge.testCases) {
      const spec = tc.expectedHtml;
      let passed = true;
      const missing: string[] = [];
      const expectedParts: string[] = [];

      if (spec?.requiredTags) {
        expectedParts.push(`Thẻ: ${spec.requiredTags.join(", ")}`);
        for (const tag of spec.requiredTags) {
          if (parsed.querySelectorAll(tag).length === 0) {
            passed = false;
            missing.push(`thiếu <${tag}>`);
          }
        }
      }
      if (spec?.requiredCssProps) {
        expectedParts.push(`CSS: ${spec.requiredCssProps.join(", ")}`);
        for (const prop of spec.requiredCssProps) {
          if (!compactCode.includes(prop.toLowerCase())) {
            passed = false;
            missing.push(`thiếu thuộc tính ${prop}`);
          }
        }
      }
      if (spec?.mustContainText) {
        expectedParts.push(`Nội dung: ${spec.mustContainText.join(", ")}`);
        for (const text of spec.mustContainText) {
          if (!bodyText.includes(text.toLowerCase())) {
            passed = false;
            missing.push(`thiếu "${text}"`);
          }
        }
      }

      results.push({
        id: tc.id,
        label: tc.label,
        passed,
        actualSummary: passed ? "Đạt yêu cầu hiển thị" : `Chưa đạt: ${missing.join(", ")}`,
        expectedSummary: expectedParts.join(" · ") || "HTML/CSS hợp lệ",
      });
    }
  }

  return {
    results,
    allPassed: results.length > 0 && results.every((r) => r.passed),
    lastRun,
  };
}
