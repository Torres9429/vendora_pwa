package mx.edu.utez.servicio.parametro.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class ParametroDto {
    @NotBlank(groups = {Modify.class}, message = "La clave es obligatoria")
    private String clave;

    // Puede quedar vacio (ej. telefono sin capturar)
    @NotNull(groups = {Modify.class}, message = "El valor es obligatorio")
    @Size(groups = {Modify.class}, max = 255, message = "El valor no puede superar 255 caracteres")
    private String valor;

    // Interfaces de validacion
    public interface Modify {}
}
