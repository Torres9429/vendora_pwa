package mx.edu.utez.servicio.utils;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import mx.edu.utez.servicio.parametro.model.Parametro;
import mx.edu.utez.servicio.parametro.model.ParametroRepository;
import mx.edu.utez.servicio.rol.model.Permiso;
import mx.edu.utez.servicio.rol.model.PermisoRepository;
import mx.edu.utez.servicio.rol.model.Rol;
import mx.edu.utez.servicio.rol.model.RolRepository;

/**
 * Carga los datos base al arrancar: permisos, roles con sus permisos y parametros generales.
 * Es idempotente: si los registros ya existen no los duplica (los permisos de cada rol se sincronizan).
 */
@Component
public class DataInitializer implements CommandLineRunner {

    public static final String SUPER_ADMIN = "SUPER_ADMIN";
    public static final String ADMIN = "ADMIN";
    public static final String CASHIER = "CASHIER";

    // Catalogo de permisos: clave -> descripcion
    private static final Map<String, String> PERMISOS = new LinkedHashMap<>();
    static {
        PERMISOS.put("USUARIOS_GESTIONAR", "Administrar usuarios");
        PERMISOS.put("ROLES_GESTIONAR", "Administrar roles y permisos");
        PERMISOS.put("PARAMETROS_GESTIONAR", "Configurar parametros generales");
        PERMISOS.put("AUDITORIA_VER", "Consultar registros de auditoria");
        PERMISOS.put("MARCAS_GESTIONAR", "Administrar marcas");
        PERMISOS.put("CATEGORIAS_GESTIONAR", "Administrar categorias");
        PERMISOS.put("PRODUCTOS_GESTIONAR", "Administrar productos");
        PERMISOS.put("PRODUCTOS_VER", "Consultar productos");
        PERMISOS.put("INVENTARIO_GESTIONAR", "Registrar movimientos de inventario");
        PERMISOS.put("INVENTARIO_VER", "Consultar inventario");
        PERMISOS.put("VENTAS_CREAR", "Realizar ventas");
        PERMISOS.put("VENTAS_VER_PROPIAS", "Consultar ventas propias");
        PERMISOS.put("VENTAS_VER_TODAS", "Consultar todas las ventas");
        PERMISOS.put("VENTAS_CANCELAR", "Cancelar ventas");
        PERMISOS.put("CAJA_OPERAR", "Abrir, operar y cerrar su caja");
        PERMISOS.put("CAJA_VER_TODAS", "Consultar todas las sesiones de caja");
        PERMISOS.put("COMISIONES_VER", "Consultar comisiones");
        PERMISOS.put("LIQUIDACIONES_GESTIONAR", "Registrar y gestionar liquidaciones");
        PERMISOS.put("LIQUIDACIONES_VER", "Consultar liquidaciones");
        PERMISOS.put("REPORTES_VER", "Consultar reportes");
        PERMISOS.put("CONFLICTOS_RESOLVER", "Resolver conflictos de stock");
    }

    private static final Map<String, List<String>> PERMISOS_POR_ROL = Map.of(
            SUPER_ADMIN, List.of(
                    "USUARIOS_GESTIONAR", "ROLES_GESTIONAR", "PARAMETROS_GESTIONAR", "AUDITORIA_VER",
                    "MARCAS_GESTIONAR", "CATEGORIAS_GESTIONAR", "PRODUCTOS_GESTIONAR", "PRODUCTOS_VER",
                    "INVENTARIO_VER", "VENTAS_VER_TODAS", "CAJA_VER_TODAS", "COMISIONES_VER",
                    "LIQUIDACIONES_VER", "REPORTES_VER"),
            ADMIN, List.of(
                    "MARCAS_GESTIONAR", "CATEGORIAS_GESTIONAR", "PRODUCTOS_GESTIONAR", "PRODUCTOS_VER",
                    "INVENTARIO_GESTIONAR", "INVENTARIO_VER", "VENTAS_VER_TODAS", "VENTAS_CANCELAR",
                    "CAJA_VER_TODAS", "COMISIONES_VER", "LIQUIDACIONES_GESTIONAR", "LIQUIDACIONES_VER",
                    "REPORTES_VER", "CONFLICTOS_RESOLVER"),
            CASHIER, List.of(
                    "PRODUCTOS_VER", "VENTAS_CREAR", "VENTAS_VER_PROPIAS", "CAJA_OPERAR")
    );

    private static final Map<String, String> DESCRIPCION_ROL = Map.of(
            SUPER_ADMIN, "Administracion global del sistema",
            ADMIN, "Operacion administrativa de la tienda",
            CASHIER, "Operaciones de venta y caja"
    );

    // Parametros generales: clave -> {valor inicial, descripcion}. Si ya existen no se sobrescriben.
    private static final Map<String, String[]> PARAMETROS = new LinkedHashMap<>();
    static {
        PARAMETROS.put("TIENDA_NOMBRE", new String[]{"Vendora", "Nombre de la tienda (ticket y encabezados)"});
        PARAMETROS.put("TIENDA_DIRECCION", new String[]{"", "Direccion que aparece en el ticket"});
        PARAMETROS.put("TIENDA_TELEFONO", new String[]{"", "Telefono que aparece en el ticket"});
        PARAMETROS.put("TICKET_MENSAJE", new String[]{"Gracias por su compra", "Mensaje al pie del ticket"});
    }

    private final PermisoRepository permisoRepository;
    private final RolRepository rolRepository;
    private final ParametroRepository parametroRepository;

    public DataInitializer(PermisoRepository permisoRepository, RolRepository rolRepository,
                           ParametroRepository parametroRepository) {
        this.permisoRepository = permisoRepository;
        this.rolRepository = rolRepository;
        this.parametroRepository = parametroRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Map<String, Permiso> permisos = cargarPermisos();
        cargarRoles(permisos);
        cargarParametros();
    }

    private void cargarParametros() {
        PARAMETROS.forEach((clave, datos) -> {
            if (!parametroRepository.existsById(clave)) {
                Parametro parametro = new Parametro();
                parametro.setClave(clave);
                parametro.setValor(datos[0]);
                parametro.setDescripcion(datos[1]);
                parametroRepository.save(parametro);
            }
        });
    }

    private Map<String, Permiso> cargarPermisos() {
        Map<String, Permiso> resultado = new LinkedHashMap<>();
        PERMISOS.forEach((clave, descripcion) -> resultado.put(clave,
                permisoRepository.findByClave(clave)
                        .orElseGet(() -> permisoRepository.save(new Permiso(clave, descripcion)))));
        return resultado;
    }

    private void cargarRoles(Map<String, Permiso> permisos) {
        for (String nombre : List.of(SUPER_ADMIN, ADMIN, CASHIER)) {
            Rol rol = rolRepository.findByNombre(nombre)
                    .orElseGet(() -> new Rol(nombre, DESCRIPCION_ROL.get(nombre)));
            Set<Permiso> asignados = PERMISOS_POR_ROL.get(nombre).stream()
                    .map(permisos::get)
                    .collect(Collectors.toSet());
            rol.getPermisos().clear();
            rol.getPermisos().addAll(asignados);
            rolRepository.save(rol);
        }
    }
}
