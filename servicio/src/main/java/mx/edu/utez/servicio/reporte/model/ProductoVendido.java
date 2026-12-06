package mx.edu.utez.servicio.reporte.model;

import java.math.BigDecimal;

public record ProductoVendido(Long productoId, String producto, String marca, Long unidades, BigDecimal importe) {
}
