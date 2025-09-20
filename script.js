class ConversorCriptomonedas {
    constructor() {
        this.datos = null;
        this.historialConversiones = this.cargarHistorial();
        this.elementos = this.inicializarElementos();
        this.inicializar();
    }

    inicializarElementos() {
        return {
            loading: document.getElementById('loading'),
            mainContent: document.getElementById('mainContent'),
            fromCrypto: document.getElementById('fromCrypto'),
            toCrypto: document.getElementById('toCrypto'),
            fromAmount: document.getElementById('fromAmount'),
            toAmount: document.getElementById('toAmount'),
            convertBtn: document.getElementById('convertBtn'),
            conversionResult: document.getElementById('conversionResult'),
            conversionRate: document.getElementById('conversionRate'),
            lastUpdate: document.getElementById('lastUpdate'),
            fromUsdValue: document.getElementById('fromUsdValue'),
            toUsdValue: document.getElementById('toUsdValue'),
            historyContainer: document.getElementById('historyContainer'),
            clearHistoryBtn: document.getElementById('clearHistoryBtn'),
            pricesContainer: document.getElementById('pricesContainer'),
            toastContainer: document.getElementById('toastContainer')
        };
    }

    async inicializar() {
        try {
            await this.cargarDatos();
            this.configurarEventos();
            this.llenarSelectores();
            this.mostrarPreciosActuales();
            this.mostrarHistorial();
            this.ocultarLoading();
            this.mostrarToast('Datos cargados correctamente', 'success');
        } catch (error) {
            this.mostrarError('Error al cargar la aplicación: ' + error.message);
        }
    }

    async cargarDatos() {
        return new Promise((resolve, reject) => {
            setTimeout(async () => {
                try {
                    const response = await fetch('./data.json');
                    if (!response.ok) {
                        throw new Error('No se pudieron cargar los datos');
                    }
                    this.datos = await response.json();
                    resolve();
                } catch (error) {
                    reject(error);
                }
            }, 1500);
        });
    }

    configurarEventos() {
        this.elementos.convertBtn.addEventListener('click', () => this.realizarConversion());
        this.elementos.fromAmount.addEventListener('input', () => this.validarCantidad());
        this.elementos.fromCrypto.addEventListener('change', () => this.validarFormulario());
        this.elementos.toCrypto.addEventListener('change', () => this.validarFormulario());
        this.elementos.clearHistoryBtn.addEventListener('click', () => this.limpiarHistorial());

        this.elementos.fromAmount.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && this.elementos.convertBtn.disabled === false) {
                this.realizarConversion();
            }
        });
    }

    llenarSelectores() {
        const criptomonedas = this.datos.criptomonedas;
        
        criptomonedas.forEach(crypto => {
            const optionFrom = new Option(`${crypto.icono} ${crypto.nombre} (${crypto.simbolo})`, crypto.id);
            const optionTo = new Option(`${crypto.icono} ${crypto.nombre} (${crypto.simbolo})`, crypto.id);
            
            this.elementos.fromCrypto.add(optionFrom);
            this.elementos.toCrypto.add(optionTo);
        });

        this.elementos.fromCrypto.value = 'bitcoin';
        this.elementos.toCrypto.value = 'ethereum';
        this.elementos.fromAmount.value = '1';
        this.validarFormulario();
    }

    validarCantidad() {
        const cantidad = parseFloat(this.elementos.fromAmount.value);
        if (cantidad <= 0 || isNaN(cantidad)) {
            this.elementos.fromAmount.setCustomValidity('Ingresá una cantidad válida mayor a 0');
        } else {
            this.elementos.fromAmount.setCustomValidity('');
        }
        this.validarFormulario();
    }

    validarFormulario() {
        const fromCrypto = this.elementos.fromCrypto.value;
        const toCrypto = this.elementos.toCrypto.value;
        const cantidad = parseFloat(this.elementos.fromAmount.value);
        
        const formularioValido = fromCrypto && toCrypto && cantidad > 0 && !isNaN(cantidad);
        this.elementos.convertBtn.disabled = !formularioValido;
        
        if (fromCrypto === toCrypto && fromCrypto !== '') {
            this.mostrarToast('Seleccioná diferentes criptomonedas para convertir', 'warning');
            this.elementos.convertBtn.disabled = true;
        }
    }

    realizarConversion() {
        const fromCrypto = this.elementos.fromCrypto.value;
        const toCrypto = this.elementos.toCrypto.value;
        const cantidad = parseFloat(this.elementos.fromAmount.value);

        if (!this.validarConversion(fromCrypto, toCrypto, cantidad)) {
            return;
        }

        try {
            const resultado = this.calcularConversion(fromCrypto, toCrypto, cantidad);
            this.mostrarResultado(resultado);
            this.guardarEnHistorial(fromCrypto, toCrypto, cantidad, resultado);
            this.mostrarToast('Conversión realizada exitosamente', 'success');
        } catch (error) {
            this.mostrarError('Error en la conversión: ' + error.message);
        }
    }

    validarConversion(fromCrypto, toCrypto, cantidad) {
        if (!fromCrypto || !toCrypto) {
            this.mostrarToast('Seleccioná ambas criptomonedas', 'error');
            return false;
        }

        if (fromCrypto === toCrypto) {
            this.mostrarToast('Seleccioná diferentes criptomonedas', 'error');
            return false;
        }

        if (!cantidad || cantidad <= 0) {
            this.mostrarToast('Ingresá una cantidad válida', 'error');
            return false;
        }

        return true;
    }

    calcularConversion(fromCrypto, toCrypto, cantidad) {
        const cryptoFrom = this.datos.criptomonedas.find(c => c.id === fromCrypto);
        const cryptoTo = this.datos.criptomonedas.find(c => c.id === toCrypto);

        if (!cryptoFrom || !cryptoTo) {
            throw new Error('Criptomoneda no encontrada');
        }

        const precioFromUSD = cryptoFrom.precio_usd;
        const precioToUSD = cryptoTo.precio_usd;
        
        const cantidadUSD = cantidad * precioFromUSD;
        const resultado = cantidadUSD / precioToUSD;
        
        return {
            cantidad: cantidad,
            resultado: resultado,
            tasa: precioFromUSD / precioToUSD,
            cryptoFrom: cryptoFrom,
            cryptoTo: cryptoTo,
            timestamp: new Date().toISOString()
        };
    }

    mostrarResultado(conversion) {
        this.elementos.toAmount.value = this.formatearNumero(conversion.resultado);
        
        const tasa = `${this.formatearNumero(conversion.cantidad)} ${conversion.cryptoFrom.simbolo} = ${this.formatearNumero(conversion.resultado)} ${conversion.cryptoTo.simbolo}`;
        this.elementos.conversionRate.textContent = tasa;
        
        const valorFromUSD = conversion.cantidad * conversion.cryptoFrom.precio_usd;
        const valorToUSD = conversion.resultado * conversion.cryptoTo.precio_usd;
        
        this.elementos.fromUsdValue.textContent = `$${this.formatearNumero(valorFromUSD)} USD`;
        this.elementos.toUsdValue.textContent = `$${this.formatearNumero(valorToUSD)} USD`;
        
        const fechaActualizacion = new Date(this.datos.configuracion.ultima_actualizacion)
            .toLocaleString('es-AR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        this.elementos.lastUpdate.textContent = fechaActualizacion;
        
        this.elementos.conversionResult.classList.remove('hidden');
        this.elementos.conversionResult.classList.add('fade-in');
    }

    guardarEnHistorial(fromCrypto, toCrypto, cantidad, resultado) {
        const conversion = {
            id: Date.now(),
            fromCrypto: this.datos.criptomonedas.find(c => c.id === fromCrypto),
            toCrypto: this.datos.criptomonedas.find(c => c.id === toCrypto),
            cantidad: cantidad,
            resultado: resultado.resultado,
            tasa: resultado.tasa,
            timestamp: new Date().toISOString()
        };

        this.historialConversiones.unshift(conversion);
        
        if (this.historialConversiones.length > 10) {
            this.historialConversiones = this.historialConversiones.slice(0, 10);
        }
        
        this.guardarHistorial();
        this.mostrarHistorial();
    }

    mostrarHistorial() {
        if (this.historialConversiones.length === 0) {
            this.elementos.historyContainer.innerHTML = 
                '<p class="text-gray-500 text-center py-8">No hay conversiones realizadas aún</p>';
            return;
        }

        const historialHTML = this.historialConversiones.map(conversion => {
            const fecha = new Date(conversion.timestamp).toLocaleString('es-AR', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });

            return `
                <div class="history-item flex justify-between items-center">
                    <div class="flex-1">
                        <div class="flex items-center space-x-2">
                            <span class="text-lg">${conversion.fromCrypto.icono}</span>
                            <span class="font-medium">${this.formatearNumero(conversion.cantidad)} ${conversion.fromCrypto.simbolo}</span>
                            <span class="text-gray-400">→</span>
                            <span class="text-lg">${conversion.toCrypto.icono}</span>
                            <span class="font-medium text-blue-600">${this.formatearNumero(conversion.resultado)} ${conversion.toCrypto.simbolo}</span>
                        </div>
                        <p class="text-sm text-gray-500 mt-1">
                            Tasa: 1 ${conversion.fromCrypto.simbolo} = ${this.formatearNumero(conversion.tasa)} ${conversion.toCrypto.simbolo}
                        </p>
                    </div>
                    <div class="text-right">
                        <p class="text-sm text-gray-500">${fecha}</p>
                    </div>
                </div>
            `;
        }).join('');

        this.elementos.historyContainer.innerHTML = historialHTML;
    }

    limpiarHistorial() {
        if (this.historialConversiones.length === 0) {
            this.mostrarToast('No hay historial para limpiar', 'warning');
            return;
        }

        this.mostrarConfirmacion(
            '¿Estás seguro de que querés limpiar todo el historial?',
            () => {
                this.historialConversiones = [];
                this.guardarHistorial();
                this.mostrarHistorial();
                this.mostrarToast('Historial limpiado correctamente', 'success');
            }
        );
    }

    mostrarConfirmacion(mensaje, callback) {
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
        
        modal.innerHTML = `
            <div class="bg-white rounded-lg p-6 max-w-md mx-4 shadow-xl">
                <h3 class="text-lg font-semibold text-gray-800 mb-4">Confirmación</h3>
                <p class="text-gray-600 mb-6">${mensaje}</p>
                <div class="flex space-x-3 justify-end">
                    <button id="cancelBtn" class="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                        Cancelar
                    </button>
                    <button id="confirmBtn" class="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
                        Confirmar
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const cancelBtn = modal.querySelector('#cancelBtn');
        const confirmBtn = modal.querySelector('#confirmBtn');

        const cerrarModal = () => {
            modal.style.opacity = '0';
            setTimeout(() => {
                if (modal.parentNode) {
                    modal.parentNode.removeChild(modal);
                }
            }, 200);
        };

        cancelBtn.addEventListener('click', cerrarModal);
        confirmBtn.addEventListener('click', () => {
            callback();
            cerrarModal();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                cerrarModal();
            }
        });

        setTimeout(() => {
            modal.style.opacity = '1';
        }, 10);
    }

    mostrarPreciosActuales() {
        const preciosHTML = this.datos.criptomonedas.map(crypto => {
            const cambioClase = crypto.cambio_24h >= 0 ? 'positive' : 'negative';
            const cambioIcono = crypto.cambio_24h >= 0 ? '↗' : '↘';
            
            return `
                <div class="crypto-card">
                    <div class="flex justify-between items-start mb-2">
                        <div>
                            <div class="flex items-center space-x-2">
                                <span class="text-2xl">${crypto.icono}</span>
                                <div>
                                    <div class="crypto-name">${crypto.nombre}</div>
                                    <div class="crypto-symbol">${crypto.simbolo}</div>
                                </div>
                            </div>
                        </div>
                        <div class="text-right">
                            <div class="crypto-price">$${this.formatearNumero(crypto.precio_usd)}</div>
                            <div class="crypto-change ${cambioClase}">
                                ${cambioIcono} ${Math.abs(crypto.cambio_24h)}%
                            </div>
                        </div>
                    </div>
                    <p class="text-sm text-gray-600">${crypto.descripcion}</p>
                </div>
            `;
        }).join('');

        this.elementos.pricesContainer.innerHTML = preciosHTML;
    }

    cargarHistorial() {
        try {
            const historial = localStorage.getItem('cryptoConverter_historial');
            return historial ? JSON.parse(historial) : [];
        } catch (error) {
            return [];
        }
    }

    guardarHistorial() {
        try {
            localStorage.setItem('cryptoConverter_historial', JSON.stringify(this.historialConversiones));
        } catch (error) {
            this.mostrarToast('Error al guardar el historial', 'error');
        }
    }

    formatearNumero(numero) {
        if (numero >= 1) {
            return new Intl.NumberFormat('es-AR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 6
            }).format(numero);
        } else {
            return numero.toFixed(8).replace(/\.?0+$/, '');
        }
    }

    mostrarToast(mensaje, tipo = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${tipo} slide-in`;
        
        const iconos = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };

        toast.innerHTML = `
            <div class="flex items-center space-x-2">
                <span>${iconos[tipo]}</span>
                <span>${mensaje}</span>
            </div>
        `;

        this.elementos.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.transform = 'translateX(100%)';
            toast.style.opacity = '0';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }

    mostrarError(mensaje) {
        this.mostrarToast(mensaje, 'error');
    }

    ocultarLoading() {
        this.elementos.loading.classList.add('hidden');
        this.elementos.mainContent.classList.remove('hidden');
        this.elementos.mainContent.classList.add('fade-in');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new ConversorCriptomonedas();
});