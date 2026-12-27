"use client";

import { useCallback, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Ban, CheckCircle2, MoreHorizontal, RefreshCcw, Trash2, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ChartCard } from "@/components/admin/chart-card";
import { DataTable } from "@/components/admin/data-table";
import { StatCard } from "@/components/admin/stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { SUBSCRIPTION_STATUS_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate, formatNumber } from "@/lib/formatters";
import { useAppStore } from "@/stores/app-store";
import type { Subscription } from "@/types";

const tooltipStyle = {
  background: "var(--surface-3)",
  border: "1px solid var(--border-strong)",
  borderRadius: "12px",
  fontFamily: "var(--font-vazirmatn)",
  fontSize: "12px",
};

const statusColors: Record<Subscription["status"], string> = {
  active: "#4ade80",
  trial: "#fbbf24",
  expired: "#fb7185",
  cancelled: "#747274",
};

export function SubscriptionsManager() {
  const subscriptions = useAppStore((state) => state.subscriptions);
  const plans = useAppStore((state) => state.plans);
  const users = useAppStore((state) => state.users);
  const updateSubscription = useAppStore((state) => state.updateSubscription);
  const deleteSubscription = useAppStore((state) => state.deleteSubscription);
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");

  const userMap = useMemo(() => new Map(users.map((user) => [user.id, user])), [users]);
  const planMap = useMemo(() => new Map(plans.map((plan) => [plan.id, plan])), [plans]);
  const filtered = subscriptions.filter(
    (subscription) =>
      (statusFilter === "all" || subscription.status === statusFilter) &&
      (planFilter === "all" || subscription.planId === planFilter),
  );

  const activeCount = subscriptions.filter((item) => item.status === "active" || item.status === "trial").length;
  const monthlyRevenue = subscriptions
    .filter((item) => item.status === "active" || item.status === "trial")
    .reduce((sum, item) => {
      const plan = planMap.get(item.planId);
      if (!plan) return sum;
      return sum + (plan.period === "yearly" ? plan.price / 12 : plan.price);
    }, 0);
  const autoRenewCount = subscriptions.filter((item) => item.autoRenew).length;
  const expiredCount = subscriptions.filter((item) => item.status === "expired" || item.status === "cancelled").length;

  const statusData = (Object.keys(SUBSCRIPTION_STATUS_LABELS) as Subscription["status"][])
    .map((status) => ({
      name: SUBSCRIPTION_STATUS_LABELS[status],
      status,
      value: subscriptions.filter((item) => item.status === status).length,
    }))
    .filter((item) => item.value > 0);

  const planData = plans.map((plan) => ({
    name: plan.name,
    subscribers: subscriptions.filter((item) => item.planId === plan.id).length,
    revenue: subscriptions
      .filter((item) => item.planId === plan.id && (item.status === "active" || item.status === "trial"))
      .length * (plan.period === "yearly" ? plan.price / 12 : plan.price),
  }));

  const setStatus = useCallback(
    (subscription: Subscription, status: Subscription["status"]) => {
      updateSubscription({ ...subscription, status, autoRenew: status === "active" || status === "trial" });
      toast.success(`وضعیت اشتراک به «${SUBSCRIPTION_STATUS_LABELS[status]}» تغییر کرد.`);
    },
    [updateSubscription],
  );

  const columns = useMemo<ColumnDef<Subscription, unknown>[]>(
    () => [
      {
        accessorKey: "userId",
        header: "کاربر",
        cell: ({ row }) => {
          const user = userMap.get(row.original.userId);
          return (
            <div className="flex min-w-48 items-center gap-3">
              <Avatar className="size-9">
                <AvatarImage src={user?.avatar} alt="" />
                <AvatarFallback>{user?.name.slice(0, 1) ?? "ک"}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate font-semibold">{user?.name ?? "کاربر حذف‌شده"}</p>
                <p className="mt-0.5 truncate text-[11px] text-muted" dir="ltr">{user?.email ?? "—"}</p>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "planId",
        header: "پلن",
        cell: ({ row }) => {
          const plan = planMap.get(row.original.planId);
          return <div><p className="font-semibold">{plan?.name ?? "نامشخص"}</p><p className="mt-0.5 text-[11px] text-muted">{plan ? formatCurrency(plan.price) : "—"}</p></div>;
        },
      },
      { accessorKey: "status", header: "وضعیت", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: "startedAt", header: "شروع", cell: ({ row }) => <span className="whitespace-nowrap text-xs text-muted">{formatDate(row.original.startedAt, "d MMM yyyy")}</span> },
      { accessorKey: "expiresAt", header: "انقضا", cell: ({ row }) => <span className="whitespace-nowrap text-xs text-muted">{formatDate(row.original.expiresAt, "d MMM yyyy")}</span> },
      {
        id: "autoRenew",
        header: "تمدید خودکار",
        enableSorting: false,
        cell: ({ row }) => (
          <Switch
            checked={row.original.autoRenew}
            onCheckedChange={(checked) => {
              updateSubscription({ ...row.original, autoRenew: checked });
              toast.success(checked ? "تمدید خودکار فعال شد." : "تمدید خودکار غیرفعال شد.");
            }}
            aria-label={`تمدید خودکار ${userMap.get(row.original.userId)?.name ?? ""}`}
          />
        ),
      },
      {
        id: "actions",
        header: "عملیات",
        enableSorting: false,
        cell: ({ row }) => {
          const subscription = row.original;
          return (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  updateSubscription({ ...subscription, autoRenew: !subscription.autoRenew });
                  toast.success(subscription.autoRenew ? "تمدید خودکار غیرفعال شد." : "تمدید خودکار فعال شد.");
                }}
                aria-label="تغییر تمدید خودکار"
              >
                <RefreshCcw />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="عملیات اشتراک"><MoreHorizontal /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-48">
                  <DropdownMenuLabel>تغییر وضعیت</DropdownMenuLabel>
                  {(Object.keys(SUBSCRIPTION_STATUS_LABELS) as Subscription["status"][]).map((status) => (
                    <DropdownMenuItem key={status} onClick={() => setStatus(subscription, status)}>
                      {status === "active" ? <CheckCircle2 /> : status === "cancelled" ? <Ban /> : <WalletCards />}
                      {SUBSCRIPTION_STATUS_LABELS[status]}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                </DropdownMenuContent>
              </DropdownMenu>
              <ConfirmDialog
                trigger={<Button variant="ghost" size="icon-sm" className="text-muted hover:text-danger" aria-label="حذف اشتراک"><Trash2 /></Button>}
                title="حذف اشتراک؟"
                description="رکورد اشتراک این کاربر از داده‌های نمایشی حذف می‌شود."
                onConfirm={() => {
                  deleteSubscription(subscription.id);
                  toast.success("اشتراک حذف شد.");
                }}
              />
            </div>
          );
        },
      },
    ],
    [deleteSubscription, planMap, setStatus, updateSubscription, userMap],
  );

  return (
    <div>
      <AdminPageHeader
        title="مدیریت اشتراک‌ها"
        description="پلن‌ها، وضعیت اشتراک کاربران، تاریخ انقضا و تمدید خودکار را در یک نمای عملیاتی مدیریت کنید. همه اعداد نمایشی و از داده‌های همین نسخه محاسبه می‌شوند."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="اشتراک فعال" value={formatNumber(activeCount)} hint="فعال و آزمایشی" icon={CheckCircle2} accent="green" change={9.8} />
        <StatCard title="درآمد ماهانه تقریبی" value={formatCurrency(Math.round(monthlyRevenue))} hint="بر پایه پلن‌های نمایشی" icon={WalletCards} accent="primary" change={14.2} />
        <StatCard title="تمدید خودکار" value={formatNumber(autoRenewCount)} hint="از کل اشتراک‌ها" icon={RefreshCcw} accent="blue" change={6.4} />
        <StatCard title="منقضی یا لغوشده" value={formatNumber(expiredCount)} hint="نیازمند پیگیری" icon={Ban} accent="secondary" change={-3.1} />
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => (
          <article key={plan.id} className="rounded-2xl border border-border bg-surface/60 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold">{plan.name}</p>
                <p className="mt-1 text-[11px] text-muted">{plan.quality} · {formatNumber(plan.screens)} دستگاه</p>
              </div>
              {plan.popular && <Badge>محبوب</Badge>}
            </div>
            <p className="mt-4 text-lg font-black text-primary">{formatCurrency(plan.price)}</p>
            <p className="mt-1 text-[11px] text-muted-2">{plan.period === "yearly" ? "سالانه" : "ماهانه"}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <ChartCard title="توزیع اشتراک‌ها بر اساس پلن" description="تعداد کاربران و درآمد ماهانه تقریبی هر پلن">
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={planData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: unknown, name: unknown) => [name === "subscribers" ? `${formatNumber(Number(value ?? 0))} کاربر` : formatCurrency(Number(value ?? 0)), name === "subscribers" ? "مشترک" : "درآمد ماهانه"]} />
                <Bar dataKey="subscribers" fill="#f4b860" radius={[6, 6, 0, 0]} barSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="وضعیت اشتراک‌ها" description="سهم هر وضعیت از کل رکوردهای اشتراک">
          <div className="h-52 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={3} stroke="none">
                  {statusData.map((entry) => <Cell key={entry.status} fill={statusColors[entry.status]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(value: unknown) => [`${formatNumber(Number(value ?? 0))} اشتراک`, "تعداد"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {statusData.map((entry) => (
              <div key={entry.status} className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 text-muted"><span className="size-2 rounded-full" style={{ backgroundColor: statusColors[entry.status] }} /> {entry.name}</span>
                <span className="font-semibold">{formatNumber(entry.value)}</span>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      <div className="mt-5">
        <DataTable
          data={filtered}
          columns={columns}
          getRowId={(row) => row.id}
          searchPlaceholder="جست‌وجوی نام یا ایمیل کاربر..."
          initialSorting={[{ id: "expiresAt", desc: true }]}
          toolbar={
            <>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">همه وضعیت‌ها</SelectItem>
                  {(Object.keys(SUBSCRIPTION_STATUS_LABELS) as Subscription["status"][]).map((status) => (
                    <SelectItem key={status} value={status}>{SUBSCRIPTION_STATUS_LABELS[status]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={planFilter} onValueChange={setPlanFilter}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">همه پلن‌ها</SelectItem>
                  {plans.map((plan) => <SelectItem key={plan.id} value={plan.id}>{plan.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </>
          }
          bulkActions={(rows, clear) => (
            <>
              <Button size="sm" variant="secondary" onClick={() => { rows.forEach((item) => updateSubscription({ ...item, status: "active", autoRenew: true })); clear(); toast.success("اشتراک‌های انتخاب‌شده فعال شدند."); }}><CheckCircle2 /> فعال‌سازی</Button>
              <Button size="sm" variant="secondary" onClick={() => { rows.forEach((item) => updateSubscription({ ...item, status: "cancelled", autoRenew: false })); clear(); toast.success("اشتراک‌های انتخاب‌شده لغو شدند."); }}><Ban /> لغو اشتراک</Button>
              <ConfirmDialog trigger={<Button size="sm" variant="danger"><Trash2 /> حذف</Button>} title={`حذف ${formatNumber(rows.length)} اشتراک؟`} description="رکوردهای انتخاب‌شده از داده‌های نمایشی حذف می‌شوند." onConfirm={() => { rows.forEach((item) => deleteSubscription(item.id)); clear(); toast.success("اشتراک‌های انتخاب‌شده حذف شدند."); }} />
            </>
          )}
        />
      </div>
    </div>
  );
}
