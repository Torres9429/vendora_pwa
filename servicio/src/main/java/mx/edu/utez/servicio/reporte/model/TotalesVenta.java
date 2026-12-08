package mx.edu.utez.servicio.reporte.model;

import java.math.BigDecimal;

// Numero de ventas completadas, total cobrado y comision de la tienda en un periodo
public record TotalesVenta(Long ventas, BigDecimal total, BigDecimal comision) {

    public TotalesVenta {
        ventas = ventas == null ? 0L : ventas;
        total = total == null ? BigDecimal.ZERO : total;
        comision = comision == null ? BigDecimal.ZERO : comision;
    }
}
