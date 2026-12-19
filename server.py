
import os
import requests

from flask import Flask, jsonify, send_from_directory, abort
from dotenv import load_dotenv

# Cargar la clave privada
load_dotenv()

API_KEY = os.getenv("COINGECKO_API_KEY")

app = Flask(__name__)

BASE_URL = "https://api.coingecko.com/api/v3"

HEADERS = {
    "x-cg-demo-api-key": API_KEY
}


# ==========================================
# PAGINA PRINCIPAL
# ==========================================

@app.route("/")
def inicio():
    return send_from_directory(".", "index.html")


# ==========================================
# ARCHIVOS CSS Y JAVASCRIPT
# ==========================================

@app.route("/<path:filename>")
def archivos(filename):

    if filename in ["style.css", "app.js"]:
        return send_from_directory(".", filename)

    abort(404)


# ==========================================
# DASHBOARD
# ==========================================

@app.route("/api/dashboard")
def dashboard():

    if not API_KEY:
        return jsonify({
            "error": "No se encontró la API Key"
        }), 500

    try:

        respuesta_global = requests.get(
            f"{BASE_URL}/global",
            headers=HEADERS,
            timeout=20
        )

        respuesta_global.raise_for_status()

        respuesta_precios = requests.get(
            f"{BASE_URL}/simple/price",
            headers=HEADERS,
            params={
                "ids": "bitcoin,ethereum,solana",
                "vs_currencies": "usd,mxn",
                "include_24hr_change": "true"
            },
            timeout=20
        )

        respuesta_precios.raise_for_status()

        return jsonify({
            "global": respuesta_global.json()["data"],
            "prices": respuesta_precios.json()
        })

    except requests.RequestException as error:

        return jsonify({
            "error": "No fue posible consultar CoinGecko",
            "detail": str(error)
        }), 502


# ==========================================
# HISTORIAL DE PRECIOS
# ==========================================

@app.route("/api/historial/<moneda>/<int:dias>")
def historial(moneda, dias):

    criptomonedas = ["bitcoin", "ethereum", "solana"]

    if moneda not in criptomonedas:
        return jsonify({"error": "Criptomoneda no válida"}), 400

    if dias not in [1, 7, 30]:
        return jsonify({"error": "Periodo no válido"}), 400

    try:

        respuesta = requests.get(
            f"{BASE_URL}/coins/{moneda}/market_chart",
            headers=HEADERS,
            params={
                "vs_currency": "mxn",
                "days": dias
            },
            timeout=20
        )

        respuesta.raise_for_status()

        return jsonify(respuesta.json())

    except requests.RequestException as error:

        return jsonify({
            "error": "No fue posible consultar el historial",
            "detail": str(error)
        }), 502


# ==========================================
# DETALLES DE CRIPTOMONEDAS
# ==========================================

@app.route("/api/detalles/<moneda>")
def detalles(moneda):

    criptomonedas = ["bitcoin", "ethereum", "solana"]

    if moneda not in criptomonedas:
        return jsonify({
            "error": "Criptomoneda no válida"
        }), 400

    if not API_KEY:
        return jsonify({
            "error": "No se encontró la API Key"
        }), 500

    try:

        respuesta = requests.get(
            f"{BASE_URL}/coins/markets",
            headers=HEADERS,
            params={
                "vs_currency": "mxn",
                "ids": moneda,
                "price_change_percentage": "24h"
            },
            timeout=20
        )

        respuesta.raise_for_status()

        datos = respuesta.json()

        if not datos:
            return jsonify({
                "error": "No se encontraron datos"
            }), 404

        moneda_data = datos[0]

        return jsonify({
            "id": moneda_data.get("id"),
            "nombre": moneda_data.get("name"),
            "simbolo": moneda_data.get("symbol", "").upper(),
            "precio_mxn": moneda_data.get("current_price"),
            "capitalizacion": moneda_data.get("market_cap"),
            "volumen": moneda_data.get("total_volume"),
            "maximo_24h": moneda_data.get("high_24h"),
            "minimo_24h": moneda_data.get("low_24h"),
            "cambio_24h": moneda_data.get("price_change_percentage_24h"),
            "imagen": moneda_data.get("image"),
            "ranking": moneda_data.get("market_cap_rank")
        })

    except requests.RequestException as error:

        return jsonify({
            "error": "No fue posible consultar los detalles",
            "detail": str(error)
        }), 502


# ==========================================
# INICIAR SERVIDOR
# ==========================================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )
