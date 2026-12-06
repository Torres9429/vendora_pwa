package mx.edu.utez.servicio.marca.control;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import mx.edu.utez.servicio.marca.model.MarcaDto;

@RestController
@RequestMapping("/marcas")
public class MarcaController {

    private final MarcaService marcaService;

    public MarcaController(MarcaService marcaService) {
        this.marcaService = marcaService;
    }

    @GetMapping("/all")
    public ResponseEntity<Object> findAll() {
        return marcaService.findAll();
    }

    @GetMapping("/all/enable")
    public ResponseEntity<Object> findAllEnable() {
        return marcaService.findAllByEstado(true);
    }

    @GetMapping("/all/disable")
    public ResponseEntity<Object> findAllDisable() {
        return marcaService.findAllByEstado(false);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Object> findById(@PathVariable Long id) {
        return marcaService.findById(id);
    }

    @PostMapping("/save")
    public ResponseEntity<Object> save(@Validated(MarcaDto.Register.class) @RequestBody MarcaDto dto) {
        return marcaService.save(dto);
    }

    @PutMapping("/update")
    public ResponseEntity<Object> update(@Validated(MarcaDto.Modify.class) @RequestBody MarcaDto dto) {
        return marcaService.update(dto);
    }

    @PutMapping("/status")
    public ResponseEntity<Object> changeStatus(@Validated(MarcaDto.ChangeStatus.class) @RequestBody MarcaDto dto) {
        return marcaService.changeStatus(dto);
    }
}
