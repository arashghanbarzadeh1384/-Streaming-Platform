"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CheckCircle2, CreditCard, Crown, Loader2, Minus, RotateCcw, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SectionHeading } from "@/components/shared/section-heading";
import { useAppStore } from "@/stores/app-store";
import { formatCurrency, formatNumber } from "@/lib/formatters";
import { cn, sleep } from "@/lib/utils";

type CheckoutState = "summary" | "processing" | "success" | "failed";

const comparisonRows = [
  { label: "کیفیت تصویر", values: ["HD 720p", "Full HD 1080p", "4K HDR", "4K HDR"] },
  { label: "دستگاه هم‌زمان", values: ["۱", "۲", "۴", "۴"] },
  { label: "دانلود آفلاین", values: [false, true, true, true] },
  { label: "صدای فراگیر", values: [false, true, true, true] },
  { label: "بدون تبلیغات", values: [false, true, true, true] },
  { label: "دسترسی زودهنگام به اورجینال", values: [false, false, true, true] },
  { label: "پشتیبانی ویژه", values: [false, false, true, true] },
];

export function PlansContent() {
  const plans = useAppStore((state) => state.plans);
  const selectedPlanId = useAppStore((state) => state.selectedPlanId);
  const selectPlan = useAppStore((state) => state.selectPlan);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutState, setCheckoutState] = useState<CheckoutState>("summary");
  const [method, setMethod] = useState("card");
  const selectedId = selectedPlanId ?? "plan-standard";
  const selected = plans.find((plan) => plan.id === selectedId) ?? plans[1] ?? plans[0];

  function choose(planId: string, name: string) {
    selectPlan(planId);
    toast.success(`پلن «${name}» انتخاب شد.`);
  }

  function openCheckout() {
    setCheckoutState("summary");
    setCheckoutOpen(true);
  }

  async function pay(shouldFail = false) {
    setCheckoutState("processing");
    await sleep(1100);
    setCheckoutState(shouldFail ? "failed" : "success");
    if (!shouldFail) toast.success("پرداخت نمایشی با موفقیت انجام شد.");
  }

  return (
    <div className="container-page pb-12 pt-28">
      <div className="mx-auto max-w-3xl text-center">
        <Badge variant="secondary" className="mb-3"><Crown className="size-3" /> اشتراک پرده</Badge>
        <h1 className="text-balance text-3xl font-black tracking-tight sm:text-5xl">یک اشتراک، بی‌نهایت قصه</h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-8 text-muted">پلن مناسب خود را انتخاب کنید. همه پلن‌ها شامل دسترسی کامل به کاتالوگ، زیرنویس فارسی و لغو در هر زمان هستند.</p>
        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-success/20 bg-success/8 px-4 py-2 text-xs text-success"><ShieldCheck className="size-4" /> پرداخت این نسخه کاملاً نمایشی است و هیچ مبلغی کسر نمی‌شود.</div>
      </div>

      <div className="mt-12 grid gap-4 lg:grid-cols-4">
        {plans.map((plan) => {
          const active = plan.id === selected.id;
          return (
            <article key={plan.id} className={cn("relative flex flex-col rounded-3xl border bg-surface/60 p-6 transition-all", active ? "border-primary/60 shadow-[0_20px_60px_-30px_color-mix(in_srgb,var(--primary)_65%,transparent)]" : "border-border hover:-translate-y-1 hover:border-border-strong")}>
              {plan.popular && <Badge className="absolute -top-3 start-1/2 -translate-x-1/2 shadow-lg">محبوب‌ترین انتخاب</Badge>}
              {active && <span className="absolute end-5 top-5 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="size-3.5" /></span>}
              <div className="flex size-11 items-center justify-center rounded-2xl border" style={{ borderColor: `${plan.accent}55`, backgroundColor: `${plan.accent}18`, color: plan.accent }}><Crown className="size-5" /></div>
              <h2 className="mt-5 text-xl font-black">{plan.name}</h2>
              <p className="mt-2 min-h-12 text-sm leading-6 text-muted">{plan.description}</p>
              <div className="mt-5 border-y border-border py-5">
                <span className="text-3xl font-black">{formatNumber(plan.price)}</span>
                <span className="ms-2 text-xs text-muted">تومان / {plan.period === "monthly" ? "ماه" : "سال"}</span>
                {plan.period === "yearly" && <p className="mt-2 text-xs text-success">معادل ماهانه {formatCurrency(Math.round(plan.price / 12))}</p>}
              </div>
              <ul className="mt-5 flex-1 space-y-3">
                {plan.features.map((feature) => <li key={feature} className="flex items-start gap-2 text-sm text-foreground/80"><Check className="mt-0.5 size-4 shrink-0 text-primary" /> {feature}</li>)}
              </ul>
              <Button className="mt-6 w-full" variant={active ? "default" : "secondary"} onClick={() => choose(plan.id, plan.name)}>
                {active ? <><Check /> انتخاب‌شده</> : "انتخاب این پلن"}
              </Button>
            </article>
          );
        })}
      </div>

      <div className="mt-16 grid gap-8 lg:grid-cols-[1fr_340px]">
        <section>
          <SectionHeading title="مقایسه کامل امکانات" subtitle="تفاوت پلن‌ها را در یک نگاه ببینید." />
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface/50">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-2/60">
                  <th className="p-4 text-start font-semibold text-muted">امکانات</th>
                  {plans.map((plan) => <th key={plan.id} className={cn("p-4 text-center font-bold", plan.id === selected.id && "text-primary")}>{plan.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row) => (
                  <tr key={row.label} className="border-b border-border last:border-0">
                    <td className="p-4 font-medium text-foreground/85">{row.label}</td>
                    {row.values.map((value, index) => (
                      <td key={plans[index].id} className={cn("p-4 text-center", plans[index].id === selected.id && "bg-primary/5")}>
                        {typeof value === "boolean" ? value ? <Check className="mx-auto size-4 text-success" /> : <Minus className="mx-auto size-4 text-muted-2" /> : <span className="font-medium">{value}</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-3xl border border-primary/25 bg-gradient-to-b from-primary/10 to-surface p-6">
            <p className="text-xs font-semibold text-primary">خلاصه اشتراک</p>
            <div className="mt-4 flex items-center justify-between">
              <div><h2 className="text-xl font-black">{selected.name}</h2><p className="mt-1 text-xs text-muted">{selected.quality} · {formatNumber(selected.screens)} دستگاه</p></div>
              <Badge variant="secondary">{selected.period === "monthly" ? "ماهانه" : "سالانه"}</Badge>
            </div>
            <div className="my-5 space-y-3 border-y border-border py-5 text-sm">
              <div className="flex justify-between"><span className="text-muted">مبلغ پلن</span><span>{formatCurrency(selected.price)}</span></div>
              <div className="flex justify-between"><span className="text-muted">مالیات (نمایشی)</span><span>{formatCurrency(0)}</span></div>
              <div className="flex justify-between text-base font-black"><span>مبلغ قابل پرداخت</span><span className="text-primary">{formatCurrency(selected.price)}</span></div>
            </div>
            <Button size="lg" className="w-full" onClick={openCheckout}><CreditCard /> ادامه به پرداخت نمایشی</Button>
            <p className="mt-3 text-center text-[11px] leading-5 text-muted-2">با ادامه، قوانین اشتراک را می‌پذیرید. هیچ پرداخت واقعی انجام نمی‌شود.</p>
          </div>
        </aside>
      </div>

      <section className="mx-auto mt-16 max-w-3xl">
        <SectionHeading title="پرسش‌های پرتکرار" subtitle="هر چیزی که پیش از انتخاب اشتراک بهتر است بدانید." className="justify-center text-center" />
        <Accordion type="single" collapsible className="rounded-2xl border border-border bg-surface/50 px-5">
          <AccordionItem value="cancel"><AccordionTrigger>می‌توانم هر زمان اشتراک را لغو کنم؟</AccordionTrigger><AccordionContent>بله. اشتراک تا پایان دوره فعال می‌ماند و پس از آن تمدید نمی‌شود. در این نسخه نمایشی، مدیریت اشتراک واقعی وجود ندارد.</AccordionContent></AccordionItem>
          <AccordionItem value="devices"><AccordionTrigger>هم‌زمان روی چند دستگاه می‌توانم تماشا کنم؟</AccordionTrigger><AccordionContent>بسته به پلن، از یک تا چهار دستگاه هم‌زمان. پلن پریمیوم و سالانه بیشترین انعطاف را دارند.</AccordionContent></AccordionItem>
          <AccordionItem value="download"><AccordionTrigger>آیا دانلود آفلاین در دسترس است؟</AccordionTrigger><AccordionContent>در پلن استاندارد، پریمیوم و سالانه بله. دانلود واقعی در این دمو پیاده‌سازی نشده و صرفاً یک قابلیت محصولی است.</AccordionContent></AccordionItem>
          <AccordionItem value="payment"><AccordionTrigger>پرداخت در این نسخه چگونه است؟</AccordionTrigger><AccordionContent>پرداخت کاملاً نمایشی است. صفحه تسویه، موفقیت و خطا فقط برای نمایش جریان UX ساخته شده‌اند و هیچ درگاه بانکی متصل نیست.</AccordionContent></AccordionItem>
        </Accordion>
      </section>

      <Dialog open={checkoutOpen} onOpenChange={(value) => { if (checkoutState !== "processing") setCheckoutOpen(value); }}>
        <DialogContent className="max-w-lg">
          {checkoutState === "summary" && (
            <>
              <DialogHeader><DialogTitle>تسویه نمایشی</DialogTitle><DialogDescription>این صفحه فقط پیش‌نمایش تجربه پرداخت است؛ هیچ تراکنش واقعی انجام نمی‌شود.</DialogDescription></DialogHeader>
              <div className="rounded-2xl border border-border bg-surface-2/60 p-4">
                <div className="flex items-center justify-between"><div><p className="text-sm font-bold">{selected.name}</p><p className="mt-1 text-xs text-muted">{selected.quality} · {formatNumber(selected.screens)} دستگاه هم‌زمان</p></div><span className="font-black text-primary">{formatCurrency(selected.price)}</span></div>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">روش پرداخت نمایشی</p>
                <RadioGroup value={method} onValueChange={setMethod} className="grid gap-2">
                  {[{ value: "card", label: "کارت بانکی نمایشی", desc: "شبیه‌سازی درگاه اینترنتی" }, { value: "wallet", label: "کیف پول پرده", desc: "موجودی نمایشی ۵۰۰٬۰۰۰ تومان" }].map((option) => (
                    <label key={option.value} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors", method === option.value ? "border-primary/50 bg-primary/8" : "border-border bg-surface-2/40")}>
                      <RadioGroupItem value={option.value} />
                      <span><span className="block text-sm font-semibold">{option.label}</span><span className="mt-0.5 block text-[11px] text-muted">{option.desc}</span></span>
                    </label>
                  ))}
                </RadioGroup>
              </div>
              <DialogFooter className="sm:justify-between">
                <Button variant="ghost" onClick={() => void pay(true)} className="text-danger">شبیه‌سازی خطای پرداخت</Button>
                <Button onClick={() => void pay(false)}><CreditCard /> پرداخت {formatCurrency(selected.price)}</Button>
              </DialogFooter>
            </>
          )}
          {checkoutState === "processing" && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="size-10 animate-spin text-primary" />
              <h2 className="mt-5 text-lg font-bold">در حال پردازش پرداخت نمایشی...</h2>
              <p className="mt-2 text-sm text-muted">لطفاً چند لحظه صبر کنید.</p>
            </div>
          )}
          {checkoutState === "success" && (
            <div className="flex flex-col items-center py-6 text-center">
              <div className="flex size-16 items-center justify-center rounded-full bg-success/12 text-success"><CheckCircle2 className="size-8" /></div>
              <h2 className="mt-4 text-xl font-black">پرداخت نمایشی موفق بود</h2>
              <p className="mt-2 max-w-sm text-sm leading-7 text-muted">اشتراک «{selected.name}» در این دمو فعال شد. کد پیگیری نمایشی: <span dir="ltr">PRD-{formatNumber(482913)}</span></p>
              <div className="mt-5 flex w-full flex-col gap-2 sm:flex-row">
                <Button asChild className="flex-1"><Link href="/" onClick={() => setCheckoutOpen(false)}>شروع تماشا <ArrowLeft /></Link></Button>
                <Button variant="secondary" onClick={() => setCheckoutOpen(false)}>بستن</Button>
              </div>
            </div>
          )}
          {checkoutState === "failed" && (
            <div className="flex flex-col items-center py-6 text-center">
              <div className="flex size-16 items-center justify-center rounded-full bg-danger/12 text-danger"><XCircle className="size-8" /></div>
              <h2 className="mt-4 text-xl font-black">پرداخت ناموفق بود</h2>
              <p className="mt-2 max-w-sm text-sm leading-7 text-muted">این خطا برای نمایش حالت ناموفق ساخته شده است. می‌توانید دوباره تلاش کنید یا روش دیگری انتخاب کنید.</p>
              <div className="mt-5 flex w-full flex-col gap-2 sm:flex-row">
                <Button className="flex-1" onClick={() => setCheckoutState("summary")}><RotateCcw /> تلاش دوباره</Button>
                <Button variant="secondary" onClick={() => setCheckoutOpen(false)}>بستن</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
