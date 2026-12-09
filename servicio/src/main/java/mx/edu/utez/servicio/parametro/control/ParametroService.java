package mx.edu.utez.servicio.parametro.control;

import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import mx.edu.utez.servicio.auditoria.control.AuditoriaService;
import mx.edu.utez.servicio.parametro.model.Parametro;
import mx.edu.utez.servicio.parametro.model.ParametroDto;
import mx.edu.utez.servicio.parametro.model.ParametroRepository;
import mx.edu.utez.servicio.utils.Message;
import mx.edu.utez.servicio.utils.TypesResponse;
import mx.edu.utez.servicio.utils.UsuarioActual;

// Las claves las crea el sistema al arrancar (DataInitializer); aqui solo se cambian sus valores
@Service
public class ParametroService {

    private final ParametroRepository parametroRepository;
    private final AuditoriaService auditoriaService;
    private final UsuarioActual usuarioActual;

    public ParametroService(ParametroRepository parametroRepository, AuditoriaService auditoriaService, UsuarioActual usuarioActual) {
        this.parametroRepository = parametroRepository;
        this.auditoriaService = auditoriaService;
        this.usuarioActual = usuarioActual;
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAll() {
        return new ResponseEntity<>(new Message(parametroRepository.findAllByOrderByClave(), "Parametros generales", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> update(ParametroDto dto) {
        Optional<Parametro> optional = parametroRepository.findById(dto.getClave().trim().toUpperCase());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("El parametro no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        Parametro parametro = optional.get();
        String anterior = parametro.getValor();
        parametro.setValor(dto.getValor().trim());
        parametro = parametroRepository.saveAndFlush(parametro);
        auditoriaService.registrar(usuarioActual.obtener().orElse(null), "PARAMETRO_ACTUALIZAR", "Parametro", null,
                parametro.getClave() + ": '" + anterior + "' -> '" + parametro.getValor() + "'");
        return new ResponseEntity<>(new Message(parametro, "Parametro actualizado", TypesResponse.SUCCESS), HttpStatus.OK);
    }
}
