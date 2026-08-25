const { GoogleGenAI } = require("@google/genai");

const financialReportPrompt = require("../prompt/financialReportPrompt");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

async function generateFinancialReport(financialData) {

    const prompt = `
${financialReportPrompt}

Here is the user's financial data:

${JSON.stringify(financialData, null, 2)}`;

    try {

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: prompt,
            config: {
                responseMimeType: "application/json"
            }
        });

        const report = JSON.parse(response.text);

        return report;

    } catch (error) {

        console.error("Gemini API Error:", error);

        throw new Error("Failed to generate AI financial report");
    }
}

module.exports = {
    generateFinancialReport
};