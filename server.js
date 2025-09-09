// server.js - Node.js/Express backend with environment variables
require('dotenv').config(); // Load environment variables from .env file

const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Get API token from environment variable
const COC_API_TOKEN = process.env.COC_API_TOKEN;

if (!COC_API_TOKEN) {
    console.error('❌ FATAL ERROR: COC_API_TOKEN not found in environment variables');
    console.error('Please make sure you have a .env file with COC_API_TOKEN set');
    process.exit(1);
}

// Enable CORS for all routes
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3001',
    credentials: true
}));
app.use(express.json());

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// API endpoint to fetch player stats (no token required from frontend now)
app.get('/api/player/:playerTag', async (req, res) => {
    try {
        const { playerTag } = req.params;
        
        if (!playerTag) {
            return res.status(400).json({ error: 'Player tag required' });
        }
        
        console.log(`Fetching player stats for: ${playerTag}`);
        
        // Use the server's API token from environment variable
        const response = await axios.get(
            `https://api.clashofclans.com/v1/players/${encodeURIComponent(playerTag)}`,
            {
                headers: {
                    'Authorization': `Bearer ${COC_API_TOKEN}`,
                    'Accept': 'application/json'
                },
                timeout: 10000 // 10 second timeout
            }
        );
        
        console.log(`✅ Successfully fetched data for player: ${response.data.name}`);
        res.json(response.data);
        
    } catch (error) {
        console.error('❌ Error fetching player stats:', error.message);
        
        if (error.response) {
            // API returned an error response
            const status = error.response.status;
            const message = error.response.data?.message || error.response.statusText;
            
            let userMessage = '';
            switch (status) {
                case 400:
                    userMessage = 'Invalid player tag format';
                    break;
                case 403:
                    userMessage = 'Invalid API token or IP address not allowed';
                    break;
                case 404:
                    userMessage = 'Player not found. Check the player tag.';
                    break;
                case 429:
                    userMessage = 'Rate limit exceeded. Please wait and try again.';
                    break;
                case 503:
                    userMessage = 'Clash of Clans API is temporarily unavailable';
                    break;
                default:
                    userMessage = `API Error: ${status} - ${message}`;
            }
            
            return res.status(status).json({ 
                error: userMessage,
                details: message
            });
        } else if (error.code === 'ECONNABORTED') {
            // Timeout error
            return res.status(408).json({ error: 'Request timeout. Please try again.' });
        } else {
            // Network or other error
            return res.status(500).json({ error: 'Failed to connect to Clash of Clans API' });
        }
    }
});

// API endpoint to fetch clan info
app.get('/api/clan/:clanTag', async (req, res) => {
    try {
        const { clanTag } = req.params;
        
        console.log(`Fetching clan info for: ${clanTag}`);
        
        const response = await axios.get(
            `https://api.clashofclans.com/v1/clans/${encodeURIComponent(clanTag)}`,
            {
                headers: {
                    'Authorization': `Bearer ${COC_API_TOKEN}`,
                    'Accept': 'application/json'
                },
                timeout: 10000
            }
        );
        
        console.log(`✅ Successfully fetched clan: ${response.data.name}`);
        res.json(response.data);
        
    } catch (error) {
        console.error('❌ Error fetching clan info:', error.message);
        
        if (error.response) {
            const status = error.response.status;
            const message = error.response.data?.message || error.response.statusText;
            
            let userMessage = '';
            switch (status) {
                case 400:
                    userMessage = 'Invalid clan tag format';
                    break;
                case 403:
                    userMessage = 'Invalid API token or IP address not allowed';
                    break;
                case 404:
                    userMessage = 'Clan not found. Check the clan tag.';
                    break;
                case 429:
                    userMessage = 'Rate limit exceeded. Please wait and try again.';
                    break;
                default:
                    userMessage = `API Error: ${status} - ${message}`;
            }
            
            return res.status(status).json({ 
                error: userMessage,
                details: message
            });
        } else if (error.code === 'ECONNABORTED') {
            return res.status(408).json({ error: 'Request timeout. Please try again.' });
        } else {
            return res.status(500).json({ error: 'Failed to connect to Clash of Clans API' });
        }
    }
});

// API endpoint to search clans
app.get('/api/clans', async (req, res) => {
    try {
        const { name, limit = 10 } = req.query;
        
        if (!name) {
            return res.status(400).json({ error: 'Clan name required' });
        }
        
        console.log(`Searching clans with name: ${name}`);
        
        const response = await axios.get(
            'https://api.clashofclans.com/v1/clans',
            {
                headers: {
                    'Authorization': `Bearer ${COC_API_TOKEN}`,
                    'Accept': 'application/json'
                },
                params: {
                    name: name,
                    limit: limit
                },
                timeout: 10000
            }
        );
        
        console.log(`✅ Found ${response.data.items?.length || 0} clans`);
        res.json(response.data);
        
    } catch (error) {
        console.error('❌ Error searching clans:', error.message);
        
        if (error.response) {
            const status = error.response.status;
            return res.status(status).json({ 
                error: `Search failed: ${error.response.data?.message || error.response.statusText}`
            });
        } else {
            return res.status(500).json({ error: 'Failed to search clans' });
        }
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'Clash of Clans API server is running',
        timestamp: new Date().toISOString(),
        hasApiToken: !!COC_API_TOKEN
    });
});

// Root endpoint
app.get('/', (req, res) => {
    res.send(`
        <h1>🏰 Clash of Clans API Server</h1>
        <p>Server is running successfully!</p>
        <h2>Available Endpoints:</h2>
        <ul>
            <li><strong>GET /api/player/:playerTag</strong> - Get player information</li>
            <li><strong>GET /api/clan/:clanTag</strong> - Get clan information</li>
            <li><strong>GET /api/clans?name=clanName</strong> - Search clans by name</li>
            <li><strong>GET /api/health</strong> - Health check</li>
        </ul>
        <p><strong>Note:</strong> API token is configured on the server side</p>
        <p><strong>Frontend:</strong> Place your HTML files in the 'public' folder</p>
    `);
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

app.listen(PORT, () => {
    console.log('🚀 Clash of Clans API Server Started');
    console.log(`📍 Server running on: http://localhost:${PORT}`);
    console.log(`📁 Static files served from: ${path.join(__dirname, 'public')}`);
    console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔑 API Token: ${COC_API_TOKEN ? 'Loaded from environment ✅' : 'Missing ❌'}`);
    console.log('💡 Place your HTML file in the "public" folder');
    console.log('✅ Server ready to accept requests!');
});