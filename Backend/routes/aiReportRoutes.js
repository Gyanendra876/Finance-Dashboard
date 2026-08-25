const express = require("express");

const router = express.Router();

const {getAIReport} = require("../controllers/aiReportController");

// CHANGE THIS IMPORT TO YOUR ACTUAL AUTH MIDDLEWARE
const authMiddleware = require("../middleware/auth");
router.get( "/",authMiddleware,getAIReport);

module.exports = router;