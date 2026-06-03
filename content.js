// HTMLをMarkdownに変換するユーティリティ
function htmlToMarkdown(element) {
  return convertNode(element).trim();
}

function convertNode(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent.replace(/\n+/g, ' ');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const tag = node.tagName.toLowerCase();
  const children = () => Array.from(node.childNodes).map(convertNode).join('');

  // スキップするタグ
  const skip = ['script', 'style', 'noscript', 'nav', 'footer', 'header', 'aside', 'button', 'form'];
  if (skip.includes(tag)) return '';

  switch (tag) {
    case 'h1': return `\n# ${children().trim()}\n`;
    case 'h2': return `\n## ${children().trim()}\n`;
    case 'h3': return `\n### ${children().trim()}\n`;
    case 'h4': return `\n#### ${children().trim()}\n`;
    case 'h5': return `\n##### ${children().trim()}\n`;
    case 'h6': return `\n###### ${children().trim()}\n`;
    case 'p':  return `\n${children().trim()}\n`;
    case 'br': return '  \n';
    case 'hr': return '\n---\n';
    case 'strong':
    case 'b':  return `**${children().trim()}**`;
    case 'em':
    case 'i':  return `*${children().trim()}*`;
    case 's':
    case 'del': return `~~${children().trim()}~~`;
    case 'code': {
      const parent = node.parentElement?.tagName.toLowerCase();
      if (parent === 'pre') return node.textContent;
      return `\`${node.textContent}\``;
    }
    case 'pre': return `\n\`\`\`\n${node.textContent.trim()}\n\`\`\`\n`;
    case 'blockquote': return `\n${children().trim().split('\n').map(l => `> ${l}`).join('\n')}\n`;
    case 'a': {
      const href = node.getAttribute('href') || '';
      const text = children().trim();
      if (!text) return '';
      if (!href || href.startsWith('javascript')) return text;
      return `[${text}](${href})`;
    }
    case 'img': {
      const src = node.getAttribute('src') || '';
      const alt = node.getAttribute('alt') || '';
      return src ? `![${alt}](${src})` : '';
    }
    case 'ul': {
      return '\n' + Array.from(node.children).map(li => `- ${convertNode(li).trim()}`).join('\n') + '\n';
    }
    case 'ol': {
      return '\n' + Array.from(node.children).map((li, i) => `${i + 1}. ${convertNode(li).trim()}`).join('\n') + '\n';
    }
    case 'li': return children().trim();
    case 'table': return convertTable(node);
    case 'tr':
    case 'thead':
    case 'tbody':
    case 'tfoot': return children();
    default: return children();
  }
}

function convertTable(table) {
  const rows = Array.from(table.querySelectorAll('tr'));
  if (!rows.length) return '';
  const toRow = (tr) => '| ' + Array.from(tr.querySelectorAll('th,td')).map(c => c.textContent.trim().replace(/\|/g, '\\|')).join(' | ') + ' |';
  const header = toRow(rows[0]);
  const sep = '| ' + Array.from(rows[0].querySelectorAll('th,td')).map(() => '---').join(' | ') + ' |';
  const body = rows.slice(1).map(toRow).join('\n');
  return `\n${header}\n${sep}\n${body}\n`;
}

// 選択範囲を取得
function getSelectedHTML() {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  const div = document.createElement('div');
  div.appendChild(range.cloneContents());
  return div;
}

// ページ本文を取得（article > main > body の優先順）
function getPageBody() {
  return document.querySelector('article') ||
         document.querySelector('main') ||
         document.querySelector('.entry-content') ||
         document.querySelector('.post-content') ||
         document.querySelector('.article-body') ||
         document.body;
}

// 多重登録防止
if (!window.__mdConverterLoaded) {
  window.__mdConverterLoaded = true;

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action !== 'convert') return false;

    const selected = getSelectedHTML();
    const source = selected || getPageBody();
    const title = document.title || '';
    const url = location.href;

    let md = '';
    if (!selected) {
      md += `# ${title}\n\n> 元URL: ${url}\n\n`;
    }
    md += htmlToMarkdown(source);

    md = md.replace(/\n{3,}/g, '\n\n').trim();

    sendResponse({ markdown: md, isSelection: !!selected });
    return false;
  });
}
