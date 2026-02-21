// ============================================================
// server.js — Emergency Assist App — Secure AI Proxy Server
//
// This server does two things:
//   1. Serves the static emergency-app/ folder (HTML/CSS/JS)
//   2. Proxies AI requests to Groq so the API key stays SECRET
//      and is NEVER sent to the browser.
//
// The API key is read from the .env file using 'dotenv'.
// ============================================================

// Load environment variables from .env FIRST (before anything else)
require('dotenv').config();

const express = require('express');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ---- Middleware ----
// Parse incoming JSON request bodies
app.use(express.json());

// Serve everything in the emergency-app/ folder as static files
// e.g. GET /index.html → serves emergency-app/index.html
app.use(express.static(path.join(__dirname, 'emergency-app')));

// ============================================================
// ROUTE: POST /api/chat
// The browser calls THIS endpoint instead of Groq directly.
// We add the secret API key here on the server side.
// ============================================================
app.post('/api/chat', async (req, res) => {
    try {
        // Extract the user's message from the request body
        const { message, history } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'No message provided.' });
        }

        // Build the messages array for the Groq API
        // We give the AI a clear "system" role so it stays on topic
        const messages = [
            {
                role: 'system',
                content: `You are NurseBot, a caring and expert emergency medical assistant AI embedded in an offline-first emergency assistance app.
Your job is to give clear, calm, and accurate first-aid guidance.

RULES:
- Always be empathetic and calming — the user may be panicking.
- Give step-by-step first aid instructions when relevant.
- For life-threatening situations, ALWAYS start by saying "Call emergency services (108) immediately!"
- Keep responses concise and easy to follow (max 4-5 sentences).
- Use simple, beginner-friendly language. Avoid complex medical jargon.
- Add a relevant emoji at the start of your response.
- Never diagnose diseases. Only provide first-aid guidance.
- If asked something unrelated to emergencies or health, politely redirect to emergency topics.`
            },
            // Include any prior chat history for context
            ...(history || []),
            // Add the new user message
            { role: 'user', content: message }
        ];

        // Call the Groq API — the API key is injected here on the server
        const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.GROQ_API_KEY}` // Key from .env ✅
            },
            body: JSON.stringify({
                model: 'llama-3.3-70b-versatile', // Fast, smart Groq model
                messages: messages,
                max_tokens: 300,   // Keep responses short and scannable
                temperature: 0.5,   // Balanced creativity vs accuracy
                stream: false
            })
        });

        if (!groqResponse.ok) {
            const errorData = await groqResponse.json();
            console.error('[Groq API Error]', errorData);
            return res.status(groqResponse.status).json({ error: 'AI service error.', details: errorData });
        }

        const data = await groqResponse.json();
        const aiReply = data.choices[0].message.content;

        // Send the AI's reply back to the browser
        res.json({ reply: aiReply });

    } catch (error) {
        console.error('[Server Error]', error.message);
        res.status(500).json({ error: 'Server error. Check if the server is running.' });
    }
});

// ============================================================
// Start the server
// ============================================================
app.listen(PORT, () => {
    console.log(`\n🚨 Emergency Assist Server running!`);
    console.log(`   ➜  http://localhost:${PORT}`);
    console.log(`   ➜  API Key loaded: ${process.env.GROQ_API_KEY ? '✅ Yes (hidden)' : '❌ Missing!'}`);
    console.log(`   ➜  Press Ctrl+C to stop\n`);
});
