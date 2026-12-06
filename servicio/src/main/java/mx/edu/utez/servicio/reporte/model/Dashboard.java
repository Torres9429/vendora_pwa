package mx.edu.utez.servicio.reporte.model;

import java.math.BigDecimal;

public record Dashboard(TotalesVenta hoy, TotalesVenta mes, long productosStockBajo, long cajasAbiertas,
                        long conflictosPendientes, long liquidacionesPorPagar, BigDecimal montoPorLiquidar) {
}
