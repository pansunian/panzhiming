import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, Download, RefreshCw, Share, Trash2, X } from 'lucide-react';
import { Thought } from '../types';

interface Props {
  thought: Thought;
  index: number;
  print: boolean;
  onRefresh: () => void;
  onClose: () => void;
  children: React.ReactNode;
}

const slipLabel = 'DAILY INSPIRATION';

async function loadWordmark() {
  const image = new Image();
  image.src = '/logo-xianjian-white.webp';
  try {
    await image.decode();
    return image;
  } catch {
    // Keep the ticket printable if the local artwork is unavailable.
    return null;
  }
}

// Keep English words together and fit the last few characters without orphaning punctuation.
function wrapCopy(c: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    let line = '';
    for (const part of paragraph.match(/[A-Za-z0-9._'-]+|./gu) || []) {
      const tokens = c.measureText(part).width > width ? [...part] : [part];
      for (const token of tokens) {
        if (c.measureText(line + token).width > width && !/^[。，！？：；、）》」』】…,.!?]/.test(token)) {
          const opening = line.match(/[（「『“【《]$/)?.[0] || '';
          lines.push(line.slice(0, line.length - opening.length).trimEnd());
          line = opening;
        }
        if (line || token.trim()) line += token;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

function receiptImage(thought: Thought, number: string, logo: HTMLImageElement | null) {
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d')!;
  const serif = 'MyCustomTitle, "Songti SC", "Noto Serif SC", serif';
  const mono = 'MyCustomMono, Menlo, Consolas, monospace';
  const width = 336;
  const center = width / 2;
  const inset = 24;
  const right = width - inset;
  const textWidth = right - inset;
  const ink = '#202526';
  const blue = '#476977';
  const fontSize = thought.content.length > 55 ? 18 : 20;
  const lineHeight = fontSize + 13;
  const font = fontSize + 'px ' + serif;
  c.font = font;
  const lines = wrapCopy(c, thought.content.trim().replace(/\s+/g, ' '), textWidth);
  const tagFont = '11px ' + mono;
  c.font = tagFont;
  const tags = thought.tags.length ? wrapCopy(c, thought.tags.map(t => '#' + t).join('   '), textWidth) : [];
  const header = 90;
  const bodyHeight = Math.max(2, lines.length) * lineHeight;
  const footer = header + 48 + bodyHeight + (tags.length ? 10 + tags.length * 17 : 0);
  const height = footer + 106;
  canvas.width = 1080;
  canvas.height = Math.round(height * canvas.width / width);
  c.scale(canvas.width / width, canvas.height / height);
  c.imageSmoothingQuality = 'high';

  // Tint the original white cover lettering before adding the paper behind it.
  const footerY = footer + 26;
  if (logo) {
    const markWidth = 60;
    const markHeight = markWidth * logo.naturalHeight / logo.naturalWidth;
    c.drawImage(logo, inset, footerY - markHeight / 2, markWidth, markHeight);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = ink;
    c.fillRect(0, 0, width, height);
  } else {
    c.fillStyle = ink;
    c.font = '13px ' + serif;
    c.fillText('先见志明', inset, footerY + 4);
  }
  c.globalCompositeOperation = 'destination-over';
  c.fillStyle = '#faf9f4';
  c.fillRect(0, 0, width, height);
  c.globalCompositeOperation = 'destination-out';
  const punch = (x: number, y: number, radius: number) => {
    c.beginPath();
    c.arc(x, y, radius, 0, 2 * Math.PI);
    c.fill();
  };
  for (const y of [0, height]) {
    for (let x = 4; x < width; x += 8) punch(x, y, 2.1);
  }
  for (const y of [header, footer]) {
    punch(0, y, 8);
    punch(width, y, 8);
  }
  c.globalCompositeOperation = 'source-over';
  c.setLineDash([2.5, 3]);
  c.strokeStyle = '#c5c6c1';
  for (const y of [header, footer]) {
    c.beginPath(); c.moveTo(14, y); c.lineTo(width - 14, y); c.stroke();
  }

  c.textAlign = 'center';
  c.fillStyle = ink;
  c.font = '600 23px ' + serif;
  c.fillText('灵感商店', center, 44);
  c.fillStyle = blue;
  c.font = '10px ' + mono;
  c.fillText(slipLabel + '   /   NO. ' + number, center, 67);

  c.textAlign = 'left';
  c.fillStyle = ink;
  c.font = font;
  const firstLine = header + 24 + (bodyHeight - lines.length * lineHeight) / 2 + fontSize + 3;
  lines.forEach((line, i) => c.fillText(line, inset, firstLine + lineHeight * i, textWidth + 5));
  c.fillStyle = blue;
  c.font = tagFont;
  tags.forEach((line, i) => c.fillText(line, inset, header + 24 + bodyHeight + 22 + 17 * i, textWidth));

  c.textAlign = 'right';
  c.fillStyle = '#555b5a';
  c.font = '11px ' + mono;
  c.fillText(thought.date, right, footerY + 4);
  c.textAlign = 'center';
  const domain = 'www.panzhiming.com';
  c.font = '12px ' + mono;
  const halfCode = 70;
  c.fillStyle = '#545957';
  const bars = [1, 2, 1, 3, 1.5, 1, 2.5, 1, 1.5, 3, 1, 1, 2, 1];
  for (let x = center - halfCode, i = 0; x < center + halfCode; i++) {
    const bar = bars[i % bars.length];
    c.fillRect(x, footer + 46, Math.min(bar, center + halfCode - x), 21);
    x += bar + 1.6;
  }
  c.fillStyle = '#363d3e';
  c.fillText(domain, center, footer + 85);
  return canvas;
}

function SlipActions({ src, file, discard }: {
  src: string;
  file: File;
  discard: () => void;
}) {
  const [fallback, setFallback] = useState<'copy' | 'copied' | 'save' | 'hold' | null>(null);
  // iPad can request desktop pages. A download goes to Files on iOS, so pass
  // the PNG itself to the system sheet while the tap still has user activation.
  const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const share = async (saving = false) => {
    const payload = { files: [file] };
    setFallback(null);
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare(payload))) {
        await navigator.share(payload);
        return;
      }
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
    }
    if (saving) {
      setFallback('hold');
      return;
    }
    setFallback(navigator.clipboard?.write && typeof ClipboardItem !== 'undefined' ? 'copy' : 'save');
  };
  const copy = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]);
      setFallback('copied');
    } catch {
      setFallback('save');
    }
  };
  return (
    <div className="slip-actions">
      <button className="slip-action slip-discard" type="button" onClick={discard} title="删除这张小票">
        <Trash2 size={14} aria-hidden="true" />删除
      </button>
      {appleMobile ? (
        <button type="button" className="slip-action slip-save" onClick={() => share(true)} title="保存图像到照片">
          <Download size={14} aria-hidden="true" />保存
        </button>
      ) : (
        <a className="slip-action slip-save" href={src} download={file.name} title="保存小票图片">
          <Download size={14} aria-hidden="true" />保存
        </a>
      )}
      <button className="slip-action" type="button" onClick={() => share()}>
        <Share size={14} aria-hidden="true" />分享
      </button>
      {(appleMobile || fallback) && (
        <div className="slip-share-hint" role="status">
          {!fallback && '点「保存」后选「保存图像」，也可长按小票'}
          {fallback === 'hold' && <>请长按小票保存到照片，或<a href={src} download={file.name}>下载图片</a></>}
          {fallback === 'copy' && <button type="button" onClick={copy}>复制图片到剪贴板</button>}
          {fallback === 'copied' && '图片已复制，可直接粘贴分享'}
          {fallback === 'save' && '当前浏览器无法直接分享，请先保存图片'}
        </div>
      )}
    </div>
  );
}

function SlipPreview({ thought, number, close, discard }: {
  thought: Thought;
  number: string;
  close: () => void;
  discard: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<File>();
  const [src, setSrc] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const dialog = ref.current!;
    const previous = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    let cancelled = false;
    let url = '';
    Promise.all([document.fonts.ready, loadWordmark()]).then(([, logo]) => {
      if (cancelled) return;
      receiptImage(thought, number, logo).toBlob(blob => {
        if (cancelled) return;
        if (!blob) { setFailed(true); return; }
        url = URL.createObjectURL(blob);
        setSrc(url);
        setFile(new File([blob], '先见志明-灵感小票-' + number + '.png', { type: 'image/png' }));
      });
    }).catch(() => setFailed(true));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
      document.body.style.overflow = previous;
      dialog.close();
    };
  }, [thought, number]);
  return (
    <dialog aria-label="灵感小票" className="slip-preview" ref={ref}
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <button type="button" className="slip-close" onClick={close} aria-label="关闭">
        <X size={17} aria-hidden="true" />
      </button>
      {src && <img alt={thought.content} src={src} className="mx-auto block max-h-[68dvh] max-w-full" />}
      {failed && <p role="status" className="py-2 text-center text-sm text-white">图片生成失败，请重新撕取</p>}
      {file && <SlipActions src={src} file={file} discard={discard} />}
    </dialog>
  );
}

export function PrintedSlip({ thought, index, print, onRefresh, onClose, children }: Props) {
  const [detached, setDetached] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; y: number; moved: boolean } | null>(null);
  const suppress = useRef(false);
  const number = String(index + 1).padStart(3, '0');
  const finish = (take: boolean) => {
    const paper = sheet.current!;
    drag.current = null;
    paper.removeAttribute('data-pulling');
    paper.style.removeProperty('--tug');
    if (take) setDetached(true);
  };
  return (
    <div className={`slip-tray relative -mx-6 mt-5 ${print ? 'is-printing' : ''}`}>
      <div className="slip-feed">
        <div className="flex min-h-0 flex-col justify-end overflow-hidden">
          <div ref={sheet} className="slip-sheet shrink-0 ticket-notch-tb-sm relative bg-[#fcfcfa] px-6 pt-4">
            <div aria-hidden="true" className="ticket-perf-x absolute top-0 left-3 right-3 -translate-y-1/2" />
            <div className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.18em] text-stone-500">
              <span>{slipLabel} · NO. {number}</span>
              <div className="flex items-center gap-2.5">
                <button type="button" onClick={onRefresh} aria-label="随机换一张灵感" className="hover:text-brand-accent"><RefreshCw size={10} /></button>
                <button type="button" onClick={onClose} aria-label="收起小票" className="hover:text-ink"><X size={11} /></button>
              </div>
            </div>
            <p className="thought-copy font-serif text-[14.5px] leading-7 text-ink" aria-live="polite">{children}</p>
            <div className="mt-2.5 flex items-center justify-between gap-2 font-mono text-[9px] text-stone-500">
              <div className="flex flex-wrap justify-start gap-1.5">
                {thought.tags.map(tag => <span key={tag} className="rounded-sm border border-stone-300/80 px-1">#{tag}</span>)}
              </div>
              <span className="shrink-0">{thought.date}</span>
            </div>
            <button type="button" aria-label="撕下小票，保存图片" className="slip-tear"
              onPointerDown={e => {
                if (!e.isPrimary || e.button !== 0) return;
                suppress.current = false;
                drag.current = { id: e.pointerId, y: e.clientY, moved: false };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={e => {
                const start = drag.current;
                if (start?.id !== e.pointerId) return;
                if (Math.abs(e.clientY - start.y) > 5) start.moved = true;
                sheet.current!.dataset.pulling = 'true';
                sheet.current!.style.setProperty('--tug', String(Math.min(1, Math.max(0, (e.clientY - start.y) / 42))));
              }}
              onPointerUp={e => {
                const start = drag.current;
                if (start?.id !== e.pointerId) return;
                const take = e.clientY - start.y >= 38;
                suppress.current = start.moved || take;
                finish(take);
              }}
              onPointerCancel={() => finish(false)}
              onClick={e => { if (!e.detail || !suppress.current) finish(true); }}>
              <ArrowDown size={12} />下拉或轻点撕下
            </button>
          </div>
        </div>
      </div>
      {detached && <SlipPreview thought={thought} number={number} close={() => setDetached(false)} discard={onClose} />}
    </div>
  );
}
