package mx.edu.utez.servicio.marca.control;

import java.math.BigDecimal;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import mx.edu.utez.servicio.auditoria.control.AuditoriaService;
import mx.edu.utez.servicio.marca.model.Marca;
import mx.edu.utez.servicio.marca.model.MarcaDto;
import mx.edu.utez.servicio.marca.model.MarcaRepository;
import mx.edu.utez.servicio.utils.Message;
import mx.edu.utez.servicio.utils.TypesResponse;
import mx.edu.utez.servicio.utils.UsuarioActual;

@Service
public class MarcaService {

    private final MarcaRepository marcaRepository;
    private final AuditoriaService auditoriaService;
    private final UsuarioActual usuarioActual;

    public MarcaService(MarcaRepository marcaRepository, AuditoriaService auditoriaService, UsuarioActual usuarioActual) {
        this.marcaRepository = marcaRepository;
        this.auditoriaService = auditoriaService;
        this.usuarioActual = usuarioActual;
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAll() {
        return new ResponseEntity<>(new Message(marcaRepository.findAllByOrderByNombre(), "Listado de marcas", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findAllByEstado(boolean estado) {
        return new ResponseEntity<>(new Message(marcaRepository.findByEstadoOrderByNombre(estado), "Listado de marcas", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(readOnly = true)
    public ResponseEntity<Object> findById(Long id) {
        Optional<Marca> optional = marcaRepository.findById(id);
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("La marca no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        return new ResponseEntity<>(new Message(optional.get(), "Marca encontrada", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> save(MarcaDto dto) {
        String nombre = dto.getNombre().trim();
        if (marcaRepository.existsByNombreIgnoreCase(nombre)) {
            return new ResponseEntity<>(new Message("Ya existe una marca con ese nombre", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        Marca marca = new Marca();
        aplicarDatos(marca, dto);
        marca = marcaRepository.saveAndFlush(marca);
        return new ResponseEntity<>(new Message(marca, "Marca registrada", TypesResponse.SUCCESS), HttpStatus.CREATED);
    }

    // El cambio de comision solo afecta ventas futuras: cada detalle de venta guarda su propio porcentaje
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> update(MarcaDto dto) {
        Optional<Marca> optional = marcaRepository.findById(dto.getId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("La marca no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        if (marcaRepository.existsByNombreIgnoreCaseAndIdNot(dto.getNombre().trim(), dto.getId())) {
            return new ResponseEntity<>(new Message("Ya existe una marca con ese nombre", TypesResponse.WARNING), HttpStatus.CONFLICT);
        }
        Marca marca = optional.get();
        BigDecimal comisionAnterior = marca.getPorcentajeComision();
        aplicarDatos(marca, dto);
        marca = marcaRepository.saveAndFlush(marca);
        // El cambio de comision es sensible: se deja constancia
        if (comisionAnterior.compareTo(marca.getPorcentajeComision()) != 0) {
            auditoriaService.registrar(usuarioActual.obtener().orElse(null), "MARCA_COMISION", "Marca", marca.getId(),
                    marca.getNombre() + ": " + comisionAnterior + "% -> " + marca.getPorcentajeComision() + "%");
        }
        return new ResponseEntity<>(new Message(marca, "Marca actualizada", TypesResponse.SUCCESS), HttpStatus.OK);
    }

    // Borrado logico: activa / desactiva la marca
    @Transactional(rollbackFor = {Exception.class})
    public ResponseEntity<Object> changeStatus(MarcaDto dto) {
        Optional<Marca> optional = marcaRepository.findById(dto.getId());
        if (optional.isEmpty()) {
            return new ResponseEntity<>(new Message("La marca no existe", TypesResponse.ERROR), HttpStatus.NOT_FOUND);
        }
        Marca marca = optional.get();
        marca.setEstado(!marca.isEstado());
        marca = marcaRepository.saveAndFlush(marca);
        String texto = marca.isEstado() ? "Marca activada" : "Marca desactivada";
        return new ResponseEntity<>(new Message(marca, texto, TypesResponse.SUCCESS), HttpStatus.OK);
    }

    private void aplicarDatos(Marca marca, MarcaDto dto) {
        marca.setNombre(dto.getNombre().trim());
        marca.setDescripcion(limpiar(dto.getDescripcion()));
        marca.setContacto(limpiar(dto.getContacto()));
        marca.setCorreo(limpiar(dto.getCorreo()));
        marca.setTelefono(limpiar(dto.getTelefono()));
        marca.setPorcentajeComision(dto.getPorcentajeComision());
    }

    private String limpiar(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }
}
