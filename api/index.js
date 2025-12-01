const express = require('express');
const axios = require('axios');
const app = express();

app.use(express.json());

// API Endpoint for story generation
// This function runs on Vercel's Edge network
app.post('/api', async (req, res) => {
    // Model selection (Using your premium choice via OpenRouter)
    let modelToUse = 'anthropic/claude-3-5-sonnet'; 

    try {
        const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
            model: modelToUse,
            messages: req.body.messages,
            // Add system instructions here for Manhwa/Lore context
        }, {
            headers: {
                'Authorization': Bearer ${process.env.OPENROUTER_API_KEY}, 
                'Content-Type': 'application/json'
            }
        });
        res.json(response.data);
    } catch (error) {
        // Log the full error to Vercel Logs, but send a generic message to the client
        console.error("AI Generation Error:", error.response ? error.response.data : error.message);
        res.status(500).send({ message: "An error occurred during story generation." });
    }
});

// Vercel requires the app to be exported to handle serverless requests
module.exports = app;
