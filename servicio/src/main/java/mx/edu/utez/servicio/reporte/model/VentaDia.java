package mx.edu.utez.servicio.reporte.model;

import java.math.BigDecimal;
import java.time.LocalDate;

public record VentaDia(LocalDate fecha, long ventas, BigDecimal total, BigDecimal comision) {
}
