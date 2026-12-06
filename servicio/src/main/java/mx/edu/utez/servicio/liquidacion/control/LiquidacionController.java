package mx.edu.utez.servicio.liquidacion.control;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import mx.edu.utez.servicio.liquidacion.model.LiquidacionDto;

@RestController
@RequestMapping("/liquidaciones")
public class LiquidacionController {

    private final LiquidacionService liquidacionService;

    public LiquidacionController(LiquidacionService liquidacionService) {
        this.liquidacionService = liquidacionService;
    }

    @GetMapping("/all")
    public ResponseEntity<Object> findAll() {
        return liquidacionService.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Object> findById(@PathVariable Long id) {
        return liquidacionService.findById(id);
    }

    @GetMapping("/marca/{marcaId}")
    public ResponseEntity<Object> findByMarca(@PathVariable Long marcaId) {
        return liquidacionService.findByMarca(marcaId);
    }

    @GetMapping("/pendientes")
    public ResponseEntity<Object> findPendientes() {
        return liquidacionService.findPendientes();
    }

    // ?inicio=2026-12-01&fin=2026-12-15 (opcionales)
    @GetMapping("/pendientes/marca/{marcaId}")
    public ResponseEntity<Object> findPendientesMarca(@PathVariable Long marcaId,
                                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
                                                      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin) {
        return liquidacionService.findPendientesMarca(marcaId, inicio, fin);
    }

    @PostMapping("/save")
    public ResponseEntity<Object> save(@Validated(LiquidacionDto.Register.class) @RequestBody LiquidacionDto dto) {
        return liquidacionService.save(dto);
    }

    @PutMapping("/pagar")
    public ResponseEntity<Object> pagar(@Validated(LiquidacionDto.Pay.class) @RequestBody LiquidacionDto dto) {
        return liquidacionService.pagar(dto);
    }

    @PutMapping("/cancelar")
    public ResponseEntity<Object> cancelar(@Validated(LiquidacionDto.Cancel.class) @RequestBody LiquidacionDto dto) {
        return liquidacionService.cancelar(dto);
    }
}
