// Keep the private table's existing text column readable by older clients.
// The editable name is single-line. A bilingual title has a labelled second
// line, which is shown in details but omitted from thumbnails and exports.
export function formatProductTitle(name: string, originalName?: string) {
  if (!name || !originalName || name === originalName || /[\r\n]/.test(name + originalName)) return name;
  return name + "\n원문 · " + originalName;
}

export function readProductTitle(title: string) {
  const pair = /^([^\r\n]+)\n원문 · ([^\r\n]+)$/u.exec(title);
  return pair ? { name: pair[1], originalName: pair[2] } : { name: title };
}
