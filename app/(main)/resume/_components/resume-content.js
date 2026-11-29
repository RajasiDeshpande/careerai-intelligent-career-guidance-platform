export const resumeSections = [
  { key: "summary", heading: "Professional Summary" },
  { key: "skills", heading: "Skills" },
  { key: "experience", heading: "Work Experience", entryType: "Experience" },
  { key: "education", heading: "Education", entryType: "Education" },
  { key: "projects", heading: "Projects", entryType: "Project" },
];

function sectionRanges(markdown) {
  const headings = [];
  let fence;
  for (const line of markdown.matchAll(/^(.*)$/gm)) {
    const marker = line[1].match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) {
        fence = undefined;
      }
    }
    if (!fence) {
      const heading = line[1].match(/^ {0,3}(#{1,2})[ \t]+(.+?)\s*$/);
      if (heading) headings.push({
        heading: heading[1] === "##" ? heading[2].replace(/[ \t]+#+$/, "") : null,
        start: line.index,
        body: line.index + line[0].length,
      });
    }
  }
  return headings.map((section, index) => ({
    ...section,
    end: headings[index + 1]?.start ?? markdown.length,
  }));
}

export function readSection(markdown, heading) {
  const range = sectionRanges(markdown).find((section) => section.heading === heading);
  return range ? markdown.slice(range.body, range.end).trim() : "";
}

export function writeSection(markdown, heading, body) {
  const ranges = sectionRanges(markdown);
  const range = ranges.find((section) => section.heading === heading);
  const next = ranges.find((section) =>
    resumeSections.findIndex((item) => item.heading === section.heading) >
    resumeSections.findIndex((item) => item.heading === heading)
  );
  const start = range?.start ?? next?.start ?? markdown.length;
  const before = markdown.slice(0, start);
  const after = markdown.slice(range?.end ?? start);
  const section = body.trim() ? `## ${heading}\n\n${body.trim()}` : "";
  if (!section) return before + after;
  const gap = !before || /\r?\n\r?\n$/.test(before) ? "" : before.endsWith("\n") ? "\n" : "\n\n";
  return before + gap + section + (after ? "\n\n" + after : "");
}

export function readEntries(body) {
  if (!body.trim()) return [];
  const entries = [];
  const displayMonth = /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (?!0000)\d{4}$/;
  const blocks = body.split(/(?=^### )/m);
  for (const block of blocks) {
    const entry = block.trim().match(/^### (.+) @ (.+)\r?\n([^\r\n]+) - ([^\r\n]+)\r?\n(?:\r?\n)?([\s\S]+)$/);
    if (!entry) return null;
    const [, title, organization, startDate, endDate, description] = entry;
    const current = endDate === "Present";
    if (!displayMonth.test(startDate) || (!current && !displayMonth.test(endDate))) return null;
    entries.push({ title, organization, startDate, endDate: current ? "" : endDate, current, description });
  }
  return entries;
}

const contactPattern = /^## <div align="center">([^\r\n]*?)<\/div>[ \t]*\r?\n\s*<div align="center">\s*([^\r\n]+)\s*<\/div>/;
const contactFields = [
  ["email", "📧 "],
  ["mobile", "📱 "],
  ["linkedin", "💼 [LinkedIn]("],
  ["twitter", "🐦 [Twitter]("],
];

export function readContact(markdown) {
  const match = markdown.match(contactPattern);
  if (!match) return { name: "", values: {}, length: 0 };
  const [, name, line] = match;
  const values = {};
  for (const part of line.split(" | ")) {
    const field = contactFields.find(([, prefix]) => part.startsWith(prefix));
    if (!field) return { name: "", values: {}, length: 0 };
    const [key, prefix] = field;
    values[key] = part.slice(prefix.length, prefix.endsWith("(") ? -1 : undefined);
  }
  return { name, values, length: match[0].length };
}

export function writeContact(markdown, name, values) {
  const { length } = readContact(markdown);
  const parts = contactFields.flatMap(([key, prefix]) =>
    values[key] ? [prefix + values[key] + (prefix.endsWith("(") ? ")" : "")] : []
  );
  const rest = markdown.slice(length);
  if (!parts.length) return length ? rest.replace(/^(?:\r?\n)+/, "") : markdown;
  const contact = `## <div align="center">${name}</div>\n\n<div align="center">\n\n${parts.join(" | ")}\n\n</div>`;
  return contact + (rest && !rest.startsWith("\n") ? "\n\n" : "") + rest;
}

export function resumePreviewMarkdown(markdown) {
  return markdown.replace(contactPattern, (_, name, contact) =>
    `# ${name || "Contact Information"}\n\n${contact.replace(/📧 |📱 |💼 |🐦 /gu, "")}`
  );
}
