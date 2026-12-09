
import React, { useState, useEffect, useCallback } from 'react';

import {
  getSocietyMaintenanceRecords,
  recordMaintenancePayment,
  markFeePaid,
  getSocietyExpenses,
  addSocietyExpense,
  approveSocietyExpense,
  getSocietyContributions
} from '../../data/mockFinance';

import {
  Wallet,
  IndianRupee,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle2,
  Search,
  Download,
  Building2,
  Plus,
  X,
  PieChart,
  BarChart3,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownRight,
  UserCheck,
  RefreshCw,
  Info,
  Heart
} from 'lucide-react';

import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';

const ManageFees = () => {
  const { user } = useAuth();

  const adminSociety =
    user?.society || user?.communityName || 'Gandhi Colony';

  const adminSocietyCode = user?.societyCode || (
    adminSociety === 'Gandhi Colony'
      ? 'GC-101'
      : adminSociety === 'Shayam Nagar'
        ? 'SN-202'
        : 'DV-303'
  );

  // Active tabs:
  // collections | expenses | overview | contributions
  const [activeTab, setActiveTab] = useState('collections');

  // Financial records
  const [records, setRecords] = useState(() =>
    getSocietyMaintenanceRecords(adminSocietyCode, adminSociety)
  );

  const [expenses, setExpenses] = useState(() =>
    getSocietyExpenses(adminSocietyCode, adminSociety)
  );

  const [contributions, setContributions] = useState([]);

  // Search and filters
  const [feesSearch, setFeesSearch] = useState('');
  const [feesFilter, setFeesFilter] = useState('All');

  const [expenseSearch, setExpenseSearch] = useState('');
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState('All');

  // Modals
  const [isRecordPaymentModalOpen, setIsRecordPaymentModalOpen] =
    useState(false);

  const [isAddExpenseModalOpen, setIsAddExpenseModalOpen] =
    useState(false);

  // Toast
  const [toastMsg, setToastMsg] = useState(null);

  // Maintenance payment form
  const [paymentForm, setPaymentForm] = useState({
    recordId: '',
    name: '',
    unit: '',
    amount: '3500',
    method: 'Cash (Received at RWA Office)',
    notes: ''
  });

  // Expense form
  const [expenseForm, setExpenseForm] = useState({
    category: 'Repairs & Plumbing',
    vendor: '',
    invoiceNo: '',
    amount: '',
    method: 'Bank Transfer',
    notes: ''
  });

  const showToast = (text, type = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Reload all financial information
  const reloadData = useCallback(() => {
    const updatedRecords = getSocietyMaintenanceRecords(
      adminSocietyCode,
      adminSociety
    );

    const updatedExpenses = getSocietyExpenses(
      adminSocietyCode,
      adminSociety
    );

    const updatedContributions = getSocietyContributions(
      adminSocietyCode,
      adminSociety
    );

    setRecords(updatedRecords);
    setExpenses(updatedExpenses);
    setContributions(updatedContributions);
  }, [adminSocietyCode, adminSociety]);

  // Listen for updates from resident and admin portals
  useEffect(() => {
    reloadData();

    const handleSync = () => {
      reloadData();
    };

    window.addEventListener('sociosphere_users_updated', handleSync);
    window.addEventListener('sociosphere_finance_updated', handleSync);
    window.addEventListener('sociosphere_contributions_updated', handleSync);
    window.addEventListener('storage', handleSync);

    return () => {
      window.removeEventListener('sociosphere_users_updated', handleSync);
      window.removeEventListener('sociosphere_finance_updated', handleSync);
      window.removeEventListener('sociosphere_contributions_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [reloadData]);

  // Maintenance calculations
  const totalCollected = records
    .filter(r => r.status === 'Paid')
    .reduce((acc, r) => acc + Number(r.amount || 0), 0);

  const pendingDues = records
    .filter(r => r.status !== 'Paid')
    .reduce((acc, r) => acc + Number(r.amount || 0), 0);

  const totalDuesExpected = totalCollected + pendingDues;

  const collectionRate = totalDuesExpected > 0
    ? Math.round((totalCollected / totalDuesExpected) * 100)
    : 100;

  // Expense calculations
  const totalSpent = expenses
    .filter(e => e.status === 'Paid')
    .reduce((acc, e) => acc + Number(e.amount || 0), 0);

  const pendingInvoices = expenses
    .filter(e => e.status !== 'Paid')
    .reduce((acc, e) => acc + Number(e.amount || 0), 0);

  const monthlyBudget = adminSocietyCode === 'SN-202'
    ? 140000
    : 160000;

  const budgetUtilization = monthlyBudget > 0
    ? Math.round((totalSpent / monthlyBudget) * 100)
    : 0;

  // Reserve and balance calculations
  const netMonthlyCashflow = totalCollected - totalSpent;

  // Existing reserve amount.
const baseReserveFundBalance =
  adminSocietyCode === 'SN-202' ? 390000 : 480000;

// Add contributions specifically made towards the Emergency Reserve Fund.
const reserveFundContributions = contributions
  .filter(item => item.projectId === 'reserve')
  .reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  );

const reserveFundBalance =
  baseReserveFundBalance + reserveFundContributions;
  // Contribution calculations
  // Contributions are kept separate from maintenance and expenses.
  const totalContributions = contributions.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  // Filter maintenance records
  const filteredRecords = records.filter(r => {
    if (feesFilter !== 'All' && r.status !== feesFilter) {
      return false;
    }

    if (feesSearch.trim()) {
      const q = feesSearch.toLowerCase();

      return (
        (r.name && r.name.toLowerCase().includes(q)) ||
        (r.unit && r.unit.toLowerCase().includes(q)) ||
        (r.id && r.id.toLowerCase().includes(q))
      );
    }

    return true;
  });

  // Filter expenses
  const filteredExpenses = expenses.filter(e => {
    if (
      expenseCategoryFilter !== 'All' &&
      e.category !== expenseCategoryFilter
    ) {
      return false;
    }

    if (expenseSearch.trim()) {
      const q = expenseSearch.toLowerCase();

      return (
        (e.vendor && e.vendor.toLowerCase().includes(q)) ||
        (e.category && e.category.toLowerCase().includes(q)) ||
        (e.invoiceNo && e.invoiceNo.toLowerCase().includes(q))
      );
    }

    return true;
  });

  // Maintenance actions
  const handleMarkPaid = (id, name) => {
    const updated = markFeePaid(adminSocietyCode, id, name);

    setRecords(updated);

    showToast(
      `Payment recorded as Paid for ${name}! Receipt generated.`
    );
  };

  const handleSendReminder = (name, unit) => {
    showToast(
      `Due payment reminder notice sent to ${name} (${unit}).`
    );
  };

  const handleRecordPaymentSubmit = (e) => {
    e.preventDefault();

    if (!paymentForm.name.trim()) return;

    const updated = recordMaintenancePayment(adminSocietyCode, {
      ...paymentForm,
      society: adminSociety
    });

    setRecords(updated);
    setIsRecordPaymentModalOpen(false);

    setPaymentForm({
      recordId: '',
      name: '',
      unit: '',
      amount: '3500',
      method: 'Cash (Received at RWA Office)',
      notes: ''
    });

    showToast(
      `Payment of ₹${paymentForm.amount || 3500} recorded for ${paymentForm.name}! Receipt generated.`
    );
  };

  // Expense actions
  const handleApproveBill = (id, vendor) => {
    const updated = approveSocietyExpense(adminSocietyCode, id);

    setExpenses(updated);

    showToast(
      `Vendor invoice for ${vendor} approved & payout authorized!`
    );
  };

  const handleAddExpenseSubmit = (e) => {
    e.preventDefault();

    if (!expenseForm.vendor.trim() || !expenseForm.amount) return;

    const updated = addSocietyExpense(adminSocietyCode, {
      ...expenseForm,
      society: adminSociety
    });

    setExpenses(updated);
    setIsAddExpenseModalOpen(false);

    setExpenseForm({
      category: 'Repairs & Plumbing',
      vendor: '',
      invoiceNo: '',
      amount: '',
      method: 'Bank Transfer',
      notes: ''
    });

    showToast(
      `Expense of ₹${expenseForm.amount} logged for ${expenseForm.vendor}!`
    );
  };

  // Export complete financial audit
  const exportFullAuditReport = () => {
    const contributionLines = contributions.map(item => {
      const contributor = item.isAnonymous
        ? 'Anonymous'
        : item.name || item.residentName || 'Resident';

      return `${(item.id || '').padEnd(20)} | ${contributor.padEnd(22)} | ${(item.project || item.projectName || '').padEnd(25)} | ₹${Number(item.amount || 0).toLocaleString('en-IN')} | ${item.date || 'N/A'}`;
    });

    const lines = [
      '================================================================================',
      `SOCIOSPHERE COMPREHENSIVE FINANCIAL AUDIT - ${adminSociety.toUpperCase()} (${adminSocietyCode})`,
      `Generated: ${new Date().toLocaleString()} | Officer: ${user?.name || 'Administrator'}`,
      '================================================================================',
      '',
      '--- FINANCIAL HEALTH SUMMARY ---',
      `Total Maintenance Inflow Collected : ₹${totalCollected.toLocaleString('en-IN')}`,
      `Total Outstanding Resident Dues    : ₹${pendingDues.toLocaleString('en-IN')}`,
      `Total Colony Operating Outflow     : ₹${totalSpent.toLocaleString('en-IN')}`,
      `Pending Vendor Invoices Awaiting   : ₹${pendingInvoices.toLocaleString('en-IN')}`,
      `Monthly Operational Budget Cap     : ₹${monthlyBudget.toLocaleString('en-IN')} (${budgetUtilization}% used)`,
      `Current Month Net Operating Balance: ₹${netMonthlyCashflow.toLocaleString('en-IN')}`,
      `Society Emergency Reserve Pool     : ₹${reserveFundBalance.toLocaleString('en-IN')}`,
      `Total Resident Contributions      : ₹${totalContributions.toLocaleString('en-IN')}`,
      '',
      `--- SECTION 1: MAINTENANCE COLLECTIONS (${records.length} records) ---`,
      'TXN ID | RESIDENT NAME | UNIT | AMOUNT | STATUS | METHOD | RECEIPT | DATE',
      '--------------------------------------------------------------------------------',
      ...records.map(r =>
        `${r.id || ''} | ${r.name || ''} | ${r.unit || ''} | ₹${Number(r.amount || 0).toLocaleString('en-IN')} | ${r.status || ''} | ${r.method || ''} | ${r.receiptNo || 'N/A'} | ${r.date || 'N/A'}`
      ),
      '',
      `--- SECTION 2: COLONY EXPENSES (${expenses.length} records) ---`,
      'EXP ID | CATEGORY | VENDOR | INVOICE | AMOUNT | STATUS | METHOD',
      '--------------------------------------------------------------------------------',
      ...expenses.map(e =>
        `${e.id || ''} | ${e.category || ''} | ${e.vendor || ''} | ${e.invoiceNo || ''} | ₹${Number(e.amount || 0).toLocaleString('en-IN')} | ${e.status || ''} | ${e.method || ''}`
      ),
      '',
      `--- SECTION 3: RESIDENT CONTRIBUTIONS (${contributions.length} records) ---`,
      'CONTRIBUTION ID | CONTRIBUTOR | PROJECT | AMOUNT | DATE',
      '--------------------------------------------------------------------------------',
      ...contributionLines,
      '',
      '================================================================================',
      'AUDIT VERIFICATION: SocioSphere Society Financial Ledger',
      '================================================================================'
    ];

    const blob = new Blob(
      [lines.join('\n')],
      { type: 'text/plain;charset=utf-8' }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = `audit-statement-${adminSociety.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.txt`;

    a.click();

    URL.revokeObjectURL(url);

    showToast('Comprehensive Society Audit Statement exported successfully!');
  };

  return (
    <div className="space-y-8 pb-14">

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Finance & Maintenance Hub
            </h1>

            <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Building2 size={12} />
              {adminSociety} ({adminSocietyCode})
            </span>

            <span className="rounded-full bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-[11px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">
              <UserCheck size={12} />
              {records.length} Units Enrolled
            </span>
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage maintenance collections, vendor bills, society reserves and resident contributions.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="secondary"
            onClick={reloadData}
            title="Refresh database records"
            className="flex items-center gap-1.5 text-xs font-bold"
          >
            <RefreshCw size={14} />
            Sync
          </Button>

          <Button
            variant="secondary"
            onClick={exportFullAuditReport}
            className="flex items-center gap-1.5 text-xs font-bold"
          >
            <Download size={14} />
            Export Audit
          </Button>

          {activeTab === 'expenses' ? (
            <Button
              onClick={() => setIsAddExpenseModalOpen(true)}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
            >
              <Plus size={16} />
              Log Vendor Bill
            </Button>
          ) : activeTab === 'collections' ? (
            <Button
              onClick={() => {
                setPaymentForm({
                  recordId: '',
                  name: '',
                  unit: '',
                  amount: '3500',
                  method: 'Cash (Received at RWA Office)',
                  notes: ''
                });

                setIsRecordPaymentModalOpen(true);
              }}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
            >
              <Plus size={16} />
              Record Offline Payment
            </Button>
          ) : null}
        </div>
      </div>

      {/* TOAST */}
      {toastMsg && (
        <div className={`p-4 rounded-xl border flex items-center justify-between shadow-sm ${
          toastMsg.type === 'success'
            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
            : 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 text-blue-900 dark:text-blue-200'
        }`}>
          <div className="flex items-center gap-2">
            {toastMsg.type === 'success' ? (
              <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
            ) : (
              <Info size={18} className="text-blue-500 shrink-0" />
            )}

            <span className="font-semibold text-sm">
              {toastMsg.text}
            </span>
          </div>

          <button
            onClick={() => setToastMsg(null)}
            className="text-slate-400 hover:text-slate-600"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* TAB NAVIGATION */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">

        <button
          onClick={() => setActiveTab('collections')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap ${
            activeTab === 'collections'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Wallet size={16} />
          Maintenance Collections
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/20">
            ₹{(totalCollected / 1000).toFixed(1)}k
          </span>
        </button>

        <button
          onClick={() => setActiveTab('expenses')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap ${
            activeTab === 'expenses'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <TrendingDown size={16} />
          Colony Expenses
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/20">
            ₹{(totalSpent / 1000).toFixed(1)}k
          </span>
        </button>

        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap ${
            activeTab === 'overview'
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <BarChart3 size={16} />
          Financial Overview
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-purple-500/20 text-purple-700 dark:text-purple-300">
            ₹{(reserveFundBalance / 100000).toFixed(2)}L
          </span>
        </button>

        <button
          onClick={() => setActiveTab('contributions')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap ${
            activeTab === 'contributions'
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Heart size={16} />
          Resident Contributions
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-purple-500/20 text-purple-700 dark:text-purple-300">
            {contributions.length}
          </span>
        </button>
      </div>

      {/* ===================================================== */}
      {/* TAB 1: MAINTENANCE COLLECTIONS                        */}
      {/* ===================================================== */}

      {activeTab === 'collections' && (
        <div className="space-y-6">

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Total Collected',
                value: `₹${(totalCollected / 1000).toFixed(1)}k`,
                desc: `${records.filter(r => r.status === 'Paid').length} of ${records.length} Units Paid`,
                icon: Wallet,
                color: 'text-emerald-500',
                bg: 'bg-emerald-500/10'
              },
              {
                label: 'Pending Dues',
                value: `₹${(pendingDues / 1000).toFixed(1)}k`,
                desc: `${records.filter(r => r.status !== 'Paid').length} Flats Outstanding`,
                icon: AlertCircle,
                color: 'text-amber-500',
                bg: 'bg-amber-500/10'
              },
              {
                label: 'Collection Rate',
                value: `${collectionRate}%`,
                desc: 'Target: 95% on-time',
                icon: TrendingUp,
                color: 'text-blue-500',
                bg: 'bg-blue-500/10'
              },
              {
                label: 'Society Reserve Fund',
                value: `₹${(reserveFundBalance / 100000).toFixed(2)}L`,
                desc: 'Emergency maintenance pool',
                icon: IndianRupee,
                color: 'text-purple-500',
                bg: 'bg-purple-500/10'
              }
            ].map(stat => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1524]"
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.bg}`}>
                    <Icon size={20} className={stat.color} />
                  </div>

                  <div className="mt-4">
                    <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                      {stat.value}
                    </p>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                      {stat.label}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {stat.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Search and filters */}
          <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              {['All', 'Paid', 'Pending', 'Overdue'].map(status => (
                <button
                  key={status}
                  onClick={() => setFeesFilter(status)}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-xl ${
                    feesFilter === status
                      ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {status} ({status === 'All'
                    ? records.length
                    : records.filter(r => r.status === status).length})
                </button>
              ))}
            </div>

            <div className="relative sm:w-72">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search resident, flat, or TXN..."
                value={feesSearch}
                onChange={e => setFeesSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

            {/* Collections Table */}
            <Card className="p-0 overflow-hidden border-slate-200 dark:border-slate-800">
              <div className="overflow-x-auto">
                <table className="min-w-[720px] w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4 font-bold">Resident / Unit</th>
                      <th className="py-3 px-4 font-bold">Amount</th>
                      <th className="py-3 px-4 font-bold">Status</th>
                      <th className="py-3 px-4 font-bold">Payment Method</th>
                      <th className="py-3 px-4 font-bold">Receipt ID</th>
                      <th className="py-3 px-4 font-bold">Date Paid</th>
                      <th className="py-3 px-4 font-bold text-right">Actions</th>
          {/* Maintenance table */}
          <Card className="p-0 overflow-hidden border-slate-200 dark:border-slate-800">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Resident / Unit</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Payment Method</th>
                    <th className="py-3 px-4">Receipt ID</th>
                    <th className="py-3 px-4">Date Paid</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        No maintenance records match your search or filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map(record => {
                      const isPaid = record.status === 'Paid';
                      const isOverdue = record.status === 'Overdue';

                      return (
                        <tr key={record.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-900 dark:text-slate-100">
                              {record.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {record.unit}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 font-extrabold text-slate-900 dark:text-slate-100">
                            ₹{Number(record.amount || 3500).toLocaleString('en-IN')}
                          </td>

                          <td className="py-3.5 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              isPaid
                                ? 'bg-emerald-100 text-emerald-700'
                                : isOverdue
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-700'
                            }`}>
                              {record.status}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                            {record.method}
                          </td>

                          <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400">
                            {record.receiptNo || '—'}
                          </td>

                          <td className="py-3.5 px-4 text-slate-500">
                            {record.date}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {!isPaid ? (
                                <>
                                  <button
                                    onClick={() => handleMarkPaid(record.id, record.name)}
                                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                                  >
                                    Mark Paid
                                  </button>

                                  <button
                                    onClick={() => handleSendReminder(record.name, record.unit)}
                                    className="px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
                                  >
                                    Remind
                                  </button>
                                </>
                              ) : (
                                <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
                                  <CheckCircle2 size={13} />
                                  Paid
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ===================================================== */}
      {/* TAB 2: COLONY EXPENSES                                */}
      {/* ===================================================== */}

      {activeTab === 'expenses' && (
        <div className="space-y-6">

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Total Spent this Month',
                value: `₹${(totalSpent / 1000).toFixed(1)}k`,
                desc: `${expenses.filter(e => e.status === 'Paid').length} Invoices Cleared`,
                icon: TrendingDown,
                color: 'text-rose-500',
                bg: 'bg-rose-500/10'
              },
              {
                label: 'Pending Approvals',
                value: `₹${(pendingInvoices / 1000).toFixed(1)}k`,
                desc: `${expenses.filter(e => e.status !== 'Paid').length} Vendor Bills`,
                icon: AlertCircle,
                color: 'text-amber-500',
                bg: 'bg-amber-500/10'
              },
              {
                label: 'Budget Utilization',
                value: `${budgetUtilization}%`,
                desc: `₹${monthlyBudget.toLocaleString('en-IN')} Total Cap`,
                icon: PieChart,
                color: 'text-blue-500',
                bg: 'bg-blue-500/10'
              },
              {
                label: 'Projected Surplus',
                value: `₹${((monthlyBudget - totalSpent - pendingInvoices) / 1000).toFixed(1)}k`,
                desc: 'Retained in reserve',
                icon: IndianRupee,
                color: 'text-emerald-500',
                bg: 'bg-emerald-500/10'
              }
            ].map(stat => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1524]"
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.bg}`}>
                    <Icon size={20} className={stat.color} />
                  </div>

                  <div className="mt-4">
                    <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                      {stat.value}
                    </p>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                      {stat.label}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {stat.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Expense filters */}
          <div className="flex flex-col sm:flex-row justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              {[
                'All',
                'Security Salaries',
                'Common Electricity',
                'Lift AMC Maintenance',
                'Sanitation & Housekeeping',
                'Diesel Generator Backup',
                'Gardening & Landscape'
              ].map(cat => (
                <button
                  key={cat}
                  onClick={() => setExpenseCategoryFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap ${
                    expenseCategoryFilter === cat
                      ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative sm:w-72">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search vendor, invoice, or category..."
                value={expenseSearch}
                onChange={e => setExpenseSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

            {/* Expenses Table */}
            <Card className="p-0 overflow-hidden border-slate-200 dark:border-slate-800">
              <div className="overflow-x-auto">
                <table className="min-w-[720px] w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4 font-bold">Category & Vendor</th>
                      <th className="py-3 px-4 font-bold">Invoice #</th>
                      <th className="py-3 px-4 font-bold">Amount</th>
                      <th className="py-3 px-4 font-bold">Status</th>
                      <th className="py-3 px-4 font-bold">Payment Method</th>
                      <th className="py-3 px-4 font-bold">Date Paid</th>
                      <th className="py-3 px-4 font-bold text-right">Actions</th>
          {/* Expenses table */}
          <Card className="p-0 overflow-hidden border-slate-200 dark:border-slate-800">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Category & Vendor</th>
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Payment Method</th>
                    <th className="py-3 px-4">Date Paid</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        No expenses found.
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.map(expense => {
                      const isPaid = expense.status === 'Paid';

                      return (
                        <tr key={expense.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-slate-900 dark:text-slate-100">
                              {expense.category}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {expense.vendor}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 font-mono text-[11px]">
                            {expense.invoiceNo}
                          </td>

                          <td className="py-3.5 px-4 font-extrabold text-slate-900 dark:text-slate-100">
                            ₹{Number(expense.amount || 0).toLocaleString('en-IN')}
                          </td>

                          <td className="py-3.5 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              isPaid
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}>
                              {expense.status}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                            {expense.method}
                          </td>

                          <td className="py-3.5 px-4 text-slate-500">
                            {expense.date}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            {!isPaid ? (
                              <button
                                onClick={() => handleApproveBill(expense.id, expense.vendor)}
                                className="px-3 py-1 text-[11px] font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                Approve Payout
                              </button>
                            ) : (
                              <span className="text-[11px] font-semibold text-emerald-600 flex items-center justify-end gap-1">
                                <CheckCircle2 size={13} />
                                Paid
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ===================================================== */}
      {/* TAB 3: FINANCIAL OVERVIEW                             */}
      {/* ===================================================== */}

      {activeTab === 'overview' && (
        <div className="space-y-6">

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  Monthly Inflow
                </span>
                <ArrowUpRight size={20} className="text-emerald-600" />
              </div>

              <p className="text-3xl font-black text-emerald-900 dark:text-emerald-200 mt-3">
                ₹{totalCollected.toLocaleString('en-IN')}
              </p>

              <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
                From {records.filter(r => r.status === 'Paid').length} paid resident units
              </p>
            </div>

            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-rose-700 dark:text-rose-300">
                  Monthly Outflow
                </span>
                <ArrowDownRight size={20} className="text-rose-600" />
              </div>

              <p className="text-3xl font-black text-rose-900 dark:text-rose-200 mt-3">
                ₹{totalSpent.toLocaleString('en-IN')}
              </p>

              <p className="text-xs text-rose-700 dark:text-rose-300 mt-1">
                Vendor contracts & utilities
              </p>
            </div>

            <div className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-blue-700 dark:text-blue-300">
                  Net Operational Balance
                </span>
                <ShieldCheck size={20} className="text-blue-600" />
              </div>

              <p className="text-3xl font-black text-blue-900 dark:text-blue-200 mt-3">
                {netMonthlyCashflow >= 0
                  ? `+₹${netMonthlyCashflow.toLocaleString('en-IN')}`
                  : `-₹${Math.abs(netMonthlyCashflow).toLocaleString('en-IN')}`}
              </p>

              <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                {netMonthlyCashflow >= 0
                  ? 'Operating cash surplus'
                  : 'Operating cash deficit'}
              </p>
            </div>

            <div className="rounded-2xl border border-purple-500/30 bg-purple-500/10 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-purple-700 dark:text-purple-300">
                  Reserve Fund Pool
                </span>
                <IndianRupee size={20} className="text-purple-600" />
              </div>

              <p className="text-3xl font-black text-purple-900 dark:text-purple-200 mt-3">
                ₹{(reserveFundBalance / 100000).toFixed(2)}L
              </p>

              <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                RWA Emergency Reserve
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            <Card className="p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-4">
                <PieChart size={18} className="text-indigo-500" />
                Expenditure Distribution
              </h3>

              <div className="space-y-3.5">
                {expenses
                  .filter(item => item.status === 'Paid')
                  .slice(0, 6)
                  .map((item, idx) => {
                    const pct = totalSpent > 0
                      ? Math.round((Number(item.amount || 0) / totalSpent) * 100)
                      : 0;

                    const colors = [
                      'bg-indigo-600',
                      'bg-blue-500',
                      'bg-teal-500',
                      'bg-amber-500',
                      'bg-rose-500',
                      'bg-emerald-500'
                    ];

                    return (
                      <div key={item.id} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold gap-3">
                          <span className="text-slate-700 dark:text-slate-300">
                            {item.vendor} ({item.category})
                          </span>

                          <span className="text-slate-900 dark:text-slate-100 font-bold whitespace-nowrap">
                            ₹{Number(item.amount || 0).toLocaleString('en-IN')} ({pct}%)
                          </span>
                        </div>

                        <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${colors[idx % colors.length]} rounded-full`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </Card>

            <Card className="p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 mb-3">
                  <ShieldCheck size={18} className="text-emerald-500" />
                  RWA Financial Governance
                </h3>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  All society maintenance collections and vendor expenses are recorded separately in the financial ledger. Resident contributions are maintained in their own separate records.
                </p>

                <div className="mt-5 space-y-3">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      Annual Audit Status
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      Society financial records are available for audit.
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      Emergency Reserve Fund
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      ₹{reserveFundBalance.toLocaleString('en-IN')} recorded reserve balance.
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Official Society Ledger
                </span>

                <Button
                  onClick={exportFullAuditReport}
                  className="bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Download size={14} />
                  Download Statement
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ===================================================== */}
      {/* TAB 4: RESIDENT CONTRIBUTIONS                          */}
      {/* ===================================================== */}

      {activeTab === 'contributions' && (
        <div className="space-y-6">

          {/* Contribution summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div className="rounded-2xl border border-purple-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1524]">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
                  Total Contributions Received
                </p>
                <div className="h-10 w-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                  <IndianRupee size={20} className="text-purple-600" />
                </div>
              </div>

              <p className="text-2xl font-extrabold text-purple-600 mt-3">
                ₹{totalContributions.toLocaleString('en-IN')}
              </p>

              <p className="text-xs text-slate-400 mt-1">
                Contributions from society residents
              </p>
            </div>

            <div className="rounded-2xl border border-purple-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1524]">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
                  Number of Contributions
                </p>
                <div className="h-10 w-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                  <Heart size={20} className="text-purple-600" />
                </div>
              </div>

              <p className="text-2xl font-extrabold text-purple-600 mt-3">
                {contributions.length}
              </p>

              <p className="text-xs text-slate-400 mt-1">
                Recorded resident contributions
              </p>
            </div>
          </div>

          {/* Contribution history */}
          <Card className="p-0 overflow-hidden border-slate-200 dark:border-slate-800">

            <div className="p-5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Heart size={18} className="text-purple-500" />

                <h3 className="font-bold text-slate-900 dark:text-slate-100">
                  Resident Contribution History
                </h3>
              </div>

              <p className="text-xs text-slate-500 mt-1">
                Contributions towards society projects and community funds.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">

                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
                    <th className="p-4">Contributor</th>
                    <th className="p-4">Project</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">

                  {contributions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="p-10 text-center text-slate-400"
                      >
                        <Heart size={28} className="mx-auto mb-2 opacity-40" />

                        <p className="font-semibold">
                          No contributions received yet.
                        </p>

                        <p className="text-[11px] mt-1">
                          Resident contributions will appear here when submitted.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    contributions.map(item => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-purple-500/10 flex items-center justify-center">
                              {item.isAnonymous ? (
                                <UserCheck size={15} className="text-purple-500" />
                              ) : (
                                <UserCheck size={15} className="text-slate-500" />
                              )}
                            </div>

                            <div>
                              <p className="font-semibold text-slate-800 dark:text-slate-200">
                                {item.isAnonymous
                                  ? 'Anonymous'
                                  : item.name || item.residentName || 'Resident'}
                              </p>

                              <p className="text-[10px] text-slate-400">
                                {item.isAnonymous
                                  ? 'Identity hidden'
                                  : item.unit || 'Resident'}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="p-4 text-slate-600 dark:text-slate-300">
                          {item.project || item.projectName || 'Society Project'}
                        </td>

                        <td className="p-4 font-bold text-slate-900 dark:text-slate-100">
                          ₹{Number(item.amount || 0).toLocaleString('en-IN')}
                        </td>

                        <td className="p-4 text-slate-500">
                          {item.date || '—'}
                        </td>

                        <td className="p-4">
                          <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                            {item.status || 'Recorded'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}

                </tbody>
              </table>
            </div>
          </Card>

          <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 dark:border-purple-900/50 dark:bg-purple-950/20">
            <div className="flex items-start gap-3">
              <ShieldCheck size={20} className="text-purple-600 shrink-0 mt-0.5" />

              <div>
                <p className="text-sm font-bold text-purple-900 dark:text-purple-200">
                  Anonymous contribution privacy
                </p>

                <p className="text-xs text-purple-800/80 dark:text-purple-300/80 mt-1">
                  Anonymous contributions are displayed without the contributor's name or apartment details. Only the project, amount and contribution date are shown.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================== */}
      {/* MODAL 1: RECORD OFFLINE MAINTENANCE PAYMENT            */}
      {/* ===================================================== */}

      <Modal
        isOpen={isRecordPaymentModalOpen}
        onClose={() => setIsRecordPaymentModalOpen(false)}
        title="Record Offline Maintenance Payment"
      >
        <form onSubmit={handleRecordPaymentSubmit} className="space-y-4">

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Select Society Resident
            </label>

            <select
              value={paymentForm.recordId || ''}
              onChange={e => {
                const selId = e.target.value;

                if (!selId) {
                  setPaymentForm(prev => ({
                    ...prev,
                    recordId: '',
                    name: '',
                    unit: ''
                  }));

                  return;
                }

                const found = records.find(r => r.id === selId);

                if (found) {
                  setPaymentForm(prev => ({
                    ...prev,
                    recordId: found.id,
                    name: found.name,
                    unit: found.unit,
                    amount: (found.amount || 3500).toString()
                  }));
                }
              }}
              className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">
                -- Choose Resident or Enter Manually --
              </option>

              {records.map(r => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.unit}) — Due: ₹{Number(r.amount || 3500).toLocaleString('en-IN')} [{r.status}]
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Resident Full Name *
            </label>

            <input
              type="text"
              required
              placeholder="e.g., Vikram Malhotra"
              value={paymentForm.name}
              onChange={e => setPaymentForm(prev => ({
                ...prev,
                name: e.target.value
              }))}
              className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Apartment / Unit *
              </label>

              <input
                type="text"
                required
                placeholder="Block A - Flat 502"
                value={paymentForm.unit}
                onChange={e => setPaymentForm(prev => ({
                  ...prev,
                  unit: e.target.value
                }))}
                className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Amount (₹) *
              </label>

              <input
                type="number"
                min="1"
                required
                value={paymentForm.amount}
                onChange={e => setPaymentForm(prev => ({
                  ...prev,
                  amount: e.target.value
                }))}
                className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Payment Method
            </label>

            <select
              value={paymentForm.method}
              onChange={e => setPaymentForm(prev => ({
                ...prev,
                method: e.target.value
              }))}
              className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="Cash (Received at RWA Office)">
                Cash (Received at RWA Office)
              </option>
              <option value="Bank Cheque / Demand Draft">
                Bank Cheque / Demand Draft
              </option>
              <option value="NEFT / Direct IMPS Transfer">
                Bank NEFT / Direct IMPS Transfer
              </option>
              <option value="Office POS Card Swipe">
                Office POS Card Swipe
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Notes / Cheque Number
            </label>

            <input
              type="text"
              placeholder="e.g., Cheque #492011 HDFC Bank"
              value={paymentForm.notes}
              onChange={e => setPaymentForm(prev => ({
                ...prev,
                notes: e.target.value
              }))}
              className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsRecordPaymentModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              Record & Generate Receipt
            </Button>
          </div>
        </form>
      </Modal>

      {/* ===================================================== */}
      {/* MODAL 2: LOG VENDOR BILL                              */}
      {/* ===================================================== */}

      <Modal
        isOpen={isAddExpenseModalOpen}
        onClose={() => setIsAddExpenseModalOpen(false)}
        title="Log Vendor Bill / Society Expenditure"
      >
        <form onSubmit={handleAddExpenseSubmit} className="space-y-4">

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Vendor Name / Contractor *
            </label>

            <input
              type="text"
              required
              placeholder="e.g., Schindler Elevators India Pvt Ltd"
              value={expenseForm.vendor}
              onChange={e => setExpenseForm(prev => ({
                ...prev,
                vendor: e.target.value
              }))}
              className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Expenditure Category
              </label>

              <select
                value={expenseForm.category}
                onChange={e => setExpenseForm(prev => ({
                  ...prev,
                  category: e.target.value
                }))}
                className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="Security Salaries">Security Salaries</option>
                <option value="Common Electricity">Common Electricity</option>
                <option value="Lift AMC Maintenance">Lift AMC Maintenance</option>
                <option value="Sanitation & Housekeeping">Sanitation & Housekeeping</option>
                <option value="Diesel Generator Backup">Diesel Generator Backup</option>
                <option value="Gardening & Landscape">Gardening & Landscape</option>
                <option value="Repairs & Plumbing">Repairs & Plumbing</option>
                <option value="Administration & Legal">Administration & Legal</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Amount (₹) *
              </label>

              <input
                type="number"
                min="1"
                required
                placeholder="15000"
                value={expenseForm.amount}
                onChange={e => setExpenseForm(prev => ({
                  ...prev,
                  amount: e.target.value
                }))}
                className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Invoice / Bill Number
              </label>

              <input
                type="text"
                placeholder="INV-2026-904"
                value={expenseForm.invoiceNo}
                onChange={e => setExpenseForm(prev => ({
                  ...prev,
                  invoiceNo: e.target.value
                }))}
                className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Payment Method
              </label>

              <select
                value={expenseForm.method}
                onChange={e => setExpenseForm(prev => ({
                  ...prev,
                  method: e.target.value
                }))}
                className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="Bank Transfer">Bank Transfer (NEFT / RTGS)</option>
                <option value="Cheque">Society Official Cheque</option>
                <option value="Online Portal">Online Portal / Card</option>
                <option value="Petty Cash">RWA Office Petty Cash</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsAddExpenseModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
            >
              Record & Authorize Bill
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ManageFees;
