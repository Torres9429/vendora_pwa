package mx.edu.utez.servicio.parametro.control;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import mx.edu.utez.servicio.parametro.model.ParametroDto;

@RestController
@RequestMapping("/parametros")
public class ParametroController {

    private final ParametroService parametroService;

    public ParametroController(ParametroService parametroService) {
        this.parametroService = parametroService;
    }

    @GetMapping("/all")
    public ResponseEntity<Object> findAll() {
        return parametroService.findAll();
    }

    @PutMapping("/update")
    public ResponseEntity<Object> update(@Validated(ParametroDto.Modify.class) @RequestBody ParametroDto dto) {
        return parametroService.update(dto);
    }
}
