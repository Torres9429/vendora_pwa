package mx.edu.utez.servicio.producto.control;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import mx.edu.utez.servicio.producto.model.ProductoDto;

@RestController
@RequestMapping("/productos")
public class ProductoController {

    private final ProductoService productoService;

    public ProductoController(ProductoService productoService) {
        this.productoService = productoService;
    }

    @GetMapping("/all")
    public ResponseEntity<Object> findAll() {
        return productoService.findAll();
    }

    @GetMapping("/all/enable")
    public ResponseEntity<Object> findAllEnable() {
        return productoService.findAllByEstado(true);
    }

    @GetMapping("/all/disable")
    public ResponseEntity<Object> findAllDisable() {
        return productoService.findAllByEstado(false);
    }

    @GetMapping("/marca/{marcaId}")
    public ResponseEntity<Object> findByMarca(@PathVariable Long marcaId) {
        return productoService.findByMarca(marcaId);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Object> findById(@PathVariable Long id) {
        return productoService.findById(id);
    }

    @PostMapping("/save")
    public ResponseEntity<Object> save(@Validated(ProductoDto.Register.class) @RequestBody ProductoDto dto) {
        return productoService.save(dto);
    }

    @PutMapping("/update")
    public ResponseEntity<Object> update(@Validated(ProductoDto.Modify.class) @RequestBody ProductoDto dto) {
        return productoService.update(dto);
    }

    @PutMapping("/status")
    public ResponseEntity<Object> changeStatus(@Validated(ProductoDto.ChangeStatus.class) @RequestBody ProductoDto dto) {
        return productoService.changeStatus(dto);
    }
}
