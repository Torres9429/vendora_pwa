package mx.edu.utez.servicio.venta.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class ConflictoStockDto {
    @NotNull(groups = {Resolve.class}, message = "El id es obligatorio")
    private Long id;

    // Que se hizo para corregirlo (ej. ajuste de inventario tras conteo fisico)
    @NotBlank(groups = {Resolve.class}, message = "La nota de resolucion es obligatoria")
    @Size(groups = {Resolve.class}, max = 255, message = "La nota no puede superar 255 caracteres")
    private String notaResolucion;

    // Interfaces de validacion
    public interface Resolve {}
}
