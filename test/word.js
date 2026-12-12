// Word documents made for the tests (test/docx.test.js, test/try.test.js, test/given.test.js): a zip as a
// program writes one, holding the least a Word document needs.
import { deflateRawSync } from 'node:zlib';

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"';
export const RELS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
export const TYPES = (type = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml', part = '/word/document.xml') =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="${part}" ContentType="${type}"/></Types>`;
export const doc = (body) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${body}</w:body></w:document>`;
export const para = (words) => `<w:p><w:r><w:t xml:space="preserve">${words}</w:t></w:r></w:p>`;

/**
 * A zip of `files` ({ name: text or bytes }), as a program writes one: each deflated, or
 * stored with `stored`; with `later`, each file's sizes are left out of its own header and
 * given after it, as programs that write as they go do; `flags` are set on every file.
 */
export function zipOf(files, { stored = false, later = false, flags = 0 } = {}) {
  const parts = [], central = [];
  let at = 0;
  for (const [name, content] of Object.entries(files)) {
    const raw = Buffer.from(content), packed = stored ? raw : deflateRawSync(raw), named = Buffer.from(name);
    const sizes = (head, from) => { head.writeUInt32LE(packed.length, from); head.writeUInt32LE(raw.length, from + 4); };
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags | (later ? 8 : 0), 6);
    local.writeUInt16LE(stored ? 0 : 8, 8);
    if (!later) sizes(local, 18);
    local.writeUInt16LE(named.length, 26);
    const after = later ? Buffer.alloc(16) : Buffer.alloc(0);
    if (later) { after.writeUInt32LE(0x08074b50, 0); sizes(after, 8); }
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(flags | (later ? 8 : 0), 8);
    entry.writeUInt16LE(stored ? 0 : 8, 10);
    sizes(entry, 20);
    entry.writeUInt16LE(named.length, 28);
    entry.writeUInt32LE(at, 42);
    parts.push(local, named, packed, after);
    central.push(entry, named);
    at += local.length + named.length + packed.length + after.length;
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, directory, end]);
}

export const docx = (body, more = {}, how = {}, type = undefined) => zipOf({ '[Content_Types].xml': TYPES(type), '_rels/.rels': RELS, 'word/document.xml': doc(body), ...more }, how);
