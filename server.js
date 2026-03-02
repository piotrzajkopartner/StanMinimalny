const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { connectToDatabases } = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Trasy (Routes) API będą dodawane tutaj:
const apiRoutes = require('./routes/api');
app.use('/api', apiRoutes);

// Root
app.get('/', (req, res) => {
    res.send('StanMinimalny API Server dziala poprawnie!');
});

// Zaczynamy serwer po podlaczeniu bazy
connectToDatabases().then(() => {
    app.listen(PORT, () => {
        console.log(`🚀 Serwer dziala na porcie http://localhost:${PORT}`);
    });
});
