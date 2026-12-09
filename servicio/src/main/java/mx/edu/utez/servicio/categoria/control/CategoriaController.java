package mx.edu.utez.servicio.categoria.control;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import mx.edu.utez.servicio.categoria.model.CategoriaDto;

@RestController
@RequestMapping("/categorias")
public class CategoriaController {

    private final CategoriaService categoriaService;

    public CategoriaController(CategoriaService categoriaService) {
        this.categoriaService = categoriaService;
    }

    @GetMapping("/all")
    public ResponseEntity<Object> findAll() {
        return categoriaService.findAll();
    }

    @GetMapping("/all/enable")
    public ResponseEntity<Object> findAllEnable() {
        return categoriaService.findAllByEstado(true);
    }

    @GetMapping("/all/disable")
    public ResponseEntity<Object> findAllDisable() {
        return categoriaService.findAllByEstado(false);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Object> findById(@PathVariable Long id) {
        return categoriaService.findById(id);
    }

    @PostMapping("/save")
    public ResponseEntity<Object> save(@Validated(CategoriaDto.Register.class) @RequestBody CategoriaDto dto) {
        return categoriaService.save(dto);
    }

    @PutMapping("/update")
    public ResponseEntity<Object> update(@Validated(CategoriaDto.Modify.class) @RequestBody CategoriaDto dto) {
        return categoriaService.update(dto);
    }

    @PutMapping("/status")
    public ResponseEntity<Object> changeStatus(@Validated(CategoriaDto.ChangeStatus.class) @RequestBody CategoriaDto dto) {
        return categoriaService.changeStatus(dto);
    }
}
