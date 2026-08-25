import { useEffect, useRef, useState } from "react";
import Navbar from "../components/Navbar";
import SummaryCard from "../components/SummaryCard";
import useAuth from "../hooks/useAuth";
import { getData, postData } from "../services/api";
import Chart from "chart.js/auto";

export default function Reports() {
  useAuth();

  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    savings: 0,
  });

  const [transactions, setTransactions] = useState([]);
  const [editingTx, setEditingTx] = useState(null);
  const [error, setError] = useState("");

 
  const categoryRef = useRef(null);
  const expenseIncomeRef = useRef(null);
  const monthlyRef = useRef(null);


  const categoryChart = useRef(null);
  const expenseIncomeChart = useRef(null);
  const monthlyChart = useRef(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiReport, setAiReport] = useState(null);
  useEffect(() => {
    loadReports();

    return () => {
      categoryChart.current?.destroy();
      expenseIncomeChart.current?.destroy();
      monthlyChart.current?.destroy();
    };
  }, []);

  async function loadReports() {
    try {
      const data = await getData("reports");

      if (!data || data.msg) {
        throw new Error(data?.msg || "Invalid report data");
      }

  
      setSummary({
        totalIncome: data.totalIncome || 0,
        totalExpense: data.totalExpense || 0,
        savings: data.savings || 0,
      });


      setTransactions(data.transactions || []);

    
      categoryChart.current?.destroy();
      expenseIncomeChart.current?.destroy();
      monthlyChart.current?.destroy();

  
      categoryChart.current = new Chart(categoryRef.current, {
        type: "bar",
        data: {
          labels: Object.keys(data.categoryTotals || {}),
          datasets: [
            {
              label: "Amount (₹)",
              data: Object.values(data.categoryTotals || {}),
              backgroundColor: [
                "#60a5fa",
                "#f87171",
                "#34d399",
                "#fbbf24",
                "#a78bfa",
                "#f472b6",
              ],
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          indexAxis: "y",
          scales: { x: { beginAtZero: true } },
        },
      });

    
      expenseIncomeChart.current = new Chart(expenseIncomeRef.current, {
        type: "bar",
        data: {
          labels: ["Income", "Expenses", "Savings"],
          datasets: [
            {
              data: [
                data.totalIncome || 0,
                data.totalExpense || 0,
                data.savings || 0,
              ],
              backgroundColor: ["#34d399", "#f87171", "#60a5fa"],
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: { y: { beginAtZero: true } },
        },
      });

    
      monthlyChart.current = new Chart(monthlyRef.current, {
        type: "bar",
        data: {
          labels: data.monthlyData?.labels || [],
          datasets: [
            {
              label: "Income",
              data: data.monthlyData?.income || [],
              backgroundColor: "#34d399",
            },
            {
              label: "Expense",
              data: data.monthlyData?.expense || [],
              backgroundColor: "#f87171",
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "top" } },
          scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } },
        },
      });
    } catch (err) {
      console.error("Reports error:", err);
      setError("Failed to load reports");
    }
  }

  async function saveEdit() {
    if (!editingTx) return;

    try {
      const { _id, type, category, description, amount } = editingTx;
      await postData(`transactions/edit/${_id}`, { type, category, description, amount });
      setEditingTx(null);
      loadReports();
    } catch (err) {
      console.error(err);
      alert("Failed to save transaction");
    }
  }

  async function deleteTransaction(id) {
    if (!window.confirm("Are you sure you want to delete this transaction?")) return;

    try {
      await postData(`transactions/delete/${id}`);
      loadReports();
    } catch (err) {
      console.error(err);
      alert("Failed to delete transaction");
    }
  }
  async function generateAIReport() {
  try {
    setAiLoading(true);

    const data = await getData("ai-report");

    console.log("FULL AI RESPONSE:", data);
    console.log("AI REPORT:", data.report);
    setAiReport(data.report);

  } catch (err) {
    console.error("AI Report Error:", err);
    alert("Failed to generate AI report");
  } finally {
    setAiLoading(false);
  }
}

  return (
    <>
      <Navbar />
      <main className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold">📊 Financial Reports</h1>

        {error && <p className="text-red-500">{error}</p>}

        {/* SUMMARY CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <SummaryCard title="Total Income" value={`₹${summary.totalIncome}`} color="text-green-600" />
          <SummaryCard title="Total Expenses" value={`₹${summary.totalExpense}`} color="text-red-600" />
          <SummaryCard title="Savings" value={`₹${summary.savings}`} color="text-blue-600" />
        </section>

        {/* CHARTS */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-xl shadow flex flex-col">
            <h2 className="text-lg font-semibold mb-3">Category-wise Spending</h2>
            <div className="flex-1 min-h-[250px]">
              <canvas ref={categoryRef} className="w-full h-full" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl shadow flex flex-col">
            <h2 className="text-lg font-semibold mb-3">Expense vs Income</h2>
            <div className="flex-1 min-h-[250px]">
              <canvas ref={expenseIncomeRef} className="w-full h-full" />
            </div>
          </div>
        </section>

        <section className="bg-white p-6 rounded-xl shadow flex flex-col">
          <h2 className="text-xl font-semibold mb-4">📅 Monthly Income & Expense Trend</h2>
          <div className="flex-1 min-h-[300px]">
            <canvas ref={monthlyRef} className="w-full h-full" />
          </div>
        </section>

        {/* TRANSACTIONS TABLE */}
        <section className="bg-white p-6 rounded-xl shadow overflow-auto">
          <h2 className="text-xl font-semibold mb-4">📝 All Transactions</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border px-3 py-2">Date</th>
                  <th className="border px-3 py-2">Type</th>
                  <th className="border px-3 py-2">Category</th>
                  <th className="border px-3 py-2">Description</th>
                  <th className="border px-3 py-2">Amount (₹)</th>
                  <th className="border px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx._id} className="even:bg-gray-50">
                    <td className="border px-3 py-2">{new Date(tx.date).toLocaleDateString()}</td>
                    <td className="border px-3 py-2 capitalize">{tx.type}</td>
                    <td className="border px-3 py-2">{tx.category}</td>
                    <td className="border px-3 py-2">{tx.description || "-"}</td>
                    <td className="border px-3 py-2">{tx.amount}</td>
                    <td className="border px-3 py-2 space-x-2">
                      <button
                        className="px-3 py-1 bg-yellow-400 text-white rounded hover:bg-yellow-500"
                        onClick={() => setEditingTx(tx)}
                      >
                        Edit
                      </button>
                      <button
                        className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                        onClick={() => deleteTransaction(tx._id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* EDIT MODAL */}
        {editingTx && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-xl w-96 space-y-4">
              <h2 className="text-xl font-semibold">Edit Transaction</h2>

              <input
                type="text"
                placeholder="Type"
                className="w-full border p-2 rounded"
                value={editingTx.type}
                onChange={(e) =>
                  setEditingTx({ ...editingTx, type: e.target.value })
                }
              />
              <input
                type="text"
                placeholder="Category"
                className="w-full border p-2 rounded"
                value={editingTx.category}
                onChange={(e) =>
                  setEditingTx({ ...editingTx, category: e.target.value })
                }
              />
              <input
                type="text"
                placeholder="Description"
                className="w-full border p-2 rounded"
                value={editingTx.description || ""}
                onChange={(e) =>
                  setEditingTx({ ...editingTx, description: e.target.value })
                }
              />
              <input
                type="number"
                placeholder="Amount"
                className="w-full border p-2 rounded"
                value={editingTx.amount}
                onChange={(e) =>
                  setEditingTx({ ...editingTx, amount: e.target.value })
                }
              />

              <div className="flex justify-end space-x-2">
                <button
                  className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
                  onClick={() => setEditingTx(null)}
                >
                  Cancel
                </button>
                <button
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                  onClick={saveEdit}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}

       {/* AI FINANCIAL REPORT */}
       <section className="bg-white p-6 rounded-xl shadow">
        <h2 className="text-xl font-semibold mb-4">
          AI Financial Report
        </h2>
        <button
        onClick={generateAIReport}
        disabled={aiLoading}
        className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400">
        {aiLoading ? "Generating..." : "Generate AI Report"}
        </button>
        {aiReport && (
  <div className="mt-6 space-y-6">

    {/* TITLE */}
    <div className="bg-white rounded-xl shadow p-6">
      <h2 className="text-2xl font-bold text-gray-800">
        {aiReport.title}
      </h2>

      <p className="text-gray-500 mt-1">
        AI-powered analysis of your financial activity
      </p>
    </div>


    {/* OVERVIEW */}
    <div className="bg-white rounded-xl shadow p-6">

      <h3 className="text-xl font-semibold mb-4">
        Financial Overview
      </h3>

      <p className="text-gray-600 mb-6">
        {aiReport.overview?.summary}
      </p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-500">
            Income
          </p>

          <p className="text-xl font-bold">
            ₹{Number(
              aiReport.overview?.income || 0
            ).toLocaleString("en-IN")}
          </p>
        </div>


        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-500">
            Expenses
          </p>

          <p className="text-xl font-bold">
            ₹{Number(
              aiReport.overview?.expenses || 0
            ).toLocaleString("en-IN")}
          </p>
        </div>


        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-500">
            Savings
          </p>

          <p className="text-xl font-bold">
            ₹{Number(
              aiReport.overview?.savings || 0
            ).toLocaleString("en-IN")}
          </p>
        </div>


        <div className="bg-gray-50 rounded-lg p-4">
          <p className="text-sm text-gray-500">
            Savings Rate
          </p>

          <p className="text-xl font-bold">
            {aiReport.overview?.savingsRate || 0}%
          </p>
        </div>

      </div>

    </div>


    {/* SPENDING ANALYSIS */}
    <div className="bg-white rounded-xl shadow p-6">

      <h3 className="text-xl font-semibold mb-4">
        📊 Spending Analysis
      </h3>

      <p className="text-gray-600 mb-5">
        {aiReport.spendingAnalysis?.summary}
      </p>


      {aiReport.spendingAnalysis?.highSpendingAreas?.length > 0 && (

        <div className="mb-6">

          <h4 className="font-semibold mb-3">
            High Spending Areas
          </h4>

          <div className="space-y-2">

            {aiReport.spendingAnalysis.highSpendingAreas.map(
              (item, index) => (

                <div
                  key={index}
                  className="bg-gray-50 p-3 rounded-lg"
                >
                  {item}
                </div>

              )
            )}

          </div>

        </div>

      )}


      {aiReport.spendingAnalysis?.observations?.length > 0 && (

        <div>

          <h4 className="font-semibold mb-3">
            Observations
          </h4>

          <div className="space-y-2">

            {aiReport.spendingAnalysis.observations.map(
              (item, index) => (

                <div
                  key={index}
                  className="bg-gray-50 p-3 rounded-lg"
                >
                  {item}
                </div>

              )
            )}

          </div>

        </div>

      )}

    </div>


    {/* FINANCIAL ISSUES */}
    <div className="bg-white rounded-xl shadow p-6">

      <h3 className="text-xl font-semibold mb-4">
        ⚠️ Financial Issues
      </h3>

      {aiReport.financialIssues?.length > 0 ? (

        <div className="space-y-3">

          {aiReport.financialIssues.map(
            (issue, index) => (

              <div
                key={index}
                className="bg-red-50 p-4 rounded-lg"
              >
                {issue}
              </div>

            )
          )}

        </div>

      ) : (

        <p className="text-green-600">
          No significant financial issues were identified.
        </p>

      )}

    </div>


    {/* POSITIVE BEHAVIOR */}
    <div className="bg-white rounded-xl shadow p-6">

      <h3 className="text-xl font-semibold mb-4">
        ✅ Positive Financial Behavior
      </h3>

      <div className="space-y-3">

        {aiReport.positiveFinancialBehavior?.map(
          (item, index) => (

            <div
              key={index}
              className="bg-green-50 p-4 rounded-lg"
            >
              {item}
            </div>

          )
        )}

      </div>

    </div>


    {/* RECOMMENDATIONS */}
    <div className="bg-white rounded-xl shadow p-6">

      <h3 className="text-xl font-semibold mb-4">
        💡 Recommendations
      </h3>

      <div className="space-y-3">

        {aiReport.recommendations?.map(
          (recommendation, index) => (

            <div
              key={index}
              className="bg-blue-50 p-4 rounded-lg"
            >
              <span className="font-semibold">
                {index + 1}.
              </span>{" "}

              {recommendation}

            </div>

          )
        )}

      </div>

    </div>

  </div>
)}
  </section>
  </main>
    </>
  );
}
