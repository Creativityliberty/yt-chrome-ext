/* ═══════════════════════════════════════════════════
   YT Content Genius — Markdown to HTML Converter
   Lightweight MD→HTML parser for AI responses
   ═══════════════════════════════════════════════════ */

function mdToHtml(md) {
    if (!md) return "";
    let html = md;

    // Escape HTML entities
    html = html.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    // Code blocks
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) =>
        `<pre><code class="lang-${lang}">${code.trim()}</code></pre>`
    );
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

    // Headings
    html = html.replace(/^#### (.+)$/gm, "<h4>$1</h4>");
    html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>");
    html = html.replace(/^## (.+)$/gm, "<h2>$1</h2>");
    html = html.replace(/^# (.+)$/gm, "<h1>$1</h1>");
    html = html.replace(/^---+$/gm, "<hr>");

    // Bold & italic
    html = html.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
    html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");

    // Blockquotes
    html = html.replace(/^&gt; (.+)$/gm, "<blockquote>$1</blockquote>");

    // Tables
    html = html.replace(/^(\|.+\|)\n\|[-| :]+\|\n((?:\|.+\|\n?)*)/gm, (_, header, body) => {
        const ths = header
            .split("|")
            .filter(c => c.trim())
            .map(c => `<th>${c.trim()}</th>`)
            .join("");
        const rows = body
            .trim()
            .split("\n")
            .map(row => {
                const tds = row
                    .split("|")
                    .filter(c => c.trim())
                    .map(c => `<td>${c.trim()}</td>`)
                    .join("");
                return `<tr>${tds}</tr>`;
            })
            .join("");
        return `<table><thead><tr>${ths}</tr></thead><tbody>${rows}</tbody></table>`;
    });

    // Lists
    html = html.replace(/^(\s*)[*\-] (.+)$/gm, (_, indent, text) => {
        const depth = Math.floor(indent.length / 4);
        return `<li data-depth="${depth}">${text}</li>`;
    });
    html = html.replace(/^\d+\.\s+(.+)$/gm, "<li>$1</li>");
    html = html.replace(/((?:<li[^>]*>.*<\/li>\n?)+)/g, match => `<ul>${match}</ul>`);

    // Paragraphs
    html = html.replace(/^(?!<[a-z/])((?!^\s*$).+)$/gm, "<p>$1</p>");
    html = html.replace(/<p>\s*<\/p>/g, "");

    // Links
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

    return html;
}
