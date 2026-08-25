const Transaction = require("../models/Transaction");
const client = require("../redis/client");
const {generateFinancialReport} = require("../Services/geminiService");

exports.getAIReport = async (req, res) => {

    try {

        const userId = req.user.id;

        /*
         * You can later accept:
         *
         * ?from=2026-08-01&to=2026-08-31
         *
         * For now we use all transactions.
         */

        const transactions = await Transaction.find({
            userId
        }).lean();

        if (!transactions.length) {

            return res.status(404).json({
                message: "No financial data available"
            });
        }

        // --------------------------------
        // Calculate financial statistics
        // --------------------------------

        let income = 0;
        let expenses = 0;

        const categories = {};

        transactions.forEach(transaction => {

            const amount = Number(transaction.amount) || 0;

            /*
             * IMPORTANT:
             * Change this according to your Transaction schema.
             *
             * Example:
             * type = "income"
             * type = "expense"
             */

            if (transaction.type === "income") {

                income += amount;

            } else if (transaction.type === "expense") {

                expenses += amount;

                const category = transaction.category || "Other";

                if (!categories[category]) {
                    categories[category] = 0;
                }

                categories[category] += amount;
            }
        });

        const savings = income - expenses;

        const savingsRate =
            income > 0
                ? Number(((savings / income) * 100).toFixed(2))
                : 0;

        const financialData = {

            income,

            expenses,

            savings,

            savingsRate,

            categories,

            transactionCount: transactions.length
        };

        // --------------------------------
        // Redis cache
        // --------------------------------

        const cacheKey = `ai-report:v2:${userId}`;
        const cachedReport = await client.get(cacheKey);

        if (cachedReport) {

            console.log("🔥 AI REPORT CACHE HIT");

            return res.status(200).json({
                source: "cache",
                report: JSON.parse(cachedReport)
            });
        }

        console.log("🔥 AI REPORT CACHE MISS");

        // --------------------------------
        // Gemini
        // --------------------------------

        const report =
            await generateFinancialReport(financialData);

        // --------------------------------
        // Save AI report in Redis
        // --------------------------------

        await client.set(
            cacheKey,
            JSON.stringify(report),
            "EX",
            60 * 60 * 24
        );

        return res.status(200).json({

            source: "gemini",

            financialData,

            report
        });

    } catch (error) {

        console.error("AI Report Error:", error);

        return res.status(500).json({
            message: "Failed to generate AI financial report"
        });
    }
};