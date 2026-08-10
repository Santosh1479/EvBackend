/* ========= codeFormatter.js ========= */

export function formatCode(code, language) {
  if (!code || !language) return code;

  switch (language.toLowerCase()) {
    case "python":
      return formatPython(code);

    case "java":
    case "cpp":
    case "c++":
    case "javascript":
    case "js":
      return formatBraceLang(code);

    default:
      return code.trim();
  }
}

/* ---------- PYTHON FORMATTER ---------- */

function formatPython(code) {
  const lines = code
    .replace(/\t/g, "    ")
    .split("\n");

  let indent = 0;
  const formatted = [];

  for (let line of lines) {
    line = line.trim();
    if (!line) continue;

    if (
      line.startsWith("return") ||
      line.startsWith("break") ||
      line.startsWith("continue") ||
      line.startsWith("pass")
    ) {
      indent = Math.max(indent - 1, 0);
    }

    formatted.push("    ".repeat(indent) + line);

    if (line.endsWith(":")) indent++;
  }

  return formatted.join("\n");
}

/* ---------- JAVA / C++ / JS FORMATTER ---------- */

function formatBraceLang(code) {
  const lines = code
    .replace(/\t/g, "  ")
    .replace(/\s+/g, " ")
    .replace(/\s*{\s*/g, " {\n")
    .replace(/\s*}\s*/g, "\n}\n")
    .replace(/\s*;\s*/g, ";\n")
    .split("\n");

  let indent = 0;
  const formatted = [];

  for (let line of lines) {
    line = line.trim();
    if (!line) continue;

    if (line.startsWith("}")) indent--;

    formatted.push("  ".repeat(Math.max(indent, 0)) + line);

    if (line.endsWith("{")) indent++;
  }

  return formatted.join("\n");
}


/* ========= Explanation Formatter ========= */

export function formatExplanation(text) {
  if (!text) return "";

  return text
    .replace(/\s+/g, " ")
    .split(".")
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .map(line => line + ".")
    .join("\n");
}
