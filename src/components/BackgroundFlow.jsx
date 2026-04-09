import { useEffect, useRef } from "react";
import {
  prepareWithSegments,
  layoutNextLineRange,
  materializeLineRange,
} from "@chenglou/pretext";

const BACKGROUND_TEXT =
  `Text flows like water through the channels we build for it. Every character finds its place only in relation to what surrounds it. The measure of good typography is the ease with which meaning travels from page to mind. We carve space into readable shapes, guide the eye across white fields, ask letters to carry more weight than their forms suggest. Glyphs dance at the boundary of language and vision. Arabic curves where Latin marches. Han characters hold their squares while Devanagari hangs from a skyline. All of them make the written world. Line breaks are decisions about breath. A paragraph is an argument made visible. Spacing is the silence between words. Characters orbit meaning like planets in a solar system of sense. The eye lands, rests, and leaps. We read in rivers and streams, not in isolated pools. White space is not absence — it is the pause that gives rhythm its shape. Typography is the voice of the written word, whispering or shouting, hurrying or lingering, always in service of meaning. `.repeat(
    4,
  );

const FONT = `16px "Atkinson Hyperlegible"`;
const LINE_HEIGHT = 26;
const BLOB_RADIUS = 110;
const RETURN_DURATION = 1.4; // seconds to ease back onto path

export function BackgroundFlow() {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const preparedRef = useRef(null);
  const startTimeRef = useRef(null);

  // All mutable blob state in one ref to avoid closure stale issues
  const blobRef = useRef({
    // Current rendered position (used for hit-testing)
    x: 0,
    y: 0,
    // Drag
    isDragging: false,
    dragX: 0,
    dragY: 0,
    offsetX: 0,
    offsetY: 0,
    // Return-to-path
    returning: false,
    returnFromX: 0,
    returnFromY: 0,
    returnStartTime: null,
  });

  useEffect(() => {
    document.fonts.ready.then(() => {
      preparedRef.current = prepareWithSegments(BACKGROUND_TEXT, FONT);
    });
  }, []);

  // Mouse + touch drag handling
  useEffect(() => {
    const b = blobRef.current;

    const startDrag = (clientX, clientY) => {
      b.isDragging = true;
      b.returning = false;
      b.returnStartTime = null;
      b.dragX = b.x;
      b.dragY = b.y;
      b.offsetX = clientX - b.x;
      b.offsetY = clientY - b.y;
    };

    const moveDrag = (clientX, clientY) => {
      b.dragX = clientX - b.offsetX;
      b.dragY = clientY - b.offsetY;
    };

    const endDrag = () => {
      b.isDragging = false;
      b.returning = true;
      b.returnFromX = b.dragX;
      b.returnFromY = b.dragY;
      b.returnStartTime = null;
    };

    //Mouse shitttttt
    const onMouseMove = (e) => {
      if (b.isDragging) {
        moveDrag(e.clientX, e.clientY);
      } else {
        const dist = Math.hypot(e.clientX - b.x, e.clientY - b.y);
        document.body.style.cursor = dist < BLOB_RADIUS * 0.65 ? "grab" : "";
      }
    };

    const onMouseDown = (e) => {
      const dist = Math.hypot(e.clientX - b.x, e.clientY - b.y);
      if (dist < BLOB_RADIUS * 0.65) {
        startDrag(e.clientX, e.clientY);
        document.body.style.cursor = "grabbing";
        e.preventDefault();
      }
    };

    const onMouseUp = () => {
      if (b.isDragging) {
        endDrag();
        document.body.style.cursor = "";
      }
    };

    // THe other type of mouse (touch)
    const onTouchStart = (e) => {
      const touch = e.touches[0];
      // Slightly larger hit area for fingers vs mouse
      const dist = Math.hypot(touch.clientX - b.x, touch.clientY - b.y);
      if (dist < BLOB_RADIUS * 0.8) {
        startDrag(touch.clientX, touch.clientY);
        e.preventDefault(); // prevent scroll while grabbing blob
      }
    };

    const onTouchMove = (e) => {
      if (!b.isDragging) return;
      moveDrag(e.touches[0].clientX, e.touches[0].clientY);
      e.preventDefault(); // prevent page scroll while dragging
    };

    const onTouchEnd = () => {
      if (b.isDragging) endDrag();
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    // passive: false so we can call preventDefault inside
    window.addEventListener("touchstart", onTouchStart, { passive: false });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      document.body.style.cursor = "";
    };
  }, []);

  // Canvas size
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const setSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    setSize();
    window.addEventListener("resize", setSize);
    return () => window.removeEventListener("resize", setSize);
  }, []);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const b = blobRef.current;

    const animate = (timestamp) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const t = (timestamp - startTimeRef.current) / 1000;

      const W = canvas.width;
      const H = canvas.height;

      // Lissajous target position (always ticking)
      const targetX = W / 2 + W * 0.32 * Math.sin(t * 0.29);
      const targetY = H / 2 + H * 0.26 * Math.sin(t * 0.19 + 1.2);

      // Resolve actual blob position
      let blobX, blobY;
      if (b.isDragging) {
        blobX = b.dragX;
        blobY = b.dragY;
      } else if (b.returning) {
        if (b.returnStartTime === null) b.returnStartTime = timestamp;
        const elapsed = (timestamp - b.returnStartTime) / 1000;
        const raw = Math.min(elapsed / RETURN_DURATION, 1);
        // Ease-out cubic
        const eased = 1 - Math.pow(1 - raw, 3);
        blobX = b.returnFromX + (targetX - b.returnFromX) * eased;
        blobY = b.returnFromY + (targetY - b.returnFromY) * eased;
        if (raw >= 1) b.returning = false;
      } else {
        blobX = targetX;
        blobY = targetY;
      }

      // Store for hit-testing in mouse handlers
      b.x = blobX;
      b.y = blobY;

      // Actually drawing it out
      ctx.fillStyle = "#0d0d14";
      ctx.fillRect(0, 0, W, H);

      // Outer glow (oooooooo pretty colorssssss)
      const outerGrd = ctx.createRadialGradient(
        blobX,
        blobY,
        0,
        blobX,
        blobY,
        BLOB_RADIUS * 3,
      );
      outerGrd.addColorStop(0, "rgba(139, 92, 246, 0.35)");
      outerGrd.addColorStop(0.45, "rgba(99, 102, 241, 0.12)");
      outerGrd.addColorStop(1, "rgba(99, 102, 241, 0)");
      ctx.fillStyle = outerGrd;
      ctx.fillRect(0, 0, W, H);

      // Solid core — slightly brighter while dragging
      const coreAlpha = b.isDragging ? 0.72 : 0.55;
      ctx.beginPath();
      ctx.arc(blobX, blobY, BLOB_RADIUS * 0.6, 0, Math.PI * 2);
      const coreGrd = ctx.createRadialGradient(
        blobX - BLOB_RADIUS * 0.2,
        blobY - BLOB_RADIUS * 0.2,
        0,
        blobX,
        blobY,
        BLOB_RADIUS * 0.6,
      );
      coreGrd.addColorStop(0, `rgba(216, 180, 254, ${coreAlpha})`);
      coreGrd.addColorStop(1, "rgba(79, 50, 180, 0.25)");
      ctx.fillStyle = coreGrd;
      ctx.fill();

      // Text
      if (preparedRef.current) {
        ctx.font = FONT;
        ctx.textBaseline = "top";

        let cursor = { segmentIndex: 0, graphemeIndex: 0 };
        let y = 0;
        let skips = 0;

        while (y < H + LINE_HEIGHT) {
          if (skips > 80) {
            const fallback = layoutNextLineRange(
              preparedRef.current,
              cursor,
              W - 40,
            );
            if (!fallback) break;
            cursor = fallback.end;
            skips = 0;
            continue;
          }

          const lineMidY = y + LINE_HEIGHT / 2;
          const dy = lineMidY - blobY;
          let lineX = 20;
          let lineWidth = W - 40;

          if (Math.abs(dy) < BLOB_RADIUS + LINE_HEIGHT * 0.5) {
            const overlap = Math.sqrt(
              Math.max(0, BLOB_RADIUS * BLOB_RADIUS - dy * dy),
            );
            const blobLeft = blobX - overlap - 14;
            const blobRight = blobX + overlap + 14;

            if (blobX < W / 2) {
              lineX = Math.max(20, blobRight);
              lineWidth = W - 20 - lineX;
            } else {
              lineX = 20;
              lineWidth = Math.max(0, blobLeft - 20);
            }
          }

          if (lineWidth < 90) {
            y += LINE_HEIGHT;
            skips++;
            continue;
          }

          skips = 0;
          const lineRange = layoutNextLineRange(
            preparedRef.current,
            cursor,
            lineWidth,
          );
          if (!lineRange) break;

          const line = materializeLineRange(preparedRef.current, lineRange);

          const midX = lineX + line.width / 2;
          const dist = Math.hypot(midX - blobX, lineMidY - blobY);
          const proximity = Math.max(0, 1 - dist / (BLOB_RADIUS * 3.5));
          const alpha = 0.14 + proximity * 0.3;
          ctx.fillStyle = `rgba(200, 185, 235, ${alpha.toFixed(2)})`;
          ctx.fillText(line.text, lineX, y);

          cursor = lineRange.end;
          y += LINE_HEIGHT;
        }
      }

      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }}
    />
  );
}
