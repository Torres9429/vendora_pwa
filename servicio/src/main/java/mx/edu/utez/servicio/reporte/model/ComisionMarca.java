package mx.edu.utez.servicio.reporte.model;

import java.math.BigDecimal;

/**
 * Comisiones de una marca en el periodo.
 * pagadoAMarca: lineas incluidas en liquidaciones PAGADAS. pendienteAMarca = montoMarca - pagadoAMarca.
 */
public record ComisionMarca(Long marcaId, String marca, BigDecimal importe, BigDecimal comision,
                            BigDecimal montoMarca, BigDecimal pagadoAMarca, BigDecimal pendienteAMarca) {
}
