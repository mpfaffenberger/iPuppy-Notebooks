import React from 'react';
import { marked } from 'marked';
import katex from 'katex';

export const PlotlyHtmlRenderer = ({ html, style }: { html: string; style?: React.CSSProperties }) => {
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    containerRef.current.innerHTML = html;

    const scripts = containerRef.current.getElementsByTagName('script');
    const nodes = Array.from(scripts);

    nodes.forEach((script) => {
      const runner = document.createElement('script');
      if (script.src) {
        runner.src = script.src;
      } else {
        runner.textContent = script.textContent;
      }
      document.head.appendChild(runner);
      document.head.removeChild(runner);
    });
  }, [html]);

  return <div ref={containerRef} style={style} />;
};

export const LaTeXRenderer = ({ latex, style }: { latex: string; style?: React.CSSProperties }) => {
  const [renderedHtml, setRenderedHtml] = React.useState('');
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    try {
      const cleanLatex = latex.replace(/^\$+|\$+$/g, '').trim();
      const html = katex.renderToString(cleanLatex, {
        throwOnError: false,
        displayMode: true,
        colorIsTextColor: true,
        strict: false,
      });

      setRenderedHtml(html);
      setError('');
    } catch (err) {
      setRenderedHtml('');
      setError(`LaTeX Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }, [latex]);

  if (error) {
    return (
      <div style={{ ...style, color: '#ef4444' }}>
        <div style={{ fontSize: '0.75rem', marginBottom: '4px' }}>LaTeX Rendering Error:</div>
        <code>{error}</code>
        <div style={{ fontSize: '0.75rem', marginTop: '4px', color: '#71717a' }}>Raw LaTeX: {latex}</div>
      </div>
    );
  }

  return <div style={style} dangerouslySetInnerHTML={{ __html: renderedHtml }} />;
};

export const renderMarkdownWithLatex = (markdown: string): string => {
  if (!markdown.trim()) {
    return '<em style="color: #71717a;">Click to edit markdown...</em>';
  }

  try {
    const latexExpressions: string[] = [];
    let processedMarkdown = markdown;

    processedMarkdown = processedMarkdown.replace(/\$\$([\s\S]+?)\$\$/g, (_, latex) => {
      const index = latexExpressions.length;
      latexExpressions.push(latex.trim());
      return `LATEX_DISPLAY_${index}`;
    });

    processedMarkdown = processedMarkdown.replace(/\$([^$\n]+?)\$/g, (_, latex) => {
      const index = latexExpressions.length;
      latexExpressions.push(latex.trim());
      return `LATEX_INLINE_${index}`;
    });

    let html = marked.parse(processedMarkdown) as string;

    html = html.replace(/LATEX_DISPLAY_(\d+)/g, (_, indexStr: string) => {
      const index = Number.parseInt(indexStr, 10);
      const latex = latexExpressions[index];
      try {
        const renderedLatex = katex.renderToString(latex, {
          throwOnError: false,
          displayMode: true,
          colorIsTextColor: true,
          strict: false,
        });
        return `<div style="text-align: center; margin: 16px 0;">${renderedLatex}</div>`;
      } catch (err) {
        return `<span style="color: #ef4444; font-family: monospace;">LaTeX Error: ${err instanceof Error ? err.message : 'Unknown error'}</span>`;
      }
    });

    html = html.replace(/LATEX_INLINE_(\d+)/g, (_, indexStr: string) => {
      const index = Number.parseInt(indexStr, 10);
      const latex = latexExpressions[index];
      try {
        const renderedLatex = katex.renderToString(latex, {
          throwOnError: false,
          displayMode: false,
          colorIsTextColor: true,
          strict: false,
        });
        return renderedLatex;
      } catch (err) {
        return `<span style="color: #ef4444; font-family: monospace;">LaTeX Error: ${err instanceof Error ? err.message : 'Unknown error'}</span>`;
      }
    });

    return html;
  } catch (err) {
    return `<span style="color: #ef4444;">Markdown Error: ${err instanceof Error ? err.message : 'Unknown error'}</span>`;
  }
};
