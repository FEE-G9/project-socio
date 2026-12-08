
import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  getSocietyMaintenanceRecords,
  getSocietyExpenses,
  getSocietyContributions,
  addSocietyContribution,
} from "../../data/mockFinance";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  ChevronDown,
  ChevronUp,
  HeartHandshake,
} from "lucide-react";

// Illustrative monthly figures. These are not connected to actual monthly records.
const monthlyData = [
  { name: "May", income: 100000, expenses: 62000 },
  { name: "June", income: 115000, expenses: 74000 },
  { name: "July", income: 105000, expenses: 58000 },
  { name: "August", income: 125000, expenses: 81000 },
  { name: "September", income: 110000, expenses: 69000 },
  { name: "October", income: 150000, expenses: 89000 },
];

// Project targets. Raised amounts are calculated from saved contributions.
const contributionGoals = [
  {
    id: "reserve",
    name: "Emergency Reserve Fund",
    description:
      "Build a safety fund for unexpected repairs and emergencies.",
    target: 800000,
  },
  {
    id: "painting",
    name: "Society Painting Project",
    description:
      "Help fund painting and refurbishment of shared areas.",
    target: 200000,
  },
  {
    id: "garden",
    name: "Community Garden",
    description:
      "Improve shared green spaces and garden facilities.",
    target: 100000,
  },
];

const formatMoney = (amount) =>
  "₹" + Number(amount || 0).toLocaleString("en-IN");

const formatDate = (date) => {
  if (!date) return "Date not available";

  const parsedDate = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) return date;

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function Expenses() {
  const { user } = useAuth();

  const society = user?.society || user?.communityName || "Gandhi Colony";

  const societyCode = user?.societyCode || (
    society === "Gandhi Colony"
      ? "GC-101"
      : society === "Shayam Nagar"
        ? "SN-202"
        : "DV-303"
  );

  const [expandedCard, setExpandedCard] = useState(null);

  const [incomeRecords, setIncomeRecords] = useState([]);
  const [expenseRecords, setExpenseRecords] = useState([]);
  const [contributionRecords, setContributionRecords] = useState([]);

  const [selectedGoal, setSelectedGoal] = useState("reserve");
  const [selectedAmount, setSelectedAmount] = useState("500");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [requestSubmitted, setRequestSubmitted] = useState(false);

  // Load all financial records from the shared data file.
  useEffect(() => {
    const loadFinanceData = () => {
      setIncomeRecords(
        getSocietyMaintenanceRecords(societyCode, society)
      );

      setExpenseRecords(
        getSocietyExpenses(societyCode, society)
      );

      setContributionRecords(
        getSocietyContributions(societyCode, society)
      );
    };

    loadFinanceData();

    window.addEventListener(
      "sociosphere_finance_updated",
      loadFinanceData
    );

    window.addEventListener(
      "sociosphere_users_updated",
      loadFinanceData
    );

    window.addEventListener(
      "sociosphere_contributions_updated",
      loadFinanceData
    );

    window.addEventListener("storage", loadFinanceData);

    return () => {
      window.removeEventListener(
        "sociosphere_finance_updated",
        loadFinanceData
      );

      window.removeEventListener(
        "sociosphere_users_updated",
        loadFinanceData
      );

      window.removeEventListener(
        "sociosphere_contributions_updated",
        loadFinanceData
      );

      window.removeEventListener("storage", loadFinanceData);
    };
  }, [societyCode, society]);

  // Only Paid maintenance collections are counted.
  const totalReceived = incomeRecords
    .filter((item) => item.status === "Paid")
    .reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

  // Only Paid expenses are counted.
  const totalExpenses = expenseRecords
    .filter((item) => item.status === "Paid")
    .reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

  const availableBalance = totalReceived - totalExpenses;

  // Same reserve amount currently configured in the admin portal.
  const reserveFundBalance =
    societyCode === "SN-202" ? 390000 : 480000;

  const stats = [
    {
      id: "received",
      title: "Total Received",
      value: formatMoney(totalReceived),
      icon: Wallet,
      description: "Total paid maintenance collections",
    },
    {
      id: "expenses",
      title: "Total Expenses",
      value: formatMoney(totalExpenses),
      icon: TrendingDown,
      description: "Total paid society expenses",
    },
    {
      id: "balance",
      title: "Calculated Balance",
      value: formatMoney(availableBalance),
      icon: TrendingUp,
      description: "Money received minus expenses",
    },
    {
      id: "reserve",
      title: "Reserve Fund",
      value: formatMoney(reserveFundBalance),
      icon: PiggyBank,
      description: "Society emergency reserve",
    },
  ];

  function toggleCard(id) {
    setExpandedCard(expandedCard === id ? null : id);
  }

  const goal = contributionGoals.find(
    (item) => item.id === selectedGoal
  );

  // Calculate the actual contributions received for each project.
  const getGoalRaisedAmount = (goalId) => {
    return contributionRecords
      .filter((record) => record.projectId === goalId)
      .reduce(
        (total, record) => total + Number(record.amount || 0),
        0
      );
  };

  // Submit a contribution record to the shared demo storage.
  function handleContributionRequest(event) {
    event.preventDefault();

    const amount = Number(selectedAmount);

    if (!Number.isFinite(amount) || amount < 100) {
      setRequestSubmitted(false);
      setRequestMessage(
        "Please enter a contribution amount of at least ₹100."
      );
      return;
    }

    if (amount > 1000000000) {
      setRequestSubmitted(false);
      setRequestMessage("Please enter a smaller amount.");
      return;
    }

    try {
      addSocietyContribution(societyCode, {
        projectId: goal.id,
        projectName: goal.name,
        amount,
        isAnonymous,

        // Identity is passed only for non-anonymous contributions.
        ...(!isAnonymous && {
          residentName:
            user?.name || user?.fullName || "Resident",
          unit:
            user?.unitNumber ||
            user?.flatNumber ||
            user?.houseOrFlatNo ||
            "",
        }),
      });

      // Refresh the contribution records immediately.
      setContributionRecords(
        getSocietyContributions(societyCode, society)
      );

      setRequestSubmitted(true);

      setRequestMessage(
        isAnonymous
          ? `Your anonymous contribution of ${formatMoney(amount)} towards ${goal.name} has been recorded in the demo. No actual payment was made.`
          : `Your contribution of ${formatMoney(amount)} towards ${goal.name} has been recorded in the demo. No actual payment was made.`
      );

      setSelectedAmount("500");
    } catch (error) {
      setRequestSubmitted(false);
      setRequestMessage(
        error.message || "Unable to record your contribution."
      );
    }
  }

  // One shared scale makes the illustrative monthly bars comparable.
  const highestMonthlyAmount = Math.max(
    ...monthlyData.map((item) =>
      Math.max(item.income, item.expenses)
    ),
    1
  );

  // Only paid expenses are included in the spending graph.
  const paidExpenseRecords = expenseRecords.filter(
    (item) => item.status === "Paid"
  );

  const highestExpenseAmount = Math.max(
    ...paidExpenseRecords.map((item) =>
      Number(item.amount || 0)
    ),
    1
  );

  return (
    <div className="min-h-screen space-y-8 bg-slate-50 p-4 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8">

      {/* PAGE HEADING */}
      <header className="border-b-4 border-emerald-600 pb-5">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
          Financial Transparency
        </h1>

        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Understand how society funds are collected, spent and saved.
        </p>

        <p className="mt-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          Financial collections and expenses are shared with the society admin portal.
        </p>
      </header>

      {/* SUMMARY CARDS */}
      <section>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ id, title, value, icon: Icon, description }) => (
            <button
              key={id}
              type="button"
              onClick={() => toggleCard(id)}
              aria-expanded={expandedCard === id}
              className={`rounded-xl border p-5 text-left transition hover:border-emerald-500 hover:shadow-md ${
                expandedCard === id
                  ? "border-emerald-500 bg-white ring-2 ring-emerald-500/20 dark:bg-slate-900 dark:border-emerald-500"
                  : "border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  {title}
                </p>

                <Icon
                  size={23}
                  className="text-emerald-600 dark:text-emerald-400"
                />
              </div>

              <h2 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
                {value}
              </h2>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {description}
                </span>

                <span className="text-slate-400 dark:text-slate-500">
                  {expandedCard === id ? (
                    <ChevronUp size={18} />
                  ) : (
                    <ChevronDown size={18} />
                  )}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* EXPANDED CARD DETAILS */}
      {expandedCard && (
        <section className="rounded-xl border border-emerald-500/40 bg-white p-5 shadow-sm dark:border-emerald-800 dark:bg-slate-900 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {stats.find((item) => item.id === expandedCard)?.title}
            </h2>

            <button
              type="button"
              onClick={() => setExpandedCard(null)}
              className="text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              Close
            </button>
          </div>

          {/* INCOME DETAILS */}
          {expandedCard === "received" && (
            <div className="space-y-3">
              <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
                Paid maintenance collections recorded by the society admin.
                Resident names and flat numbers are not displayed.
              </p>

              {incomeRecords.length === 0 ? (
                <p className="rounded-lg bg-slate-100 p-4 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  No maintenance collection records found.
                </p>
              ) : (
                incomeRecords.map((item, index) => (
                  <div
                    key={item.id || index}
                    className="flex flex-col justify-between gap-2 rounded-lg bg-slate-100 p-4 text-slate-900 dark:bg-slate-800 dark:text-slate-100 sm:flex-row sm:items-center"
                  >
                    <div>
                      <span className="font-medium">
                        Maintenance collection
                      </span>

                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(item.date)}
                        {item.method ? ` · ${item.method}` : ""}
                      </p>

                      <p className={`mt-1 text-xs font-semibold ${
                        item.status === "Paid"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}>
                        Status: {item.status || "Pending"}
                      </p>
                    </div>

                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatMoney(item.amount)}
                    </span>
                  </div>
                ))
              )}

              <div className="flex justify-between border-t border-slate-200 pt-4 font-bold text-slate-900 dark:border-slate-700 dark:text-white">
                <span>Total received (Paid only)</span>
                <span>{formatMoney(totalReceived)}</span>
              </div>
            </div>
          )}

          {/* EXPENSE DETAILS */}
          {expandedCard === "expenses" && (
            <div className="space-y-3">
              <p className="mb-4 text-sm text-slate-600 dark:text-slate-400">
                These expenses come directly from the society admin's expense records.
              </p>

              {expenseRecords.length === 0 ? (
                <p className="rounded-lg bg-slate-100 p-4 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  No expenses have been recorded for this society yet.
                </p>
              ) : (
                expenseRecords.map((item, index) => (
                  <div
                    key={item.id || index}
                    className="rounded-lg bg-slate-100 p-4 dark:bg-slate-800"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                          {item.category}
                        </h3>

                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                          {item.vendor || "Vendor not provided"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(item.date)}
                          {item.invoiceNo
                            ? ` · Invoice: ${item.invoiceNo}`
                            : ""}
                        </p>

                        <p className={`mt-2 text-xs font-semibold ${
                          item.status === "Paid"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400"
                        }`}>
                          Payment status: {item.status || "Pending"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                          {formatMoney(item.amount)}
                        </span>

                        <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                          Receipt not uploaded
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}

              <div className="flex justify-between border-t border-slate-200 pt-4 font-bold text-slate-900 dark:border-slate-700 dark:text-white">
                <span>Total expenses (Paid only)</span>
                <span>{formatMoney(totalExpenses)}</span>
              </div>
            </div>
          )}

          {/* CALCULATED BALANCE */}
          {expandedCard === "balance" && (
            <div className="space-y-3">
              <div className="flex justify-between rounded-lg bg-slate-100 p-4 font-medium text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                <span>Total received</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  +{formatMoney(totalReceived)}
                </span>
              </div>

              <div className="flex justify-between rounded-lg bg-slate-100 p-4 font-medium text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                <span>Total paid expenses</span>
                <span className="font-semibold text-rose-600 dark:text-rose-400">
                  -{formatMoney(totalExpenses)}
                </span>
              </div>

              <div className="flex justify-between border-t border-slate-200 pt-4 font-bold text-slate-900 dark:border-slate-700 dark:text-white">
                <span>Calculated balance</span>
                <span>{formatMoney(availableBalance)}</span>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Calculated using the same paid collection and paid expense
                records as the admin portal. This is not a verified bank balance.
              </p>
            </div>
          )}

          {/* RESERVE FUND */}
          {expandedCard === "reserve" && (
            <div className="space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Reserve funds may be set aside for major repairs and
                unexpected future costs.
              </p>

              <div className="rounded-lg bg-slate-100 p-4 dark:bg-slate-800">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Society emergency reserve balance
                </p>

                <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {formatMoney(reserveFundBalance)}
                </p>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300">
                Possible uses include lift replacement, roof repairs and
                major structural maintenance.
              </p>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                This uses the same reserve figure configured in the admin portal.
                It is separate from the calculated balance above.
              </p>
            </div>
          )}
        </section>
      )}

      {/* MONTHLY FINANCIAL OVERVIEW */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Monthly Financial Overview
          </h2>

          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Compare how much money came in and went out each month.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-5 text-sm">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-emerald-500" />
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Income
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-rose-500" />
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Expenses
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-6">
          {monthlyData.map((item) => {
            const difference = item.income - item.expenses;

            return (
              <div key={item.name} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-slate-900 dark:text-white">
                    {item.name}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                    Difference:{" "}
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatMoney(difference)}
                    </span>
                  </p>
                </div>

                <div className="grid grid-cols-[68px_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[90px_minmax(0,1fr)]">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400 sm:text-sm">
                    Income
                  </span>

                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-4 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        style={{
                          width: `${
                            (item.income / highestMonthlyAmount) * 100
                          }%`,
                        }}
                        className="h-full rounded-full bg-emerald-500"
                      />
                    </div>

                    <span className="w-24 shrink-0 text-right text-xs font-semibold text-slate-700 dark:text-slate-200 sm:w-28 sm:text-sm">
                      {formatMoney(item.income)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-[68px_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[90px_minmax(0,1fr)]">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400 sm:text-sm">
                    Expenses
                  </span>

                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-4 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        style={{
                          width: `${
                            (item.expenses / highestMonthlyAmount) * 100
                          }%`,
                        }}
                        className="h-full rounded-full bg-rose-500"
                      />
                    </div>

                    <span className="w-24 shrink-0 text-right text-xs font-semibold text-slate-700 dark:text-slate-200 sm:w-28 sm:text-sm">
                      {formatMoney(item.expenses)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-7 grid grid-cols-1 gap-3 border-t border-slate-200 pt-5 dark:border-slate-800 sm:grid-cols-3">
          <div className="rounded-lg bg-slate-100 p-4 dark:bg-slate-800/70">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              October income
            </p>
            <p className="mt-2 text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {formatMoney(monthlyData[5].income)}
            </p>
          </div>

          <div className="rounded-lg bg-slate-100 p-4 dark:bg-slate-800/70">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              October expenses
            </p>
            <p className="mt-2 text-lg font-bold text-rose-600 dark:text-rose-400">
              {formatMoney(monthlyData[5].expenses)}
            </p>
          </div>

          <div className="rounded-lg bg-slate-100 p-4 dark:bg-slate-800/70">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Difference for October
            </p>
            <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
              {formatMoney(
                monthlyData[5].income - monthlyData[5].expenses
              )}
            </p>
          </div>
        </div>

        <p className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
          Monthly figures are illustrative and are not connected to
          the admin's actual monthly records yet.
        </p>
      </section>

      {/* EXPENSE CATEGORY GRAPH */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Where Is the Money Being Spent?
        </h2>

        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Paid expenses recorded by the society admin.
        </p>

        <div className="mt-6 space-y-5">
          {paidExpenseRecords.length === 0 ? (
            <p className="rounded-lg bg-slate-100 p-4 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              No paid expenses have been recorded yet.
            </p>
          ) : (
            paidExpenseRecords.map((item, index) => {
              const percentage =
                (Number(item.amount || 0) / highestExpenseAmount) * 100;

              return (
                <div key={item.id || index}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {item.category}
                    </span>

                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      {formatMoney(item.amount)}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      style={{ width: `${percentage}%` }}
                      className="h-full rounded-full bg-rose-500"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="mt-6 flex justify-between border-t border-slate-200 pt-4 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
          <span>Total paid expenses</span>
          <span>{formatMoney(totalExpenses)}</span>
        </div>

        <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
          These amounts are taken from the shared admin expense records.
        </p>
      </section>

      {/* COMMUNITY CONTRIBUTIONS */}
      <section className="space-y-5 rounded-xl border border-emerald-500/30 bg-white p-5 shadow-sm dark:border-emerald-900 dark:bg-slate-900 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-emerald-100 p-3 dark:bg-emerald-950">
            <HeartHandshake
              size={26}
              className="text-emerald-600 dark:text-emerald-400"
            />
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
              Support Your Community
            </h2>

            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Contribute towards a reserve fund or a community improvement project.
            </p>
          </div>
        </div>

        <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          Contributions are optional. This is a frontend demonstration:
          submissions are recorded for the admin to view, but no actual
          payment is collected.
        </p>

        {/* SELECT GOAL */}
        <div>
          <h3 className="mb-3 font-semibold text-slate-900 dark:text-white">
            1. Choose a contribution goal
          </h3>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            {contributionGoals.map((item) => {
              const raised = getGoalRaisedAmount(item.id);

              const progress = Math.min(
                (raised / item.target) * 100,
                100
              );

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedGoal(item.id);
                    setRequestSubmitted(false);
                    setRequestMessage("");
                  }}
                  className={`rounded-xl border p-4 text-left transition ${
                    selectedGoal === item.id
                      ? "border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-500/20 dark:bg-emerald-950/40"
                      : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-500"
                  }`}
                >
                  <h4 className="font-semibold text-slate-900 dark:text-white">
                    {item.name}
                  </h4>

                  <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>

                  <div className="mt-4 flex justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      Amount raised
                    </span>

                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {Math.round(progress)}%
                    </span>
                  </div>

                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      style={{ width: `${progress}%` }}
                      className="h-full rounded-full bg-emerald-500"
                    />
                  </div>

                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    {formatMoney(raised)} of{" "}
                    {formatMoney(item.target)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* CONTRIBUTION FORM */}
        <form
          onSubmit={handleContributionRequest}
          className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800 sm:p-5"
        >
          <h3 className="font-semibold text-slate-900 dark:text-white">
            2. Enter your contribution amount
          </h3>

          <p className="text-sm text-slate-600 dark:text-slate-400">
            Selected goal:{" "}
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {goal.name}
            </span>
          </p>

          <div>
            <label
              htmlFor="contributionAmount"
              className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Amount (₹)
            </label>

            <input
              id="contributionAmount"
              type="number"
              min="100"
              max="1000000000"
              step="100"
              required
              value={selectedAmount}
              onChange={(event) => {
                setSelectedAmount(event.target.value);
                setRequestSubmitted(false);
                setRequestMessage("");
              }}
              placeholder="Enter amount"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-600 dark:bg-slate-950 dark:text-white"
            />
          </div>

          {/* ANONYMOUS OPTION */}
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(event) => {
                setIsAnonymous(event.target.checked);
                setRequestSubmitted(false);
                setRequestMessage("");
              }}
              className="mt-1 h-4 w-4 accent-emerald-600"
            />

            <span>
              <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                Make my contribution anonymous
              </span>

              <span className="mt-1 block text-xs leading-5 text-slate-500 dark:text-slate-400">
                Your name and flat number will not be saved with this contribution.
                The admin will see it as Anonymous.
              </span>
            </span>
          </label>

          <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Your contribution
            </p>

            <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {formatMoney(Number(selectedAmount) || 0)}
            </p>

            <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
              {isAnonymous
                ? "Your identity will not be included in the saved contribution record."
                : "Your name will be included in the admin's contribution history."}
            </p>
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-500 active:scale-[0.99]"
          >
            Submit Contribution
          </button>

          {requestMessage && (
            <p
              role="status"
              className={`rounded-lg border p-3 text-sm leading-5 ${
                requestSubmitted
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200"
                  : "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
              }`}
            >
              {requestMessage}
            </p>
          )}
        </form>
      </section>

      {/* FOOTER */}
      <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
        SocioSphere financial transparency demonstration. Actual collections,
        expenses, balances and reserve funds must be connected to verified
        society records before real-world use. Contribution records are
        maintained separately from maintenance fees and regular expenses.
      </p>
    </div>
  );
}
