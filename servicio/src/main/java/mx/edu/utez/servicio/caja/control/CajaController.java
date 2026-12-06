package mx.edu.utez.servicio.caja.control;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import mx.edu.utez.servicio.caja.model.MovimientoCajaDto;
import mx.edu.utez.servicio.caja.model.SesionCajaDto;

@RestController
@RequestMapping("/caja")
public class CajaController {

    private final CajaService cajaService;

    public CajaController(CajaService cajaService) {
        this.cajaService = cajaService;
    }

    // ---------- Cajero ----------

    @GetMapping("/actual")
    public ResponseEntity<Object> findActual() {
        return cajaService.findActual();
    }

    @GetMapping("/mis-sesiones")
    public ResponseEntity<Object> findMisSesiones() {
        return cajaService.findMisSesiones();
    }

    @PostMapping("/abrir")
    public ResponseEntity<Object> abrir(@Validated(SesionCajaDto.Abrir.class) @RequestBody SesionCajaDto dto) {
        return cajaService.abrir(dto);
    }

    @PostMapping("/movimiento")
    public ResponseEntity<Object> registrarMovimiento(@Validated(MovimientoCajaDto.Register.class) @RequestBody MovimientoCajaDto dto) {
        return cajaService.registrarMovimiento(dto);
    }

    @PostMapping("/cerrar")
    public ResponseEntity<Object> cerrar(@Validated(SesionCajaDto.Cerrar.class) @RequestBody SesionCajaDto dto) {
        return cajaService.cerrar(dto);
    }

    // ---------- Administracion (consulta) ----------

    @GetMapping("/sesiones")
    public ResponseEntity<Object> findAll() {
        return cajaService.findAll();
    }

    @GetMapping("/sesiones/abiertas")
    public ResponseEntity<Object> findAbiertas() {
        return cajaService.findAbiertas();
    }

    @GetMapping("/sesiones/{id}")
    public ResponseEntity<Object> findResumen(@PathVariable Long id) {
        return cajaService.findResumen(id);
    }
}
