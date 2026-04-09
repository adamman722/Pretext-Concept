import { useEffect, useState } from "react";
import { prepareWithSegments, layoutWithLines } from "@chenglou/pretext";

const FONT = `18px "Atkinson Hyperlegible"`;
const LINE_HEIGHT = 30;

const DEFAULT_TEXT = `The quick brown fox jumps over the lazy dog. Typography is the art of arranging type to make written language legible, readable, and appealing. Drag the slider below to watch pretext reflow these lines in real time — no DOM measurement needed.`;

export function InteractiveDemo({ onClose }) {
  const [text, setText] = useState(DEFAULT_TEXT);
  const [maxWidth, setMaxWidth] = useState(380);
  const [result, setResult] = useState({ lines: [], lineCount: 0, height: 0 });
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    document.fonts.ready.then(() => setFontsReady(true));
  }, []);

  useEffect(() => {
    if (!fontsReady || !text.trim()) {
      setResult({ lines: [], lineCount: 0, height: 0 });
      return;
    }
    const prepared = prepareWithSegments(text, FONT);
    const r = layoutWithLines(prepared, maxWidth, LINE_HEIGHT);
    setResult(r);
  }, [text, maxWidth, fontsReady]);

  return (
    <div className="demo-card">
      <header className="demo-header">
        <div>
          <h1 className="demo-title">pretext</h1>
          <p className="demo-subtitle">
            Text layout without DOM reflow P.S. you can grab the glowing ball ;)
          </p>
        </div>
        <button
          className="demo-close-btn"
          onClick={onClose}
          aria-label="Hide panel"
        >
          &#95;
        </button>
      </header>

      <div className="demo-section">
        <label className="demo-label" htmlFor="demo-input">
          Input text
        </label>
        <textarea
          id="demo-input"
          className="demo-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          spellCheck={false}
          placeholder="Type something…"
        />
      </div>

      <div className="demo-section">
        <label className="demo-label" htmlFor="width-slider">
          Container width
          <span className="demo-value">{maxWidth}px</span>
        </label>
        <input
          id="width-slider"
          type="range"
          className="demo-slider"
          min={80}
          max={560}
          value={maxWidth}
          onChange={(e) => setMaxWidth(Number(e.target.value))}
        />
      </div>

      <div className="demo-stats">
        <div className="stat">
          <span className="stat-number">{result.lineCount}</span>
          <span className="stat-label">lines</span>
        </div>
        <div className="stat-divider" />
        <div className="stat">
          <span className="stat-number">{result.height}</span>
          <span className="stat-label">px tall</span>
        </div>
        <div className="stat-divider" />
        <div className="stat">
          <span className="stat-number">{maxWidth}</span>
          <span className="stat-label">px wide</span>
        </div>
      </div>

      <div className="demo-preview-wrapper">
        <div
          className="demo-preview"
          style={{ width: maxWidth }}
          aria-label="Laid-out text preview"
        >
          {result.lines.map((line, i) => (
            <div
              key={i}
              className="preview-line"
              style={{ height: LINE_HEIGHT, lineHeight: `${LINE_HEIGHT}px` }}
            >
              <span className="line-num" aria-hidden="true">
                {i + 1}
              </span>
              <span className="line-text">{line.text || "\u00A0"}</span>
            </div>
          ))}
          {result.lines.length === 0 && (
            <div className="preview-empty">Start typing above…</div>
          )}
        </div>
      </div>
    </div>
  );
}
