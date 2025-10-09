import { marked } from 'marked';
import type { NotebookCellOutput } from '../types';
import { LaTeXRenderer, PlotlyHtmlRenderer } from './renderers';

const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/gif'];
const VIDEO_MIME_TYPES = ['video/mp4', 'video/webm', 'video/ogg'];
const AUDIO_MIME_TYPES = ['audio/wav', 'audio/mp3', 'audio/ogg'];
const LATEX_MIME_TYPES = ['text/latex', 'application/x-latex', 'text/x-latex'];

const buildPlotlyHtml = (plotlyJson: unknown, uniqueId: string) => `<div id="${uniqueId}"></div><script>
try {
  Plotly.newPlot("${uniqueId}", ${JSON.stringify(plotlyJson)});
} catch (e) {
  console.error("Plotly rendering error:", e);
  document.getElementById("${uniqueId}").innerHTML = "Error rendering Plotly visualization: " + e;
}
</script>`;

const normalizePayload = (payload: unknown): string | undefined => {
  if (payload == null) {
    return undefined;
  }

  if (Array.isArray(payload)) {
    return payload.join('');
  }

  if (typeof payload === 'object') {
    return JSON.stringify(payload);
  }

  return String(payload);
};

type OutputRendererProps = {
  output: NotebookCellOutput;
  cleanAnsiCodes: (text: string) => string;
  cellIndex?: number;
};

export const OutputRenderer = ({ output, cleanAnsiCodes, cellIndex }: OutputRendererProps) => {
  if (typeof output === 'string') {
    return <div>{cleanAnsiCodes(output)}</div>;
  }

  if (output.output_type === 'stream') {
    return <div>{cleanAnsiCodes(output.text)}</div>;
  }

  if (output.output_type === 'error') {
    return <div>{cleanAnsiCodes(output.text)}</div>;
  }

  if (output.output_type === 'execute_result' || output.output_type === 'display_data') {
    const outputData = output.data ?? {};

    if ('application/vnd.plotly.v1+json' in outputData) {
      const plotlyJson = outputData['application/vnd.plotly.v1+json'];
      const uniqueId = cellIndex !== undefined
        ? `plotly-${Math.random().toString(36).slice(2)}-${cellIndex}`
        : `plotly-${Math.random().toString(36).slice(2)}-${Date.now()}`;

      return (
        <PlotlyHtmlRenderer
          html={buildPlotlyHtml(plotlyJson, uniqueId)}
          style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.875rem', overflow: 'auto' }}
        />
      );
    }

    if ('text/html' in outputData) {
      const html = normalizePayload(outputData['text/html']);
      if (html) {
        return (
          <PlotlyHtmlRenderer
            html={html}
            style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: '0.875rem', overflow: 'auto' }}
          />
        );
      }
    }

    for (const mimeType of LATEX_MIME_TYPES) {
      if (mimeType in outputData) {
        const latex = normalizePayload(outputData[mimeType]);
        if (latex) {
          return (
            <LaTeXRenderer
              latex={latex}
              style={{
                padding: '16px',
                border: '1px solid #3f3f46',
                borderRadius: '4px',
                backgroundColor: '#27272a',
                color: '#d4d4d8',
                textAlign: 'center',
              }}
            />
          );
        }
      }
    }

    for (const mimeType of IMAGE_MIME_TYPES) {
      if (mimeType in outputData) {
        const imageData = outputData[mimeType];
        const src = typeof imageData === 'string' && imageData.startsWith('data:')
          ? imageData
          : `data:${mimeType};base64,${imageData}`;
        return (
          <img
            src={src}
            alt="Output"
            style={{
              maxWidth: '100%',
              height: 'auto',
              border: '1px solid #3f3f46',
              borderRadius: '4px',
            }}
          />
        );
      }
    }

    if ('image/svg+xml' in outputData) {
      const svg = normalizePayload(outputData['image/svg+xml']);
      if (svg) {
        return (
          <div
            dangerouslySetInnerHTML={{ __html: svg }}
            style={{
              maxWidth: '100%',
              overflow: 'auto',
              border: '1px solid #3f3f46',
              borderRadius: '4px',
              padding: '8px',
            }}
          />
        );
      }
    }

    if ('application/json' in outputData) {
      const jsonData = normalizePayload(outputData['application/json']);
      if (jsonData) {
        return (
          <pre
            style={{
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '0.875rem',
              color: '#d4d4d8',
              margin: 0,
              whiteSpace: 'pre-wrap',
              backgroundColor: '#27272a',
              padding: '8px',
              border: '1px solid #3f3f46',
              borderRadius: '4px',
              overflow: 'auto',
            }}
          >
            {jsonData}
          </pre>
        );
      }
    }

    if ('text/markdown' in outputData) {
      const markdown = normalizePayload(outputData['text/markdown']);
      if (markdown) {
        return (
          <div
            dangerouslySetInnerHTML={{ __html: marked(markdown) }}
            style={{
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '0.875rem',
              color: '#d4d4d8',
              lineHeight: '1.6',
            }}
          />
        );
      }
    }

    if ('text/csv' in outputData) {
      const csv = normalizePayload(outputData['text/csv']);
      if (csv) {
        return (
          <pre
            style={{
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '0.875rem',
              color: '#d4d4d8',
              margin: 0,
              whiteSpace: 'pre-wrap',
              backgroundColor: '#27272a',
              padding: '8px',
              border: '1px solid #3f3f46',
              borderRadius: '4px',
              overflow: 'auto',
            }}
          >
            {csv}
          </pre>
        );
      }
    }

    if ('text/plain' in outputData) {
      const text = normalizePayload(outputData['text/plain']);
      if (text) {
        return (
          <pre
            style={{
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: '0.875rem',
              color: '#d4d4d8',
              margin: 0,
              whiteSpace: 'pre-wrap',
            }}
          >
            {cleanAnsiCodes(text)}
          </pre>
        );
      }
    }

    for (const mimeType of VIDEO_MIME_TYPES) {
      if (mimeType in outputData) {
        const videoData = outputData[mimeType];
        const src = typeof videoData === 'string' && videoData.startsWith('data:')
          ? videoData
          : `data:${mimeType};base64,${videoData}`;
        return (
          <video
            controls
            style={{
              maxWidth: '100%',
              height: 'auto',
              border: '1px solid #3f3f46',
              borderRadius: '4px',
            }}
          >
            <source src={src} type={mimeType} />
            Your browser does not support the video tag.
          </video>
        );
      }
    }

    for (const mimeType of AUDIO_MIME_TYPES) {
      if (mimeType in outputData) {
        const audioData = outputData[mimeType];
        const src = typeof audioData === 'string' && audioData.startsWith('data:')
          ? audioData
          : `data:${mimeType};base64,${audioData}`;
        return (
          <audio
            controls
            style={{
              width: '100%',
              border: '1px solid #3f3f46',
              borderRadius: '4px',
            }}
          >
            <source src={src} type={mimeType} />
            Your browser does not support the audio tag.
          </audio>
        );
      }
    }

    if ('application/javascript' in outputData) {
      const js = normalizePayload(outputData['application/javascript']);
      if (js) {
        return (
          <div>
            <div
              style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: '0.75rem',
                color: '#71717a',
                marginBottom: '8px',
                fontStyle: 'italic',
              }}
            >
              JavaScript output (not executed for security):
            </div>
            <pre
              style={{
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: '0.875rem',
                color: '#d4d4d8',
                margin: 0,
                whiteSpace: 'pre-wrap',
                backgroundColor: '#27272a',
                padding: '8px',
                border: '1px solid #3f3f46',
                borderRadius: '4px',
                overflow: 'auto',
              }}
            >
              {js}
            </pre>
          </div>
        );
      }
    }
  }

  return <div>{JSON.stringify(output, null, 2)}</div>;
};
