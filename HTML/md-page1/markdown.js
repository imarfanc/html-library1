// md-page1's Markdown reader: text in, HTML out, with no library. It covers headings, lists in lists,
// task lists, tables, quotes, code, links, pictures, bold, italic, strikethrough and rules. HTML inside
// the Markdown is shown as text and never run, so opening a stranger's file is safe.
'use strict';

/** toHtml(text, folder) gives { html, headings: [{ id, level, text }] }. `folder` is where its pictures are. */
function toHtml(source, folder = '') {
  const headings = [];
  const ids = new Map();
  const stash = []; // finished HTML, kept away from the rules that come after it
  const put = (html) => `\uE000${stash.push(html) - 1}\uE001`;
  const escape = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

  /** Web, mail, in-page and relative addresses; anything else, like javascript:, becomes '#'. */
  function address(raw) {
    const url = raw.replace(/[\u0000-\u0020]/g, '');
    if (/^(https?:\/\/|mailto:|#)/i.test(url)) return url;
    if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//')) return '#';
    return url.startsWith('/') ? url : folder + url;
  }

  function inline(text) {
    const URL = '<?((?:[^\\s()<>]|\\([^\\s()]*\\))+)>?(?:\\s+"([^"]*)")?\\s*';
    const title = (t) => (t ? ` title="${escape(t)}"` : '');
    const anchor = (url, t) =>
      `<a href="${escape(address(url))}"${title(t)}${/^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : ''}>`;
    const out = text
      .replace(/(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g, (_, _ticks, code) => put(`<code>${escape(code.trim())}</code>`))
      .replace(/\\([!-/:-@[-`{-~])/g, (_, c) => put(escape(c)))
      .replace(new RegExp(`!\\[([^\\]]*)\\]\\(\\s*${URL}\\)`, 'g'), (_, alt, url, t) =>
        put(`<img src="${escape(address(url))}" alt="${escape(alt)}"${title(t)}>`),
      )
      .replace(
        new RegExp(`\\[([^\\]]+)\\]\\(\\s*${URL}\\)`, 'g'),
        (_, label, url, t) => put(anchor(url, t)) + label + put('</a>'),
      )
      .replace(/<(https?:\/\/[^\s<>]+)>/g, (_, url) => put(`${anchor(url)}${escape(url)}</a>`))
      .replace(
        /(^|[\s(])(https?:\/\/(?:\([^\s<>()\uE000]*\)|[^\s<>()\uE000])*(?:\([^\s<>()\uE000]*\)|[^\s<>()\uE000.,;:!?'"]))/g,
        (_, before, url) => before + put(`${anchor(url)}${escape(url)}</a>`),
      );
    return escape(out)
      .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*(?!\*)/g, '<strong>$1</strong>')
      .replace(/(^|[^\p{L}\p{N}_])__(?=\S)([\s\S]*?\S)__(?![\p{L}\p{N}_])/gu, '$1<strong>$2</strong>')
      .replace(/\*(?=[^\s*])([\s\S]*?[^\s*])\*(?!\*)/g, '<em>$1</em>')
      .replace(/(^|[^\p{L}\p{N}_])_(?=\S)([^_]*?\S)_(?![\p{L}\p{N}_])/gu, '$1<em>$2</em>')
      .replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>')
      .replace(/(?: {2,}|\\)\n/g, '<br>\n');
  }
  const unstash = (html) => {
    // Something stashed may hold something stashed earlier, like a picture inside a link.
    while (/\uE000\d+\uE001/.test(html)) html = html.replace(/\uE000(\d+)\uE001/g, (_, n) => stash[n]);
    return html;
  };
  const plain = (html) =>
    unstash(html)
      .replace(/<[^>]*>/g, '')
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n));

  const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)[^`]*$/;
  const HEADING = /^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
  const RULE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
  const QUOTE = /^ {0,3}> ?/;
  const ITEM = /^( *)([-*+]|\d{1,9}[.)])( +|$)(.*)$/;
  const DIVIDER = /^ *\|? *:?-+:? *(\| *:?-+:? *)*\|? *$/;
  const starts = (line) =>
    FENCE.test(line) ||
    HEADING.test(line) ||
    RULE.test(line) ||
    QUOTE.test(line) ||
    /^ {0,3}([-*+]|1[.)]) +\S/.test(line);
  const indent = (line) => /^ */.exec(line)[0].length;

  /** The cells of one table row. A pipe written \| or inside `code` doesn't split. */
  function cells(line) {
    const row = line
      .trim()
      .replace(/^\|/, '')
      .replace(/(?<!\\)\|$/, '');
    return (row.match(/(?:\\\||`[^`]*`|[^|])+|(?<=\|)(?=\|)|^(?=\|)/g) ?? []).map((c) =>
      c.replaceAll('\\|', '|').trim(),
    );
  }

  function list(lines, from) {
    const first = ITEM.exec(lines[from]);
    const edge = first[1].length;
    const ordered = /\d/.test(first[2]);
    const items = [];
    let loose = false;
    let i = from;
    while (i < lines.length) {
      const m = ITEM.exec(lines[i]);
      if (!m || m[1].length > edge + 1 || m[1].length < edge || /\d/.test(m[2]) !== ordered || RULE.test(lines[i]))
        break;
      const inner = m[1].length + m[2].length + Math.min(Math.max(m[3].length, 1), 4);
      const body = [m[4]];
      i++;
      while (i < lines.length) {
        const line = lines[i];
        if (!line.trim()) {
          // A blank line stays in the list only if what follows does.
          let next = i;
          while (next < lines.length && !lines[next].trim()) next++;
          if (next === lines.length) break;
          const more = ITEM.exec(lines[next]);
          if (indent(lines[next]) >= inner) {
            body.push('');
            i = next;
            loose = true;
            continue;
          }
          if (more && more[1].length === edge && /\d/.test(more[2]) === ordered) {
            loose = true;
            i = next;
          }
          break;
        }
        // Two spaces are enough to nest, whatever the width of the marker.
        if (indent(line) >= Math.min(inner, edge + 2)) body.push(line.slice(Math.min(indent(line), inner)));
        else if (ITEM.test(line) || starts(line)) break;
        else body.push(line.trim());
        i++;
      }
      items.push(body);
    }
    const tag = ordered ? 'ol' : 'ul';
    const start = ordered && parseInt(first[2], 10) !== 1 ? ` start="${parseInt(first[2], 10)}"` : '';
    const html = items
      .map((body) => {
        const task = /^\[([ xX])\]\s+/.exec(body[0]);
        if (task) body[0] = body[0].slice(task[0].length);
        const box = task
          ? `<input type="checkbox" aria-label="Done" disabled${task[1] === ' ' ? '' : ' checked'}>`
          : '';
        return `<li${task ? ' class="task"' : ''}>${box}${blocks(body, !loose)}</li>`;
      })
      .join('\n');
    return [`<${tag}${start}>\n${html}\n</${tag}>`, i];
  }

  function blocks(lines, tight = false) {
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      let m;
      if (!line.trim()) i++;
      else if ((m = FENCE.exec(line))) {
        const [, marks] = m;
        const pad = indent(line);
        const code = [];
        for (i++; i < lines.length; i++) {
          const end = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(lines[i]);
          if (end && end[1][0] === marks[0] && end[1].length >= marks.length) break;
          code.push(lines[i].slice(Math.min(pad, indent(lines[i]))));
        }
        i++;
        out.push(put(`<pre tabindex="0"><code>${escape(code.join('\n'))}</code></pre>`));
      } else if ((m = HEADING.exec(line))) {
        const level = m[1].length;
        const html = inline(m[2]);
        const text = plain(html);
        const slug =
          text
            .toLowerCase()
            .replace(/[^\p{L}\p{N}\s-]/gu, '')
            .trim()
            .replace(/\s+/g, '-') || 'section';
        const seen = ids.get(slug) ?? 0;
        ids.set(slug, seen + 1);
        const id = seen ? `${slug}-${seen}` : slug;
        headings.push({ id, level, text });
        out.push(`<h${level} id="${escape(id)}">${html}</h${level}>`);
        i++;
      } else if (RULE.test(line)) {
        out.push('<hr>');
        i++;
      } else if (QUOTE.test(line)) {
        const body = [];
        while (i < lines.length && lines[i].trim() && (QUOTE.test(lines[i]) || !starts(lines[i])))
          body.push(lines[i++].replace(QUOTE, ''));
        out.push(`<blockquote>${blocks(body)}</blockquote>`);
      } else if (ITEM.test(line)) {
        const [html, next] = list(lines, i);
        out.push(html);
        i = next;
      } else if (line.includes('|') && DIVIDER.test(lines[i + 1] ?? '') && lines[i + 1].includes('-')) {
        const head = cells(line);
        const sides = cells(lines[i + 1]).map((c) => (/^:.*:$/.test(c) ? 'center' : c.endsWith(':') ? 'right' : ''));
        const row = (list, tag) =>
          `<tr>${head.map((_, k) => `<${tag}${sides[k] ? ` class="${sides[k]}"` : ''}>${inline(list[k] ?? '')}</${tag}>`).join('')}</tr>`;
        const body = [];
        for (i += 2; i < lines.length && lines[i].includes('|'); i++) body.push(row(cells(lines[i]), 'td'));
        out.push(
          `<div class="table"><table><thead>${row(head, 'th')}</thead><tbody>${body.join('\n')}</tbody></table></div>`,
        );
      } else {
        const words = [line.trimStart()];
        for (i++; i < lines.length && lines[i].trim() && !starts(lines[i]); i++) words.push(lines[i].trimStart());
        const html = inline(words.join('\n').trimEnd());
        out.push(tight ? html : `<p>${html}</p>`);
      }
    }
    return out.join('\n');
  }

  const clean = source
    .replace(/^\uFEFF/, '')
    .replace(/[\uE000\uE001]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, '    ');
  return { html: unstash(blocks(clean.split('\n'))), headings };
}
