import React, { FormEvent, useEffect, useState } from 'react';
import { ArrowUpRight, PenLine } from 'lucide-react';

interface Note { id: string; nickname: string; website?: string; message: string; reply: string; createdAt: string }
interface NotesPage { comments: Note[]; nextCursor: string | null }
const endpoint = '/api/comments';
const fieldStyle = 'block w-full mt-1 text-base text-ink';
const lineFieldStyle = fieldStyle + ' min-h-11 px-1 py-2 rounded-none border-0 border-b border-stone-400 bg-transparent focus:outline-none focus:border-b-2 focus:border-stone-600';

export function ArticleComments({ articleId }: { articleId: string }) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [page, setPage] = useState({ cursor: '', attempt: 0 });
  const [busy, setBusy] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [nickname, setNickname] = useState('');
  const [website, setWebsite] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const url = endpoint + '?articleId=' + encodeURIComponent(articleId);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setBusy(true);
      setLoadError(false);
      try {
        const response = await fetch(url + (page.cursor ? '&cursor=' + encodeURIComponent(page.cursor) : ''), { signal: controller.signal });
        if (!response.ok) throw new Error();
        const data: NotesPage = await response.json();
        if (!controller.signal.aborted) {
          setNotes(previous => page.cursor ? [...previous, ...data.comments] : data.comments);
          setNext(data.nextCursor);
        }
      } catch { if (!controller.signal.aborted) setLoadError(true); }
      finally { if (!controller.signal.aborted) setBusy(false); }
    }
    void load();
    return () => controller.abort();
  }, [page, url]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setFeedback('');
    try {
      const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nickname, website, message }) });
      if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('留言服务还没连上，你写的内容还在，请稍后再试。');
      const data = await response.json();
      if (!response.ok || !data.received) throw new Error(data.error || '提交未确认，请稍后再试。');
      setOpen(false);
      setMessage('');
      setFeedback('便签收到了，谢谢你！我选登后，会出现在这里。');
    } catch (error) {
      setFeedback(error instanceof TypeError ? '没连上留言服务，你写的内容还在，可以再试一次。' : error.message || '提交未确认，请稍后再试。');
    } finally { setSending(false); }
  }

  return <section aria-labelledby="reader-notes-title" className="mt-10 pt-5 border-t border-dashed border-stone-300 text-ink">
    <div className="flex items-center justify-between gap-3">
      <div>
        <p lang="en" className="font-mono text-[8px] uppercase tracking-[0.24em] text-stone-400">Reader Notes</p>
        <h2 id="reader-notes-title" className="mt-1 font-serif text-lg font-medium leading-tight text-ink">读者留言</h2>
      </div>
      <button type="button" disabled={sending} aria-controls="reader-note-form" aria-expanded={open}
        className="inline-flex items-center gap-2 border border-stone-300 rounded-full px-4 py-2 text-sm hover:bg-paper-dark/80 transition-colors"
        onClick={() => { setOpen(!open); setFeedback(''); }}>
        <PenLine size={14} aria-hidden="true" />{open ? '收起' : '写张便签'}
      </button>
    </div>
    <form id="reader-note-form" hidden={!open} onSubmit={submit} className="mt-4">
      <label className="block text-sm">怎么称呼你<input required autoComplete="nickname" maxLength={24} value={nickname} onChange={e => setNickname(e.target.value)} className={lineFieldStyle} /></label>
      <label className="block mt-2 sm:mt-4 text-sm">自媒体链接<span className="ml-1 text-xs text-stone-600">（选填）</span><input type="text" inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false} maxLength={2000} value={website} onChange={e => setWebsite(e.target.value)} className={lineFieldStyle} /></label>
      <label className="block mt-2.5 sm:mt-4 text-sm">想说的话<textarea required rows={3} maxLength={600} value={message} onChange={e => setMessage(e.target.value)} className={fieldStyle + ' resize-y rounded-md border border-stone-300 bg-stone-50/60 px-3 py-2 focus:border-stone-500 focus:outline-none'} /></label>
      <button disabled={sending || !nickname.trim() || !message.trim()} className="mt-2 px-4 py-2 bg-ink text-paper text-sm rounded-full transition-colors hover:bg-brand-accent disabled:opacity-50">{sending ? '正在寄出…' : '寄出便签'}</button>
    </form>
    <p role="status" className={feedback ? 'mt-3 text-sm text-stone-700' : ''}>{feedback}</p>
    {busy && !page.cursor && <p role="status" className="mt-3 text-xs text-stone-500">正在读取留言…</p>}
    {!busy && !loadError && notes.length === 0 && !open && !feedback && (
      <p className="mt-4 border-t border-stone-200/70 pt-4 font-serif text-[13px] leading-relaxed text-stone-500">
        还没人留便签，来做第一位盖章的读者。
      </p>
    )}
    {notes.map(note => <article key={note.id} className="mt-4 pt-3 border-t border-stone-300/70">
      <div className="flex items-baseline justify-between gap-3 [font-family:system-ui,sans-serif]">
        <span className="min-w-0 break-words text-[13px] font-medium leading-5 text-stone-700">
          {note.website ? <a href={note.website} target="_blank" rel="ugc nofollow noopener noreferrer" aria-label={note.nickname + '的主页（新窗口打开）'} className="text-[var(--link-color)] hover:text-ink focus-visible:underline">
            {note.nickname}<ArrowUpRight aria-hidden="true" size={12} className="ml-0.5 inline-block align-baseline" />
          </a> : note.nickname}
        </span>
        <time className="shrink-0 text-xs tabular-nums text-stone-500" dateTime={note.createdAt}>
          {new Date(note.createdAt).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' })}
        </time>
      </div>
      <p className="mt-1 font-sans text-[15px] leading-[1.65] text-ink whitespace-pre-wrap break-words">{note.message}</p>
      {note.reply && <div className="mt-2 border-l-2 border-stone-300 pl-2.5">
        <a href="/" aria-label="潘志明的个人主页" className="inline-flex min-h-6 items-center gap-1.5 rounded-sm align-middle [font-family:system-ui,sans-serif] text-xs font-medium text-[var(--link-color)] hover:text-ink focus-visible:underline">
          <img src="/pwa-icon-192.png?v=portrait-blue" width={18} height={18} alt="" className="shrink-0 rounded-full object-cover" />
          潘志明
        </a>
        <span className="ml-1.5 align-middle [font-family:system-ui,sans-serif] text-xs text-stone-500">回复</span>
        <p className="mt-0.5 font-sans text-[14px] leading-[1.65] text-stone-600 whitespace-pre-wrap break-words">{note.reply}</p>
      </div>}
    </article>)}
    {loadError && <p className="mt-3 text-xs text-stone-600">留言暂时没加载出来。 <button className="underline" onClick={() => setPage(p => ({ ...p, attempt: p.attempt + 1 }))}>再试一次</button></p>}
    {next && !loadError && <button disabled={busy} className="mt-3 text-sm" onClick={() => setPage(p => ({ cursor: next, attempt: p.attempt + 1 }))}>{busy ? '加载中…' : '查看更早的留言'}</button>}
  </section>;
}
