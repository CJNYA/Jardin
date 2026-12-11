
/* =========================================
   GESTIÓN ECONÓMICA
   Almacenamiento y gestión de fichas
========================================= */

const CLAVE_DATOS = "gestionEconomicaJardin_v1";

let datos = cargarDatos();
let anioActual = null;
let notaActual = null;

/* =========================================
   DATOS
========================================= */

function cargarDatos() {
    try {
        const guardado = localStorage.getItem(CLAVE_DATOS);
        return guardado ? JSON.parse(guardado) : { anios: [] };
    } catch (error) {
        console.error("Error leyendo los datos", error);
        return { anios: [] };
    }
}

function guardarDatos() {
    try {
        localStorage.setItem(CLAVE_DATOS, JSON.stringify(datos));
        actualizarInicio();
        actualizarGeneral();
    } catch (error) {
        alert("No se pudieron guardar los datos. Puede que el almacenamiento esté lleno.");
    }
}

function nuevoAnio(ano) {
    return {
        id: Date.now().toString() + Math.random().toString(16).slice(2),
        ano: ano,
        nombre: "MANTENIMIENTO JARDÍN",
        ingresos: [
            {
                concepto: "Cuota Fija Anual",
                descripcion: "",
                cantidad: 0
            },
            {
                concepto: "Suplementos (Trabajos Extras)",
                descripcion: "",
                cantidad: 0
            }
        ],
        gastos: [
            "Saneamientos Portillo",
            "Ferretería Victoriano",
            "Gasolinera Repsol",
            "Alaguero",
            "Otros"
        ].map(concepto => ({
            concepto,
            descripcion: "",
            cantidad: 0,
            tickets: ""
        })),
        pagos: [],
        notas: []
    };
}

function obtenerAnio() {
    return datos.anios.find(a => a.id === anioActual);
}

function formatoEuro(valor) {
    return (Number(valor) || 0).toLocaleString("es-ES", {
        style: "currency",
        currency: "EUR"
    });
}

function numero(valor) {
    if (typeof valor === "number") return valor;
    return Number(String(valor || "0").replace(",", ".")) || 0;
}

function escapar(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}

function totalIngresos(a) {
    return a.ingresos.reduce((s, x) => s + numero(x.cantidad), 0);
}

function totalGastos(a) {
    return a.gastos.reduce((s, x) => s + numero(x.cantidad), 0);
}

function totalPagos(a) {
    return a.pagos.reduce((s, x) => s + numero(x.cantidad), 0);
}

function pendiente(a) {
    return totalIngresos(a) + totalGastos(a) - totalPagos(a);
}

function beneficio(a) {
    return totalIngresos(a);
}

/* =========================================
   NAVEGACIÓN
========================================= */

function mostrarVista(nombre) {
    document.querySelectorAll(".vista").forEach(v => {
        v.classList.add("oculto");
    });

    const vista = document.getElementById("vista-" + nombre);
    if (vista) vista.classList.remove("oculto");

    document.querySelectorAll(".menu-btn").forEach(b => {
        b.classList.toggle("active", b.dataset.view === nombre);
    });

    if (nombre === "inicio") actualizarInicio();
    if (nombre === "anios") actualizarListaAnios();
    if (nombre === "general") actualizarGeneral();

    window.scrollTo(0, 0);
}

function mostrarFicha() {
    document.querySelectorAll(".vista").forEach(v => v.classList.add("oculto"));
    document.getElementById("vista-ficha").classList.remove("oculto");
    document.querySelectorAll(".menu-btn").forEach(b => b.classList.remove("active"));

    window.scrollTo(0, 0);
}

/* =========================================
   CREAR Y ELIMINAR AÑOS
========================================= */

function crearAnio() {
    const valor = prompt("Introduce el año que quieres crear:", new Date().getFullYear());

    if (valor === null) return;

    const ano = parseInt(valor, 10);

    if (!Number.isInteger(ano) || ano < 1900 || ano > 9999) {
        alert("Introduce un año válido.");
        return;
    }

    if (datos.anios.some(a => a.ano === ano)) {
        alert("Ese año ya existe.");
        return;
    }

    const nuevo = nuevoAnio(ano);
    datos.anios.push(nuevo);
    datos.anios.sort((a, b) => b.ano - a.ano);

    anioActual = nuevo.id;

    guardarDatos();
    abrirAnio(nuevo.id);
}

function abrirAnio(id) {
    anioActual = id;
    notaActual = null;

    const a = obtenerAnio();
    if (!a) return;

    renderizarFicha();
    mostrarFicha();
}

function eliminarAnio() {
    const a = obtenerAnio();
    if (!a) return;

    if (!confirm("¿Quieres eliminar la ficha del año " + a.ano + " y todas sus notas? Esta acción no se puede deshacer.")) return;

    datos.anios = datos.anios.filter(x => x.id !== anioActual);
    anioActual = null;

    guardarDatos();
    mostrarVista("anios");
}

function actualizarNombreFicha(valor) {
    const a = obtenerAnio();
    if (!a) return;

    a.nombre = valor;
    guardarDatos();
}

/* =========================================
   LISTADO DE AÑOS
========================================= */

function actualizarListaAnios() {
    const contenedor = document.getElementById("listaAnios");

    if (!datos.anios.length) {
        contenedor.innerHTML = '<div class="vacio">Todavía no has creado ningún año.</div>';
        return;
    }

    contenedor.innerHTML = datos.anios.map(a => `
        <div class="anio-item" onclick="abrirAnio('${a.id}')">
            <h3>📅 ${a.ano}</h3>
            <p>Ingresos: <strong>${formatoEuro(totalIngresos(a))}</strong></p>
            <p>Gastos: ${formatoEuro(totalGastos(a))}</p>
            <p>Beneficios: ${formatoEuro(beneficio(a))}</p>
            <p>Notas: ${a.notas.length}</p>
        </div>
    `).join("");
}

/* =========================================
   FICHA ANUAL
========================================= */

function renderizarFicha() {
    const a = obtenerAnio();
    if (!a) return;

    document.getElementById("tituloFicha").textContent = "FICHA DEL AÑO " + a.ano;
    document.getElementById("nombreFicha").value = a.nombre || "";

    renderizarIngresos();
    renderizarGastos();
    renderizarPagos();
    renderizarNotas();
    actualizarTotalesFicha();
}

function renderizarIngresos() {
    const a = obtenerAnio();
    if (!a) return;

    document.getElementById("tablaIngresos").innerHTML =
        a.ingresos.map((x, i) => `
            <tr>
                <td><input class="campo-texto" value="${escapar(x.concepto)}"
                    onchange="editarMovimiento('ingreso',${i},'concepto',this.value)"></td>
                <td><input class="campo-texto" value="${escapar(x.descripcion)}"
                    onchange="editarMovimiento('ingreso',${i},'descripcion',this.value)"></td>
                <td><input class="campo-cantidad" type="number" step="0.01"
                    value="${numero(x.cantidad)}"
                    onchange="editarMovimiento('ingreso',${i},'cantidad',this.value)"></td>
                <td><button class="btn-eliminar-fila"
                    onclick="eliminarMovimiento('ingreso',${i})">✕</button></td>
            </tr>
        `).join("");
}

function renderizarGastos() {
    const a = obtenerAnio();
    if (!a) return;

    document.getElementById("tablaGastos").innerHTML =
        a.gastos.map((x, i) => `
            <tr>
                <td><input class="campo-texto" value="${escapar(x.concepto)}"
                    onchange="editarMovimiento('gasto',${i},'concepto',this.value)"></td>
                <td><input class="campo-texto" value="${escapar(x.descripcion)}"
                    onchange="editarMovimiento('gasto',${i},'descripcion',this.value)"></td>
                <td><input class="campo-cantidad" type="number" step="0.01"
                    value="${numero(x.cantidad)}"
                    onchange="editarMovimiento('gasto',${i},'cantidad',this.value)"></td>
                <td><input class="campo-cantidad" type="number" min="0"
                    value="${escapar(x.tickets)}"
                    onchange="editarMovimiento('gasto',${i},'tickets',this.value)"></td>
                <td><button class="btn-eliminar-fila"
                    onclick="eliminarMovimiento('gasto',${i})">✕</button></td>
            </tr>
        `).join("");
}

function anadirMovimiento(tipo) {
    const a = obtenerAnio();
    if (!a) return;

    if (tipo === "ingreso") {
        a.ingresos.push({
            concepto: "",
            descripcion: "",
            cantidad: 0
        });
        renderizarIngresos();
    } else {
        a.gastos.push({
            concepto: "",
            descripcion: "",
            cantidad: 0,
            tickets: ""
        });
        renderizarGastos();
    }

    guardarDatos();
    actualizarTotalesFicha();
}

function editarMovimiento(tipo, indice, campo, valor) {
    const a = obtenerAnio();
    if (!a) return;

    const lista = tipo === "ingreso" ? a.ingresos : a.gastos;
    if (!lista[indice]) return;

    lista[indice][campo] =
        campo === "cantidad" ? numero(valor) : valor;

    guardarDatos();
    actualizarTotalesFicha();
}

function eliminarMovimiento(tipo, indice) {
    const a = obtenerAnio();
    if (!a) return;

    const lista = tipo === "ingreso" ? a.ingresos : a.gastos;

    if (!confirm("¿Eliminar esta línea?")) return;

    lista.splice(indice, 1);

    guardarDatos();
    renderizarFicha();
}

/* =========================================
   PAGOS
========================================= */

function renderizarPagos() {
    const a = obtenerAnio();
    if (!a) return;

    document.getElementById("tablaPagos").innerHTML =
        a.pagos.map((p, i) => `
            <tr>
                <td>
                    <input type="date" value="${escapar(p.fecha)}"
                        onchange="editarPago(${i},'fecha',this.value)">
                </td>
                <td>
                    <select onchange="editarPago(${i},'forma',this.value)">
                        <option value="BANCO" ${p.forma === "BANCO" ? "selected" : ""}>BANCO</option>
                        <option value="EFECTIVO" ${p.forma === "EFECTIVO" ? "selected" : ""}>EFECTIVO</option>
                        <option value="OTRO" ${p.forma === "OTRO" ? "selected" : ""}>OTRO</option>
                    </select>
                </td>
                <td>
                    <input type="number" step="0.01" value="${numero(p.cantidad)}"
                        onchange="editarPago(${i},'cantidad',this.value)">
                </td>
                <td>
                    <button class="btn-eliminar-fila"
                        onclick="eliminarPago(${i})">✕</button>
                </td>
            </tr>
        `).join("");

    actualizarTotalesFicha();
}

function anadirPago() {
    const a = obtenerAnio();
    if (!a) return;

    a.pagos.push({
        fecha: new Date().toISOString().slice(0, 10),
        forma: "BANCO",
        cantidad: 0
    });

    renderizarPagos();
    guardarDatos();
}

function editarPago(i, campo, valor) {
    const a = obtenerAnio();
    if (!a || !a.pagos[i]) return;

    a.pagos[i][campo] = campo === "cantidad" ? numero(valor) : valor;

    guardarDatos();
    actualizarTotalesFicha();
}

function eliminarPago(i) {
    const a = obtenerAnio();
    if (!a) return;

    if (!confirm("¿Eliminar este pago?")) return;

    a.pagos.splice(i, 1);
    guardarDatos();
    renderizarPagos();
}

/* =========================================
   TOTALES
========================================= */

function actualizarTotalesFicha() {
    const a = obtenerAnio();
    if (!a) return;

    const ingresos = totalIngresos(a);
    const gastos = totalGastos(a);
    const pagos = totalPagos(a);
    const beneficioTotal = ingresos;
    const pendienteTotal = pendiente(a);

    document.getElementById("totalIngresos").textContent = formatoEuro(ingresos);
    document.getElementById("totalGastos").textContent = formatoEuro(gastos);
    document.getElementById("totalPagado").textContent = formatoEuro(pagos);
    document.getElementById("pendienteDetalle").textContent = formatoEuro(pendienteTotal);

    document.getElementById("fichaIngresos").textContent = formatoEuro(ingresos);
    document.getElementById("fichaGastos").textContent = formatoEuro(gastos);
    document.getElementById("fichaBeneficio").textContent = formatoEuro(beneficioTotal);
    document.getElementById("fichaPendiente").textContent = formatoEuro(pendienteTotal);
}

/* =========================================
   NOTAS
========================================= */

function crearNota() {
    const a = obtenerAnio();
    if (!a) return;

    const nota = {
        id: Date.now().toString() + Math.random().toString(16).slice(2),
        titulo: "Nueva nota",
        fecha: new Date().toISOString().slice(0, 10),
        trimestre: "",
        lineas: [
            { concepto: "", cantidad: 0 }
        ],
        observaciones: ""
    };

    a.notas.push(nota);
    guardarDatos();

    abrirNota(nota.id);
}

function renderizarNotas() {
    const a = obtenerAnio();
    if (!a) return;

    const contenedor = document.getElementById("listaNotas");

    if (!a.notas.length) {
        contenedor.innerHTML = '<div class="vacio">Todavía no hay notas creadas.</div>';
        return;
    }

    contenedor.innerHTML = a.notas.map(n => `
        <div class="nota-item">
            <h4>📝 ${escapar(n.titulo)}</h4>
            <p>Fecha: ${escapar(n.fecha)}</p>
            <p>${escapar(n.trimestre || "Sin trimestre")}</p>
            <p>Total: <strong>${formatoEuro(totalNota(n))}</strong></p>
            <div class="acciones">
                <button class="btn btn-secondary"
                    onclick="abrirNota('${n.id}')">Editar</button>
                <button class="btn btn-primary"
                    onclick="pdfNotaPorId('${n.id}')">PDF</button>
            </div>
        </div>
    `).join("");
}

function totalNota(n) {
    return n.lineas.reduce((s, x) => s + numero(x.cantidad), 0);
}

function abrirNota(id) {
    const a = obtenerAnio();
    if (!a) return;

    const nota = a.notas.find(n => n.id === id);
    if (!nota) return;

    notaActual = id;

    document.getElementById("tituloEditorNota").textContent = "Editar nota";
    document.getElementById("notaTitulo").value = nota.titulo;
    document.getElementById("notaFecha").value = nota.fecha;
    document.getElementById("notaTrimestre").value = nota.trimestre;
    document.getElementById("notaObservaciones").value = nota.observaciones || "";

    renderizarLineasNota();

    document.querySelectorAll(".vista").forEach(v => v.classList.add("oculto"));
    document.getElementById("vista-nota").classList.remove("oculto");

    window.scrollTo(0, 0);
}

function obtenerNotaActual() {
    const a = obtenerAnio();
    return a ? a.notas.find(n => n.id === notaActual) : null;
}

function renderizarLineasNota() {
    const n = obtenerNotaActual();
    if (!n) return;

    document.getElementById("tablaNota").innerHTML =
        n.lineas.map((x, i) => `
            <tr>
                <td>
                    <input class="campo-texto" value="${escapar(x.concepto)}"
                        onchange="editarLineaNota(${i},'concepto',this.value)">
                </td>
                <td>
                    <input class="campo-cantidad" type="number" step="0.01"
                        value="${numero(x.cantidad)}"
                        onchange="editarLineaNota(${i},'cantidad',this.value)">
                </td>
                <td>
                    <button class="btn-eliminar-fila"
                        onclick="eliminarLineaNota(${i})">✕</button>
                </td>
            </tr>
        `).join("");

    actualizarTotalNota();
}

function anadirLineaNota() {
    const n = obtenerNotaActual();
    if (!n) return;

    n.lineas.push({
        concepto: "",
        cantidad: 0
    });

    guardarDatos();
    renderizarLineasNota();
}

function editarLineaNota(i, campo, valor) {
    const n = obtenerNotaActual();
    if (!n || !n.lineas[i]) return;

    n.lineas[i][campo] =
        campo === "cantidad" ? numero(valor) : valor;

    guardarDatos();
    actualizarTotalNota();
}

function eliminarLineaNota(i) {
    const n = obtenerNotaActual();
    if (!n) return;

    if (!confirm("¿Eliminar este concepto?")) return;

    n.lineas.splice(i, 1);
    guardarDatos();
    renderizarLineasNota();
}

function actualizarTotalNota() {
    const n = obtenerNotaActual();
    if (!n) return;

    document.getElementById("totalNota").textContent = formatoEuro(totalNota(n));
}

function guardarNota() {
    const n = obtenerNotaActual();
    if (!n) return;

    n.titulo = document.getElementById("notaTitulo").value.trim() || "Sin título";
    n.fecha = document.getElementById("notaFecha").value;
    n.trimestre = document.getElementById("notaTrimestre").value;
    n.observaciones = document.getElementById("notaObservaciones").value;

    guardarDatos();

    document.getElementById("tituloEditorNota").textContent = n.titulo;
    alert("Nota guardada correctamente.");
}

function eliminarNota() {
    const a = obtenerAnio();
    if (!a) return;

    if (!confirm("¿Quieres eliminar esta nota?")) return;

    a.notas = a.notas.filter(n => n.id !== notaActual);
    notaActual = null;

    guardarDatos();
    volverAFicha();
}

function volverAFicha() {
    const a = obtenerAnio();
    if (!a) {
        mostrarVista("anios");
        return;
    }

    renderizarFicha();
    mostrarFicha();
}

/* =========================================
   RESUMEN GENERAL
========================================= */

function calcularGeneral() {
    return datos.anios.reduce((s, a) => {
        s.ingresos += totalIngresos(a);
        s.gastos += totalGastos(a);
        s.pagos += totalPagos(a);
        s.pendiente += pendiente(a);
        return s;
    }, {
        ingresos: 0,
        gastos: 0,
        pagos: 0,
        pendiente: 0
    });
}

function actualizarGeneral() {
    const g = calcularGeneral();

    // TARJETAS DEL RESUMEN GENERAL
    document.getElementById("generalIngresos").textContent =
        formatoEuro(g.ingresos);

    document.getElementById("generalGastos").textContent =
        formatoEuro(g.gastos);

    // BENEFICIO IGUAL A INGRESOS
    document.getElementById("generalBeneficio").textContent =
        formatoEuro(g.ingresos);

    document.getElementById("generalPendiente").textContent =
        formatoEuro(g.pendiente);

    // COSTES TOTALES = INGRESOS + GASTOS
    document.getElementById("generalCostesTotales").textContent =
        formatoEuro(g.ingresos + g.gastos);

    const tabla = document.getElementById("tablaGeneral");

    if (!datos.anios.length) {
        tabla.innerHTML = '<tr><td colspan="6">Todavía no hay años registrados.</td></tr>';
        return;
    }

    tabla.innerHTML = datos.anios.map(a => `
        <tr>
            <td><strong>${a.ano}</strong></td>
            <td>${formatoEuro(totalIngresos(a))}</td>
            <td>${formatoEuro(totalGastos(a))}</td>
            <td>${formatoEuro(totalIngresos(a))}</td>
            <td>${formatoEuro(pendiente(a))}</td>
            <td>
                <button class="btn btn-secondary"
                    onclick="abrirAnio('${a.id}')">Ver</button>
            </td>
        </tr>
    `).join("");
}

function actualizarInicio() {
    const g = calcularGeneral();

    document.getElementById("inicioAnios").textContent = datos.anios.length;
    document.getElementById("inicioIngresos").textContent = formatoEuro(g.ingresos);
    document.getElementById("inicioGastos").textContent = formatoEuro(g.gastos);
    document.getElementById("inicioBeneficio").textContent = formatoEuro(g.ingresos);

    const contenedor = document.getElementById("ultimosAnios");

    const ultimos = [...datos.anios]
        .sort((a, b) => b.ano - a.ano)
        .slice(0, 4);

    if (!ultimos.length) {
        contenedor.innerHTML = '<div class="vacio">Crea tu primer año para comenzar.</div>';
        return;
    }

    contenedor.innerHTML = ultimos.map(a => `
        <div class="anio-item" onclick="abrirAnio('${a.id}')">
            <h3>📅 ${a.ano}</h3>
            <p>Ingresos: <strong>${formatoEuro(totalIngresos(a))}</strong></p>
            <p>Gastos: ${formatoEuro(totalGastos(a))}</p>
            <p>Beneficios: ${formatoEuro(beneficio(a))}</p>
        </div>
    `).join("");
}

/* =========================================
   EXPORTAR PDF
========================================= */

function imprimirDocumento(titulo, contenido) {
    const ventana = window.open("", "_blank");

    if (!ventana) {
        alert("Permite las ventanas emergentes para exportar el PDF.");
        return;
    }

    ventana.document.write(`
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <title>${escapar(titulo)}</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    color: #222;
                    padding: 25px;
                }
                h1 {
                    color: #183b32;
                    font-size: 22px;
                    border-bottom: 2px solid #287653;
                    padding-bottom: 12px;
                }
                h2 {
                    color: #287653;
                    margin-top: 28px;
                    font-size: 17px;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 12px;
                }
                th, td {
                    border: 1px solid #ccc;
                    padding: 8px;
                    text-align: left;
                    font-size: 12px;
                }
                th {
                    background: #e7f1ec;
                }
                .total {
                    text-align: right;
                    font-weight: bold;
                    background: #e7f1ec;
                    padding: 12px;
                    margin-top: 10px;
                }
                .resumen {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 12px;
                    margin: 20px 0;
                }
                .resumen div {
                    border: 1px solid #ddd;
                    padding: 12px;
                    flex: 1;
                    min-width: 120px;
                }
                p {
                    font-size: 13px;
                }
                @media print {
                    body { padding: 0; }
                    button { display: none; }
                    tr { break-inside: avoid; }
                }
            </style>
        </head>
        <body>
            ${contenido}
            <script>
                window.onload = function() {
                    setTimeout(function() {
                        window.print();
                    }, 300);
                };
            <\/script>
        </body>
        </html>
    `);

    ventana.document.close();
}

function tablaHTML(cabeceras, filas) {
    return `
        <table>
            <thead>
                <tr>${cabeceras.map(c => `<th>${escapar(c)}</th>`).join("")}</tr>
            </thead>
            <tbody>
                ${filas.map(f => `
                    <tr>${f.map(c => `<td>${escapar(c)}</td>`).join("")}</tr>
                `).join("")}
            </tbody>
        </table>
    `;
}

function exportarFichaPDF() {
    const a = obtenerAnio();
    if (!a) return;

    let html = `
        <h1>${escapar(a.nombre)} - ${a.ano}</h1>
        <div class="resumen">
            <div>Ingresos<br><strong>${formatoEuro(totalIngresos(a))}</strong></div>
            <div>Gastos<br><strong>${formatoEuro(totalGastos(a))}</strong></div>
            <div>Beneficios<br><strong>${formatoEuro(beneficio(a))}</strong></div>
            <div>Pendiente<br><strong>${formatoEuro(pendiente(a))}</strong></div>
        </div>

        <h2>INGRESOS</h2>
        ${tablaHTML(["Concepto", "Descripción", "Cantidad"], a.ingresos.map(x => [
            x.concepto, x.descripcion, formatoEuro(x.cantidad)
        ]))}
        <div class="total">TOTAL INGRESOS: ${formatoEuro(totalIngresos(a))}</div>

        <h2>GASTOS Y MATERIALES</h2>
        ${tablaHTML(["Proveedor / Concepto", "Descripción", "Cantidad", "Tickets"],
            a.gastos.map(x => [x.concepto, x.descripcion, formatoEuro(x.cantidad), x.tickets]))}
        <div class="total">TOTAL GASTOS: ${formatoEuro(totalGastos(a))}</div>

        <h2>PAGOS REALIZADOS</h2>
        ${tablaHTML(["Fecha", "Forma de pago", "Cantidad"],
            a.pagos.map(x => [x.fecha, x.forma, formatoEuro(x.cantidad)]))}
        <div class="total">TOTAL PAGADO: ${formatoEuro(totalPagos(a))}</div>
        <div class="total">PENDIENTE DE COBRAR: ${formatoEuro(pendiente(a))}</div>
    `;

    imprimirDocumento("Ficha " + a.ano, html);
}

function contenidoNotaHTML(n, a) {
    return `
        <h1>${escapar(n.titulo)}</h1>
        <p><strong>Año:</strong> ${a.ano}</p>
        <p><strong>Fecha:</strong> ${escapar(n.fecha)}</p>
        <p><strong>Trimestre:</strong> ${escapar(n.trimestre || "Sin asignar")}</p>

        <h2>CONCEPTOS Y CANTIDADES</h2>
        ${tablaHTML(["Concepto / Descripción", "Cantidad"],
            n.lineas.map(x => [x.concepto, formatoEuro(x.cantidad)]))}
        <div class="total">TOTAL: ${formatoEuro(totalNota(n))}</div>

        <h2>OBSERVACIONES</h2>
        <p>${escapar(n.observaciones || "Sin observaciones")}</p>
    `;
}

function exportarNotaPDF() {
    guardarNota();
    const a = obtenerAnio();
    const n = obtenerNotaActual();

    if (!a || !n) return;

    imprimirDocumento(n.titulo, contenidoNotaHTML(n, a));
}

function pdfNotaPorId(id) {
    const a = obtenerAnio();
    if (!a) return;

    const n = a.notas.find(x => x.id === id);
    if (!n) return;

    imprimirDocumento(n.titulo, contenidoNotaHTML(n, a));
}

function exportarGeneralPDF() {
    const g = calcularGeneral();

    const html = `
        <h1>RESUMEN ECONÓMICO GENERAL</h1>
        <div class="resumen">
            <div>Ingresos<br><strong>${formatoEuro(g.ingresos)}</strong></div>
            <div>Gastos<br><strong>${formatoEuro(g.gastos)}</strong></div>
            <div>Beneficios<br><strong>${formatoEuro(g.ingresos)}</strong></div>
            <div>Pendiente<br><strong>${formatoEuro(g.pendiente)}</strong></div>
        </div>
        <h2>RESUMEN POR AÑOS</h2>
        ${tablaHTML(["Año", "Ingresos", "Gastos", "Beneficio", "Pendiente"],
            datos.anios.map(a => [
                a.ano,
                formatoEuro(totalIngresos(a)),
                formatoEuro(totalGastos(a)),
                formatoEuro(beneficio(a)),
                formatoEuro(pendiente(a))
            ]))}
    `;

    imprimirDocumento("Resumen general", html);
}

/* =========================================
   COPIA DE SEGURIDAD JSON
========================================= */

function exportarDatos() {
    const contenido = JSON.stringify(datos, null, 2);
    const archivo = new Blob([contenido], {
        type: "application/json"
    });

    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");

    enlace.href = url;
    enlace.download = "copia_gestion_economica.json";
    enlace.click();

    URL.revokeObjectURL(url);
}

function importarDatos(archivo) {
    const lector = new FileReader();

    lector.onload = function() {
        try {
            const recuperados = JSON.parse(lector.result);

            if (!recuperados || !Array.isArray(recuperados.anios)) {
                throw new Error("Formato incorrecto");
            }

            if (!confirm("La importación sustituirá los datos actuales. ¿Continuar?")) return;

            datos = recuperados;
            anioActual = null;
            notaActual = null;

            guardarDatos();
            mostrarVista("inicio");

            alert("Copia de seguridad restaurada correctamente.");
        } catch (error) {
            alert("El archivo no es una copia válida de esta aplicación.");
        }
    };

    lector.readAsText(archivo);
}

function crearControlImportacion() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";

    input.onchange = function() {
        if (input.files.length) importarDatos(input.files[0]);
    };

    input.click();
}

/* =========================================
   INICIALIZAR APLICACIÓN AL ARRANCAR
========================================= */

mostrarVista("inicio");
