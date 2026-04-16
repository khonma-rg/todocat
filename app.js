const markdownInput = document.getElementById("markdownInput");
const codeList = document.getElementById("codeList");
const countLabel = document.getElementById("countLabel");
const statusLabel = document.getElementById("statusLabel");
const clearButton = document.getElementById("clearButton");
const fileInput = document.getElementById("fileInput");
const dropzone = document.getElementById("dropzone");

const copiedState = new Set();

const sampleMarkdown = `# 作業メモ

下のようなメモをコードブロックとして抜き出したいときの例です。

\`\`\`
クリーニング出す
電球を買う
週末のキャンプ予約
\`\`\`
`;

markdownInput.value = sampleMarkdown;

function resetCopiedState() {
  copiedState.clear();
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function extractCodeBlocks(markdown) {
  const regex = /```([^\n`]*)\n([\s\S]*?)```/g;
  const blocks = [];
  let match;

  while ((match = regex.exec(markdown)) !== null) {
    blocks.push({
      language: match[1].trim() || "plain",
      code: match[2].replace(/\n$/, "")
    });
  }

  return blocks;
}

async function copyCode(index, code) {
  try {
    await navigator.clipboard.writeText(code);
    copiedState.add(index);
    renderBlocks();
    statusLabel.textContent = `Block ${index + 1} をコピーしました`;
  } catch (error) {
    statusLabel.textContent = "コピーに失敗しました";
    console.error(error);
  }
}

function resetCopiedBlock(index) {
  copiedState.delete(index);
  renderBlocks();
  statusLabel.textContent = `Block ${index + 1} を戻しました`;
}

function setMarkdownContent(content, statusMessage) {
  markdownInput.value = content;
  resetCopiedState();
  renderBlocks();
  statusLabel.textContent = statusMessage;
}

async function readMarkdownFile(file) {
  if (!file) {
    return;
  }

  const fileName = file.name.toLowerCase();
  const isMarkdown = fileName.endsWith(".md") || fileName.endsWith(".markdown") || file.type.startsWith("text/");

  if (!isMarkdown) {
    statusLabel.textContent = "mdファイルを選択してください";
    return;
  }

  try {
    const text = await file.text();
    setMarkdownContent(text, `${file.name} を読み込みました`);
  } catch (error) {
    statusLabel.textContent = "ファイルの読み込みに失敗しました";
    console.error(error);
  }
}

function renderBlocks() {
  const blocks = extractCodeBlocks(markdownInput.value);
  countLabel.textContent = String(blocks.length);

  if (!markdownInput.value.trim()) {
    statusLabel.textContent = "入力待ち";
  } else {
    statusLabel.textContent = blocks.length > 0 ? "抽出完了" : "コードブロックなし";
  }

  if (blocks.length === 0) {
    codeList.innerHTML = '<div class="empty">コードブロックが見つかりません。 fenced code block を含む Markdown を貼ってください。</div>';
    return;
  }

  codeList.innerHTML = blocks.map((block, index) => {
    const copied = copiedState.has(index);
    const buttonLabel = copied ? "戻す" : "Copy";

    return `
      <article class="code-card ${copied ? "copied" : ""}">
        <div class="card-top">
          <div class="code-label">#${index + 1} ${escapeHtml(block.language)}</div>
          <button class="copy-btn ${copied ? "copied" : ""}" data-index="${index}">${buttonLabel}</button>
        </div>
        <pre><code>${escapeHtml(block.code)}</code></pre>
      </article>
    `;
  }).join("");

  const buttons = codeList.querySelectorAll(".copy-btn");
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.index);
      if (copiedState.has(index)) {
        resetCopiedBlock(index);
        return;
      }

      const block = blocks[index];
      copyCode(index, block.code);
    });
  });
}

markdownInput.addEventListener("input", () => {
  const currentCount = extractCodeBlocks(markdownInput.value).length;
  [...copiedState].forEach((index) => {
    if (index >= currentCount) {
      copiedState.delete(index);
    }
  });
  renderBlocks();
});

clearButton.addEventListener("click", () => {
  setMarkdownContent(sampleMarkdown, "サンプルに戻しました");
  fileInput.value = "";
});

fileInput.addEventListener("change", async () => {
  const [file] = fileInput.files;
  await readMarkdownFile(file);
});

dropzone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropzone.classList.add("active");
  statusLabel.textContent = "ここにドロップしてください";
});

dropzone.addEventListener("dragleave", () => {
  dropzone.classList.remove("active");
  renderBlocks();
});

dropzone.addEventListener("drop", async (event) => {
  event.preventDefault();
  dropzone.classList.remove("active");
  const [file] = event.dataTransfer.files;
  await readMarkdownFile(file);
});

renderBlocks();
