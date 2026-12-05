import MarkdownIt from 'markdown-it';
import { createHighlighter, type Highlighter } from 'shiki';

export interface TocItem {
  id: string;
  level: 2 | 3;
  text: string;
}

export interface RenderedMarkdown {
  html: string;
  toc: TocItem[];
}

const SUPPORTED_LANGS = [
  'java',
  'typescript',
  'tsx',
  'javascript',
  'jsx',
  'json',
  'yaml',
  'sql',
  'bash',
  'shell',
  'powershell',
  'html',
  'css',
  'markdown',
  'xml',
  'dockerfile',
  'python',
  'go'
];

declare global {
  // eslint-disable-next-line no-var
  var __myblogShikiPromise: Promise<Highlighter> | undefined;
}

function getShikiHighlighter(): Promise<Highlighter> {
  if (!globalThis.__myblogShikiPromise) {
    globalThis.__myblogShikiPromise = createHighlighter({
      themes: ['github-light', 'github-dark'],
      langs: SUPPORTED_LANGS
    });
  }
  return globalThis.__myblogShikiPromise;
}

function isSafeHref(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('mailto:')
  );
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createBaseMarkdown(highlighter?: Highlighter): MarkdownIt {
  const md: MarkdownIt = new MarkdownIt({
    // 第一道 XSS 防线：禁止解析 Markdown 中的原始 HTML 标签
    html: false,
    linkify: true,
    breaks: true,
    highlight(code: string, lang: string): string {
      const normalized = (lang || '').trim().toLowerCase();
      if (highlighter && normalized && SUPPORTED_LANGS.includes(normalized)) {
        try {
          return highlighter.codeToHtml(code, {
            lang: normalized,
            themes: {
              light: 'github-light',
              dark: 'github-dark'
            }
          });
        } catch {
          // fallback below
        }
      }
      const escaped = escapeHtml(code);
      const label = normalized ? ` data-lang="${escapeHtml(normalized)}"` : '';
      return `<pre class="shiki-fallback"${label}><code>${escaped}</code></pre>`;
    }
  });

  // 第二道 XSS 防线：拦截危险协议（如 javascript:）并为外链补全安全属性
  const defaultValidateLink = md.validateLink.bind(md);
  md.validateLink = (url: string) => isSafeHref(url) && defaultValidateLink(url);

  const defaultLinkOpen =
    md.renderer.rules.link_open ||
    ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const href = tokens[idx].attrGet('href') || '';
    if (href.startsWith('http://') || href.startsWith('https://')) {
      tokens[idx].attrSet('target', '_blank');
      tokens[idx].attrSet('rel', 'noopener noreferrer');
    }
    return defaultLinkOpen(tokens, idx, options, env, self);
  };

  return md;
}

function renderWithTocInternal(md: MarkdownIt, content: string): RenderedMarkdown {
  if (!content) return { html: '', toc: [] };
  const toc: TocItem[] = [];
  let headingIndex = 0;

  const defaultHeadingOpen =
    md.renderer.rules.heading_open ||
    ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

  md.renderer.rules.heading_open = (tokens, idx, options, env, self) => {
    const level = Number(tokens[idx].tag.slice(1));
    if (level === 2 || level === 3) {
      const id = `heading-${headingIndex++}`;
      tokens[idx].attrSet('id', id);
      const inlineToken = tokens[idx + 1];
      const text = inlineToken?.content?.trim() || `小节 ${headingIndex}`;
      toc.push({ id, level: level as 2 | 3, text });
    }
    return defaultHeadingOpen(tokens, idx, options, env, self);
  };

  const html = md.render(content);
  return { html, toc };
}

/**
 * 异步高质量渲染（Next.js 15 服务端组件专用，内置 Shiki 亮/暗双主题语法高亮 + TOC）。
 */
export async function renderMarkdownWithShiki(content: string): Promise<RenderedMarkdown> {
  let highlighter: Highlighter | undefined;
  try {
    highlighter = await getShikiHighlighter();
  } catch {
    highlighter = undefined;
  }
  const md = createBaseMarkdown(highlighter);
  return renderWithTocInternal(md, content);
}

/**
 * 同步轻量渲染（React 后台双栏编辑器实时预览用，零延迟）。
 */
export function renderMarkdownSync(content: string): RenderedMarkdown {
  const md = createBaseMarkdown();
  return renderWithTocInternal(md, content);
}
