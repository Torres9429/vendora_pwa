package mx.edu.utez.servicio.categoria.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class CategoriaDto {
    @NotNull(groups = {Modify.class, ChangeStatus.class}, message = "Es necesario el id")
    private Long id;

    @NotBlank(groups = {Register.class, Modify.class}, message = "El nombre es obligatorio")
    @Size(groups = {Register.class, Modify.class}, min = 2, max = 100, message = "El nombre debe tener entre 2 y 100 caracteres")
    private String nombre;

    @Size(groups = {Register.class, Modify.class}, max = 255, message = "La descripcion no puede superar 255 caracteres")
    private String descripcion;

    // Interfaces de validacion
    public interface Register {}
    public interface Modify {}
    public interface ChangeStatus {}
}
