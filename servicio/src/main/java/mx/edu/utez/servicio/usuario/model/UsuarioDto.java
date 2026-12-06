package mx.edu.utez.servicio.usuario.model;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class UsuarioDto {
    @NotNull(groups = {Modify.class, ChangeStatus.class}, message = "Es necesario el id")
    private Long id;

    @NotBlank(groups = {Register.class, Modify.class, RegistroInicial.class}, message = "El nombre es obligatorio")
    @Size(groups = {Register.class, Modify.class, RegistroInicial.class}, min = 2, max = 100, message = "El nombre debe tener entre 2 y 100 caracteres")
    private String nombre;

    @NotBlank(groups = {Register.class, Modify.class, RegistroInicial.class}, message = "Los apellidos son obligatorios")
    @Size(groups = {Register.class, Modify.class, RegistroInicial.class}, min = 2, max = 100, message = "Los apellidos deben tener entre 2 y 100 caracteres")
    private String apellidos;

    @NotBlank(groups = {Register.class, Modify.class, RegistroInicial.class}, message = "El correo es obligatorio")
    @Email(groups = {Register.class, Modify.class, RegistroInicial.class}, message = "El correo no es valido")
    @Size(groups = {Register.class, Modify.class, RegistroInicial.class}, max = 120, message = "El correo no puede superar 120 caracteres")
    private String correo;

    // Obligatoria al registrar; al modificar es opcional (si viene, se cambia)
    @NotBlank(groups = {Register.class, RegistroInicial.class}, message = "La contrasena es obligatoria")
    @Pattern(groups = {Register.class, Modify.class, RegistroInicial.class}, regexp = "^$|^(?=.*[A-Za-z])(?=.*\\d).{8,64}$",
            message = "La contrasena debe tener de 8 a 64 caracteres, con al menos una letra y un numero")
    private String contrasena;

    @NotNull(groups = {Register.class, Modify.class}, message = "El rol es obligatorio")
    private Long rolId;

    // Interfaces de validacion
    public interface Register {}
    public interface Modify {}
    public interface ChangeStatus {}
    // Primer usuario del sistema (SUPER_ADMIN), sin rolId
    public interface RegistroInicial {}
}
