const API = "https://api.bybit.com/v5/market/tickers?category=spot";

async function loadPrices() {
    try {
        const response = await fetch(API);
        const data = await response.json();

        if (data.retCode !== 0) {
            throw new Error("Ошибка Bybit API");
        }

        const coins = data.result.list;

        const btc = coins.find(c => c.symbol === "BTCUSDT");
        const eth = coins.find(c => c.symbol === "ETHUSDT");

        document.getElementById("btc-price").textContent =
            "$" + Number(btc.lastPrice).toLocaleString("en-US");

        document.getElementById("eth-price").textContent =
            "$" + Number(eth.lastPrice).toLocaleString("en-US");

    } catch (error) {
        console.error(error);
        document.getElementById("analysis").textContent =
            "Не удалось получить данные Bybit. Проверь интернет.";
    }
}

document.getElementById("analyze-btn").addEventListener("click", async () => {
    const output = document.getElementById("analysis");

    output.textContent = "Получаем рыночные данные...";

    await loadPrices();

    output.textContent =
        "Котировки обновлены. Это базовая версия аналитики. AI-модуль пока не подключён.";
});

loadPrices();

setInterval(loadPrices, 2000);

const chartContainer = document.getElementById("trading-chart");

const chart = LightweightCharts.createChart(chartContainer, {
    width: chartContainer.clientWidth,
    height: 350,
    layout: {
        background: { color: "#0b1220" },
        textColor: "#8997aa"
    },
    grid: {
        vertLines: { color: "#182337" },
        horzLines: { color: "#182337" }
    },
    timeScale: {
        timeVisible: true,
        secondsVisible: false
    }
});
const rsiContainer = document.getElementById("rsi-chart");

const rsiChart = LightweightCharts.createChart(rsiContainer, {
    width: rsiContainer.clientWidth,
    height: 150,
    layout: {
        background: { color: "#0b1220" },
        textColor: "#8997aa"
    },
    grid: {
        vertLines: { color: "#182337" },
        horzLines: { color: "#182337" }
    },
rightPriceScale: {
    scaleMargins: {
        top: 0.1,
        bottom: 0.1
    },
},
    timeScale: {
        visible: false
    }
});

const rsiSeries = rsiChart.addSeries(
    LightweightCharts.LineSeries,
    {
        color: "#a970ff",
        lineWidth: 2,
        title: "RSI 14"
    }
);

rsiSeries.createPriceLine({
    price: 70,
    color: "#ff4560",
    lineWidth: 1,
    lineStyle: 2,
    axisLabelVisible: true,
    title: "70"
});

rsiSeries.createPriceLine({
    price: 50,
    color: "#8997aa",
    lineWidth: 1,
    lineStyle: 2,
    axisLabelVisible: true,
    title: "50"
});

rsiSeries.createPriceLine({
    price: 30,
    color: "#00d9a5",
    lineWidth: 1,
    lineStyle: 2,
    axisLabelVisible: true,
    title: "30"
});





const candleSeries = chart.addSeries(
    LightweightCharts.CandlestickSeries,
    {
        upColor: "#00d9a5",
        downColor: "#ff4560",
        borderVisible: false,
        wickUpColor: "#00d9a5",
        wickDownColor: "#ff4560"
    }
);
const ema20Series = chart.addSeries(
    LightweightCharts.LineSeries,
    {
        color: "#00d9a5",
        lineWidth: 2,
        title: "EMA 20"
    }
);

const ema50Series = chart.addSeries(
    LightweightCharts.LineSeries,
    {
        color: "#ffb020",
        lineWidth: 2,
        title: "EMA 50"
    }
);






let currentInterval = "15";
let currentSymbol = "BTCUSDT";

const symbolSelect = document.getElementById("symbol-select");

symbolSelect.addEventListener("change", () => {
    currentSymbol = symbolSelect.value;

    document.getElementById("chart-title").textContent =
        currentSymbol.replace("USDT", " / USDT") + " MARKET CHART";

    loadChart();
});


function calculateEMA(candles, period) {
    const multiplier = 2 / (period + 1);
    let ema = Number(candles[0].close);

    return candles.map((candle, index) => {
        const close = Number(candle.close);

        if (index === 0) {
            return {
                time: candle.time,
                value: ema
            };
        }

        ema = (close - ema) * multiplier + ema;

        return {
            time: candle.time,
            value: ema
        };
    });
}
function calculateRSI(candles, period = 14) {
    const result = [];

    let gains = 0;
    let losses = 0;

    for (let i = 1; i <= period; i++) {
        const change =
            Number(candles[i].close) -
            Number(candles[i - 1].close);

        if (change > 0) gains += change;
        else losses -= change;
    }

    let avgGain = gains / period;
    let avgLoss = losses / period;

    for (let i = period; i < candles.length; i++) {
        if (i > period) {
            const change =
                Number(candles[i].close) -
                Number(candles[i - 1].close);

            avgGain =
                (avgGain * (period - 1) + Math.max(change, 0)) / period;

            avgLoss =
                (avgLoss * (period - 1) + Math.max(-change, 0)) / period;
        }

        const rsi = avgLoss === 0
            ? 100
            : 100 - 100 / (1 + avgGain / avgLoss);

        result.push({
            time: candles[i].time,
            value: rsi
        });
    }

    return result;
}
function generateSignal(candles, ema20, ema50, rsiData) {
    const lastEMA20 = ema20[ema20.length - 1].value;
    const lastEMA50 = ema50[ema50.length - 1].value;
    const lastRSI = rsiData[rsiData.length - 1].value;

    let emaSignal = "WAIT";
    let rsiSignal = "WAIT";
    let finalSignal = "WAIT";

    if (lastEMA20 > lastEMA50) {
        emaSignal = "LONG";
    } else if (lastEMA20 < lastEMA50) {
        emaSignal = "SHORT";
    }

    if (lastRSI > 50) {
        rsiSignal = "LONG";
    } else if (lastRSI < 50) {
        rsiSignal = "SHORT";
    }

    if (emaSignal === "LONG" && rsiSignal === "LONG") {
        finalSignal = "LONG";
    } else if (emaSignal === "SHORT" && rsiSignal === "SHORT") {
        finalSignal = "SHORT";
    }
let strength = 0;
let strengthLabel = "Нет сигнала";

if (finalSignal !== "WAIT") {
    const emaDistance =
        Math.abs(lastEMA20 - lastEMA50) / lastEMA50 * 10000;

    const rsiDistance = Math.abs(lastRSI - 50);

    strength = Math.min(
        100,
        Math.round(Math.min(50, emaDistance) + rsiDistance)
    );

    if (strength < 35) {
        strengthLabel = "Слабый";
    } else if (strength < 65) {
        strengthLabel = "Средний";
    } else {
        strengthLabel = "Сильный";
    }
}

document.getElementById("signal-strength-value").textContent =
    strengthLabel + " · " + strength + "%";
    document.getElementById("signal-status").textContent = finalSignal;
    document.getElementById("ema-signal").textContent = emaSignal;
    document.getElementById("rsi-signal").textContent = rsiSignal;

    const status = document.getElementById("signal-status");

    status.style.color =
        finalSignal === "LONG" ? "#00d9a5" :
        finalSignal === "SHORT" ? "#ff4560" :
        "#8997aa";
}

async function loadChart() {
    try {
        const response = await fetch(
`https://api.bybit.com/v5/market/kline?category=spot&symbol=${currentSymbol}&interval=${currentInterval}&limit=1000`
        );

        const data = await response.json();

        if (data.retCode !== 0) {
            throw new Error("Ошибка загрузки свечей");
        }

        const candles = data.result.list.reverse().map(candle => ({
            time: Number(candle[0]) / 1000,
            open: Number(candle[1]),
            high: Number(candle[2]),
            low: Number(candle[3]),
            close: Number(candle[4])
        }));

        candleSeries.setData(candles);
const ema20 = calculateEMA(candles, 20);
const ema50 = calculateEMA(candles, 50);

ema20Series.setData(ema20);
ema50Series.setData(ema50);
const rsiData = calculateRSI(candles, 14);

rsiSeries.setData(rsiData);
console.log("RSI DATA:", rsiData.length, rsiData.slice(-3));
generateSignal(candles, ema20, ema50, rsiData);
const lastRSI = rsiData[rsiData.length - 1].value;

document.getElementById("rsi-value").textContent =
    "RSI: " + lastRSI.toFixed(2);
    } catch (error) {
        console.error("Ошибка графика:", error);
    }
}

document.querySelectorAll(".timeframe").forEach(button => {
    button.addEventListener("click", () => {
        currentInterval = button.dataset.interval;

        document.querySelectorAll(".timeframe").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        loadChart();
    });
});

loadChart();
setInterval(loadChart, 2000);
window.addEventListener("resize", () => {
    chart.applyOptions({
        width: chartContainer.clientWidth
    });

    rsiChart.applyOptions({
        width: rsiContainer.clientWidth
    });
});





