package mx.edu.utez.servicio.caja.model;

import java.math.BigDecimal;
import java.util.List;

/**
 * Corte de una sesion de caja.
 * efectivoEsperado = montoInicial + ventasEfectivo + totalIngresos - totalEgresos
 * (las ventas con tarjeta o transferencia no entran al cajon).
 */
public record ResumenCaja(
        SesionCaja sesion,
        List<MovimientoCaja> movimientos,
        long numeroVentas,
        BigDecimal ventasEfectivo,
        BigDecimal ventasTarjeta,
        BigDecimal ventasTransferencia,
        BigDecimal totalIngresos,
        BigDecimal totalEgresos,
        BigDecimal efectivoEsperado
) {
}
