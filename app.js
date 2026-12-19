
/* =========================================
   CRYPTOVISION
   CONEXION CON COINGECKO API
========================================= */

// Elementos del Dashboard
const marketCap = document.getElementById("marketCap");
const marketCapUSD = document.getElementById("marketCapUSD");

const marketVolume = document.getElementById("marketVolume");
const marketVolumeUSD = document.getElementById("marketVolumeUSD");

const btcDominance = document.getElementById("btcDominance");
const coinCount = document.getElementById("coinCount");

// Formatear cantidades monetarias
function formatoMoneda(cantidad, moneda) {

    return new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: moneda,
        maximumFractionDigits: 0
    }).format(cantidad);

}

// Formatear números
function formatoNumero(numero) {

    return new Intl.NumberFormat("es-MX").format(numero);

}

// ======================================
// TABLA DE CRIPTOMONEDAS
// ======================================

function cargarTablaCriptos(precios) {

    const tabla = document.getElementById("cryptoTableBody");

    if (!tabla) return;

    const criptomonedas = [
        {
            id: "bitcoin",
            nombre: "Bitcoin",
            simbolo: "BTC"
        },
        {
            id: "ethereum",
            nombre: "Ethereum",
            simbolo: "ETH"
        },
        {
            id: "solana",
            nombre: "Solana",
            simbolo: "SOL"
        }
    ];

    tabla.innerHTML = "";

    criptomonedas.forEach(cripto => {

        const moneda = precios[cripto.id];

        if (!moneda) return;

        const cambio = moneda.mxn_24h_change;
        const clase = cambio >= 0 ? "positive" : "negative";
        const signo = cambio >= 0 ? "+" : "";

        const fila = document.createElement("tr");

        fila.innerHTML = `
            <td>
                <div class="crypto-name">${cripto.nombre}</div>
                <div class="crypto-symbol">${cripto.simbolo}</div>
            </td>

            <td>
                ${formatoMoneda(moneda.mxn, "MXN")}
            </td>

            <td>
                ${formatoMoneda(moneda.usd, "USD")}
            </td>

            <td class="${clase}">
                ${signo}${cambio.toFixed(2)}%
            </td>
        `;

        tabla.appendChild(fila);

    });

}

// Consultar información de CoinGecko
async function cargarDashboard() {

    try {

        const respuesta = await fetch("/api/dashboard");

        if (!respuesta.ok) {
            throw new Error("Error al consultar la API");
        }

        const datos = await respuesta.json();

        if (datos.error) {
            throw new Error(datos.error);
        }

        const global = datos.global;

        // Cargar tabla de criptomonedas
cargarTablaCriptos(datos.prices);

// Actualizar tambien la tabla del modulo Mercado
const tablaMercado = document.getElementById("marketViewTable");

if (tablaMercado) {
    tablaMercado.innerHTML = document.getElementById("cryptoTableBody").innerHTML;
}

        // CAPITALIZACION GLOBAL
        marketCap.textContent = formatoMoneda(
            global.total_market_cap.mxn,
            "MXN"
        );

        marketCapUSD.textContent =
            "USD " + formatoMoneda(
                global.total_market_cap.usd,
                "USD"
            );

        // VOLUMEN DE 24 HORAS
        marketVolume.textContent = formatoMoneda(
            global.total_volume.mxn,
            "MXN"
        );

        marketVolumeUSD.textContent =
            "USD " + formatoMoneda(
                global.total_volume.usd,
                "USD"
            );

        // DOMINANCIA DE BITCOIN
        btcDominance.textContent =
            global.market_cap_percentage.btc.toFixed(2) + "%";

        // CANTIDAD DE CRIPTOMONEDAS
        coinCount.textContent = formatoNumero(
            global.active_cryptocurrencies
        );

        console.log("Dashboard actualizado correctamente");

    } catch (error) {

        console.error("Error:", error);

        marketCap.textContent = "Error";
        marketVolume.textContent = "Error";
        btcDominance.textContent = "--%";
        coinCount.textContent = "--";

    }

}

// FECHA ACTUAL
const dateElement = document.getElementById("currentDate");

if (dateElement) {

    dateElement.textContent = new Date().toLocaleDateString(
        "es-MX",
        {
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );

}


// ======================================
// NAVEGACION ENTRE MODULOS
// ======================================

const menuLinks = document.querySelectorAll(".nav-link");
const vistas = document.querySelectorAll(".view-section");

menuLinks.forEach(link => {

    link.addEventListener("click", function(event) {

        event.preventDefault();

        const modulo = this.dataset.view;

        // Ocultar todas las pantallas
        vistas.forEach(vista => {
            vista.hidden = true;
        });

        // Mostrar la pantalla seleccionada
        const vistaSeleccionada = document.getElementById(
            `view-${modulo}`
        );

        if (vistaSeleccionada) {
            vistaSeleccionada.hidden = false;
        }

        // Actualizar opcion activa del menu
        menuLinks.forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");

        console.log("Modulo seleccionado:", modulo);

    });

});


// INICIAR DASHBOARD
cargarDashboard();

// Actualizar datos cada 60 segundos
setInterval(cargarDashboard, 60000);


// ======================================
// GRAFICA DE BITCOIN
// ======================================

let marketChart = null;

async function cargarGrafica(dias = 1) {

    const canvas = document.getElementById("marketChart");
    const precio = document.getElementById("chartPrice");

    if (!canvas) return;

    try {

        const respuesta = await fetch(
            `https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=${dias}`
        );

        if (!respuesta.ok) {
            throw new Error("No se pudo obtener el historial");
        }

        const datos = await respuesta.json();

        const etiquetas = datos.prices.map(p => {
            const fecha = new Date(p[0]);

            return dias === 1
                ? fecha.toLocaleTimeString("es-MX", {
                    hour: "2-digit",
                    minute: "2-digit"
                })
                : fecha.toLocaleDateString("es-MX", {
                    day: "2-digit",
                    month: "short"
                });
        });

        const precios = datos.prices.map(p => p[1]);

        if (precio) {
            precio.textContent = formatoMoneda(
                precios[precios.length - 1],
                "USD"
            );
        }

        if (marketChart) {
            marketChart.destroy();
        }

        marketChart = new Chart(canvas, {

            type: "line",

            data: {
                labels: etiquetas,

                datasets: [{
                    label: "Bitcoin USD",
                    data: precios,
                    borderColor: "#3978ff",
                    backgroundColor: "rgba(57,120,255,0.12)",
                    borderWidth: 2,
                    fill: true,
                    tension: 0.35,
                    pointRadius: 0
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    }
                },

                scales: {
                    x: {
                        ticks: {
                            color: "#8da6c8",
                            maxTicksLimit: 8
                        },
                        grid: {
                            display: false
                        }
                    },

                    y: {
                        ticks: {
                            color: "#8da6c8"
                        },
                        grid: {
                            color: "rgba(255,255,255,0.06)"
                        }
                    }
                }
            }

        });

    } catch (error) {
        console.error("Error en gráfica:", error);
    }
}

// Filtros de tiempo
document.querySelectorAll(".chart-filter").forEach(boton => {

    boton.addEventListener("click", () => {

        document.querySelectorAll(".chart-filter").forEach(b => {
            b.classList.remove("active");
        });

        boton.classList.add("active");

        cargarGrafica(Number(boton.dataset.days));

    });

});

// Cargar gráfica inicial
cargarGrafica(1);
 

// ======================================
// MODULO DETALLES DE CRIPTOMONEDAS
// ======================================

let monedaDetalleActual = "bitcoin";

const botonesDetalle = document.querySelectorAll(".detail-coin");

function formatoDetalle(valor) {

    if (valor === null || valor === undefined) {
        return "No disponible";
    }

    return new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "MXN",
        maximumFractionDigits: 2
    }).format(valor);
}

async function cargarDetalles(moneda) {

    try {

        const respuesta = await fetch(`/api/detalles/${moneda}`);

        if (!respuesta.ok) {
            throw new Error("No fue posible consultar los detalles");
        }

        const datos = await respuesta.json();

        if (datos.error) {
            throw new Error(datos.error);
        }

        const imagenDetalle = document.getElementById("detailImage");

imagenDetalle.src = datos.imagen;

imagenDetalle.classList.remove(
    "coin-bitcoin",
    "coin-ethereum",
    "coin-solana"
);

imagenDetalle.classList.add(`coin-${moneda}`);
        document.getElementById("detailName").textContent = datos.nombre;
        document.getElementById("detailSymbol").textContent = datos.simbolo;

        document.getElementById("detailPrice").textContent =
            formatoDetalle(datos.precio_mxn);

        const cambio = datos.cambio_24h;
        const elementoCambio = document.getElementById("detailChange");

        elementoCambio.textContent =
            `${cambio >= 0 ? "+" : ""}${cambio.toFixed(2)}% en 24 horas`;

        elementoCambio.style.color =
            cambio >= 0 ? "#20c997" : "#ff647c";

        document.getElementById("detailMarketCap").textContent =
            formatoDetalle(datos.capitalizacion);

        document.getElementById("detailVolume").textContent =
            formatoDetalle(datos.volumen);

        document.getElementById("detailHigh").textContent =
            formatoDetalle(datos.maximo_24h);

        document.getElementById("detailLow").textContent =
            formatoDetalle(datos.minimo_24h);

        document.getElementById("detailRanking").textContent =
            datos.ranking ? `#${datos.ranking}` : "No disponible";

    } catch (error) {

        console.error("Error en detalles:", error);

        document.getElementById("detailPrice").textContent =
            "Error al cargar";

    }
}


// Seleccionar criptomoneda
botonesDetalle.forEach(boton => {

    boton.addEventListener("click", function() {

        botonesDetalle.forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");

        monedaDetalleActual = this.dataset.detailCoin;

        cargarDetalles(monedaDetalleActual);

    });

});


// Cargar Bitcoin al entrar al módulo Detalles
const enlaceDetalles = document.querySelector('[data-view="detalles"]');

if (enlaceDetalles) {

    enlaceDetalles.addEventListener("click", () => {
        cargarDetalles(monedaDetalleActual);
    });

}

// ======================================
// MODULO FAVORITOS
// ======================================

const monedasDisponibles = {
    bitcoin: {
        nombre: "Bitcoin",
        simbolo: "BTC"
    },
    ethereum: {
        nombre: "Ethereum",
        simbolo: "ETH"
    },
    solana: {
        nombre: "Solana",
        simbolo: "SOL"
    }
};

// Recuperar favoritos guardados
let favoritos = JSON.parse(
    localStorage.getItem("cryptovision_favoritos") || "[]"
);

// Guardar favoritos
function guardarFavoritos() {
    localStorage.setItem(
        "cryptovision_favoritos",
        JSON.stringify(favoritos)
    );
}

// Agregar o eliminar favorito
document.querySelectorAll(".favorite-add-btn").forEach(boton => {

    boton.addEventListener("click", function() {

        const moneda = this.dataset.favorite;

        if (favoritos.includes(moneda)) {
            favoritos = favoritos.filter(item => item !== moneda);
        } else {
            favoritos.push(moneda);
        }

        guardarFavoritos();
        cargarFavoritos();

    });

});

// Mostrar favoritos
async function cargarFavoritos() {

    const lista = document.getElementById("favoritesList");
    const contador = document.getElementById("favoritesCount");

    if (!lista || !contador) return;

    contador.textContent =
        `${favoritos.length} criptomonedas guardadas`;

    if (favoritos.length === 0) {
        lista.innerHTML = `
            <p class="favorites-empty">
                Todavía no tienes criptomonedas favoritas.
            </p>
        `;
        return;
    }

    lista.innerHTML = "<p>Cargando favoritos...</p>";

    try {

        const respuesta = await fetch("/api/dashboard");

        if (!respuesta.ok) {
            throw new Error("No fue posible cargar los precios");
        }

        const datos = await respuesta.json();

        lista.innerHTML = favoritos.map(moneda => {

            const info = monedasDisponibles[moneda];
            const precio = datos.prices[moneda];

            if (!info || !precio) return "";

            const cambio = precio.mxn_24h_change;
            const precioMXN = precio.mxn;

            return `
                <div class="favorite-item">

                    <div class="favorite-identity">
                        <strong>${info.nombre}</strong>
                        <span>${info.simbolo}</span>
                    </div>

                    <div class="favorite-price">
                        <strong>
                            ${new Intl.NumberFormat("es-MX", {
                                style: "currency",
                                currency: "MXN"
                            }).format(precioMXN)}
                        </strong>

                        <span style="color:${cambio >= 0 ? "#20c997" : "#ff647c"}">
                            ${cambio >= 0 ? "+" : ""}${cambio.toFixed(2)}%
                        </span>
                    </div>

                    <button
                        class="favorite-remove-btn"
                        data-remove="${moneda}">
                        Quitar
                    </button>

                </div>
            `;

        }).join("");

        lista.querySelectorAll(".favorite-remove-btn").forEach(boton => {

            boton.addEventListener("click", function() {

                const moneda = this.dataset.remove;

                favoritos = favoritos.filter(item => item !== moneda);

                guardarFavoritos();
                cargarFavoritos();

            });

        });

    } catch (error) {

        console.error("Error al cargar favoritos:", error);

        lista.innerHTML = `
            <p>No fue posible cargar los precios. Intenta nuevamente.</p>
        `;

    }
}

// Actualizar favoritos al entrar al módulo
const enlaceFavoritos = document.querySelector('[data-view="favoritos"]');

if (enlaceFavoritos) {
    enlaceFavoritos.addEventListener("click", cargarFavoritos);
}

// Cargar datos iniciales
cargarFavoritos();


// ======================================
// MODULO MI PORTAFOLIO
// ======================================

const portfolioNames = {
    bitcoin: "Bitcoin",
    ethereum: "Ethereum",
    solana: "Solana"
};

let portfolioAssets = JSON.parse(
    localStorage.getItem("cryptovision_portfolio") || "[]"
);

function savePortfolio() {
    localStorage.setItem(
        "cryptovision_portfolio",
        JSON.stringify(portfolioAssets)
    );
}

function moneyMXN(value) {
    return new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "MXN",
        maximumFractionDigits: 2
    }).format(value || 0);
}

async function loadPortfolio() {

    const table = document.getElementById("portfolioTable");
    if (!table) return;

    try {

        const response = await fetch("/api/dashboard");

        if (!response.ok) {
            throw new Error("No se pudieron obtener los precios");
        }

        const data = await response.json();
        const prices = data.prices;

        let investmentTotal = 0;
        let currentTotal = 0;

        if (portfolioAssets.length === 0) {

            table.innerHTML = `
                <tr>
                    <td colspan="6">Todavía no tienes inversiones.</td>
                </tr>
            `;

        } else {

            table.innerHTML = portfolioAssets.map((asset, index) => {

                const currentPrice = prices[asset.coin]?.mxn;

                if (typeof currentPrice !== "number") {
                    return "";
                }

                const investment = asset.quantity * asset.buyPrice;
                const currentValue = asset.quantity * currentPrice;
                const profit = currentValue - investment;

                investmentTotal += investment;
                currentTotal += currentValue;

                return `
                    <tr>
                        <td>
                            <strong>${portfolioNames[asset.coin]}</strong>
                        </td>

                        <td>${asset.quantity}</td>

                        <td>${moneyMXN(asset.buyPrice)}</td>

                        <td>${moneyMXN(currentValue)}</td>

                        <td style="color:${profit >= 0 ? "#20c997" : "#ff647c"}">
                            ${moneyMXN(profit)}
                        </td>

                        <td>
                            <button
                                class="portfolio-delete"
                                data-index="${index}">
                                Eliminar
                            </button>
                        </td>
                    </tr>
                `;

            }).join("");

        }

        const totalProfit = currentTotal - investmentTotal;
        const profitPercent = investmentTotal > 0
            ? (totalProfit / investmentTotal) * 100
            : 0;

        document.getElementById("portfolioInvestment").textContent =
            moneyMXN(investmentTotal);

        document.getElementById("portfolioCurrent").textContent =
            moneyMXN(currentTotal);

        const profitElement = document.getElementById("portfolioProfit");

        profitElement.textContent = moneyMXN(totalProfit);
        profitElement.style.color =
            totalProfit >= 0 ? "#20c997" : "#ff647c";

        const percentElement = document.getElementById("portfolioProfitPercent");

        percentElement.textContent =
            `${profitPercent >= 0 ? "+" : ""}${profitPercent.toFixed(2)}%`;

        percentElement.style.color =
            profitPercent >= 0 ? "#20c997" : "#ff647c";

        document.getElementById("portfolioCount").textContent =
            `${portfolioAssets.length} activos registrados`;

       table.querySelectorAll(".portfolio-delete").forEach(button => {

    button.disabled = true;
    button.textContent = "Registro protegido";
    button.title = "Las inversiones se administran desde Transacciones.";

});

    } catch (error) {

        console.error("Error en portafolio:", error);

        table.innerHTML = `
            <tr>
                <td colspan="6">No fue posible cargar los precios.</td>
            </tr>
        `;

    }
}

// Registrar una inversión
const portfolioForm = document.getElementById("portfolioForm");

if (portfolioForm) {

    portfolioForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const coin = document.getElementById("portfolioCoin").value;
        const quantity = Number(
            document.getElementById("portfolioQuantity").value
        );
        const buyPrice = Number(
            document.getElementById("portfolioBuyPrice").value
        );

        if (
            !portfolioNames[coin] ||
            !Number.isFinite(quantity) ||
            !Number.isFinite(buyPrice) ||
            quantity <= 0 ||
            buyPrice <= 0
        ) {
            alert("Ingresa una cantidad y un precio de compra válidos.");
            return;
        }

        portfolioAssets.push({
            coin,
            quantity,
            buyPrice
        });

        savePortfolio();
        portfolioForm.reset();
        loadPortfolio();

    });

}


// Actualizar al entrar al módulo
const portfolioLink = document.querySelector('[data-view="portafolio"]');

if (portfolioLink) {
    portfolioLink.addEventListener("click", loadPortfolio);
}

// Carga inicial
loadPortfolio();


/* =========================================
   MODULO TRANSACCIONES
========================================= */

const transactionNames = {
    bitcoin: "Bitcoin",
    ethereum: "Ethereum",
    solana: "Solana"
};

// Recuperar historial guardado
let transactions = JSON.parse(
    localStorage.getItem("cryptovision_transactions") || "[]"
);

// Guardar historial
function saveTransactions() {
    localStorage.setItem(
        "cryptovision_transactions",
        JSON.stringify(transactions)
    );
}

// Mostrar transacciones
function loadTransactions() {

    const table = document.getElementById("transactionsTable");

    if (!table) return;

    let totalCompras = 0;
    let totalVentas = 0;

    transactions.forEach(transaction => {

        const total = transaction.quantity * transaction.price;

        if (transaction.type === "compra") {
            totalCompras += total;
        } else {
            totalVentas += total;
        }

    });

    document.getElementById("totalCompras").textContent =
        moneyMXN(totalCompras);

    document.getElementById("totalVentas").textContent =
        moneyMXN(totalVentas);

    document.getElementById("totalOperaciones").textContent =
        transactions.length;

    if (transactions.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="7">Todavía no tienes transacciones.</td>
            </tr>
        `;

        return;
    }

    table.innerHTML = transactions.map(transaction => {

        const total = transaction.quantity * transaction.price;

        return `
            <tr>
                <td>${transaction.date}</td>

                <td>
                    <span class="transaction-type ${
                        transaction.type === "compra"
                            ? "transaction-buy"
                            : "transaction-sell"
                    }">
                        ${transaction.type === "compra" ? "Compra" : "Venta"}
                    </span>
                </td>

                <td>${transactionNames[transaction.coin]}</td>

                <td>${transaction.quantity}</td>

                <td>${moneyMXN(transaction.price)}</td>

                <td>${moneyMXN(total)}</td>

                <td>
                    <button
                        class="transaction-delete"
                        disabled
                        title="Las operaciones registradas no se pueden eliminar.">
                        Registro protegido
                    </button>
                </td>
            </tr>
        `;

    }).join("");

}


// =========================================
// REGISTRAR OPERACIÓN
// =========================================

const transactionForm = document.getElementById("transactionForm");

if (transactionForm) {

    const dateInput = document.getElementById("transactionDate");

    dateInput.value = new Date().toLocaleDateString("en-CA");

    transactionForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const type = document.getElementById("transactionType").value;
        const coin = document.getElementById("transactionCoin").value;

        const quantity = Number(
            document.getElementById("transactionQuantity").value
        );

        const price = Number(
            document.getElementById("transactionPrice").value
        );

        const date = dateInput.value;

        if (
            !["compra", "venta"].includes(type) ||
            !transactionNames[coin] ||
            !Number.isFinite(quantity) ||
            !Number.isFinite(price) ||
            quantity <= 0 ||
            price <= 0 ||
            !date
        ) {
            alert("Verifica los datos de la transacción.");
            return;
        }

        // Buscar criptomoneda en el portafolio
        const assetIndex = portfolioAssets.findIndex(
            asset => asset.coin === coin
        );

        const existingAsset = assetIndex !== -1
            ? portfolioAssets[assetIndex]
            : null;

        // Validar saldo disponible para vender
        if (type === "venta") {

            if (!existingAsset || existingAsset.quantity < quantity) {
                alert("No tienes suficientes criptomonedas para realizar esta venta.");
                return;
            }

        }

        // Procesar compra
        if (type === "compra") {

            if (existingAsset) {

                const oldInvestment =
                    existingAsset.quantity * existingAsset.buyPrice;

                const newInvestment = quantity * price;

                const totalQuantity =
                    existingAsset.quantity + quantity;

                existingAsset.buyPrice =
                    (oldInvestment + newInvestment) / totalQuantity;

                existingAsset.quantity = totalQuantity;

            } else {

                portfolioAssets.push({
                    coin,
                    quantity,
                    buyPrice: price
                });

            }

        }

        // Procesar venta
        if (type === "venta") {

            existingAsset.quantity -= quantity;

            if (existingAsset.quantity <= 0.0000000001) {
                portfolioAssets.splice(assetIndex, 1);
            }

        }

        // Guardar portafolio
        savePortfolio();

        // Registrar operación
        transactions.push({
            type,
            coin,
            quantity,
            price,
            date
        });

        saveTransactions();

        // Actualizar interfaz
        transactionForm.reset();

        dateInput.value = new Date().toLocaleDateString("en-CA");

        loadTransactions();
        loadPortfolio();

        alert(
            type === "compra"
                ? "Compra registrada y portafolio actualizado."
                : "Venta registrada y portafolio actualizado."
        );

    });

}


// Actualizar al entrar al módulo
const transactionLink = document.querySelector(
    '[data-view="transacciones"]'
);

if (transactionLink) {
    transactionLink.addEventListener("click", loadTransactions);
}

// Carga inicial
loadTransactions();

// ======================================
// MODULO CALCULADORA
// ======================================

let calculatorPrices = {};

const calculatorNames = {
    bitcoin: "Bitcoin (BTC)",
    ethereum: "Ethereum (ETH)",
    solana: "Solana (SOL)"
};

// Consultar precios actuales
async function loadCalculatorPrices() {

    const updateLabel = document.getElementById("calculatorUpdate");

    try {

        const response = await fetch("/api/dashboard");

        if (!response.ok) {
            throw new Error("No se pudieron consultar los precios");
        }

        const data = await response.json();

        calculatorPrices = data.prices;

        document.getElementById("calcBitcoin").textContent =
            moneyMXN(calculatorPrices.bitcoin.mxn);

        document.getElementById("calcEthereum").textContent =
            moneyMXN(calculatorPrices.ethereum.mxn);

        document.getElementById("calcSolana").textContent =
            moneyMXN(calculatorPrices.solana.mxn);

        updateLabel.textContent =
            "Precios consultados correctamente.";

        calculateConversion();

    } catch (error) {

        console.error("Error en calculadora:", error);

        updateLabel.textContent =
            "No fue posible actualizar los precios.";

    }

}

// Calcular conversión
function calculateConversion() {

    const coin = document.getElementById("calculatorCoin").value;

    const direction =
        document.getElementById("calculatorDirection").value;

    const amount = Number(
        document.getElementById("calculatorAmount").value
    );

    const result = document.getElementById("calculatorResult");
    const description =
        document.getElementById("calculatorDescription");

    if (!Number.isFinite(amount) || amount <= 0) {

        result.textContent = "0.00";

        description.textContent =
            "Ingresa una cantidad válida para comenzar.";

        return;
    }

    if (!calculatorPrices[coin]) {

        result.textContent = "Cargando...";

        description.textContent =
            "Esperando los precios del mercado.";

        return;
    }

    const currentPrice = calculatorPrices[coin].mxn;

    if (typeof currentPrice !== "number" || currentPrice <= 0) {

        result.textContent = "No disponible";

        description.textContent =
            "No se pudo obtener el precio de esta criptomoneda.";

        return;
    }

    if (direction === "mxn-to-crypto") {

        const cryptoAmount = amount / currentPrice;

        result.textContent =
            `${cryptoAmount.toLocaleString("es-MX", {
                maximumFractionDigits: 8
            })} ${coin.toUpperCase() === "BITCOIN" ? "BTC" :
                coin === "ethereum" ? "ETH" : "SOL"}`;

        description.textContent =
            `${moneyMXN(amount)} equivalen aproximadamente a ${cryptoAmount.toFixed(8)} unidades de ${calculatorNames[coin]}.`;

    } else {

        const mxnAmount = amount * currentPrice;

        result.textContent = moneyMXN(mxnAmount);

        description.textContent =
            `${amount} unidades de ${calculatorNames[coin]} equivalen aproximadamente a ${moneyMXN(mxnAmount)}.`;

    }

}


// Eventos de la calculadora
const calculatorCoin = document.getElementById("calculatorCoin");
const calculatorDirection =
    document.getElementById("calculatorDirection");

const calculatorAmount =
    document.getElementById("calculatorAmount");

if (calculatorCoin && calculatorDirection && calculatorAmount) {

    calculatorCoin.addEventListener("change", calculateConversion);

    calculatorDirection.addEventListener("change", calculateConversion);

    calculatorAmount.addEventListener("input", calculateConversion);

}

// Cargar precios al entrar al módulo
const calculatorLink = document.querySelector(
    '[data-view="calculadora"]'
);

if (calculatorLink) {
    calculatorLink.addEventListener("click", loadCalculatorPrices);
}

// Carga inicial
loadCalculatorPrices()


