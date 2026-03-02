// Funkcje pomocnicze
const API_URL = 'http://localhost:3000/api';

// --- Koszyk (Cart) Logic ---
let cart = JSON.parse(localStorage.getItem('stanminimalny_cart')) || [];

const saveCart = () => {
    localStorage.setItem('stanminimalny_cart', JSON.stringify(cart));
    updateCartCounter();
};

const updateCartCounter = () => {
    const counter = document.getElementById('cart-counter');
    const totalItems = cart.length;
    counter.innerText = totalItems;
    counter.style.display = totalItems > 0 ? 'inline-block' : 'none';
};

window.addToCart = (id, symbol, nazwa, defaultIlosc) => {
    const existing = cart.find(i => i.id === id);
    if (existing) {
        existing.ilosc += defaultIlosc;
    } else {
        cart.push({ id, symbol, nazwa, ilosc: defaultIlosc });
    }
    saveCart();
    alert(`Dodano ${symbol} do koszyka!`);
};

window.removeFromCart = (id) => {
    cart = cart.filter(i => i.id !== id);
    saveCart();
    renderBasket();
};

window.clearCart = () => {
    if (confirm('Na pewno wyczyścić cały koszyk?')) {
        cart = [];
        saveCart();
        renderBasket();
    }
};

window.updateCartItem = (id, newVal) => {
    const item = cart.find(i => i.id === id);
    if (item) {
        item.ilosc = parseFloat(newVal) || 0;
        saveCart();
    }
}
// -----------------------------

const fetchData = async (endpoint) => {
    try {
        const response = await fetch(`${API_URL}/${endpoint}`);
        const data = await response.json();
        if (data.success) return data.data;
        throw new Error(data.message);
    } catch (error) {
        console.error('Błąd :', error);
        return null;
    }
};

// Renderowanie widoków
const contentArea = document.getElementById('content-area');

const renderLoader = () => {
    contentArea.innerHTML = `<div class="glass-panel card" style="text-align:center;"><div class="loader"></div><p style="color:var(--text-secondary); margin-top:10px;">Ładowanie danych z bazy Nexo...</p></div>`;
};

// Zmienne globalne dla widoków, by móc filtrować po stronie klienta
let missingStockData = [];

const renderMissingStockTable = (filterText = "") => {
    const container = document.getElementById('missing-table-container');
    if (!container) return;

    const filtered = missingStockData.filter(item =>
        (item.Symbol && item.Symbol.toLowerCase().includes(filterText.toLowerCase())) ||
        (item.Nazwa && item.Nazwa.toLowerCase().includes(filterText.toLowerCase()))
    );

    if (filtered.length === 0) {
        container.innerHTML = `<p style="padding: 16px;">Brak wyników.</p>`;
        return;
    }

    let tableRows = filtered.map(item => {
        let statusClass = item.IloscDostepna <= 0 ? 'critical' : 'warning';
        let statusText = item.IloscDostepna <= 0 ? 'Krytyczny Brak' : 'Poniżej Min.';
        let jsArgs = `'${item.AsortymentId}', '${item.Symbol}', \`${item.Nazwa.replace(/`/g, "'")}\`, ${item.DoZamowienia}`;

        return `
            <tr>
                <td><strong>${item.Symbol}</strong><br><span style="color:var(--text-secondary);font-size:0.85rem;">${item.Nazwa}</span></td>
                <td>${item.IloscDostepna}</td>
                <td style="color:var(--text-secondary);">${item.StanMinimalny} / ${item.StanOptymalny}</td>
                <td style="font-size:1.1rem; font-weight:600; color:var(--text-primary);">+${item.DoZamowienia} szt.</td>
                <td><span class="badge ${statusClass}">${statusText}</span></td>
                <td><button class="btn-icon" onclick="addToCart(${jsArgs})">+ Dodaj szt.</button></td>
            </tr>
        `;
    }).join('');

    container.innerHTML = `
        <table style="width:100%;">
            <thead>
                <tr>
                    <th>Produkt</th>
                    <th>St. Rzecz.</th>
                    <th>Min / Opt</th>
                    <th>Do Zamow.</th>
                    <th>Status</th>
                    <th>Akcje</th>
                </tr>
            </thead>
            <tbody>${tableRows}</tbody>
        </table>
    `;
};

const renderMissingStock = async () => {
    renderLoader();
    missingStockData = await fetchData('missing-stock');

    if (!missingStockData) {
        contentArea.innerHTML = `<div class="glass-panel card"><p style="color:var(--status-red)">Błąd ładowania danych lub brak konfiguracji (sprawdź .env)</p></div>`;
        return;
    }

    contentArea.innerHTML = `
        <div class="glass-panel card">
            <h2>Asortyment do pilnego zamówienia</h2>
            <div class="controls-bar">
                <input type="text" id="missing-search" placeholder="Szukaj po symbolu lub nazwie..." style="flex:1;">
            </div>
            <div id="missing-table-container" style="overflow-x:auto;"></div>
        </div>
    `;

    renderMissingStockTable("");

    document.getElementById('missing-search').addEventListener('input', (e) => {
        renderMissingStockTable(e.target.value);
    });
};

const doRenderSalesTrends = async (endpointQuery, titleSub) => {
    renderLoader();
    const data = await fetchData(endpointQuery);

    if (!data) {
        contentArea.innerHTML = `<div class="glass-panel card"><p style="color:var(--status-red)">Błąd ładowania danych</p></div>`;
        return;
    }

    // Oblicz dates
    const todayStr = new Date().toISOString().split('T')[0];
    let defaultStart = new Date();
    defaultStart.setDate(defaultStart.getDate() - 30);
    const last30Str = defaultStart.toISOString().split('T')[0];

    contentArea.innerHTML = `
        <div class="glass-panel card">
            <h2>Trendy Sprzedaży ${titleSub}</h2>
            <div class="controls-bar">
                <input type="date" id="trend-start" value="${last30Str}">
                <span style="color:var(--text-secondary);">do</span>
                <input type="date" id="trend-end" value="${todayStr}">
                <button class="btn-primary" id="btn-filter-dates">Pokaż z zakresu</button>
                <div style="width: 1px; height: 30px; background: rgba(255,255,255,0.1); margin: 0 16px;"></div>
                <input type="text" id="trend-search" placeholder="Szukaj w wynikach..." style="flex:1;">
            </div>
            <div style="height: 300px; margin-top:10px;">
                <canvas id="salesChart"></canvas>
            </div>
        </div>
        <div class="glass-panel card" style="margin-top: 16px;">
             <h3>Zestawienie Detaliczne</h3>
             <div id="trends-table-container"></div>
        </div>
    `;

    document.getElementById('btn-filter-dates').addEventListener('click', () => {
        const d1 = document.getElementById('trend-start').value;
        const d2 = document.getElementById('trend-end').value;
        if (d1 && d2) {
            doRenderSalesTrends(`sales-trends?startDate=${d1}&endDate=${d2}`, `(od ${d1} do ${d2})`);
        }
    });

    const renderTrendsTable = (filterText = "") => {
        const filtered = data.filter(item =>
            (item.Symbol && item.Symbol.toLowerCase().includes(filterText.toLowerCase())) ||
            (item.Nazwa && item.Nazwa.toLowerCase().includes(filterText.toLowerCase()))
        );

        const container = document.getElementById('trends-table-container');
        if (!container) return;

        container.innerHTML = `
             <table>
                <thead>
                    <tr>
                        <th>Symbol</th>
                        <th>Nazwa Produktu</th>
                        <th>Sprzedana Ilość</th>
                        <th>Wartość Sprzedaży (Netto)</th>
                    </tr>
                </thead>
                <tbody>
                    ${filtered.map(item => `
                        <tr>
                            <td>${item.Symbol || '-'}</td>
                            <td>${item.Nazwa || '-'}</td>
                            <td style="color:var(--accent-blue); font-weight:bold;">${item.SprzedanaIlosc}</td>
                            <td>${Number(item.WartoscSprzedazy).toFixed(2)} PLN</td>
                        </tr>
                    `).join('')}
                </tbody>
             </table>
        `;
    };

    renderTrendsTable("");
    document.getElementById('trend-search').addEventListener('input', (e) => {
        renderTrendsTable(e.target.value);
    });

    const top10 = data.slice(0, 10);
    const ctx = document.getElementById('salesChart').getContext('2d');

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: top10.map(d => d.Symbol || 'Brak'),
            datasets: [{
                label: 'Sprzedana Ilość (Top 10)',
                data: top10.map(d => d.SprzedanaIlosc),
                backgroundColor: 'rgba(59, 130, 246, 0.7)',
                borderColor: 'rgba(59, 130, 246, 1)',
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: '#f8fafc' } }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    ticks: { color: '#94a3b8' }
                },
                x: {
                    grid: { color: 'rgba(255,255,255,0.1)' },
                    ticks: { color: '#94a3b8' }
                }
            }
        }
    });
};

const renderSalesTrends = () => {
    doRenderSalesTrends('sales-trends?days=30', '(Top Bestsellery - Ostatnie 30 dni)');
};

// Koszyk
const renderBasket = () => {
    if (cart.length === 0) {
        contentArea.innerHTML = `<div class="glass-panel card">
            <h2>Twój Koszyk Zamówień</h2>
            <p style="color:var(--text-secondary);">Koszyk jest aktualnie pusty. Dodaj towary z zakładki "Do Zamówienia".</p>
        </div>`;
        return;
    }

    contentArea.innerHTML = `
        <div class="glass-panel card">
            <h2>Twój Koszyk Zamówień</h2>
            <p style="color:var(--text-secondary); margin-bottom: 8px;">Skrojenie tego paska pomoże w zamówieniu lub wysłaniu PDF do dostawcy.</p>
            <div class="controls-bar" style="justify-content:flex-end;">
                 <button class="btn-danger" onclick="clearCart()">Wyczyść Koszyk</button>
                 <button class="btn-primary" onclick="alert('Eksport/Generowanie dokumentów ZD w Nexo jest w fazie rozwoju API!')">Generuj Dokument (Wkrótce)</button>
            </div>
            <div style="overflow-x:auto;">
                <table>
                    <thead>
                        <tr>
                            <th>Produkt</th>
                            <th>Ilość Do Zamówienia</th>
                            <th>Akcje</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${cart.map(item => `
                            <tr>
                                <td><strong>${item.symbol}</strong><br><span style="color:var(--text-secondary);font-size:0.85rem;">${item.nazwa}</span></td>
                                <td style="width:150px;">
                                    <input type="number" min="0.01" step="1" value="${item.ilosc}" 
                                        style="width:100px;" 
                                        onchange="updateCartItem('${item.id}', this.value)" />
                                </td>
                                <td><button class="btn-icon" style="color:var(--status-red);" onclick="removeFromCart('${item.id}')">Usuń</button></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
};


// Logika zakładek (Navigatons)
const buttons = document.querySelectorAll('.nav-btn');
buttons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        buttons.forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');

        const target = e.currentTarget.getAttribute('data-target');
        if (target === 'missing') renderMissingStock();
        else if (target === 'trends') renderSalesTrends();
        else if (target === 'basket') renderBasket();
        else {
            contentArea.innerHTML = `<div class="glass-panel card"><h2>Witaj w Panelu</h2><p>Wybierz opcję z menu bocznego.</p></div>`;
        }
    });
});

// Init
updateCartCounter();
renderMissingStock(); // Domyślny widok
