const sql = require('mssql');
require('dotenv').config();

let rawServer = process.env.DB_SERVER || 'localhost';
let srvName = rawServer;
let instName = undefined;

if (rawServer.includes('\\')) {
    const parts = rawServer.split('\\');
    srvName = parts[0];
    instName = parts[1];
}

// Konfiguracja dla bazy glownej Nexo
const nexoConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: srvName,
    database: process.env.DB_NEXO_DATABASE,
    options: {
        encrypt: process.env.DB_ENCRYPT === 'true', // zalezne od srodowiska
        trustServerCertificate: true,
        enableArithAbort: true
    }
};

if (instName) {
    nexoConfig.options.instanceName = instName;
} else if (process.env.DB_PORT) {
    nexoConfig.port = parseInt(process.env.DB_PORT);
} else {
    nexoConfig.port = 1433; // Default
}

// Konfiguracja dla naszej bazy aplikacji
const appConfig = {
    ...nexoConfig,
    database: process.env.DB_APP_DATABASE
};

const pools = {};

async function connectToDatabases() {
    try {
        console.log('🔗 Lączenie z baza', process.env.DB_NEXO_DATABASE, '...');
        pools.nexo = await new sql.ConnectionPool(nexoConfig).connect();
        console.log('✅ Połączono z baza Nexo!');

        console.log('🔗 Lączenie z baza', process.env.DB_APP_DATABASE, '...');
        pools.app = await new sql.ConnectionPool(appConfig).connect();
        console.log('✅ Połączono z baza StanMinimalny!');

    } catch (err) {
        console.error('❌ Błąd polaczenia z baza danych:', err);
    }
}

function getNexoPool() {
    if (!pools.nexo) throw new Error('Brak połączenia z bazą Nexo.');
    return pools.nexo;
}

function getAppPool() {
    if (!pools.app) throw new Error('Brak połączenia z bazą StanMinimalny.');
    return pools.app;
}

module.exports = {
    connectToDatabases,
    getNexoPool,
    getAppPool
};
