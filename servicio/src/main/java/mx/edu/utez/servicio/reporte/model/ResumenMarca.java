package mx.edu.utez.servicio.reporte.model;

import java.math.BigDecimal;

// Totales de lineas de venta agrupadas por marca (importe = comision de la tienda + monto de la marca)
public record ResumenMarca(Long marcaId, String marca, Long lineas, Long unidades,
                           BigDecimal importe, BigDecimal comision, BigDecimal montoMarca) {
}
