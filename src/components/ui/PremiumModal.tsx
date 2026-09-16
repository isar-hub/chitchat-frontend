import { useState } from 'react';
import { ChevronDown, Gem, X } from 'lucide-react';

interface PremiumModalProps { isOpen: boolean; onClose: () => void; }

const plans = [
  { name: 'Elite plan', monthly: 4.99 },
  { name: 'Elite+ Plan', monthly: 8.99, featured: true },
];

export function PremiumModal({ isOpen, onClose }: PremiumModalProps) {
  const [yearly, setYearly] = useState(false);
  const [openPlan, setOpenPlan] = useState<number | null>(null);
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] overflow-y-auto bg-[#2a1021] text-white">
      <header className="flex h-[123px] items-center justify-between bg-gradient-to-r from-[#a81652] to-[#df0d6a] px-4 sm:px-8">
        <h2 className="text-2xl font-bold">Premium</h2>
        <div className="rounded-full bg-white/10 p-3 text-[#ffd5e6]"><Gem size={30} fill="currentColor" /></div>
        <button onClick={onClose} aria-label="Close premium" className="rounded-full p-2 text-white/90 hover:bg-white/10"><X size={34} strokeWidth={3} /></button>
      </header>
      <main className="mx-auto w-full max-w-[620px] px-6 py-9 pb-16">
        <h3 className="text-center text-3xl font-semibold">Pick a plan</h3>
        <p className="mt-5 text-center text-xl text-white/90">Choose what works best for you</p>
        <div className="mx-auto mt-12 flex w-fit rounded-xl bg-[#791945] p-2 text-xl">
          <button onClick={() => setYearly(false)} className={`rounded-md px-3 py-2 ${!yearly ? 'bg-[#ca4479] text-white' : 'text-white/55'}`}>Monthly</button>
          <button onClick={() => setYearly(true)} className={`rounded-md px-3 py-2 ${yearly ? 'bg-[#ca4479] text-white' : 'text-white/55'}`}>✧ yearly <span className="rounded bg-[#ca4479] px-1.5 py-0.5 text-white">16% off</span></button>
        </div>
        <div className="mt-12 space-y-8">
          {plans.map((plan, index) => {
            const price = yearly ? (plan.monthly * 10).toFixed(2) : plan.monthly.toFixed(2);
            return <section key={plan.name} className={`rounded-[24px] bg-[#781743] p-4 sm:p-6 ${plan.featured ? 'border-2 border-[#ed1764] shadow-[0_0_12px_#e31865]' : ''}`}>
              <h4 className="text-2xl font-bold text-[#ff5b9b]">{plan.name}</h4>
              <p className="mt-4 text-4xl font-bold">${price}<span className="text-3xl font-normal">/{yearly ? 'year' : 'month'}</span></p>
              <p className="mt-2 text-white/85">Billed {yearly ? 'yearly' : 'monthly'}</p>
              <button onClick={onClose} className="mt-8 w-full rounded-md bg-[#e70e61] py-3 text-2xl font-semibold hover:bg-[#f42173]">Subscribe</button>
              <p className="mt-5 text-lg text-white/90">switch to {yearly ? 'monthly' : 'yearly'} billing {yearly ? '' : 'save 16%'}</p>
              <button onClick={() => setOpenPlan(openPlan === index ? null : index)} className="mt-6 flex w-full items-center justify-between text-left text-xl">what’s included ? <ChevronDown className={openPlan === index ? 'rotate-180' : ''} /></button>
              {openPlan === index && <ul className="mt-3 space-y-1 border-t border-white/15 pt-3 text-white/85"><li>Gender matching</li><li>Priority matching queue</li><li>Premium profile badge</li></ul>}
            </section>;
          })}
        </div>
      </main>
    </div>
  );
}
