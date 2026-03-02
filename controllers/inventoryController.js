const { getNexoPool, getAppPool } = require('../config/db');

// Pobieranie listy brakującego asortymentu
const getMissingStock = async (req, res) => {
    try {
        const nexoPool = getNexoPool();

        // ZAPYTANIE POBIERAJĄCE DANE O STANACH MAG. Z NEXO
        // Wykorzystujemy tabele: Asortymenty, StanyMagazynowe, StanWMagazynieZakresy
        const query = `
            SELECT 
                A.Id AS AsortymentId,
                A.Symbol,
                A.Nazwa,
                ISNULL(S.IloscDostepna, 0) AS IloscDostepna,
                ISNULL(Z.StanMinimalny, 0) AS StanMinimalny,
                ISNULL(Z.StanOptymalny, 0) AS StanOptymalny,
                (ISNULL(Z.StanOptymalny, 0) - ISNULL(S.IloscDostepna, 0)) AS DoZamowienia
            FROM 
                ModelDanychContainer.Asortymenty A
            LEFT JOIN 
                ModelDanychContainer.StanyMagazynowe S ON A.Id = S.Asortyment_Id
            LEFT JOIN 
                ModelDanychContainer.StanWMagazynieZakresy Z ON A.Id = Z.Asortyment_Id
            WHERE 
                ISNULL(S.IloscDostepna, 0) <= ISNULL(Z.StanMinimalny, 0)
                AND Z.StanOptymalny > 0
            ORDER BY 
                DoZamowienia DESC;
        `;

        const result = await nexoPool.request().query(query);
        res.json({ success: true, data: result.recordset });

    } catch (error) {
        console.error('Błąd w pobieraniu braków magazynowych:', error);
        res.status(500).json({ success: false, message: 'Błąd serwera', error: error.message });
    }
};

// Pobieranie trendów sprzedaży (np. Top 50 najlepiej sprzedających się z ostatnich X dni lub od-do)
const getSalesTrends = async (req, res) => {
    try {
        const nexoPool = getNexoPool();
        const days = req.query.days ? parseInt(req.query.days) : 30;
        const startDate = req.query.startDate; // YYYY-MM-DD
        const endDate = req.query.endDate; // YYYY-MM-DD

        let dateCondition = "D.DataWydaniaWystawienia >= DATEADD(day, -@days, GETDATE())";
        let hasCustomDates = false;

        if (startDate && endDate) {
            dateCondition = "D.DataWydaniaWystawienia >= @startDate AND D.DataWydaniaWystawienia <= @endDate";
            hasCustomDates = true;
        }

        const query = `
            SELECT TOP 50
                A.Id AS AsortymentId,
                A.Symbol,
                A.Nazwa,
                SUM(P.Ilosc) AS SprzedanaIlosc,
                SUM(P.Wartosc_NettoPoRabacie) AS WartoscSprzedazy
            FROM 
                ModelDanychContainer.PozycjeDokumentu P
            INNER JOIN 
                ModelDanychContainer.Dokumenty D ON P.Dokument_Id = D.Id
            INNER JOIN 
                ModelDanychContainer.Asortymenty A ON P.AsortymentAktualnyId = A.Id
            WHERE 
                ${dateCondition}
                AND D.Symbol IN ('FS', 'PA', 'PI')
            GROUP BY 
                A.Id, A.Symbol, A.Nazwa
            ORDER BY 
                SprzedanaIlosc DESC;
        `;

        const request = nexoPool.request();
        if (hasCustomDates) {
            request.input('startDate', require('mssql').DateTime, new Date(startDate));
            // Add time to endDate to include the whole day
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            request.input('endDate', require('mssql').DateTime, end);
        } else {
            request.input('days', require('mssql').Int, days);
        }

        const result = await request.query(query);
        res.json({ success: true, data: result.recordset });

    } catch (error) {
        console.error('Błąd pobierania trendów sprzedaży:', error);
        res.status(500).json({ success: false, message: 'Błąd serwera przy trendach', error: error.message });
    }
}

module.exports = {
    getMissingStock,
    getSalesTrends
};
