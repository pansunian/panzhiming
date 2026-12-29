import React, { useEffect, useRef, useState } from 'react';
import { TicketBase, DashedLine, Notch, BarcodeHorizontal } from './TicketUI';
import { Send, Loader2, AlertCircle } from 'lucide-react';

export const emptyDraft = { name: '', email: '', message: '', topic: null as string | null };
type Draft = typeof emptyDraft;
interface ContactSectionProps {
    draft: Draft;
    setDraft: React.Dispatch<React.SetStateAction<Draft>>;
    logoUrl?: string;
}

function postmarkDate(now: Date) {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return [now.getFullYear(), month, day].join('.');
}

function ContactPostmark({ delivered }: { delivered: boolean }) {
  const [date, setDate] = useState(() => postmarkDate(new Date()));
  const [stampCount, setStampCount] = useState(0);

  useEffect(() => {
    let midnightTimer: number;
    function refresh() {
      window.clearTimeout(midnightTimer);
      const now = new Date();
      setDate(postmarkDate(now));
      if (delivered) return;
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      midnightTimer = window.setTimeout(refresh, midnight.getTime() - now.getTime());
    }

    refresh();
    if (delivered) return;
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(midnightTimer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [delivered]);

  const isStamped = delivered || stampCount > 0;
  const strike = (event: React.AnimationEvent<SVGSVGElement>) => {
    if (event.animationName !== 'ink-strike') return;
    event.currentTarget.closest('.contact-paper')?.animate(
      [{ transform: 'none' }, { transform: 'translateY(2px) scale(.997)' },
       { transform: 'translateY(-1px)' }, { transform: 'none' }],
      { delay: 225, duration: 165, easing: 'ease-out' }
    );
  };

  return (
    <button
      type="button"
      onClick={() => setStampCount((c) => c + 1)}
      title="轻点盖一枚西宁东邮戳"
      aria-label={`先见志明留言邮戳，西宁东收费站，${date}，点击重新盖印`}
      className="postmark-button relative group shrink-0 cursor-pointer border-0 bg-transparent p-0 transition-transform duration-150 active:scale-95 focus-visible:outline-none"
    >
    {isStamped && <span key={`handle-${stampCount}`} aria-hidden="true" className="stamp-handle" />}
    <svg
      key={stampCount}
      onAnimationStart={strike}
      viewBox="0 0 162 126"
      aria-hidden="true"
      className={`block w-24 -rotate-3 sm:w-[104px] transition-colors ${isStamped ? 'postmark-stamp' : ''} ${delivered || stampCount % 2 === 1 ? 'text-brand-accent' : 'text-[#596b6e]'}`}>
      <defs>
        <clipPath id="contact-stamp-scenery"><circle cx="98" cy="62" r="54" /></clipPath>
        <mask id="contact-stamp-wordmark" x="52" y="58" width="92" height="26" maskUnits="userSpaceOnUse">
          <image href="/logo-xianjian-white.webp" x="52" y="58" width="92" height="26" />
        </mask>
        <path id="contact-stamp-date" d="M 48 62 A 50 50 0 0 0 148 62" />
        <path id="contact-stamp-wave" d="M 2 53 C 14 53 16 45 27 45 C 32 45 35 47 39 48" />
        <linearGradient id="contact-stamp-pressure" gradientUnits="userSpaceOnUse" x1="49" y1="17" x2="146" y2="101">
          <stop stopColor="currentColor" stopOpacity=".58" />
          <stop offset=".36" stopColor="currentColor" stopOpacity=".95" />
          <stop offset=".76" stopColor="currentColor" stopOpacity=".67" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".86" />
        </linearGradient>
        <filter id="contact-stamp-ink" filterUnits="userSpaceOnUse" x="0" y="0" width="162" height="126"
          colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".46 .55" numOctaves="2" seed="8" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale=".75" xChannelSelector="R" yChannelSelector="G" result="roughInk" />
          <feColorMatrix in="grain" type="matrix" result="coverage" values="
            0 0 0 0 0
            0 0 0 0 0
            0 0 0 0 0
            3.2 0 0 0 -.61" />
          <feComposite in="roughInk" in2="coverage" operator="in" />
        </filter>
      </defs>
      <g filter="url(#contact-stamp-ink)">
        <g fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round">
          <use href="#contact-stamp-wave" transform="translate(0 -4)" opacity=".66" />
          <use href="#contact-stamp-wave" transform="translate(0 7)" opacity=".8" />
          <use href="#contact-stamp-wave" transform="translate(0 18)" opacity=".6" />
        </g>
        <circle cx="98" cy="62" r="58" fill="none" stroke="url(#contact-stamp-pressure)" strokeWidth="2.25" />
        <g clipPath="url(#contact-stamp-scenery)" fill="currentColor">
          {/* Xining East: the cable stays, low canopy and open toll lanes from the first album photo. */}
          <path d="M 110 43 L 112 20 L 113 17 L 115 20 L 117 43 Z M 61 44 L 62 33 L 63.5 33 L 65 44 Z" />
          <path d="M 113 22 L 70 43 M 113 26 L 80 43 M 113 30 L 91 43
                   M 114 22 L 151 40 M 114 26 L 142 41 M 114 30 L 133 42
                   M 63 35 L 44 44 M 63 35 L 81 43"
            fill="none" stroke="currentColor" strokeWidth="1.1" />
          <path d="M 40 44 L 155 39 L 155 44 L 40 49 Z
                   M 51 47 H 54 V 54 H 51 Z M 68 46 H 71 V 53 H 68 Z
                   M 86 45 H 89 V 52 H 86 Z M 105 44 H 108 V 51 H 105 Z
                   M 126 43 H 129 V 50 H 126 Z M 146 42 H 149 V 49 H 146 Z" />
          <path fillRule="evenodd" d="M 73 48 H 80 V 53 H 73 Z M 74 49 V 50.5 H 78.5 V 49 Z
                                     M 111 46.5 H 119 V 51 H 111 Z M 112 47.5 V 49 H 117.5 V 47.5 Z" />
          <path d="M 42 54 L 153 49" fill="none" stroke="currentColor" strokeWidth="1.1" />
        </g>
      </g>
      <rect x="52" y="58" width="92" height="26" fill="currentColor" mask="url(#contact-stamp-wordmark)" />
      <text textAnchor="middle" fill="currentColor" fontFamily="ui-monospace, monospace"
        fontSize="14.5" fontWeight="500" letterSpacing=".3">
        <textPath href="#contact-stamp-date" startOffset="50%">{date}</textPath>
      </text>
    </svg>
    </button>
  );
}

const QUICK_TOPICS = [
  { label: '聊聊产品', preset: '看到你做的产品，想聊聊使用体验或想法：' },
  { label: '营销交流', preset: '手头有个营销项目或想法，想和你交流一下：' },
  { label: '交个朋友', preset: '很喜欢你的主页和内容，来打个招呼交个朋友：' },
];

export const ContactSection: React.FC<ContactSectionProps> = ({ logoUrl, draft, setDraft }) => {
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const { message: messageText, topic: activeTopic } = draft;
  const receipt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (status !== 'success' || !receipt.current) return;
    receipt.current.focus({ preventScroll: true });
    const rect = receipt.current.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      receipt.current.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }, [status]);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const handlePickTopic = (label: string, preset: string) => {
    const field = messageRef.current;
    if (!field) return;
    const canPrefill = !messageText || QUICK_TOPICS.some(t => t.label === activeTopic && t.preset === messageText);
    const start = canPrefill ? preset.length : field.selectionStart;
    const end = canPrefill ? preset.length : field.selectionEnd;
    setDraft({ ...draft, topic: label, message: canPrefill ? preset : messageText });
    field.focus();
    requestAnimationFrame(() => field.setSelectionRange(start, end));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === 'submitting') return;
    setStatus('submitting');
    setErrorMessage('');
    
    const formData = new FormData(e.currentTarget);
    const data = {
        name: formData.get('name'),
        email: formData.get('email'),
        message: messageText
    };

    try {
        const res = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await res.json();

        if (res.ok && result.success === true) {
            setDraft(current => current === draft ? emptyDraft : current);
            setStatus('success');
        } else {
            console.error('Contact Form Error:', result);
            setStatus('error');
            setErrorMessage(result.details || result.error || 'Failed to send message');
        }
    } catch (err: any) {
        console.error('Network Error:', err);
        setStatus('error');
        setErrorMessage(err.message || 'Network connection failed');
    }
  };

  return (
    <section id="contact" className="page-enter-soft sm:mb-8 w-full">
       
       <div className="flex items-end gap-4 mb-4 px-2">
         <h2 className="font-serif text-[1.35rem] font-medium leading-tight text-ink">给我留言</h2>
         <span className="font-mono text-xs text-stone-500 mb-1">/ CONTACT</span>
      </div>

      <div>
        <div className="h-3 w-full jagged-top bg-paper"></div>
        
        <TicketBase color="bg-transparent" className="rounded-none">
            {/* Form Section */}
            <div className="contact-paper ticket-notch-b bg-paper p-8 pb-12 relative max-[359px]:px-4">
                {status !== 'success' && (
                    <div className="-mt-5 -mr-3 mb-5 flex items-center justify-between gap-3 max-[359px]:mr-0 max-[359px]:gap-1.5">
                        <div className="min-w-0 flex-1">
                            <p className="font-serif text-[15px] leading-6 text-stone-600 max-[359px]:text-sm">
                                想说什么就写个<span className="font-medium text-ink">留言便签</span>吧
                            </p>
                            <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="快捷留言话题">
                                {QUICK_TOPICS.map((topic) => {
                                    const isSelected = activeTopic === topic.label;
                                    return (
                                        <button
                                            key={topic.label}
                                            type="button"
                                            disabled={status === 'submitting'}
                                            aria-pressed={isSelected}
                                            onClick={() => handlePickTopic(topic.label, topic.preset)}
                                            className={`rounded-full border px-2.5 py-0.5 font-serif text-[11px] leading-5 transition-all duration-150 active:scale-[0.97] ${
                                                isSelected
                                                    ? 'border-ink bg-ink text-paper'
                                                    : 'border-stone-300/80 bg-stone-50/60 text-stone-500 hover:border-brand-accent hover:text-ink'
                                            }`}
                                        >
                                            {topic.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        <ContactPostmark delivered={false} />
                    </div>
                )}

                {status === 'success' ? (
                    <div ref={receipt} role="status" tabIndex={-1} className="delivery-receipt flex flex-col items-center py-10 text-center outline-none">
                        <span className="font-mono text-[10px] tracking-[.18em] text-stone-500">PANZHIMING.COM · RECEIPT</span>
                        <div aria-hidden="true" className="my-5 w-full border-t border-dashed border-stone-300" />
                        <ContactPostmark delivered />
                        <h3 className="mt-4 font-serif text-xl font-medium">投递成功</h3>
                        <p className="mt-2 font-mono text-[10px] tracking-[.12em] text-stone-500">THANK YOU FOR YOUR MESSAGE</p>
                        <button
                            type="button"
                            onClick={() => {
                                setStatus('idle');
                            }}
                            className="mt-6 border-b border-dashed border-stone-400 pb-0.5 font-serif text-xs text-stone-500 transition-colors hover:border-ink hover:text-ink"
                        >
                            再写一张便签
                        </button>
                    </div>
                ) : (
                    <form className="contact-form space-y-8" aria-busy={status === 'submitting'} onSubmit={handleSubmit}>

                        <div className="space-y-2">
                            <label id="contact-name" className="text-[9px] font-mono uppercase tracking-widest text-stone-400 block">Name / 姓名 <span aria-hidden="true">*</span></label>
                            <input 
                                name="name"
                                aria-labelledby="contact-name"
                                readOnly={status === 'submitting'}
                                value={draft.name}
                                onChange={e => setDraft({ ...draft, name: e.target.value })}
                                type="text" 
                                required
                                className="w-full bg-transparent border-b border-stone-200 focus:border-ink outline-none py-1 font-serif text-lg text-ink placeholder-stone-200 transition-colors"
                                placeholder="你的名字"
                            />
                        </div>
                        
                        <div className="space-y-2">
                            <label id="contact-email" className="text-[9px] font-mono uppercase tracking-widest text-stone-400 block">Email / 邮箱 <span aria-hidden="true">*</span></label>
                            <input 
                                name="email"
                                aria-labelledby="contact-email"
                                readOnly={status === 'submitting'}
                                value={draft.email}
                                onChange={e => setDraft({ ...draft, email: e.target.value })}
                                type="email" 
                                required
                                className="w-full bg-transparent border-b border-stone-200 focus:border-ink outline-none py-1 font-serif text-lg text-ink placeholder-stone-200 transition-colors"
                                placeholder="yourname@example.com"
                            />
                        </div>

                        <div className="space-y-2">
                            <label id="contact-message" className="text-[9px] font-mono uppercase tracking-widest text-stone-400 block">Message / 留言 <span aria-hidden="true">*</span></label>
                            <textarea 
                                ref={messageRef}
                                name="message"
                                aria-labelledby="contact-message"
                                readOnly={status === 'submitting'}
                                required
                                rows={4}
                                value={messageText}
                                onChange={e => setDraft({ ...draft, message: e.target.value })}
                                className="w-full bg-stone-50/50 border border-stone-200 focus:border-ink outline-none p-4 font-serif text-base text-ink placeholder-stone-300 resize-none rounded-sm transition-colors mt-2"
                                placeholder="写下你的想法..."
                            />
                        </div>

                        {status === 'error' && (
                            <div className="bg-red-50 text-red-600 text-xs p-3 rounded-sm flex items-start gap-2">
                                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                                <div>
                                    <p className="font-bold mb-1">发送失败</p>
                                    <p className="opacity-80 font-mono whitespace-pre-wrap leading-relaxed">{errorMessage}</p>
                                </div>
                            </div>
                        )}

                        <button 
                            type="submit"
                            disabled={status === 'submitting'}
                            className="w-full bg-ink text-paper font-mono uppercase text-xs py-4 tracking-[0.2em] hover:bg-brand-accent transition-colors flex items-center justify-center gap-2 mt-4 group disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {status === 'submitting' ? (
                                <>
                                    <span>投递中…</span>
                                    <Loader2 size={12} className="animate-spin" />
                                </>
                            ) : (
                                <>
                                    <span>发送留言</span>
                                    <Send size={12} className="group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </button>
                    </form>
                )}
            </div>

            {/* Slogan Stub (Bottom Section) */}
            <div className="ticket-notch-t relative bg-paper-dark p-8 text-center text-ink">

                 <div className="my-6">
                     {/* Updated: 字体改为 font-sans (XiXianTingMingTi), 字号改小一号 (text-lg sm:text-xl) */}
                     <p className="font-sans font-normal text-lg sm:text-xl tracking-widest mb-3 opacity-90">
                        有时痴迷科技，有时沉溺文艺。
                     </p>
                     
                     {/* Signature */}
                     <div className="mt-4 flex justify-center opacity-80">
                         {logoUrl ? (
                             <img src={logoUrl} alt="Signature" className="brand-signature-img h-10 w-auto object-contain opacity-[0.68] brightness-75 contrast-90 mix-blend-multiply" />
                         ) : (
                             <span className="font-serif italic text-sm">先见志明</span>
                         )}
                     </div>
                 </div>

                 {/* Barcode Section */}
                            <div className="mt-8 pt-4 border-t border-stone-500/10 flex justify-between items-center opacity-40 gap-2">
                     <span className="font-mono text-[8px] text-stone-600 whitespace-nowrap"><a className="text-color" href="https://panzhiming.com">WWW.PANZHIMING.COM</a></span>
                     <div className="flex-grow flex justify-center overflow-hidden">
                        <BarcodeHorizontal className="h-6 w-auto max-w-[120px] mix-blend-multiply" />
                     </div>
                     <span className="font-mono text-[8px] text-stone-600 whitespace-nowrap"><a className="text-color" href="https://beian.miit.gov.cn" target="_blank" rel="noopener noreferrer">陕ICP备2026004104号</a></span>
                 </div>
            </div>

        </TicketBase>
        
        {/* Bottom Edge */}
        <div className="h-3 w-full jagged-bottom bg-paper-dark"></div>
      </div>
    </section>
  );
};
