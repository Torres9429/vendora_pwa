package mx.edu.utez.servicio.inventario.model;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Movimiento manual de inventario.
 * - ENTRADA: cantidad = unidades que ingresan (mayor a 0).
 * - SALIDA: cantidad = unidades que salen (mayor a 0, sin superar el stock). Requiere motivo.
 * - AJUSTE: cantidad = stock fisico contado (0 o mas); se registra la diferencia. Requiere motivo.
 * VENTA y CANCELACION_VENTA los genera el sistema; no se aceptan aqui.
 */
@Getter
@Setter
@NoArgsConstructor
public class MovimientoInventarioDto {
    @NotNull(groups = {Register.class}, message = "El producto es obligatorio")
    private Long productoId;

    @NotNull(groups = {Register.class}, message = "El tipo de movimiento es obligatorio")
    private TipoMovimientoInventario tipo;

    @NotNull(groups = {Register.class}, message = "La cantidad es obligatoria")
    @Min(groups = {Register.class}, value = 0, message = "La cantidad no puede ser negativa")
    private Integer cantidad;

    @Size(groups = {Register.class}, max = 255, message = "El motivo no puede superar 255 caracteres")
    private String motivo;

    // Interfaces de validacion
    public interface Register {}
}
