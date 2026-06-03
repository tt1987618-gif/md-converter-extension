const btn = document.getElementById('convertBtn');
const status = document.getElementById('status');
const preview = document.getElementById('preview');

btn.addEventListener('click', async () => {
  status.className = '';
  status.textContent = '変換中...';
  preview.style.display = 'none';

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  // content.js を確実に注入してからメッセージ送信
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js']
    });
  } catch (_) {
    // 既に注入済みの場合は無視
  }

  chrome.tabs.sendMessage(tab.id, { action: 'convert' }, (response) => {
    if (chrome.runtime.lastError || !response) {
      status.className = 'error';
      status.textContent = 'エラー: ページを再読み込みして試してください';
      return;
    }

    const { markdown, isSelection } = response;

    navigator.clipboard.writeText(markdown).then(() => {
      const chars = markdown.length.toLocaleString();
      status.textContent = isSelection
        ? `✅ 選択範囲を変換・コピーしました（${chars}文字）`
        : `✅ ページ全体を変換・コピーしました（${chars}文字）`;

      // プレビュー表示（先頭300文字）
      preview.textContent = markdown.slice(0, 300) + (markdown.length > 300 ? '\n...' : '');
      preview.style.display = 'block';
    }).catch(() => {
      status.className = 'error';
      status.textContent = 'クリップボードへのコピーに失敗しました';
    });
  });
});
