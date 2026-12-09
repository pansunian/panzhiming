import React from 'react';

// 扁平化半圆打孔，移除任何阴影，实现纯粹的切割感
export const Notch = ({ className = "" }: { className?: string }) => (
  <div 
    className={`w-8 h-8 rounded-full absolute z-30 bg-texture pointer-events-none ${className}`} 
  />
);

// 虚线装饰
export const DashedLine = ({ vertical = false, className = "" }: { vertical?: boolean, className?: string }) => (
  <div className={`${vertical ? 'h-full w-[0px] border-l' : 'w-full h-[0px] border-t'} border-dashed border-stone-300/70 ${className}`} />
);

export const TicketBase: React.FC<{ children: React.ReactNode; className?: string; color?: string; }> = ({ children, className = "", color = "bg-paper" }) => {
  return <div className={`${color} text-ink relative ${className}`}>{children}</div>;
};

const HORIZONTAL_BARS = [1,0,1,1,0,1,0,0,1,1,0,0,1,0,1,1,1,0,1,0,0,1,0,1,1,0,1,0,1,0];
const VERTICAL_BARS = [1,0,0,1,1,0,1,0,0,1,0,1,1,0,1];
const SMALL_BARS = [1,0,1,1,0,0,1,0,1,0,1,1,0,1,0,0,1,1,0,1];

export const BarcodeHorizontal = ({ className = "" }: { className?: string }) => (
    <div className={`flex justify-center gap-[3px] h-8 ${className}`}>
        {HORIZONTAL_BARS.map((wide, i) => (
            <div key={i} className={`bg-ink h-full ${wide ? 'w-[3px]' : 'w-[1px]'}`} />
        ))}
    </div>
);

export const BarcodeVertical = ({ className = "" }: { className?: string }) => (
    <div className={`flex flex-col gap-[2px] w-full h-full opacity-70 ${className}`}>
        {VERTICAL_BARS.map((tall, i) => (
            <div key={i} className={`bg-ink w-full ${tall ? 'h-2' : 'h-[2px]'}`} />
        ))}
    </div>
);

export const BarcodeSmall = ({ className = "" }: { className?: string }) => (
    <div className={`flex justify-between w-full overflow-hidden ${className}`}>
        {SMALL_BARS.map((wide, i) => (
            <div key={i} className={`bg-ink h-full ${wide ? 'w-[2px]' : 'w-[1px]'}`} />
        ))}
    </div>
);

export const FooterSignature = () => (
    <span className="flex flex-col items-center gap-1 px-4">
        <span className="whitespace-nowrap font-serif font-bold tracking-[0.3em]">先见志明</span>
        <span className="whitespace-nowrap font-mono text-[0.7em] tracking-[0.4em]">PANZHIMING.COM</span>
    </span>
);

export const TicketFooter = () => (
    <footer className="bg-paper-dark p-6 sm:p-8 mt-12 relative">
        <Notch className="-left-4 top-0 -translate-y-1/2" />
        <Notch className="-right-4 top-0 -translate-y-1/2" />
        <div className="flex justify-between items-center text-[10px] opacity-30">
            <div className="w-8 h-10 overflow-hidden shrink-0"><BarcodeVertical /></div>
            <FooterSignature />
            <div className="w-8 h-10 overflow-hidden shrink-0"><BarcodeVertical /></div>
        </div>
    </footer>
);
